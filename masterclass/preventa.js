const el=id=>document.getElementById(id);
const form=el('reserva'),fields=form.elements,box=el('pedido'),submit=el('comprar');
let clave=crypto.randomUUID(),last="";
function show(){
 box.classList.add('abierta');
 box.scrollIntoView({block:'start'});
 el('encabezado').focus({preventScroll:true});
}
function selection(){
 const n=fields.unidades.valueAsNumber,g=fields.regalos.valueAsNumber,total=22*n+11*g;
 return {n,g,total,valid:Number.isSafeInteger(n)&&n>=1&&Number.isSafeInteger(g)&&g>=0&&total*100<=99999999};
}
function summary(){
 const {n,g,total,valid}=selection(),other=fields.zona.value==="otros";
 const fuera=!other&&!!provinciaPostal(fields.cp.value)?.presupuesto;
 submit.hidden=fuera;
 el("opciones-pago").hidden=el("link-tarjeta").hidden=el("ayuda-banco").hidden=other||fuera;
 el("pasarela").textContent=fuera?"Elige «Otro destino» junto al código postal para pedir presupuesto.":other?"Solicitud sin compromiso.":"Revisa tus datos arriba. Al pulsar «Pagar» en Stripe confirmas la compra con obligación de pago.";
 el("etiqueta-envio").textContent=other?"Datos para tu presupuesto":"¿Dónde te envío "+(n>1?"las barajas":"la baraja")+"?";
 for(const button of form.querySelectorAll("[data-paso]")){
  const f=fields[button.dataset.campo];
  button.disabled=button.dataset.paso==="-1"&&f.valueAsNumber<=Number(f.min);
 }
 el("aviso").textContent=valid?(n+" × 22 €"+(g?" + "+g+" × 11 € para Marta":"")+" = "+total+" €"+(other||fuera?" más envío por calcular":" · Envío incluido")):"Revisa las cantidades. Para un pedido de gran volumen, escríbeme.";
 el("total").textContent=!valid?"Revisa las cantidades":other||fuera?"Presupuesto · 0 € ahora":"Total a pagar · "+total+" €";
 const article=(n===1?"1 baraja":n+" barajas")+" × 22 €"+(g?" + "+g+(g===1?" aportación":" aportaciones")+" × 11 €":"")+".";
 el("articulo").textContent=valid?article+(g?" Vuelve la Luz aportará "+g*11+" € a Marta.":"")+(other||fuera?" Subtotal de "+total+" €. Te escribiré con el coste de envío y la entrega.":" Impuestos y envío peninsular incluidos. Entrega del 1 de febrero al 31 de marzo de 2027."):"";
 submit.textContent=other?"Pedir presupuesto sin pagar":valid?"Continuar al pago de "+total+" €":"Revisar cantidades";
}
// El código postal identifica la provincia, pero no siempre una localidad única.
// La identificación se hace en esta página, sin enviar la dirección a un buscador.
const provincias=["","Álava","Albacete","Alicante","Almería","Ávila","Badajoz","Illes Balears","Barcelona","Burgos",
 "Cáceres","Cádiz","Castellón","Ciudad Real","Córdoba","A Coruña","Cuenca","Girona","Granada","Guadalajara",
 "Gipuzkoa","Huelva","Huesca","Jaén","León","Lleida","La Rioja","Lugo","Madrid","Málaga",
 "Murcia","Navarra","Ourense","Asturias","Palencia","Las Palmas","Pontevedra","Salamanca","Santa Cruz de Tenerife","Cantabria",
 "Segovia","Sevilla","Soria","Tarragona","Teruel","Toledo","Valencia","Valladolid","Bizkaia","Zamora","Zaragoza","Ceuta","Melilla"];
