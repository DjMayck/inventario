const VERSION='3.0';let timer,shopCfg={},qrNew='';
async function shopId(){const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(url.split('/inv/')[1]));return [...new Uint8Array(h)].slice(0,16).map(x=>x.toString(16).padStart(2,'0')).join('')}
async function publish(){
 if(!url||!es?.got)return;
 try{const[base,k]=url.split('/inv/'),id=await shopId();
  const cfg=await (await fetch(url+'/cfg.json')).json();if(!cfg)return;
  const items={};for(const i in P){const p=P[i];if(p.stock>0)items[i]={n:p.nom,pu:+p.pu,s:+p.stock,f:p.foto||''}}
  await fetch(base+'/owners/'+id+'.json',{method:'PUT',body:JSON.stringify(k)});
  const x=await fetch(base+'/.json',{method:'PATCH',body:JSON.stringify({['proof/'+id]:{k,t:{'.sv':'timestamp'}},['cat/'+id]:{items,wa:cfg.wa,qr:cfg.qr||''}})});
  if(!x.ok)throw 0}catch(e){say('La tienda web no se actualizó. Revisa las reglas.')}
}
window.pubLater=()=>{clearTimeout(timer);timer=setTimeout(publish,1500)};
async function shopUI(){
 const d=document.createElement('div');$('view').append(d);
 if(!url){d.innerHTML='<h2>Tienda web</h2><p>Primero activa la sincronización.</p>';return}
 shopCfg=await (await fetch(url+'/cfg.json')).json()||{};
 const link=new URL('tienda.html',location.href).href+'#'+encodeURIComponent(url.split('/inv/')[0]+'|'+await shopId());
 d.innerHTML=`<h2>Tienda web</h2><label>Tu WhatsApp con código de país<input id="wa" type="tel" placeholder="591…" value="${esc(shopCfg.wa)}"></label><label>Imagen de tu QR de cobro<input id="qr" type="file" accept="image/*"></label><p><button class="p" id="shop">Guardar tienda</button></p>`+(shopCfg.wa&&location.protocol.startsWith('http')?`<label>Enlace para clientes<input readonly value="${esc(link)}"></label>`:'');
}
const base_=render;render=function(){base_();if(tab=='aj')shopUI().catch(()=>say('Sin conexión.'))};
document.addEventListener('change',e=>{if(e.target.id!='qr'||!e.target.files[0])return;const i=new Image();i.onload=()=>{const c=document.createElement('canvas'),k=Math.min(1,700/Math.max(i.width,i.height));c.width=i.width*k;c.height=i.height*k;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(i,0,0,c.width,c.height);qrNew=c.toDataURL('image/jpeg',.9);say('QR listo: toca Guardar tienda.')};i.src=URL.createObjectURL(e.target.files[0])});
document.addEventListener('click',async e=>{if(e.target.id!='shop')return;const wa=$('wa').value.replace(/\D/g,'');if(wa.length<10)return say('Escribe el número con código de país (591…).');
 try{await send('/cfg','PUT',{wa,qr:qrNew||shopCfg.qr||''});await publish();render();say('Tienda guardada.')}catch(x){say('No se pudo guardar.')}});
async function check(){if(!location.protocol.startsWith('http'))return;try{const{v}=await (await fetch('version.json?'+Date.now(),{cache:'no-store'})).json();if(v!=VERSION&&!$('upd')){const b=document.createElement('button');b.id='upd';b.className='p';b.textContent='📢 Hay una actualización: tocar para instalar';b.onclick=()=>location.reload();document.querySelector('main').prepend(b)}}catch(e){}}
check();setInterval(check,60000);document.addEventListener('visibilitychange',check);
