const VERSION='7.0';let timer,shopCfg={},qrNew='';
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
async function check(){if(!location.protocol.startsWith('http'))return;try{const{v}=await (await fetch('version.json?'+Date.now(),{cache:'no-store'})).json();if(v!=VERSION&&!$('upd')){const b=document.createElement('button');b.id='upd';b.className='p';b.textContent='📢 Hay una actualización: tocar para instalar';b.onclick=async()=>{b.textContent='Actualizando…';try{await Promise.all(['./','index.html','ext.js'].map(f=>fetch(f,{cache:'reload'})))}catch(e){}location.reload()};document.querySelector('main').prepend(b)}}catch(e){}}
check();setInterval(check,60000);document.addEventListener('visibilitychange',check);

let orders={},done={},feed,feedUrl;
const pending=()=>Object.entries(orders).filter(([o])=>!done[o]).sort((a,b)=>b[1].t-a[1].t);
async function loadOrders(){
 const base=url.split('/inv/')[0];
 orders=await (await fetch(base+'/orders/'+await shopId()+'.json')).json()||{};
 done=await (await fetch(url+'/done.json')).json()||{};
 const n=pending().length;TABS.web='🌐 Web'+(n?' ('+n+')':'');nav();if(tab=='web')render();
}
async function watch(){
 if(url==feedUrl)return;feedUrl=url;feed?.close();feed=null;if(!url)return;
 feed=new EventSource(url.split('/inv/')[0]+'/orders/'+await shopId()+'.json');
 const go=()=>loadOrders().catch(()=>say('No se pudieron leer los pedidos web. Revisa las reglas.'));
 feed.addEventListener('put',go);feed.addEventListener('patch',go);
}
TABS.web='🌐 Web';nav();setInterval(watch,3000);
const lines=o=>Object.entries(o.items||{}).map(([id,q])=>({id,q:Math.floor(+q),p:P[id]}));
const base2=render;render=function(){base2();if(tab!='web')return;
 $('view').innerHTML='<h2>Pedidos web</h2>'+(pending().map(([o,x])=>`<div class="c"><div><b>Pedido #${esc(x.code)}</b> <small>${esc(new Date(x.t).toLocaleString('es-BO'))}</small>${lines(x).map(l=>`<br>${l.q} × ${esc(l.p?.nom||l.id)} (stock: ${+l.p?.stock||0})`).join('')}<br><b>Total: ${bs(lines(x).reduce((s,l)=>s+l.q*(+l.p?.pu||0),0))}</b></div><button data-ok="${esc(o)}">✅ Aprobar</button><button data-no="${esc(o)}">❌ Rechazar</button></div>`).join('')||'<p>No hay pedidos pendientes.</p>')};
async function decide(oid,approve){
 if(!es?.got)return say('Sin conexión.');
 const prev=await (await fetch(url+'/done/'+oid+'.json')).json();
 if(prev){await loadOrders();return say('Ese pedido ya fue atendido.')}
 const x=orders[oid],l=lines(x);
 if(approve&&(!l.length||l.some(a=>!a.p||!(a.q>0)||a.q>a.p.stock)))return say('No alcanza el stock o el producto ya no existe.');
 await send('/done/'+oid,'PUT',approve?'ok':'no');
 if(approve){const items=[];let total=0,costo=0;
  for(const a of l){await move(a.id,-a.q);const p=P[a.id];total+=a.q*p.pu;costo+=a.q*(+p.costo||0);items.push({nom:p.nom,tipo:'u',q:a.q,price:+p.pu,base:+p.pu,n:a.q,queda:p.stock})}
  await save('m',newId(),{tipo:'Venta',f:Date.now(),total,costo,det:'Web #'+x.code+': '+items.map(i=>i.q+' '+i.nom).join(', '),items})}
 await loadOrders();say(approve?'Pedido aprobado y stock actualizado.':'Pedido rechazado.');
}
document.addEventListener('click',e=>{const d=e.target.dataset;if(d.ok)run(()=>decide(d.ok,true));else if(d.no)run(()=>decide(d.no,false))});
const put0=put;put=function(a,b){put0(a,b);P=P||{};M=M||{}};
const base3=render;render=function(){base3();if(tab!='aj')return;
 const d=document.createElement('div');d.innerHTML='<h2>Borrar datos</h2><p>Borra todos los productos, el stock y el historial. No se puede deshacer: guarda antes un respaldo en Historial.</p><label>Escribe BORRAR para confirmar<input id="conf" autocomplete="off"></label><p><button id="wipe" style="width:100%;color:var(--r);border-color:var(--r)">🗑️ Borrar todo</button></p>';$('view').append(d)};
async function wipe(){
 if($('conf').value.trim().toUpperCase()!='BORRAR')return say('Escribe BORRAR para confirmar.');
 if(url){if(!es?.got)return say('Sin conexión: no se borró nada.');
  await loadOrders();for(const[o]of pending())await send('/done/'+o,'PUT','no');
  await send('','PATCH',{p:null,m:null})}
 P={};M={};cart=[];cache();if(url)await loadOrders();render();say('Inventario e historial borrados.');
}
document.addEventListener('click',e=>{if(e.target.id=='wipe')run(wipe)});
async function refresh(){
 say('Actualizando…');
 try{
  const{v}=await (await fetch('version.json?'+Date.now(),{cache:'no-store'})).json();
  if(v!=VERSION){
   if(cart.length)return say('Hay una versión nueva: registra o quita la venta en curso y vuelve a tocar Actualizar.');
   await Promise.all(['./','index.html','ext.js'].map(f=>fetch(f,{cache:'reload'})));return location.reload()}
  if(!url)return say('Ya tienes la última versión. Conecta la sincronización para traer el inventario.');
  const x=await fetch(url+'.json',{cache:'no-store'});if(!x.ok)throw 0;const r=await x.json()||{};
  P=r.p||{};M=r.m||{};cart=cart.filter(l=>P[l.id]);cache();await loadOrders();
  if(tab!='com'&&tab!='aj')render();say('Todo actualizado: '+new Date().toLocaleTimeString('es-BO'));
 }catch(e){say('No se pudo actualizar. Revisa tu internet.')}
}
const rb=document.createElement('button');rb.id='ref';rb.textContent='🔄 Actualizar';rb.style.width='100%';document.querySelector('main').prepend(rb);rb.onclick=()=>run(refresh);
navigator.serviceWorker?.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
