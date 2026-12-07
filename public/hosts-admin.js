'use strict';
(() => {
  const root=document.getElementById('hostsManagement');
  if(!root)return;
  const $=id=>document.getElementById(id);
  let selected=null;
  let hosts=[];
  function status(msg, error=false){$('hostsStatus').textContent=msg;$('hostsStatus').classList.toggle('is-error',error);}
  async function api(url,options={}){
    const res=await fetch(url,{credentials:'same-origin',...options});
    const body=await res.json().catch(()=>({}));
    if(!res.ok)throw new Error(body.error || `Request failed (${res.status})`);
    return body;
  }
  function field(tag, content, className){const item=document.createElement(tag);item.textContent=content;if(className)item.className=className;return item;}
  function openEditor(host=null){
    selected=host?host.id:null;
    $('hostsEditorTitle').textContent=host?'Edit host':'Add host';
    $('hostName').value=host?.name||'';
    $('hostRole').value=host?.role||'';
    $('hostBio').value=host?.bio||'';
    $('hostImageUrl').value=host?.imageUrl||'';
    $('hostsEditor').hidden=false;
    $('hostName').focus();
  }
  async function load(){
    status('Loading hosts…');
    try{
      hosts=(await api('/api/admin/hosts')).hosts;
      $('hostsList').replaceChildren();
      if(hosts.length===0)$('hostsList').append(field('p','No hosts yet. Add a profile.','auth-muted'));
      for(const host of hosts){
        const item=document.createElement('article');item.className='schedule-item';
        const details=document.createElement('div');
        details.append(field('h3',host.name),field('p',host.role,'auth-muted'));
        if(host.bio)details.append(field('p',host.bio,'auth-muted'));
        const actions=document.createElement('div');actions.className='schedule-actions';
        const edit=field('button','Edit','auth-outline');edit.type='button';edit.addEventListener('click',()=>openEditor(host));
        const del=field('button','Delete','auth-outline');del.type='button';
        del.addEventListener('click',async()=>{
          if(!confirm(`Delete host profile "${host.name}"? Hosts assigned to shows cannot be deleted.`))return;
          del.disabled=true;
          try{await api(`/api/admin/hosts/${host.id}`,{method:'DELETE'});await load();status('Host removed.');}
          catch(error){status(error.message,true);del.disabled=false;}
        });
        actions.append(edit,del);item.append(details,actions);$('hostsList').append(item);
      }
      status(`${hosts.length} host profiles loaded.`);
    }catch(error){status(error.message,true);}
  }
  $('addHost').addEventListener('click',()=>openEditor());
  $('refreshHosts').addEventListener('click',load);
  $('cancelHost').addEventListener('click',()=>{$('hostsEditor').hidden=true;});
  $('hostForm').addEventListener('submit',async event=>{
    event.preventDefault();
    const payload={name:$('hostName').value,role:$('hostRole').value,bio:$('hostBio').value,imageUrl:$('hostImageUrl').value};
    const button=$('saveHost');button.disabled=true;
    try{
      await api(selected===null?'/api/admin/hosts':`/api/admin/hosts/${selected}`,{
        method:selected===null?'POST':'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)
      });
      $('hostsEditor').hidden=true;await load();status('Host profile saved. Refresh the homepage to see the update.');
    }catch(error){status(error.message,true);}finally{button.disabled=false;}
  });
  load();
})();
