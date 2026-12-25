const VERSION='8.0';let timer,shopCfg={},qrNew='';
async function shopId(){const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(url.split('/inv/')[1]));return [...new Uint8Array(h)].slice(0,16).map(x=>x.toString(16).padStart(2,'0')).join('')}
async function publish(){
 if(!url||!es?.got)return;
 try{const[base,k]=url.split('/inv/'),id=await shopId();
  const cfg=await (await fetch(url+'/cfg.json')).json();if(!cfg)return;
  const items={};for(const i in P){const p=P[i];if(p.stock>0)items[i]={n:p.nom,pu:+p.pu,s:+p.stock,f:p.foto||'',g:p.cat||''}}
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

const catList=()=>[...new Set(['Peluches','Autos','Muñecas','Juegos de mesa','Didácticos','Otros',...Object.values(P).map(p=>p.cat).filter(Boolean)])];
const catField=v=>`<label>Categoría<select id="cs"><option value="">Sin categoría</option>${catList().map(c=>`<option ${c==v?'selected':''}>${esc(c)}</option>`).join('')}<option value="+">➕ Nueva categoría…</option></select><input id="cn" placeholder="Nombre de la categoría" hidden></label>`;
const catValue=box=>{const s=box.querySelector('#cs').value;return s=='+'?box.querySelector('#cn').value.trim():s};
document.addEventListener('change',e=>{if(e.target.id=='cs')e.target.nextElementSibling.hidden=e.target.value!='+'});
const fill0=fill;fill=function(id){fill0(id);const s=$('view').querySelector('#cs');if(s&&P[id])s.value=P[id].cat||''};
const buy0=buy;buy=async function(){
 const id=$('f_code').value.trim().replace(/[^\w-]/g,'_'),c=catValue($('view'));await buy0();
 if($('f_code')&&!$('f_code').value&&c&&P[id]){if(url)await send('/p/'+id,'PATCH',{cat:c});P[id]={...P[id],cat:c};cache()}};
const base4=render;render=function(){base4();
 if(tab=='com')$('f_nom').parentElement.insertAdjacentHTML('afterend',`<div>${catField('')}</div>`);
 if(tab!='inv'&&tab!='ago')return;
 const G={};for(const[id,p]of Object.entries(P))if(tab=='ago'?p.stock<=0:p.stock>0)(G[p.cat||'Sin categoría']??=[]).push([id,p]);
 $('view').innerHTML=Object.keys(G).sort().map(n=>`<h2>${esc(n)} (${G[n].length})</h2>`+G[n].sort((a,b)=>a[1].stock-b[1].stock).map(([id,p])=>card(id,p,`<button data-ed="${esc(id)}">✏️ Editar</button><button data-re="${esc(id)}">Comprar</button>`)).join('')).join('')||'<p>No hay productos aquí.</p>';
};
let edId,edStock,box;
const FIELDS={code:'Código de barras',nom:'Nombre',stock:'Stock (unidades)',uc:'Unidades por caja',costo:'Costo por unidad',pu:'Precio por unidad',pd:'Precio por docena',pc:'Precio por caja'};
function openEdit(id){const p=P[id];edId=id;edStock=p.stock;box=document.createElement('div');
 box.style.cssText='position:fixed;inset:0;overflow:auto;background:var(--bg);padding:16px;z-index:5';
 box.innerHTML='<h2>Editar producto</h2>'+Object.entries(FIELDS).map(([k,l])=>`<label>${l}<input id="e_${k}" value="${esc(p[k])}" ${k=='code'||k=='nom'?'':'type="number" min="0" step="any"'}></label>`).join('')+catField(p.cat)+'<label>Cambiar foto<input id="e_foto" type="file" accept="image/*"></label><p id="e_msg" role="alert"></p><p><button class="p" id="e_ok">Guardar cambios</button></p><p><button id="e_no" style="width:100%">Cancelar</button></p>';
 document.body.append(box)}
let edPhoto='';
async function saveEdit(){
 const err=t=>box.querySelector('#e_msg').textContent=t,v=k=>$('e_'+k).value.trim(),old=P[edId];
 if(!old)return err('Este producto ya no existe.');
 if(url&&!es?.got)return err('Sin conexión.');
 const id=v('code').replace(/[^\w-]/g,'_');
 if(!id||!v('nom')||!(+v('pu')>0))return err('Completa código, nombre y precio por unidad.');
 if(id!=edId&&P[id])return err('Ya hay un producto con ese código.');
 const d={code:v('code'),nom:v('nom'),cat:catValue(box),foto:edPhoto||old.foto||''};
 for(const k of['uc','costo','pu','pd','pc'])d[k]=+v(k)||0;
 d.pud=+(d.pd/12).toFixed(2);
 const st=Math.max(0,Math.floor(+v('stock')||0));if(st!=edStock)d.stock=st;
 const nw={...old,...d};
 if(url){if(id==edId)await send('/p/'+id,'PATCH',d);else await send('','PATCH',{['p/'+id]:nw,['p/'+edId]:null})}
 if(id!=edId){delete P[edId];cart=cart.filter(l=>l.id!=edId)}
 P[id]=nw;cache();box.remove();edPhoto='';render();say('Producto actualizado.');
}
document.addEventListener('click',e=>{const t=e.target;if(t.dataset.ed){edPhoto='';openEdit(t.dataset.ed)}else if(t.id=='e_no')box.remove();else if(t.id=='e_ok')run(saveEdit).catch(()=>{})});
document.addEventListener('change',e=>{if(e.target.id!='e_foto'||!e.target.files[0])return;const i=new Image();i.onload=()=>{const c=document.createElement('canvas'),k=Math.min(1,240/Math.max(i.width,i.height));c.width=i.width*k;c.height=i.height*k;c.getContext('2d').drawImage(i,0,0,c.width,c.height);edPhoto=c.toDataURL('image/jpeg',.7)};i.src=URL.createObjectURL(e.target.files[0])});
