const el=id=>document.getElementById(id);
const form=el('baja'),action=el('paso'),review=el('decision');
let pending;
function edit(){
 pending=null;
 el('datos').hidden=false;
 el('editar').hidden=review.hidden=true;
 action.textContent='Revisar mi solicitud';
 form.elements.nombre.focus();
}
el('editar').onclick=edit;
form.addEventListener('submit',async e=>{
 e.preventDefault();
 if(action.disabled)return;
 el('error').textContent='';
 if(!pending){
  const b=Object.fromEntries(new FormData(form));
  b.referencia=b.referencia.trim().toUpperCase();
  b.nombre=b.nombre.trim();b.email=b.email.trim().toLowerCase();
  if(!/^VLL-[0-9A-F]{12}$/.test(b.referencia)||b.nombre.length<2){
   el('error').textContent="Revisa el nombre y la referencia de tu carta. Si no la encuentras, puedes desistir ya por correo.";return;
  }
  pending=b;
  review.textContent="Yo, "+b.nombre+", comunico que desisto de mi compra del oráculo Vuelve la Luz con referencia "+b.referencia+". Quiero recibir el acuse en "+b.email+".";
  el('datos').hidden=true;review.hidden=el('editar').hidden=false;
  action.textContent="Confirmar desistimiento";
  review.tabIndex=-1;review.focus();
  return;
 }
 action.disabled=el('editar').disabled=true;
 try{
  const response=await fetch('https://masterclass-vuelve-la-luz.asalamamonsalve.chatgpt.site/api/desistir',{credentials:'omit',redirect:'error',method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...pending,confirmar:true})});
  const data=await response.json();
  if(!response.ok)throw Error(data.error);
  const fecha=new Date(data.fecha).toLocaleString('es-ES',{timeZone:'Europe/Madrid',timeZoneName:'short'});
  const receipt="Desistimiento recibido por Alejandra Salama Monsalve · Vuelve la Luz · hola@vuelvelaluz.com · "+fecha+" (Madrid). "+review.textContent;
  el('constancia').textContent=receipt;
  el('archivo').href=URL.createObjectURL(new Blob([receipt],{type:'text/plain;charset=utf-8'}));
  form.hidden=true;el('acuse').hidden=false;el('titulo-acuse').focus();
 }catch(ex){
  el('error').textContent=ex instanceof TypeError?"No he podido confirmar la recepción. Vuelve a intentarlo o escríbeme ahora a hola@vuelvelaluz.com.":ex.message;
 }
 action.disabled=el('editar').disabled=false;
});
