const $=i=>document.getElementById(i), KEY='atajos_vault', te=new TextEncoder();
const b64=a=>{let s='';new Uint8Array(a).forEach(x=>s+=String.fromCharCode(x));return btoa(s)};
const un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
let vault=JSON.parse(localStorage.getItem(KEY)||'null'), dek=null, raw=null, db=null, cur=null, edit=null;

async function enc(k,d){const iv=rnd(12);return{iv:b64(iv),ct:b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,d))}}
const dec=(k,o)=>crypto.subtle.decrypt({name:'AES-GCM',iv:un(o.iv)},k,un(o.ct));
const aes=b=>crypto.subtle.importKey('raw',b,'AES-GCM',false,['encrypt','decrypt']);
async function pinKey(pin,salt){
  const m=await crypto.subtle.importKey('raw',te.encode(pin),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},m,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
const store=()=>localStorage.setItem(KEY,JSON.stringify(vault));
async function save(){vault.data=await enc(dek,te.encode(JSON.stringify(db)));store();render()}
function initial(){
  const f=[];BASE.trim().split('\n').forEach(l=>{
    if(l[0]==='#')f.push({n:l.slice(1),c:[]});
    else{const i=l.indexOf('|');f.at(-1).c.push([l.slice(0,i),l.slice(i+1)])}});
  return f;
}
async function open(bytes){
  raw=new Uint8Array(bytes);dek=await aes(raw);
  if(vault.data)db=JSON.parse(new TextDecoder().decode(await dec(dek,vault.data)));
  else{db=initial();await save()}
  $('lock').hidden=true;$('app').hidden=false;$('pin').value=$('pin2').value='';cur=null;render();
}
function lockScreen(){
  dek=raw=db=null;$('dlg').close();$('list').textContent=$('folders').textContent=$('search').value='';
  $('app').hidden=true;$('lock').hidden=false;
  $('msg').textContent=vault?'Desbloquea tus comandos.':'Crea tu PIN. Si lo olvidas, no hay forma de recuperar los datos.';
  $('pin2').hidden=!!vault;$('finger').hidden=!vault?.bio;
}
$('enter').onclick=async()=>{
  const p=$('pin').value;
  if(p.length<6)return $('msg').textContent='Usa al menos 6 caracteres.';
  $('enter').disabled=true;
  try{
    if(!vault){
      if(p!==$('pin2').value){$('msg').textContent='Los PIN no coinciden.';return}
      const salt=rnd(16), key=rnd(32);
      vault={salt:b64(salt),wrap:await enc(await pinKey(p,salt),key)};
      await open(key);
    }else await open(await dec(await pinKey(p,un(vault.salt)),vault.wrap));
  }catch(e){$('msg').textContent='PIN incorrecto.'}
  finally{$('enter').disabled=false}
};
$('pin').onkeydown=e=>{if(e.key==='Enter'&&vault)$('enter').click()};

/* Huella: WebAuthn con extensión PRF, la huella libera la clave de cifrado */
async function prf(id,salt){
  const a=await navigator.credentials.get({publicKey:{challenge:rnd(32),userVerification:'required',
    allowCredentials:[{type:'public-key',id}],extensions:{prf:{eval:{first:salt}}}}});
  const r=a.getClientExtensionResults().prf?.results?.first;
  if(!r)throw Error('sin PRF');
  return aes(r);
}
$('bio').onclick=async()=>{
  try{
    const c=await navigator.credentials.create({publicKey:{challenge:rnd(32),rp:{name:'Atajos CMD'},
      user:{id:rnd(16),name:'atajos',displayName:'Atajos CMD'},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],
      authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'preferred'},extensions:{prf:{}}}});
    const salt=rnd(32), k=await prf(c.rawId,salt);
    vault.bio={id:b64(c.rawId),salt:b64(salt),wrap:await enc(k,raw)};store();alert('Huella activada.');
  }catch(e){alert('No se pudo activar la huella. Abre la app por https en Chrome actualizado. Puedes seguir usando tu PIN.')}
};
$('finger').onclick=async()=>{
  try{const b=vault.bio;await open(await dec(await prf(un(b.id),un(b.salt)),b.wrap))}
  catch(e){$('msg').textContent='No se pudo leer la huella. Usa tu PIN.'}
};

