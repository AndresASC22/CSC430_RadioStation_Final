'use strict';
const pool = require('./db');
const { sessionUser, requireSameOrigin } = require('./auth');

function response(res, code, data) {
  res.writeHead(code, {'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff'});
  res.end(JSON.stringify(data));
}
function validateHost(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw Object.assign(new Error('Expected a host object.'), {status:400});
  const name = typeof input.name === 'string' ? input.name.trim().replace(/\s+/g,' ') : '';
  const role = typeof input.role === 'string' ? input.role.trim() : '';
  const bio = typeof input.bio === 'string' ? input.bio.trim() : '';
  const imageUrl = typeof input.imageUrl === 'string' ? input.imageUrl.trim() : '';
  if (name.length < 2 || name.length > 120 || role.length > 120 || bio.length > 2000 || imageUrl.length > 2048) throw Object.assign(new Error('Name must be 2–120 characters, role at most 120, bio at most 2000, and image URL at most 2048.'), {status:400});
  if (imageUrl) {
    let url;
    try { url = new URL(imageUrl); } catch { throw Object.assign(new Error('Invalid image URL.'), {status:400}); }
    if (url.protocol !== 'https:') throw Object.assign(new Error('Image URL must use HTTPS.'), {status:400});
  }
  return {name, role: role || 'Waveform Radio host', bio, imageUrl: imageUrl || null};
}
async function getHosts(connection=pool) {
  const [rows] = await connection.execute('SELECT host_id AS id, name, role, bio, image_url AS imageUrl FROM hosts ORDER BY name ASC');
  return rows;
}
function readJson(req) {
  return new Promise((resolve, reject) => {
    if (String(req.headers['content-type'] || '').split(';')[0].trim() !== 'application/json') {
      req.resume(); return reject(Object.assign(new Error('Expected application/json.'), {status:415}));
    }
    const chunks=[]; let size=0; let done=false;
    req.on('data',chunk=>{ if(done)return; size+=chunk.length; if(size>12000){done=true;req.resume();reject(Object.assign(new Error('Request too large.'),{status:413}));}else chunks.push(chunk); });
    req.on('end',()=>{ if(done)return; try{resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));}catch{reject(Object.assign(new Error('Invalid JSON.'),{status:400}));} });
    req.on('error',reject);
  });
}
async function handleHosts(req,res,pathname) {
  try {
    const user=await sessionUser(req);
    if(!user) return response(res,401,{error:'Log in to continue.'});
    if(user.role!=='admin') return response(res,403,{error:'Admin access required.'});
    const match=/^\/api\/admin\/hosts(?:\/(\d+))?$/.exec(pathname);
    if(!match) return response(res,404,{error:'Unknown host route.'});
    const id=match[1]?Number(match[1]):null;
    if(id!==null && (!Number.isSafeInteger(id) || id<1)) return response(res,400,{error:'Invalid host ID.'});
    if(req.method==='GET' && id===null) return response(res,200,{hosts:await getHosts()});
    if(!['POST','PUT','DELETE'].includes(req.method) || (req.method==='POST' && id!==null) || (req.method!=='POST' && id===null)) return response(res,405,{error:'Method not allowed.'});
    requireSameOrigin(req);
    if(req.method==='DELETE') {
      const [used]=await pool.execute('SELECT COUNT(*) AS total FROM radio_shows WHERE host_id = ?', [id]);
      if(used[0].total>0) return response(res,409,{error:'This host is assigned to shows. Reassign or delete those shows first.'});
      const [result]=await pool.execute('DELETE FROM hosts WHERE host_id = ?', [id]);
      return response(res,result.affectedRows?200:404,result.affectedRows?{deleted:true}:{error:'Host not found.'});
    }
    const input=validateHost(await readJson(req));
    if(req.method==='POST') {
      const [result]=await pool.execute('INSERT INTO hosts (name,role,bio,image_url) VALUES (?,?,?,?)',[input.name,input.role,input.bio,input.imageUrl]);
      return response(res,201,{id:result.insertId,message:'Host created.'});
    }
    // Host rename and linked show labels change together, retaining compatibility with old clients.
    const connection=await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [result]=await connection.execute('UPDATE hosts SET name=?,role=?,bio=?,image_url=? WHERE host_id=?', [input.name,input.role,input.bio,input.imageUrl,id]);
      if(!result.affectedRows){await connection.rollback();return response(res,404,{error:'Host not found.'});}
      await connection.execute('UPDATE radio_shows SET host=? WHERE host_id=?',[input.name,id]);
      await connection.commit();
    }catch(err){await connection.rollback();throw err;}finally{connection.release();}
    return response(res,200,{id,message:'Host updated.'});
  }catch(error){
    if(error.status) return response(res,error.status,{error:error.message});
    if(error.code==='ER_DUP_ENTRY') return response(res,409,{error:'A host with that name already exists.'});
    if(error.code==='ER_ROW_IS_REFERENCED_2') return response(res,409,{error:'This host is still assigned to a show.'});
    console.error('Hosts API error:',error);
    if(!res.headersSent) response(res,500,{error:'Unable to manage hosts.'});
  }
}
module.exports={getHosts,handleHosts,validateHost};
