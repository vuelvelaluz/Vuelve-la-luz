(()=>{
'use strict'
const api="https://vuelve-la-luz-beta.vercel.app/api/entre-dos-anos",v='2026-12-27.1',root='https://vuelvelaluz.com/entre-dos-anos/';
const opciones={cuaderno:['Tu tirada de 2027 · Los 12 umbrales','3 €','Tres cartas del oráculo, tu palabra para el año y un primer gesto. Lectura digital automática. Incluye el cuaderno en la app, el PDF de 53 páginas y el audio.'],mapa:['El mapa de tu año 2027','22,22 €','Tirada digital anual y doce mensuales con Tarot de Marsella y oráculo. Incluye la app, el PDF y el audio de Los 12 umbrales.'],ampliar:['Completa tu mapa 2027','19,22 €','Al precio de 22,22 € le descontamos los 3 € de tu cuaderno. Incluye una lectura digital anual y doce mensuales.']};
// Los navegadores integrados pueden impedir incluso leer la propiedad de almacenamiento.
function almacen(tipo){try{return window[tipo]}catch{return null}}
const memoria=new Map()
const sessionStorage=almacen('sessionStorage')||{getItem:k=>memoria.get(k),setItem:(k,v)=>memoria.set(k,v),removeItem:k=>memoria.delete(k)}
const localStorage=almacen('localStorage')
const tienda=el('tienda'),diario=el('diario'),interior=el('interior'),venta=el('venta');
let datos,lectura={},prueba=false,guardar=false,uid='',musica='',momento='',llave='',despliegue=null
const ver=(id)=>/^cs_live_[a-zA-Z0-9_]{12,210}$/.test(id||'')
const get=(k,s=localStorage)=>{try{return s.getItem('eda.'+k)||''}catch{return ''}}
const put=(k,x,s=localStorage)=>{try{x?s.setItem('eda.'+k,x):s.removeItem('eda.'+k);return true}catch{return false}}
const texto=(t,n='p',cl='',box=interior)=>{let a=document.createElement(n);a.className=cl;a.textContent=t;box.append(a);return a}
const btn=(t,fn,c='cta',box=interior)=>{let b=texto(t,'button',c,box);b.type='button';b.onclick=fn;return b}
const link=(t,u,box=interior)=>{let b=texto(t,'a','link',box);b.href=u;b.target='_blank';b.rel='noopener noreferrer';return b}
function imagen(n,cl='mini',box=interior){let b=texto('','img',cl,box);b.src=ruta(n-1);b.alt=mazo[n-1][0];return b}
function entrada(box,s,t){const f=texto('','input','',box);f.type=t;f.required=true;f.placeholder=s;f.setAttribute('aria-label',s);return f}
function vista(t,tag='Entre dos años',box=interior){
 const modal=box.closest('dialog');if(!modal.open)modal.showModal()
 detener();box.replaceChildren();texto(tag,'small','',box)
 let h=texto(t,'h2','',box);h.id=box===venta?'titVenta':'titDiario';h.tabIndex=-1;h.focus({preventScroll:true});modal.scrollTop=0
}
function detener(){interior.querySelector('audio')?.pause();if(musica){URL.revokeObjectURL(musica);musica=''}}
diario.onclose=()=>{detener();interior.querySelector('[data-preparando]')?.remove()}
async function peticion(body){
 let res=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',credentials:'omit',body:JSON.stringify(body),signal:AbortSignal.timeout(25000)})
 if(!res.ok)throw Error(res.status===403?'No hemos podido validar tu acceso. Comprueba la clave o escríbenos antes de pagar de nuevo.':res.status===409?'Stripe aún está confirmando el pago. Espera un momento y vuelve a comprobarlo, sin hacer otro pago.':'No se ha podido conectar con la tienda. Si ya pagaste, conserva la clave y vuelve a comprobarlo antes de repetir.')
 const mime={pdf:'application/pdf',audio:'audio/mpeg'}[body.accion]
 if(!mime)return res.json()
 if(!res.headers.get('content-type')?.startsWith(mime))throw Error('Archivo pendiente')
 const blob=await res.blob()
 if(!blob.size)throw Error('Archivo vacío')
 return blob
}
const ayuda=(box=venta)=>link('Escribir a Alex','mailto:hola@vuelvelaluz.com?subject=Entre%20dos%20a%C3%B1os%20%C2%B7%20Ayuda',box)
function copia(t,n,type='text/plain'){descarga(new Blob([t],{type:type+';charset=utf-8'}),n)}
function claveNueva(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')}
function recibo(id,clave,ref){
 return 'VUELVE LA LUZ · ENTRE DOS AÑOS\nAcceso personal. Guárdalo en privado.\n\n'+root+'#abrir='+id+'\n\nReferencia '+ref+(clave?'\nClave privada de recuperación '+clave:'')+'\nEl acceso requiere que Stripe confirme el pago.\nCondiciones y desistimiento '+root+'condiciones.html\nAyuda · hola@vuelvelaluz.com'
}
function pagar(plan,desde=false,directo=false){
 const previo=get('compra',sessionStorage)||get('compra')
 if(!desde&&previo&&plan!=='ampliar')return abrir(previo,plan==='mapa')
 if(get('pendiente',sessionStorage))return abrir(get('pendiente',sessionStorage))
 let [titulo,precio,res]=opciones[plan]
 vista(titulo,'Pago único · '+precio,venta);texto(res,'p','',venta)
 if(plan==='mapa')btn('Ya pagué 3 € · Aplicar mi descuento',entrar,'link',venta)
 let form=texto('','form','',venta)
 texto('Pago único con impuestos. Recibirás el enlace privado por email y podrás entrar en cuanto se confirme el pago. Tienes 14 días para cambiar de opinión.','p','priv',form)
 link('Condiciones de compra y privacidad','condiciones.html',form)
 let error=texto('','div','fallo',form);error.setAttribute('role','status')
 let b=texto('Pagar '+precio+' en Stripe','button','cta',form);b.type='submit'
 const clave=claveNueva()
 form.onsubmit=async ev=>{
  ev.preventDefault();if(b.disabled)return;b.disabled=true;error.textContent='Abriendo Stripe…'
  try{
   if(plan==='cuaderno')contarPaso('oferta')
   const r=await peticion({accion:'pagar',plan,anterior:plan==='ampliar'?datos?.id:undefined,condiciones:v,clave})
   if(r.reabrir)return abrir(r.reabrir)
   if(!ver(r.id)||!r.url?.startsWith('https://checkout.stripe.com/'))throw Error()
   put('pendiente',r.id,sessionStorage);put('llave.'+r.id,clave,sessionStorage)
   if(!tienda.open||!b.isConnected){b.disabled=false;error.textContent='Tu pago está pendiente.';return}
   if(plan==='cuaderno')contarPaso('stripe')
   if(directo===true)location.replace(r.url);else location.assign(r.url)
  }catch(e){b.disabled=false;error.textContent=e.message.includes('tienda')?e.message:'No pudimos abrir Stripe. Vuelve a intentarlo o escríbenos.'}
 }
 ayuda(form)
 if(directo)form.requestSubmit()
}
function entrar(){
 let previo=get('pendiente',sessionStorage)||get('compra',sessionStorage)||get('compra')
 if(previo)return abrir(previo)
 acceso()
}
function acceso(){
 vista('Abre tu compra','Tu acceso personal',venta)
 texto('En tu correo de compra, pulsa el botón de acceso o pega aquí tu enlace privado. También puedes copiarlo desde «Mi acceso» en otro dispositivo.','p','',venta)
 let f=texto('','form','',venta);let inp=entrada(f,'Clave o enlace privado','text');inp.autocomplete='off'
 texto('Abrir mi compra','button','cta',f).type='submit'
 f.onsubmit=ev=>{ev.preventDefault();let token=inp.value.trim().split('#abrir=').pop();abrir(token)}
 texto('Si no encuentras tu clave, escríbenos desde el correo que usaste al pagar. No envíes datos de tarjeta.','p','priv',venta);ayuda()
 btn('Probar el primer umbral',()=>{tienda.close();demo()},'link',venta)
}
let peticionActual=0
async function abrir(id,verMapa=false){
 const pedido=++peticionActual;
 vista('Un momento…','Comprobando tu compra',venta)
 try{
  const c=await peticion({accion:'abrir',...(ver(id)?{id}:{clave:id.toLowerCase()})})
  if(!tienda.open||pedido!==peticionActual)return
  if(c.expired){
   put('pendiente','',sessionStorage);vista('Este intento ha caducado','Sin acceso activo',venta)
   texto('Si no hubo cargo, puedes iniciar un pago nuevo. Si el banco indica un cargo, escríbenos primero.','p','',venta)
   if(c.plan!=='ampliar')btn('Volver a la compra',()=>pagar(c.plan,true),'cta',venta);else btn('Abrir mi cuaderno',entrar,'cta',venta)
   ayuda();return
  }
  if(c.pending){
   vista('Tu compra está pendiente','Vuelve a tu pago',venta);texto('Todavía no tenemos confirmación. Si ya lo autorizaste en el banco, comprueba el estado antes de volver a Stripe.','p','',venta)
   btn('Comprobar de nuevo',()=>abrir(c.id),'link',venta)
   if(c.url.startsWith('https://checkout.stripe.com/'))btn('Retomar el mismo pago',()=>location.assign(c.url),'cta',venta)
   btn('Dejar la compra para otro momento',()=>{put('pendiente','',sessionStorage);tienda.close()},'link',venta);return
  }
  if(!c.libro?.puertas||!ver(c.id))throw Error()
  const primera=get('compra',sessionStorage)!==c.id
  put('pendiente','',sessionStorage);put('compra',c.id,sessionStorage)
  llave=ver(id)?(get('llave.'+c.id,sessionStorage)||get('llave.'+c.id)):id
  if(llave)put('llave.'+c.id,llave,sessionStorage)
  if(get('compra')&&c.plan==='ampliar'&&uid==='diario.2027.'+c.cuaderno){put('compra',c.id);if(llave)put('llave.'+c.id,llave)}
  const espacio='diario.2027.'+(c.cuaderno||c.ref),otra=uid!==espacio
  datos=c;uid=espacio;prueba=false
  if(otra){guardar=!!get(uid);lectura={};if(guardar)try{lectura=JSON.parse(get(uid))}catch{}}
  tienda.close()
  if(datos.mapa&&(primera||verMapa))mapa(0,false,primera)
  else if(datos.plan==='cuaderno'&&datos.tirada)miTirada(primera)
  else inicio(primera)
 }catch(e){
  if(!tienda.open||pedido!==peticionActual)return
  vista('Vamos a recuperarlo','Mi cuaderno',venta)
  texto(e.message?.length>55&&!e.message.includes('fetch')?e.message:'No pudimos comprobar tu compra. Si has pagado, no repitas el pago.','p','fallo',venta)
  btn('Comprobar de nuevo',()=>abrir(id,verMapa),'cta',venta);btn('Usar otro enlace de compra',acceso,'link',venta);ayuda()
 }
}
function recordar(){
 let l=texto('','label','check'),ck=texto('','input','',l);ck.type='checkbox';ck.checked=get('compra')===datos.id;l.append('Recordar mi acceso en este dispositivo privado')
 ck.onchange=()=>{if(!put('compra',ck.checked?datos.id:'')){ck.checked=false;alert('Este navegador no permite guardar el acceso. Descarga tu clave.')}if(llave)put('llave.'+datos.id,ck.checked?llave:'')}
}
function accesos(nuevo=false){
 vista(nuevo?'Gracias por estar aquí.':'Mi acceso','Compra confirmada · '+opciones[datos.plan][1])
 texto(opciones[datos.plan][0]+' · '+datos.ref+' · '+new Date(datos.date*1000).toLocaleDateString('es-ES'),'p','cab')
 texto('Guarda tu enlace privado antes de salir. Podrás volver desde cualquier dispositivo aunque borres los datos del navegador. Te enviamos la confirmación y tu acceso por email. Tus notas se quedan en este dispositivo.')
 if(llave)texto(llave,'p','llave')
 let b=btn('Copiar enlace privado',async()=>{try{await navigator.clipboard.writeText(root+'#abrir='+datos.id);b.textContent='Enlace copiado'}catch{texto(root+'#abrir='+datos.id,'p','llave')}},'link')
 btn('Guardar mi acceso y comprobante',()=>copia(opciones[datos.plan].join('\n')+'\n'+new Date(datos.date*1000).toLocaleDateString('es-ES')+'\nPago único confirmado. Impuestos incluidos. Desistimiento en 14 días desde la compra. Alejandra Salama Monsalve · Paseo del General Martínez Campos 15, 28010 Madrid. hola@vuelvelaluz.com\n'+recibo(datos.id,llave,datos.ref),'Mi-acceso-privado.txt'))
 recordar();link('Condiciones y desistimiento','condiciones.html')
 texto('','br');if(datos.tirada)btn('Volver a mi tirada',()=>miTirada());btn('Entrar en mi cuaderno',inicio)
 instalar();if(!nuevo){texto('','br');btn('Cerrar mi acceso en este dispositivo',()=>{if(!confirm('¿Tienes tu enlace guardado? Las notas seguirán en este dispositivo.'))return;for(let s of [localStorage,sessionStorage]){if(get('compra',s)===datos.id)put('compra','',s);put('llave.'+datos.id,'',s)}diario.close();datos=null;uid='';llave='';lectura={};interior.replaceChildren()},'link')}
}
function persistir(){if(guardar&&!prueba&&!put(uid,JSON.stringify(lectura))){guardar=false;alert('El navegador no ha guardado tus notas. Haz una copia antes de salir.')}}
function personal(){
 if(prueba){texto('Puedes probar la escritura. En esta muestra las respuestas se borran al salir.','p','priv');return}
 let l=texto('','label','check'),ck=texto('','input','',l);ck.type='checkbox';ck.checked=guardar
 l.append('Guardar mi diario en este dispositivo')
 ck.onchange=()=>{
  if(ck.checked){guardar=true;persistir();ck.checked=guardar}
  else if(confirm('¿Quitar la copia local? Tus notas seguirán visibles hasta que salgas.')){guardar=false;put(uid,'')}
  else ck.checked=true
 }
 texto('Si compartes el dispositivo, deja la casilla vacía. Las notas no se sincronizan. Haz una copia antes de cambiar de móvil o borrar datos.','p','priv')
}
function escribirAqui(k,t){
 const l=texto(t,'label');let a=texto('','textarea');l.htmlFor=a.id='ed-'+k;a.maxLength=3500;a.autocomplete='off';a.value=lectura[k]||'';a.oninput=()=>{lectura[k]=a.value;persistir()}
}
function diarioTxt(){
 let notas=['ENTRE DOS AÑOS · MI DIARIO', 'Copia privada de mis respuestas']
 datos.libro.puertas.forEach((s,i)=>{
 let frases=[...s.preguntas.map((q,j)=>[q,lectura['p'+i+'-'+j]]),['Mi gesto',lectura['g'+i]],[s.noche,lectura['n'+i]],['Quiero recordar',lectura['r'+i]]].filter(x=>x[1])
 if(frases.length)notas.push(s.titulo,...frases.map(x=>x.join('\n')))
 })
 if(lectura.carta)notas.push('Mi carta del 31 de enero',lectura.carta)
 datos.mapa?.forEach((m,i)=>{if(lectura['m'+i])notas.push(m.mes,lectura['m'+i])})
 copia(notas.join('\n\n'),'Mi-diario-privado.txt')
}
function guardarNotas(){
 let data={version:1,notas:lectura}
 copia(JSON.stringify(data,null,2),'Entre-dos-anos-diario-privado.json','application/json')
}
function ajustes(){
 vista('Mi diario','Solo para ti');personal();btn('Leer mi diario en un archivo de texto',diarioTxt,'link');texto('Para cambiar de móvil, descarga la copia y elige ese mismo archivo en el nuevo dispositivo.','p','priv');btn('Descargar copia de mis notas',guardarNotas)
 let l=texto('Recuperar copia de otro móvil','label');let input=texto('','input');input.type='file';input.id=l.htmlFor='copia';input.accept='.json'
 input.onchange=async()=>{try{
  let f=input.files[0];if(!f||f.size>3000000)throw Error()
  const x=JSON.parse(await f.text());if(x.version!==1||!x.notas||Array.isArray(x.notas)||typeof x.notas!=='object'||!Object.entries(x.notas).every(([k,v])=>/^[a-z0-9.-]{1,34}$/.test(k)&&typeof v==='string'&&v.length<=3500))throw Error()
  if(confirm('¿Cargar esta copia en lugar de las notas actuales?')){lectura=x.notas;persistir();inicio()}
 }catch{texto('La copia no se pudo abrir. Elige el archivo .json de tu diario.','p','fallo')}}
 texto('','br');btn('Borrar todas mis notas',()=>{if(confirm('¿Borrar definitivamente el diario de este dispositivo?')){lectura={};guardar=false;put(uid,'');inicio()}},'link');texto('','br');btn('Volver a mi cuaderno',inicio)
}
function miTirada(bienvenida=false){
 if(!datos?.tirada?.cartas?.length)return inicio()
 const t=datos.tirada
 prueba=false
 vista('Tu tirada de 2027','Vuelve la Luz · Tres cartas')
 if(bienvenida)texto(document.body.hasAttribute('data-ensayo')?'Vista privada · Una lectura de ejemplo. No se ha cobrado ni enviado nada.':'Gracias por hacerme un huequito en tu año. Guarda el enlace que te llegará por email para volver a estas tres cartas.','p','saludo')
 const trio=texto('','div','trioLectura')
 for(const [i,c] of t.cartas.entries()){
  let b=btn('',()=>{const p=interior.querySelector('[data-num="'+i+'"]');p.focus({preventScroll:true});p.scrollIntoView({block:'start'})},'miraCarta',trio)
  imagen(c.n,'',b);texto(['Suelto','Abro','Empiezo'][i],'span','',b)
 }
 texto('Tu palabra · '+t.palabra,'h3','palabraAnual')
 texto(t.frase,'p','cita')
 for(const [i,c] of t.cartas.entries()){
  const parte=texto('','div','parteTirada')
  parte.tabIndex=-1;parte.dataset.num=i
  texto((i+1)+' · '+c.titulo,'small','',parte)
  imagen(c.n,'mini',parte)
  const carta=mazo[c.n-1]
  texto(carta[0],'h3','',parte)
  texto(c.lectura,'p','',parte)
 }
 btn('Guardar mi lectura',()=>copia(['VUELVE LA LUZ · TU TIRADA DE 2027',t.palabra,t.frase,...t.cartas.map(c=>[c.titulo,mazo[c.n-1][0],c.lectura].join('\n'))].join('\n\n'),'Mi-tirada-2027.txt'))
 btn('Abrir mi cuaderno de regalo',()=>inicio(),'link')
 btn('Mi acceso y comprobante',()=>accesos(),'link')
 if(datos.mapa)btn('Mi mapa de 2027',()=>mapa(0))
 else{
  const caja=texto('','div','saludo')
  texto('¿Y si sacas cartas para cada mes?','h3','',caja)
  texto('En el mapa se encuentran el Tarot de Marsella de Grimaud y el oráculo. Una lectura anual y doce mensuales. Ya has pagado 3 € de los 22,22 €.','p','',caja)
  btn('Completar mi mapa · 19,22 €',()=>{diario.close();pagar('ampliar',true)},'cta',caja)
 }
}
function inicio(bienvenida=false){
 prueba=false;vista('Los 12 umbrales','Entre dos años · Mi cuaderno')
 if(bienvenida===true)texto('Gracias por estar aquí. Tu compra está confirmada. Te llegará un correo con tu enlace para volver.','p','saludo')
 texto('Puedes dedicarle una mañana a cada puerta. Cuando llegue la noche, vuelve a la pregunta que te dejé. Si hoy necesitas quedarte en una, aquí te espero.')
 if(actual!==undefined&&!lectura.ultimo){
  const i=proximo(actual),recomendado=datos.libro.puertas[i]
  if(recomendado){
   const b=btn('Con «'+mazo[actual][0]+'» · Abrir el umbral '+(i+1)+' · '+recomendado.titulo,()=>puerta(i),'amanecer')
   const img=imagen(recomendado.n,'',b);img.alt=''
  }
 }
 if(Number.isInteger(Number(lectura.ultimo))&&Number(lectura.ultimo)>=1&&Number(lectura.ultimo)<=12)btn('Seguir en el umbral '+lectura.ultimo,()=>puerta(+lectura.ultimo-1))
 else if(actual===undefined)btn('Abrir el primer umbral',()=>puerta(0))
 if(datos.tirada)btn('Ver mi tirada de 2027',()=>miTirada())
 if(datos.mapa)btn('Mi mapa de 2027',()=>mapa(0))
 const accesosRapidos=texto('','div','atajos')
 btn('Escuchar la despedida',()=>archivo('audio'),'link',accesosRapidos)
 btn('Descargar el PDF de 53 páginas',()=>archivo('pdf'),'link',accesosRapidos)
 btn('Mi acceso y comprobante',()=>accesos(),'link',accesosRapidos)
 if(!datos.mapa)btn('Completar mi mapa · 19,22 €',()=>{diario.close();pagar('ampliar',true)},'link')
 const menu=texto('','div','menu')
 datos.libro.puertas.forEach((p,i)=>{
  let b=btn('',()=>puerta(i),'op',menu);imagen(p.n,'',b);let x=texto('','b','',b);texto('Umbral '+(i+1),'span','',x);texto('','br','',x);x.append(p.titulo);if(lectura['n'+i])texto('Escrito','em','',b)
 })
 btn('Una carta para mí · 31 de enero',despedida)

 texto('','br');btn('Mis notas y copia de seguridad',ajustes,'link')

 instalar()

}
function puerta(i){const p=datos.libro.puertas[i];if(!p)return inicio()
 vista(p.titulo,(prueba?'Muestra gratuita':'Mi cuaderno')+' · Umbral '+(i+1))
 if(!prueba){lectura.ultimo=String(i+1);persistir();const r=texto('','div','rama');btn('Volver al índice',inicio,'link',r);btn('Ir a la noche',()=>{const t=el('ed-n'+i);t.scrollIntoView({block:'center'});t.focus({preventScroll:true})},'link',r)}
 imagen(p.n);p.historia.forEach(s=>texto(s))
 texto(mazo[p.n-1][0],'h3');texto(p.carta,'p','cita');texto('Pruébalo ahora','h3');texto(p.practica)
 personal();p.preguntas.forEach((q,j)=>escribirAqui('p'+i+'-'+j,q))
 texto('Un gesto para hoy','h3');texto(p.gesto);escribirAqui('g'+i,'Hoy voy a…')
 texto('Antes de dormir','h3');escribirAqui('n'+i,p.noche)
 if(prueba){
  btn('Guardar mis respuestas en un archivo',()=>guardarMuestra(p),'link')
  texto('Si has escrito, guarda tu copia antes de salir o ir al pago.','p','priv')
  siguientePuerta(interior,null,true)
  btn('Volver a mi ritual',()=>diario.close(),'link')
  return
 }
 btn('Guardar una frase de este día para mi mapa de recuerdos',()=>{let x=lectura['p'+i+'-0']||lectura['n'+i]||'';if(!el('ed-r'+i)){escribirAqui('r'+i,'Quiero recordar…');el('ed-r'+i).value=lectura['r'+i]||x;lectura['r'+i]=el('ed-r'+i).value;persistir()}el('ed-r'+i).focus()},'link')
 let row=texto('','div','rama');btn('Índice',inicio,'link',row);btn(i===11?'Mi despedida':'Abrir el siguiente',()=>i===11?despedida():puerta(i+1),'cta',row)
}
function despedida(){
 vista('Una carta para mí','31 de enero · Vuelve a leerte')
 personal();texto('¿Qué le contarías hoy a quien abrió el primer umbral? Escribe una escena de enero que te gustaría recordar.');escribirAqui('carta','Querido yo de aquel día…')
 texto('Mis doce recuerdos','h3');datos.libro.puertas.forEach((s,i)=>escribirAqui('r'+i,s.titulo))
 texto('Antes de que te vayas','h3');btn('Escuchar la despedida de Alex',()=>archivo('audio'))
 datos.libro.despedida.forEach(p=>texto(p));btn('Volver al índice',inicio,'link')
}
async function archivo(accion){
 const destino=interior.querySelector('.atajos')||interior
 if(destino.querySelector('[data-preparando]'))return
 const lugar=texto('Preparando…','p','priv',destino);lugar.dataset.preparando=accion;lugar.setAttribute('role','status')
 try{let blob=await peticion({accion,id:datos.id});if(!lugar.isConnected||!diario.open)return;lugar.remove()
 if(accion==='audio'){
  detener();el('escucharAlex')?.remove()
  const audioBox=texto('','div','reproductor');audioBox.id='escucharAlex'
  if(interior.querySelector('.atajos'))interior.querySelector('.atajos').after(audioBox)
  texto('Antes de que te vayas · La carta completa','p','cab',audioBox)
  musica=URL.createObjectURL(blob);let audio=texto('','audio','',audioBox);audio.src=musica;audio.controls=true;audio.setAttribute('aria-label','Despedida en la voz de Alex')
  btn('Guardar el audio',()=>descarga(blob,'Antes-de-que-te-vayas.mp3'),'link',audioBox);audioBox.scrollIntoView({block:'center'});audio.play().catch(()=>{})
 }
 else descarga(blob,'Los-12-umbrales.pdf')
 }catch{delete lugar.dataset.preparando;lugar.textContent='No se ha descargado. Comprueba la conexión e inténtalo de nuevo.';lugar.scrollIntoView()}
}
function mapa(i,ej=false,nuevo=false){
 let m=ej?muestra.mapa[0]:datos.mapa[i];vista(m.mes,ej?'Ejemplo · Tu tirada será distinta':'Mapa 2027 · '+(i+1)+' de 13')
 if(nuevo)texto('Tu compra está confirmada. Te llegará un correo con tu enlace para volver.','p','saludo')
 if(!ej){btn('Mi cuaderno',inicio,'link');if(datos.tirada)btn('Mi tirada de tres cartas',()=>miTirada(),'link')}
 const tarot=texto('','div','parMapa')
 texto('Tarot de Marsella · Grimaud','small','',tarot);texto(m.arcano,'h3','',tarot);texto(m.lectura,'p','',tarot)
 const oraculo=texto('','div','parMapa oraculoMapa')
 texto('Oráculo Vuelve la Luz','small','',oraculo);imagen(m.n,'mini',oraculo);texto(m.nombre,'h3','',oraculo)
 texto(m.frase,'p','',oraculo);texto(m.pregunta,'p','',oraculo)
 texto('Un gesto para probar','h3');texto(m.consejo);texto(m.cierre,'p','cita')
 if(ej){texto('Cada mapa se crea digitalmente una vez y conserva sus trece lecturas. El tarot se interpreta por escrito. Las ilustraciones pertenecen al oráculo.','p','priv');if(!datos?.mapa)btn('Quiero el mapa y el cuaderno · 22,22 €',()=>{diario.close();pagar('mapa')})
 btn('Volver',()=>diario.close(),'link');return}
 personal();escribirAqui('m'+i,'Al juntar las dos cartas, ¿qué ves?')
 if(i<12)btn('Seguir con '+datos.mapa[i+1].mes.toLowerCase(),()=>mapa(i+1),'cta')
 texto('Mis trece lecturas','h3')
 const menu=texto('','div','menu');datos.mapa.forEach((f,j)=>btn(f.mes+' · '+f.arcano,()=>mapa(j),'',menu))
 btn('Guardar todas las lecturas en texto',()=>copia('VUELVE LA LUZ · 2027\n\n'+datos.mapa.map(x=>[x.mes,x.arcano,x.lectura,x.nombre,x.frase,x.pregunta,x.consejo,x.cierre].join('\n')).join('\n\n'),'Mis-13-lecturas-2027.txt'))
 btn('Mi cuaderno',inicio,'link')
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();despliegue=e})
function instalar(){
 let d=texto('','details','discreto');texto('Llévame a tu pantalla de inicio','summary','',d)
 texto('Guarda tu enlace de acceso. En iPhone, abre esta página en Safari, pulsa Compartir y elige «Añadir a pantalla de inicio». En Android, abre el menú de Chrome y pulsa «Instalar aplicación» o «Añadir a pantalla de inicio».','p','',d)
 texto('La primera vez que abras la app, pega tu enlace o tu clave. Necesitas conexión para comprobar el pago. Si has escrito en el navegador, guarda una copia de tus notas para llevarlas a la app.','p','',d)
 if(despliegue)btn('Instalar',()=>despliegue.prompt(),'cta',d)
}
// Cada dibujo sugiere un capítulo del libro. Los textos del diario se quedan fuera del pago.
const camino=[
 1,10,1,7,9,5,3,9,2,11,11,3,3,9,1,6,5,4,12,4,3,11,
 11,6,7,6,6,7,2,8,2,9,9,2,8,5,6,1,12,10,10,4,10,12
]
const invitaciones=[
 [1,'Atreverme a empezar','Busca en el móvil una foto que hiciste sin saber muy bien para qué. ¿Qué viste tú ahí que hizo que te pararas?','En un prado de Asturias me pasó algo así. Había dejado mi libreta en casa. Menos mal que tenía el móvil…'],
 [9,'La historia que llevo conmigo','Elige un objeto de casa que te recuerde a alguien. Si ahora me lo enseñaras, ¿qué sería lo primero que me contarías de esa persona?','Yo te enseñaría una baraja. Y para explicarte por qué, tendría que llevarte conmigo a Ibiza, a las cinco de la mañana, a cantar mantras.'],
 [13,'El cansancio de demostrar','Cuando termines mañana eso que tanto te ha costado, antes de ponerte con lo siguiente, párate y di «¡Mira lo que he hecho!». ¿Qué tal te suena?','En este umbral te llevo a la cocina de un barco. ¡Si supieras lo que me cansé de demostrar lo que valía!'],
 [20,'Hacer las paces con mi soledad','Mañana pon una canción que te vuelva loca. La que pondrías si supieras que nadie te está viendo. ¿Qué hace tu cuerpo en cuanto empieza?','En el cuarto umbral te cuento lo que significó para mí volver a bailar en casa. Bueno, y para mis gatos…'],
 [36,'Soltar el orgullo','Piensa en el último plan al que dijiste que no. ¿Te apetecía ir o te apetecía que contaran contigo? A mí esta pregunta me da para un rato.','En este umbral nos sentamos a la mesa. Hay cenas que dan para mucho más de lo que parece.'],
 [27,'Aprender a recibir','Haz una prueba mañana. Si alguien se ofrece a echarte una mano, espera un segundo antes de decir «No, si ya lo hago yo». ¿Qué te apetecería contestar?','A mí me pilló con dos gatos y un tren que salía en dos horas. En el sexto umbral te cuento qué pasó.'],
 [4,'Habitar mi cuerpo','Cuando te duches mañana, quédate un ratito sintiendo el agua. Si pudieras preguntarle a tu cuerpo qué le apetece hoy, ¿qué te diría?','En el séptimo umbral nos vamos a bucear al mar Rojo. Hay cosas que entendí mucho mejor debajo del agua.'],
 [30,'Mi relación con el dinero y el merecimiento','Píllate mañana diciendo «Si esto no me cuesta nada». Y ahora cuéntame, ¿cuánto tiempo te ha llevado aprender a hacerlo así de bien?','A mí me tocó hacerme esa pregunta cuando tuve que ponerle precio a mi oráculo.'],
 [33,'Darle voz a lo que callo','Mañana, antes de preguntar «¿Y tú qué prefieres?», prueba a decir en voz alta «A mí me encantaría…». A ver qué sale.','De pequeña cantaba en el coro del colegio. Bueno, a veces solo movía los labios. Por ahí empieza este umbral.'],
 [2,'Reconocer mi propia magia','Mañana, al acostarte, piensa en el instante del día que te habría encantado guardar en una foto. ¿Qué se vería en ella?','Y para hablarte de magia, fíjate tú, en este umbral me ha dado por contarte cómo hacíamos el pan de molde.'],
 [22,'Lo que nace de mis cenizas','Mira la puerta que tienes más cerca. Si mañana se abriera al lugar de tus sueños, ¿qué sería lo primero que verías al entrar?','Yo veo un hotel. En el cuaderno te cuento cómo se me ocurrió soñar con él y dibujamos tu puerta.'],
 [39,'Atreverme a ser quien soy','Mañana, al despertarte, imagina que vas a recibir en casa a alguien a quien adoras. ¿Qué detalle prepararías? ¿Y si hoy fuera para ti?','Al final de estos doce días te invito a desayunar en el hotel que sueño. Ya sé hasta cómo quiero que te sientas allí.']
]
function proximo(n){return camino[n]-1}
function paraManana(n){
 const i=proximo(n),[,nombre,gesto]=invitaciones[i]
 return 'PARA MAÑANA · '+mazo[n][0]+'\n'+gesto+'\n\nLos 12 umbrales · '+(i+1)+' · '+nombre+'\nPrueba gratis el primer umbral en '+root+'#muestra'
}
function siguientePuerta(box,n,esMuestra=false){
 const i=esMuestra?1:proximo(n),[num,nombre,gesto,pista]=invitaciones[i]
 const s=texto('','div','manana',box);s.tabIndex=-1
 if(esMuestra){
  texto('Umbral 2 · '+nombre,'small','',s)
  texto('¿Te imaginas quién me compró la primera baraja?','h3','',s)
 }else{
  texto('Un gesto para ti','small','',s)
  texto('¿Y si mañana seguimos un ratito?','h3','',s)
 }
 if(!esMuestra)texto(gesto,'p','gesto',s)
 const invitacion=texto('','div','invitacionLibro',s)
 const dibujo=imagen(num,'',invitacion)
 if(!esMuestra&&num===n+1){dibujo.src='paginas/c-1.jpg';dibujo.alt='Los 12 umbrales'}
 const bloque=texto('','div','',invitacion)
 if(!esMuestra)texto('Con «'+mazo[n][0]+'» yo abriría el umbral '+(i+1)+'…','p','hilo',bloque)
 if(!esMuestra)texto(nombre,'h4','',bloque)
 texto(esMuestra?'Para contártelo me tengo que ir a Ibiza, a las cinco de la mañana, a cantar mantras. ¡Fíjate tú qué tendrá que ver una cosa con la otra!':pista,'p','',bloque)
 texto(esMuestra?'Nos quedan once historias y once cartas. El 31 de enero volvemos a leer lo que escribiste hoy. A ver qué ha pasado con aquello que te apetecía empezar.':'¿Me dejas acompañarte doce días? Cada mañana, una historia mía, una carta y un gesto para probar. Cada noche, una pregunta para tu diario.','p','',s)
 const previo=get('compra',sessionStorage)||get('compra')
 texto('Tu tirada de 2027 incluye tres cartas para ver qué soltar, a qué hacerle sitio y por dónde empezar. Te llevas también el cuaderno.','p','',s)
 btn(previo?'Abrir mi compra':'Comprar mi tirada · 3 €',()=>{
  if(previo)return entrar()
  pagar('cuaderno',false,'continuar')
 },'cta',s)
 texto(previo?'Tu acceso ya está guardado en este dispositivo.':'Pago único · Tirada digital automática y acceso por email. Incluye app, PDF y audio.','p','priv',s)
 if(!previo&&!esMuestra)btn('Leer gratis el primer umbral',()=>{if(tienda.open)tienda.close();demo()},'link',s)
 if(!previo)link('Condiciones de compra','condiciones.html',s)
}
document.addEventListener('ritual:fin',()=>{
 const box=el('continuacion')
 if(!box)return
 box.replaceChildren()
 siguientePuerta(box,actual??17)
 box.dataset.recordatorio=paraManana(actual??17)
})
el('sugerencia')?.addEventListener('click',()=>{
 if(actual===undefined)return
 vista(mazo[actual][0],'Tu carta',venta)
 siguientePuerta(venta,actual)
})
function guardarMuestra(p){
 const pares=[...p.preguntas.map((q,j)=>[q,lectura['p0-'+j]]),['Hoy voy a…',lectura.g0],[p.noche,lectura.n0]]
 const texto=pares.filter(([,a])=>a?.trim()).map(([q,a])=>q+'\n'+a).join('\n\n')
 copia('LOS 12 UMBRALES · '+p.titulo+'\n\n'+texto+'\n\n'+p.gesto+'\n\nVuelve a la muestra gratuita · '+root+'#muestra','Mi-primer-umbral.txt')
}

function demo(){if(datos&&!prueba)return inicio();prueba=true;datos=muestra;lectura={};uid='muestra';guardar=false;puerta(0)}
diario.addEventListener('close',()=>{if(prueba){prueba=false;datos=null;lectura={};uid=''}})
el('prueba').onclick=demo;el('ejemplo').onclick=()=>mapa(0,true);
document.querySelectorAll('.acceso').forEach(b=>b.onclick=entrar)
document.querySelectorAll('[data-tirada]').forEach(b=>b.onclick=()=>{
 if(tienda.open)return
 pagar('cuaderno',false,'continuar')
})
document.querySelectorAll('[data-plan]').forEach(b=>b.onclick=()=>pagar(b.dataset.plan))
function volver(){
 const h=location.hash;
 const oferta=new URLSearchParams(location.search).get('comprar')
 if(!h&&['cuaderno','mapa'].includes(oferta)){
  // Un enlace distinto para cada anuncio. Sin datos personales en la URL de campaña.
  const ir=()=>{
   if(document.visibilityState!=='visible'||document.prerendering)return
   document.removeEventListener('visibilitychange',ir)
   document.removeEventListener('prerenderingchange',ir)
   history.replaceState(null,'',location.pathname+'#enero')
   pagar(oferta,false,true)
  }
  document.addEventListener('visibilitychange',ir)
  document.addEventListener('prerenderingchange',ir)
  ir();return
 }
 if(h==='#muestra'){history.replaceState(null,'',location.pathname);demo();return}
 if(h.startsWith('#abrir=')){history.replaceState(null,'',location.pathname);abrir(h.slice(7))}
 else if(h==='#volver'||h==='#cuaderno'){history.replaceState(null,'',location.pathname);if(h==='#volver'&&get('pendiente',sessionStorage))abrir(get('pendiente',sessionStorage));else entrar()}
}
window.addEventListener('pageshow',ev=>{if(ev.persisted&&tienda.open&&get('pendiente',sessionStorage))entrar()})
window.addEventListener('hashchange',volver);volver()
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{})
})()