function el(tag,text,cls){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e}
function render(){
  if(!db)return;
  const q=$('search').value.toLowerCase().trim(), F=$('folders'), L=$('list'), f=db[cur];
  F.textContent=L.textContent='';
  $('head').hidden=!f||!!q;$('title').textContent=f?f.n:'';
  if(!f&&!q)db.forEach((x,i)=>{
    const b=el('button',x.n,'folder');b.append(el('small',x.c.length+' comandos'));
    b.onclick=()=>{cur=i;history.pushState(1,'');render()};F.append(b)});
  (q?db:f?[f]:[]).forEach(x=>x.c.forEach((c,i)=>{
    if(q&&!(c[0]+' '+c[1]).toLowerCase().includes(q))return;
    const d=el('div','','card'), r=el('div','','row'), copy=el('button','Copiar','p'), ed=el('button','Editar'), del=el('button','Borrar');
    copy.onclick=()=>navigator.clipboard.writeText(c[0]).then(()=>{copy.textContent='Copiado';setTimeout(()=>copy.textContent='Copiar',1500)});
    ed.onclick=()=>form(x,i);
    del.onclick=()=>{if(confirm('¿Borrar '+c[0]+'?')){x.c.splice(i,1);save()}};
    r.append(copy,ed,del);d.append(el('code',c[0]),el('div',c[1]),r);L.append(d)}));
  if(q&&!L.children.length)L.append(el('p','Sin resultados. Puedes agregarlo con Nuevo comando.'));
}
function form(folder,i){
  edit={folder,i};const c=folder?.c[i];
  $('fc').value=c?c[0]:'';$('fd').value=c?c[1]:'';
  $('ff').textContent='';db.forEach((x,n)=>$('ff').add(new Option(x.n,n)));
  $('ff').value=folder?db.indexOf(folder):(cur??0);
  $('dlg').returnValue='';$('dlg').showModal();
}
$('dlg').onclose=()=>{
  if($('dlg').returnValue!=='ok'||!db)return;
  const t=db[$('ff').value], v=[$('fc').value.trim(),$('fd').value.trim()], {folder,i}=edit;
  if(!v[0])return;
  if(folder===t)t.c[i]=v;else{if(folder)folder.c.splice(i,1);t.c.push(v)}
  save();
};
$('addc').onclick=()=>{if(!db.length)return alert('Primero crea una carpeta.');form()};
$('addf').onclick=()=>{const n=prompt('Nombre de la carpeta')?.trim();if(n){db.push({n,c:[]});save()}};
$('ren').onclick=()=>{const n=prompt('Nuevo nombre',db[cur].n)?.trim();if(n){db[cur].n=n;save()}};
$('delf').onclick=()=>{if(confirm('¿Borrar la carpeta y sus comandos?')){db.splice(cur,1);history.back();cur=null;save()}};
$('back').onclick=()=>history.back();
onpopstate=()=>{cur=null;render()};
$('search').oninput=render;
$('lockb').onclick=lockScreen;
let away=0;
document.onvisibilitychange=()=>{if(document.hidden)away=Date.now();else if(db&&Date.now()-away>60000)lockScreen()};
$('exp').onclick=()=>{
  const {bio,...v}=vault, a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(v)],{type:'application/json'}));
  a.download='respaldo-atajos.json';a.click();
};
$('imp1').onclick=$('imp2').onclick=()=>$('file').click();
$('file').onchange=async()=>{
  try{
    const v=JSON.parse(await $('file').files[0].text());
    if(!v.salt||!v.wrap||!v.data)throw 0;
    if(!vault||confirm('Se reemplazarán los datos actuales. ¿Continuar?')){
      vault=v;delete vault.bio;store();lockScreen();$('msg').textContent='Respaldo cargado. Entra con el PIN de ese respaldo.';}
  }catch(e){alert('Ese archivo no es un respaldo válido.')}
  $('file').value='';
};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
lockScreen();
