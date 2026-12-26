if(window.top!==window.self){document.documentElement.textContent='';throw Error('marco no permitido')}
const $=i=>document.getElementById(i), KEY='atajos_vault', FAIL='atajos_fail', te=new TextEncoder();
const b64=a=>{let s='';new Uint8Array(a).forEach(x=>s+=String.fromCharCode(x));return btoa(s)};
const un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
let vault=JSON.parse(localStorage.getItem(KEY)||'null'), dek=null, raw=null, db=null, cur=null, edit=null, tried=false;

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
  $('lock').hidden=true;$('menu').hidden=false;localStorage.removeItem(FAIL);idleReset();$('app').hidden=false;$('pin').value=$('pin2').value='';cur=null;render();
}
function lockScreen(){
  dek=raw=db=null;['dlg','sheet','pins'].forEach(d=>$(d).close());tried=false;$('menu').hidden=true;$('old').value=$('n1').value=$('n2').value='';$('fc').value=$('fd').value='';$('list').textContent=$('folders').textContent=$('search').value='';
  $('app').hidden=true;$('lock').hidden=false;
  $('msg').textContent=vault?'Desbloquea tus comandos.':'Crea tu PIN. Si lo olvidas, no hay forma de recuperar los datos.';
  $('pin2').hidden=!!vault;$('finger').hidden=!vault?.bio;$('imp1').hidden=!!vault;$('pin').placeholder=vault?'PIN o clave':'PIN nuevo (mínimo 8)';
}
$('enter').onclick=async()=>{
  const p=$('pin').value;
  const min=vault?6:8;
  if(p.length<min)return $('msg').textContent='Usa al menos '+min+' caracteres.';
  const fail=JSON.parse(localStorage.getItem(FAIL)||'{"n":0,"until":0}'), wait=Math.ceil((fail.until-Date.now())/1000);
  if(wait>0)return $('msg').textContent='Demasiados intentos. Espera '+wait+' segundos.';
  $('enter').disabled=true;
  try{
    if(!vault){
      if(p!==$('pin2').value){$('msg').textContent='Los PIN no coinciden.';return}
      const salt=rnd(16), key=rnd(32);
      vault={salt:b64(salt),wrap:await enc(await pinKey(p,salt),key)};
      await open(key);
    }else await open(await dec(await pinKey(p,un(vault.salt)),vault.wrap));
  }catch(e){
    fail.n++;if(fail.n>=5)fail.until=Date.now()+Math.min(30000*2**(fail.n-5),3600000);
    localStorage.setItem(FAIL,JSON.stringify(fail));$('msg').textContent='PIN incorrecto.';}
  finally{$('enter').disabled=false}
};
$('pin').onkeydown=e=>{if(e.key==='Enter'&&vault)$('enter').click()};

let activateBio;
/* Huella: WebAuthn con extensión PRF, la huella libera la clave de cifrado */
async function prf(id,salt){
  const a=await navigator.credentials.get({publicKey:{challenge:rnd(32),userVerification:'required',
    allowCredentials:[{type:'public-key',id}],extensions:{prf:{eval:{first:salt}}}}});
  const r=a.getClientExtensionResults().prf?.results?.first;
  if(!r)throw Error('sin PRF');
  return aes(r);
}
activateBio=async()=>{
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
    const d=el('div','','card'), pen=el('button','','pen');
    pen.setAttribute('aria-label','Opciones de '+c[0]);pen.append(pencil());
    pen.onclick=()=>sheet([['Copiar',()=>navigator.clipboard.writeText(c[0])],['Editar',()=>form(x,i)],
      ['Borrar',()=>{if(confirm('¿Borrar '+c[0]+'?')){x.c.splice(i,1);save()}}]],c[0]);
    d.append(pen,el('code',c[0]),el('div',c[1]));L.append(d)}));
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
function pencil(){
  const ns='http://www.w3.org/2000/svg', v=document.createElementNS(ns,'svg'), p=document.createElementNS(ns,'path');
  v.setAttribute('viewBox','0 0 24 24');v.setAttribute('width','22');v.setAttribute('height','22');
  p.setAttribute('d','M3 17.2V21h3.8L17.8 9.9 14.1 6.1zM20.7 7a1 1 0 000-1.4l-2.3-2.3a1 1 0 00-1.4 0l-1.8 1.8 3.7 3.7z');
  p.setAttribute('fill','currentColor');v.append(p);return v;
}
function sheet(items,title){
  const S=$('sheet');S.textContent='';if(title)S.append(el('code',title));
  items.concat([['Cerrar',()=>{}]]).forEach(([t,fn])=>{const b=el('button',t);b.onclick=()=>{S.close();fn()};S.append(b)});
  S.showModal();
}
function newFolder(){const n=prompt('Nombre de la carpeta')?.trim();if(n){db.push({n,c:[]});save()}}
$('menu').onclick=()=>{
  const m=[['Nuevo comando',()=>db.length?form():newFolder()],['Nueva carpeta',newFolder]];
  if(db[cur])m.push(['Renombrar carpeta',()=>{const n=prompt('Nuevo nombre',db[cur].n)?.trim();if(n){db[cur].n=n;save()}}],
    ['Borrar carpeta',()=>{if(confirm('¿Borrar la carpeta y sus comandos?')){db.splice(cur,1);cur=null;history.back();save()}}]);
  m.push([vault.bio?'Volver a activar huella':'Activar huella',activateBio],['Guardar respaldo',backup],
    ['Restaurar respaldo',()=>$('file').click()],['Cambiar PIN',()=>{$('perr').textContent='';$('pins').showModal()}],['Bloquear',lockScreen]);
  sheet(m);
};
$('chg').onclick=async()=>{
  const o=$('old').value, n=$('n1').value, E=$('perr');
  if(n.length<8||n!==$('n2').value)return E.textContent='El PIN nuevo debe tener 8 o más caracteres y coincidir.';
  try{await dec(await pinKey(o,un(vault.salt)),vault.wrap)}catch(e){return E.textContent='El PIN actual no es correcto.'}
  const salt=rnd(16);vault.wrap=await enc(await pinKey(n,salt),raw);vault.salt=b64(salt);store();
  $('old').value=$('n1').value=$('n2').value='';$('pins').close();alert('PIN cambiado. Guarda un respaldo nuevo.');
};
$('back').onclick=()=>history.back();
onpopstate=()=>{cur=null;render()};
$('search').oninput=render;
let away=0, idle;
function idleReset(){clearTimeout(idle);if(db)idle=setTimeout(lockScreen,120000)}
['pointerdown','keydown','scroll'].forEach(t=>addEventListener(t,idleReset,{passive:true}));
document.onvisibilitychange=()=>{if(document.hidden)away=Date.now();else if(db&&Date.now()-away>30000)lockScreen()};
function backup(){
  const {bio,...v}=vault, a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(v)],{type:'application/json'}));
  a.download='respaldo-atajos.json';a.click();
}
$('pin').onclick=()=>{if(vault?.bio&&!tried){tried=true;$('pin').blur();$('finger').click()}};
$('imp1').onclick=()=>$('file').click();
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