function provinciaPostal(cp){
 if(!/^\d{5}$/.test(cp))return null;
 const n=Number(cp.slice(0,2));
 return provincias[n]?{nombre:provincias[n],presupuesto:[7,35,38,51,52].includes(n)}:null;
}
let sugerida="";
function completarProvincia(){
 const campo=fields.provincia,cp=fields.cp,otro=fields.zona.value==="otros";
 const zona=otro?null:provinciaPostal(cp.value.trim());
 const necesita=!!zona?.presupuesto;
 const aviso=necesita?"Para "+zona.nombre+" te preparo primero un presupuesto sin cobrarte nada. Elige «Otro destino».":"";
 const error=aviso||(!otro&&cp.value.length===5&&!zona?"Comprueba el código postal de cinco cifras.":"");
 cp.setCustomValidity(error);
 el("presupuesto-cp").hidden=!necesita;
 if(campo.value!==sugerida)sugerida="";
 if(!otro&&(!campo.value||sugerida)){
  sugerida=zona&&!necesita?zona.nombre:"";
  campo.value=sugerida;
 }
 const texto=error||(sugerida&&!otro?"He completado la provincia con tu código postal. Puedes cambiarla.":"");
 if(el("ayuda-cp").textContent!==texto)el("ayuda-cp").textContent=texto;
}
el("presupuesto-cp").onclick=()=>{
 if(!provinciaPostal(fields.cp.value)?.presupuesto)return;
 fields.zona.value="otros";
 if(!fields.pais.value)fields.pais.value="España";
 destination();
 fields.pais.focus();
};
function destination(){
 const other=fields.zona.value==="otros";
 for(const [id,name,hide] of [['dir','direccion',other],['prov','provincia',other],['pais','pais',!other]]){
   el(id).hidden=hide;fields[name].disabled=hide;fields[name].required=!hide;
 }
 fields.cp.required=!other;
 fields.cp.inputMode=other?"text":"numeric";
 fields.cp.maxLength=other?14:5;
 if(other)fields.cp.removeAttribute("pattern");else fields.cp.pattern="[0-9]{5}";
 el("ayuda-autorrelleno").hidden=other;
 completarProvincia();
 el('opcional').hidden=!other;
 el('acuerdo').hidden=other;
 for(const f of [fields.condiciones,fields.entrega]){
   f.required=!other;f.disabled=other;if(other)f.checked=false;
 }
 summary();
 el('error').textContent='';
 address();
}
function address(){
 const keys=fields.zona.value==="otros"?["nombre","email","localidad","cp","pais"]:["nombre","email","direccion","cp","localidad","provincia"];
 const parts=keys.map(k=>fields[k].value.trim()).filter(Boolean);
 el("destino").textContent=parts.length?"Para "+parts.join(" · "):"";
}
function confirmed(j){
 const gift=j.gifts?(" Gracias por sumarte al regalo de Navidad. Aportaré "+j.gifts*11+" € a la campaña de Marta."):"";
 result(j.units===1?"Tu baraja ya está reservada":"Tus "+j.units+" barajas ya están reservadas","He recibido los "+j.amount/100+" €. Gracias por ayudarme a imprimir la primera tirada."+gift+" Tu referencia es "+j.reference+". Recibirás mi carta por correo. Entrega entre febrero y marzo de 2027.");
 el("gracias").hidden=!!j.gifts;
}
async function post(path,data){
 const r=await fetch("https://masterclass-vuelve-la-luz.asalamamonsalve.chatgpt.site"+path,{credentials:"omit",redirect:"error",method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
 const j=await r.json();
 if(!r.ok){if(path==='/api/pedidos'&&r.status===409)clave=crypto.randomUUID();throw new Error((j.error||"Revisa los datos.")+(j.reference?" Referencia "+j.reference:""))}
 return j;
}
function result(title,body){
 el('navegador').hidden=el('seguimiento').hidden=true;
 el("gracias").hidden=true;form.hidden=true;el('encabezado').textContent=title;
 el('resultado').hidden=false;el('resultado').textContent=body;show();
}
function reset(){
 el('seguimiento').hidden=true;
 el('navegador').hidden=!inApp;
 el("gracias").hidden=true;form.hidden=false;el('resultado').hidden=true;el('encabezado').textContent="Reserva tu oráculo";
}
const inApp=/Instagram|FBAN|FBAV|WhatsApp|; wv\)/i.test(navigator.userAgent);
el("copiar-compra").onclick=async()=>{
 const url=location.origin+"/masterclass/#pedido";
 try{
  await navigator.clipboard.writeText(url);
  el("copia-aviso").textContent="Ya lo tienes. Pégalo en Safari o Chrome.";
 }catch{el("copia-aviso").textContent="Copia este enlace y ábrelo en Safari o Chrome. "+url}
};
for(const id of ['reservar-inicio','abrir'])el(id).addEventListener('click',openOrder);
// Algunos navegadores rellenan varios campos y solo emiten un evento de cambio.
function revisarEnvio(e){
 if(e.target===fields.provincia&&fields.provincia.value!==sugerida)sugerida="";
 if(e.target!==fields.provincia)completarProvincia();
 else if(!sugerida)el("ayuda-cp").textContent=fields.cp.validationMessage;
 if(submit.hidden===el("presupuesto-cp").hidden)summary();
 address();
}
form.addEventListener("change",revisarEnvio);
form.addEventListener("focusout",e=>{if(e.target.closest(".datos"))revisarEnvio(e)});
form.addEventListener("input",e=>{revisarEnvio(e);if(e.target.closest(".cantidades")){summary();el("error").textContent="";}});
form.querySelectorAll("[data-paso]").forEach(b=>b.onclick=()=>{
 const f=fields[b.dataset.campo],step=Number(b.dataset.paso);
 f.value=String(Math.max(Number(f.min),(Number.isSafeInteger(f.valueAsNumber)?f.valueAsNumber:Number(f.min))+step));
 el("error").textContent="";summary();
});
form.querySelectorAll('input[type="radio"]').forEach(input=>input.addEventListener("change",destination));
form.addEventListener('submit',async e=>{
 e.preventDefault();if(submit.disabled||submit.hidden||form.hidden)return;
 if(active||savedOrder()){openOrder();return}
 const data=Object.fromEntries(new FormData(form));data.privacidad=fields.privacidad.checked;
 const {n,g,total:euros,valid}=selection();
 if(!valid){el("error").textContent="Revisa el número de barajas y de regalos.";return}
 const total=euros*100;data.unidades=n;data.regalos=g;
 Object.assign(data,{version:"2026-12-13-b",cartas:fields.cartas.checked,condiciones:fields.condiciones.checked,entrega:fields.entrega.checked?"2027-03-31":null,total:data.zona==="peninsula"?total:null});
 const signature=JSON.stringify(data);
 if(last&&signature!==last)clave=crypto.randomUUID();
 last=signature;const label=submit.textContent;form.querySelectorAll("fieldset").forEach(f=>f.disabled=true);submit.disabled=true;submit.textContent="Un momento…";el('error').textContent="";
 try{
  const j=await post("/api/pedidos",{...data,clave});
  if(j.state==="presupuesto"){result("Ya tengo tu solicitud","Tu referencia es "+j.reference+". Te escribiré con el presupuesto de envío para "+n+(n===1?" baraja.":" barajas.")+" De momento no tienes que pagar nada. Gracias por querer llevarte las cartas a casa.");clave=crypto.randomUUID();form.reset();destination()}
  else if(j.state==="pagado"){active={reference:j.reference};settled(j)}
  else if(j.amount===total&&data.zona==="peninsula"&&validRef(j.reference)&&stripeUrl(j.url)){
   active={reference:j.reference,clave,started:Date.now()};
   try{sessionStorage.setItem(storageKey,JSON.stringify(active))}catch{}
   history.replaceState(null,"","/masterclass/#pedido");
   location.assign(j.url);return
  }
  else throw Error("No hemos podido abrir Stripe. Escríbenos a hola@vuelvelaluz.com.");
 }catch(ex){el('error').textContent=ex instanceof TypeError?"Comprueba tu conexión y pulsa de nuevo. Si ya pagaste, escríbenos antes de repetir el pedido.":ex.message}
 form.querySelectorAll("fieldset").forEach(f=>f.disabled=false);submit.disabled=false;if(form.hidden)destination();else submit.textContent=label;
});
// La referencia pública sola no permite recuperar una sesión de pago.
const storageKey="vll-pedido";
const validRef=ref=>/^VLL-[0-9A-F]{12}$/.test(ref);
const stripeUrl=url=>typeof url==="string"&&url.startsWith("https://checkout.stripe.com/");
let active=null,checking=false,finished=false;
function savedOrder(){
 try{
  const s=JSON.parse(sessionStorage.getItem(storageKey));
  if(!s)return null;
  const age=Date.now()-s.started;
  if(validRef(s.reference)&&/^[0-9a-f-]{36}$/.test(s.clave)&&age>=0&&age<86400000)
   return {reference:s.reference,clave:s.clave,started:s.started};
  sessionStorage.removeItem(storageKey);
 }catch{}
 return null;
}
function controls({check=false,resume=false,fresh=false,mail=false}={}){
 el('seguimiento').hidden=false;
 el("comprobar").hidden=!check;
 el("retomar").hidden=!resume;
 el("otra-compra").hidden=!fresh;
 el("ayuda-correo").hidden=!mail;
}
function settled(j){
 finished=true;
 if(j.state==="pagado")confirmed(j);
 else{
  const title={caducado:"El enlace de pago ha caducado",desistido:"Ya tengo tu desistimiento",reembolsado:"He registrado tu reembolso"}[j.state];
  const message=j.state==="caducado"?"Si ves un cargo en tu banco, escríbeme antes de hacer otro pedido.":"No vuelvas a pagar este pedido.";
  result(title,message+" Tu referencia es "+j.reference+". Si tienes dudas, escríbeme a hola@vuelvelaluz.com.");
 }
 controls({fresh:true});
}
async function checkOrder(resume=false){
 if(!active||checking||finished)return;
 const {reference,clave,session}=active;
 if(!clave&&!session){
  result("Has vuelto de Stripe","Tu referencia es "+reference+". No puedo comprobar el pago en esta pestaña. Revisa tu correo antes de volver a pagar.");
  controls({mail:true});
  return;
 }
 checking=true;
 el("retomar").hidden=true;
 el("comprobar").disabled=true;
 el("aviso-estado").textContent="Consultando el pago…";
 try{
  const j=session?await post("/api/estado",{reference,session}):await post("/api/retomar",{reference,clave});
  if(j.reference!==reference)throw Error();
  if(["pagado","caducado","desistido","reembolsado"].includes(j.state)){settled(j);return}
  if(j.state!=="pendiente")throw Error();
  const open=!session&&stripeUrl(j.url);
  // Incluso al pulsar «Volver» se comprueba de nuevo el pago original.
  if(resume&&open){location.assign(j.url);return}
  result("Tu pago sigue pendiente","Tu pedido de "+j.amount/100+" € tiene la referencia "+reference+". Si ya lo autorizaste en el banco, espera un momento y pulsa «Comprobar mi pago». "+
   (open?"Si aún no lo has autorizado, puedes volver al mismo pago en Stripe.":"Espera a que te llegue la confirmación antes de volver a pagar."));
  controls({check:true,resume:open,mail:!open&&!session});
 }catch{
  result("Aún no he podido comprobar tu pago","Conserva la referencia "+reference+". Si ya lo autorizaste, no vuelvas a pagar. Comprueba tu conexión e inténtalo de nuevo aquí o escríbeme a hola@vuelvelaluz.com.");
  controls({check:true});
 }finally{
  checking=false;
  el("comprobar").disabled=false;
  el("aviso-estado").textContent="";
 }
}
function openOrder(){
 if(!active)active=savedOrder();
 if(!active){reset();show();return}
 if(finished||checking){show();return}
 result("Comprobando el pago…","Espera un momento antes de cerrar esta página.");
 checkOrder();
}
el("comprobar").onclick=()=>checkOrder();
el("retomar").onclick=()=>checkOrder(true);
el("otra-compra").onclick=()=>{
 if(!finished)return;
 if(savedOrder()?.reference===active.reference)try{sessionStorage.removeItem(storageKey)}catch{}
 active=null;finished=false;clave=crypto.randomUUID();last="";
 form.reset();reset();destination();show();
};
addEventListener("pageshow",e=>{
 if(!e.persisted)return;
 form.querySelectorAll("fieldset").forEach(f=>f.disabled=false);
 submit.disabled=false;destination();
 if(location.hash==="#pedido"||active)openOrder();
});
document.addEventListener("visibilitychange",()=>{
 if(!document.hidden&&!el('seguimiento').hidden&&!finished&&location.hash==="#pedido")checkOrder();
});
destination();reset();
const params=new URLSearchParams(location.search);
const reference=params.get("pedido"),session=params.get("sesion"),back=params.get("volver");
if(validRef(reference)&&/^cs_live_[0-9A-Za-z_]{8,180}$/.test(session)){
 active={reference,session};
}else if(validRef(back)){
 const saved=savedOrder();
 active=saved?.reference===back?saved:{reference:back};
}
if(active)history.replaceState(null,"","/masterclass/#pedido");
if(location.hash==="#pedido")openOrder();

// La historia solo se abre por petición expresa. Conservamos la selección de compra.
const historiaMarta=el('marta');
function abrirHistoria(desdePedido){
 historiaMarta.open=true;
 el('volver-pedido').hidden=!desdePedido;
 historiaMarta.scrollIntoView({block:"start"});
 historiaMarta.querySelector("summary").focus({preventScroll:true});
}
document.querySelectorAll('a[href="#marta"]').forEach(a=>a.addEventListener("click",()=>{
 abrirHistoria(!!a.closest('#reserva'));
}));
if(location.hash==="#marta")abrirHistoria(false);
window.addEventListener("hashchange",()=>{
 if(location.hash==="#marta"&&!historiaMarta.open)abrirHistoria(false);
});
el("volver-pedido").addEventListener("click",()=>{
 historiaMarta.open=false;
 show();
});
