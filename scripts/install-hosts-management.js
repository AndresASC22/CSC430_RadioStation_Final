'use strict';
// Run from any working directory: node scripts/install-hosts-management.js
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
function modify(rel,transform){const file=path.join(root,rel);const old=fs.readFileSync(file,'utf8');const updated=transform(old);if(updated!==old){fs.writeFileSync(file,updated);console.log('Updated',rel);}else console.log('Already up-to-date',rel);}
function assertContains(s,substring,file){if(!s.includes(substring))throw new Error(`Expected marker missing from ${file}: ${substring}`);}
modify('server.js',s=>{
  if(s.includes("const { buildHosts } = require('./hosts');")) {
    s=s.replace("const { buildHosts } = require('./hosts');", "const { getHosts, handleHosts } = require('./hosts');");
  }
  if(!s.includes("require('./hosts')")){
    const marker="const { handleSchedule, getPublicShows } = require('./schedule');";assertContains(s,marker,'server.js');
    s=s.replace(marker,marker+"\nconst { getHosts, handleHosts } = require('./hosts');");
  }
  if(!s.includes("u.pathname === '/api/admin/hosts'")){
    const matcher=/\bif \(req\.method === 'GET' && u\.pathname === '\/api\/content'\) \{/;
    if(!matcher.test(s))throw new Error('Could not find /api/content route in server.js');
    s=s.replace(matcher,"if (u.pathname === '/api/admin/hosts' || /^\\/api\\/admin\\/hosts\\/\\d+$/.test(u.pathname)) {\n  void handleHosts(req, res, u.pathname);\n  return;\n }\n if (req.method === 'GET' && u.pathname === '/api/content') {");
  }
  if(s.includes('hosts: buildHosts(shows),')) s=s.replace('hosts: buildHosts(shows),','hosts,');
  if(!s.includes('Promise.all([getPublicShows(), getHosts()])')){
    const pattern=/void getPublicShows\(\)\s*\.then\(shows => \{/;
    if(!pattern.test(s))throw new Error('Unexpected server.js content route; edit /api/content manually.');
    s=s.replace(pattern,'void Promise.all([getPublicShows(), getHosts()])\n    .then(([shows, hosts]) => {');
  }
  return s;
});
modify('schedule.js',s=>{
  if(s.includes('async function resolveHostId('))return s;
  const anchor='async function saveSlots(connection, showId, slots) {';
  assertContains(s,anchor,'schedule.js');
  s=s.replace(anchor,`// Keep the legacy text host and the new normalized host reference in sync.\nasync function resolveHostId(connection, hostName) {\n  const normalized = hostName.trim().replace(/\\s+/g, ' ');\n  await connection.execute('INSERT INTO hosts (name,role,bio) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE host_id = host_id', [normalized, 'Waveform Radio host', '']);\n  const [[row]] = await connection.execute('SELECT host_id AS id FROM hosts WHERE name = ? LIMIT 1', [normalized]);\n  return row.id;\n}\n\n`+anchor);
  const trans='      await ensureNoConflict(connection, input.slots, showId);';assertContains(s,trans,'schedule.js');
  s=s.replace(trans,trans+'\n      const hostId = await resolveHostId(connection, input.host);');
  const a="'INSERT INTO radio_shows (title, host, genre) VALUES (?, ?, ?)', [input.title, input.host, input.genre]";
  assertContains(s,a,'schedule.js');s=s.replace(a,"'INSERT INTO radio_shows (title, host, genre, host_id) VALUES (?, ?, ?, ?)', [input.title, input.host, input.genre, hostId]");
  const b="'UPDATE radio_shows SET title=?, host=?, genre=? WHERE show_id=?', [input.title, input.host, input.genre, showId]";
  assertContains(s,b,'schedule.js');s=s.replace(b,"'UPDATE radio_shows SET title=?, host=?, genre=?, host_id=? WHERE show_id=?', [input.title, input.host, input.genre, hostId, showId]");
  return s;
});
modify('public/admin.html',s=>{
  if(!s.includes('/hosts-admin.css'))s=s.replace('  <link rel="stylesheet" href="/theme.css">','  <link rel="stylesheet" href="/theme.css">\n  <link rel="stylesheet" href="/hosts-admin.css">');
  if(!s.includes('id="hostsTabButton"')){
    const marker='<button id="scheduleTabButton"';assertContains(s,marker,'admin.html');
    // Insert after full schedule button tag.
    s=s.replace(/(<button id="scheduleTabButton"[^>]*>[^<]*<\/button>)/, '$1\n        <button id="hostsTabButton" class="admin-tab" type="button" role="tab" aria-selected="false" aria-controls="hostsTab" tabindex="-1">Manage Hosts</button>');
  }
  if(!s.includes('id="hostsTab"')){
    const accessMarker='<p id="accessDenied"';
    const accessAt=s.indexOf(accessMarker);
    if(accessAt === -1)throw new Error('Could not find accessDenied in admin.html');
    const closingAt=s.lastIndexOf('</section>',accessAt);
    if(closingAt === -1)throw new Error('Could not find adminContent closing section in admin.html');
    const body=`      <div id="hostsTab" class="admin-tab-panel" role="tabpanel" aria-labelledby="hostsTabButton" hidden>\n        <section class="hosts-management" id="hostsManagement">\n          <div class="admin-heading">\n            <div><h2>Manage hosts</h2><p class="auth-muted">Edit public profiles and create new hosts independently of shows.</p></div>\n            <div><button id="refreshHosts" type="button" class="auth-outline">Refresh</button><button id="addHost" type="button" class="auth-primary">Add host</button></div>\n          </div>\n          <p id="hostsStatus" class="auth-message" role="status" aria-live="polite"></p>\n          <div id="hostsList" class="hosts-list"></div>\n          <div id="hostsEditor" class="hosts-editor" hidden>\n            <h3 id="hostsEditorTitle">Add host</h3>\n            <form id="hostForm">\n              <label for="hostName">Name</label><input id="hostName" name="name" required minlength="2" maxlength="120">\n              <label for="hostRole">Role</label><input id="hostRole" name="role" maxlength="120" placeholder="Waveform Radio host">\n              <label for="hostBio">Biography</label><textarea id="hostBio" name="bio" maxlength="2000" rows="4"></textarea>\n              <label for="hostImageUrl">HTTPS image URL (optional)</label><input id="hostImageUrl" name="imageUrl" type="url" maxlength="2048" placeholder="https://example.com/host.jpg">\n              <div class="hosts-editor-actions"><button id="saveHost" type="submit" class="auth-primary">Save host</button><button id="cancelHost" type="button" class="auth-outline">Cancel</button></div>\n            </form>\n          </div>\n        </section>\n      </div>\n`;
    s=s.slice(0,closingAt)+body+s.slice(closingAt);
  }
  if(!s.includes('/hosts-admin.js'))s=s.replace('  <script src="/admin-tabs.js" defer></script>','  <script src="/admin-tabs.js" defer></script>\n  <script src="/hosts-admin.js" defer></script>');
  return s;
});
modify('public/admin-tabs.js',s=>{
  if(s.includes("getElementById('hostsTabButton')"))return s;
  assertContains(s,"document.getElementById('scheduleTabButton')",'public/admin-tabs.js');
  s=s.replace("document.getElementById('scheduleTabButton')", "document.getElementById('scheduleTabButton'),document.getElementById('hostsTabButton')");
  s=s.replace("document.getElementById('scheduleTab')", "document.getElementById('scheduleTab'),document.getElementById('hostsTab')");
  return s;
});
modify('tests/api.test.js',s=>{
  if(s.includes('assert.equal(data.hosts.length, 3);'))s=s.replace('assert.equal(data.hosts.length, 3);', `assert.ok(Array.isArray(data.hosts));
  for (const host of data.hosts) {
    assert.equal(typeof host.name, 'string');
    assert.equal(typeof host.role, 'string');
    assert.equal(typeof host.bio, 'string');
  }`);
  return s;
});
modify('public/theme.css',s=>{
  if(s.includes('.avatar img { width:100%'))return s;
  return s+'\n.avatar { overflow:hidden; }\n.avatar img { width:100%; height:100%; object-fit:cover; border-radius:inherit; display:block; }\n';
});
modify('public/app.js',s=>{
  if(s.includes('function hostAvatar(host, initials)'))return s;
  const marker='async function load() {';assertContains(s,marker,'public/app.js');
  s=s.replace(marker,`function hostAvatar(host, initials) {
  const avatar = text('div', '', 'avatar');
  if (typeof host.imageUrl === 'string' && host.imageUrl.startsWith('https://')) {
    const img = document.createElement('img');
    img.src = host.imageUrl;
    img.alt = '';
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', () => { avatar.textContent = initials; });
    avatar.append(img);
  } else {
    avatar.textContent = initials;
  }
  return avatar;
}

`+marker);
  const old="text('div', initials, 'avatar')";assertContains(s,old,'public/app.js');
  return s.replace(old, 'hostAvatar(host, initials)');
});
modify('public/schedule-admin.js',s=>{
  if(s.includes('Hosts are also managed in the Manage Hosts tab.'))return s;
  const marker='  const days = [';assertContains(s,marker,'public/schedule-admin.js');
  return s.replace(marker,'  // Hosts are also managed in the Manage Hosts tab. Entering a new name here creates a profile.\n'+marker);
});
console.log('Host management code installed. NEXT: run database/03_hosts.sql in MySQL BEFORE starting the server.');
