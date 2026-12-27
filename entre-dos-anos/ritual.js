const el=id=>document.getElementById(id),fan=document.querySelector('.baraja')
let bolsa=[],mano=[],actual,archivo,pag,total
function barajar(){
 if(bolsa.length<5){
 const nuevos=mazo.map((_,i)=>i).filter(i=>!bolsa.includes(i)&&i!==actual)
 for(let i=nuevos.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[nuevos[i],nuevos[j]]=[nuevos[j],nuevos[i]]}
 bolsa.push(...nuevos)
 }
 mano=bolsa.splice(0,5)
 fan.replaceChildren()
 mano.forEach((valor,i)=>{
 const b=document.createElement('button');b.className='carta';b.style.setProperty('--i',i-2);b.setAttribute('aria-label','Sacar carta '+(i+1)+' de 5')
 b.onclick=()=>{bolsa.push(...mano.filter(n=>n!==valor));mostrar(valor);el('titulo').focus({preventScroll:true});el('lectura').scrollIntoView({block:'center'})}
 fan.append(b)
 })
 el('elige').hidden=false;el('lectura').hidden=true
}
const ruta=n=>'cartas/'+String(n+1).padStart(2,'0')+'.webp'
function mostrar(n){
 actual=n
 const [titulo,frase,pregunta]=mazo[n]
 el('obra').src=ruta(n);el('obra').alt=titulo+' · Oráculo Vuelve la Luz'
 el('numero').textContent='Carta '+(n+1)+' / 44 · Entre dos años'
 el('titulo').textContent=titulo;el('mensaje').textContent=frase;el('pregunta').textContent=pregunta
 el('elige').hidden=true;el('lectura').hidden=false
 try{sessionStorage.setItem('vll-2027',n)}catch{}
}
barajar()
try{const n=sessionStorage.getItem('vll-2027');if(n!==null&&mazo[+n]){mostrar(+n);bolsa=[]}}catch{}
el('otra').onclick=()=>{actual=undefined;try{sessionStorage.removeItem('vll-2027')}catch{}barajar();fan.firstChild.focus()}
el('guardar').onclick=()=>{
 const a=document.createElement('a');a.download='Vuelve-la-Luz-'+mazo[actual][0]+'.webp';a.href=ruta(actual);a.click()
}
function ver(n){
 pag=Math.min(total,Math.max(1,n))
 el('hoja').src='paginas/'+archivo+'-'+String(pag)+'.jpg'+(archivo==='r'&&pag===6?'?ed=7':'')
 el('hoja').alt='Página '+pag+' de '+total
 el('pagina').textContent=pag+' / '+total;el('anterior').disabled=pag===1;el('siguiente').disabled=pag===total
}
document.querySelectorAll('[data-ver]').forEach(b=>b.onclick=()=>{archivo=b.dataset.ver;total=6;ver(1);el('visor').showModal()})
el('anterior').onclick=()=>ver(pag-1);el('siguiente').onclick=()=>ver(pag+1)
el('visor').onkeydown=e=>{if(e.key==='ArrowRight')ver(pag+1);if(e.key==='ArrowLeft')ver(pag-1)}
document.querySelectorAll('.cerrar').forEach(b=>b.onclick=()=>b.closest('dialog').close())

// El archivo se prepara antes del toque para conservar la activación del usuario.
let tarjeta, intento=0
const ayuda='Guarda la imagen en Fotos. En Instagram, crea una historia y elígela de tu galería.'
el('historia').onclick=async()=>{
 const id=++intento, n=actual, file='carta-'+String(n+1).padStart(2,'0')+'.jpg'
 const url='historias/'+file
 tarjeta=null
 el('enviar').hidden=true
 el('vertical').alt=mazo[n][0]+'. '+mazo[n][1]+' · @vuelvelaluz'
 el('vertical').src=url
 el('bajar').href=url
 el('bajar').download='Vuelve-la-Luz-'+file
 el('bajar').hidden=false
 el('aviso').textContent=ayuda
 el('story').showModal()
 el('story').scrollTop=0
 try{
  await el('vertical').decode()
  if(id!==intento || !navigator.share || !navigator.canShare)return
  const res=await fetch(url)
  if(!res.ok)return
  const blob=await res.blob()
  if(id!==intento||blob.type!=='image/jpeg')return
  const foto=new File([blob],el('bajar').download,{type:'image/jpeg'})
  if(!navigator.canShare({files:[foto]}))return
  tarjeta=foto
  el('enviar').hidden=false
  el('aviso').textContent='Elige Instagram y después Historias si aparece esa opción. Si no, guarda la imagen y súbela desde tu galería.'
 }catch{
  if(id===intento && !el('vertical').naturalWidth){
   el('aviso').textContent='La imagen no se ha cargado. Cierra esta ventana y vuelve a intentarlo.'
   el('bajar').hidden=true
  }
 }
}
el('story').onclose=()=>{intento++;tarjeta=null;el('vertical').removeAttribute('src')}
el('enviar').onclick=async()=>{
 if(!tarjeta)return
 const id=intento
 try{await navigator.share({files:[tarjeta]})}
 catch(error){if(id===intento&&error.name!=='AbortError')el('aviso').textContent=ayuda}
}


let paso=0;const respuestas=['','','','','',''],panel=el('pasos'),contenedor=el('detallePaso');
function linea(tag,texto,cls=''){let d=document.createElement(tag);d.className=cls;d.textContent=texto;contenedor.append(d);return d}
function escribir(n,label,placeholder=''){
 const l=linea('label',label),f=linea('textarea','');l.htmlFor=f.id='nota-'+n;f.placeholder=placeholder;f.value=respuestas[n];f.autocomplete='off';f.rows=2;f.maxLength=1800;f.oninput=()=>respuestas[n]=f.value
}
function descarga(obj,name){
 const u=URL.createObjectURL(obj),d=document.createElement('a');d.href=u;d.download=name;document.body.appendChild(d);d.click();d.remove();setTimeout(()=>URL.revokeObjectURL(u),40000)
}
function foto(num){const img=linea('img','','mini');img.alt=mazo[num-1][0];img.src=ruta(num-1)}
function resumen(){
 return [['Doy las gracias por…',respuestas[0]],['Me doy permiso para…',respuestas[1]],['Mi carta',mazo[actual??17][0]],['Mi deseo',respuestas[2]],['Mi palabra',respuestas[3]],['Un gesto',respuestas[4]],['Cuándo',respuestas[5]]].filter(x=>x[1].trim())
}
const transcripcion='Cierra los ojos un momento. Respira. Y recuerda. Recuerda todos los momentos en los que te has permitido poder ser tú sin tener que pretender nada. Recuerda todos los abrazos de amor que has recibido, cada palabra de apoyo, cada momento de paz que ha atravesado tu alma. Esa comidita rica que nutrió tu cuerpo y todo tu ser. Recuerda cómo se sentía caminar con los pies descalzos en contacto con la tierra. Recuerda aquel momento en el que te pusiste a bailar como si nadie te estuviera viendo y, con amor, te dejaste transportar por la música. Recuerda las sonrisas de todas las personas con las que te has cruzado y cómo, a través de sus miradas sin juicio, te has atrevido a mirar en tu interior. Recuerda cómo se siente ser tú. Simplemente tú. Y recuerda todo esto a cada paso que des, cada día de este nuevo año.';
function sonido(src,name){
 linea('p',name,'cab')
 const a=linea('audio','');a.controls=true;a.setAttribute('aria-label',name);a.preload='metadata';a.src=src+'.mp3'
 const b=linea('a','Guardar el audio','link');b.href=a.src;b.download=src+'.mp3'
 if(src==='recuerda'){const d=linea('details',''),s=document.createElement('summary');s.textContent='Prefiero leer la meditación';d.append(s);const p=document.createElement('p');p.textContent=transcripcion;d.append(p)}
}
const titulos=['Un altar en casa','Recuerda','El agua se lo lleva','Una carta en la puerta','Vamos a soñar','Baila la vida','Cierra el círculo','Esto me lo llevo'];
function dibujar(){
 if(el('continuacion'))el('continuacion').hidden=paso!==7
 contenedor.querySelector('audio')?.pause();contenedor.replaceChildren();el('barra').value=Math.min(7,paso+1)
 el('etapa').textContent=paso<7?(paso+1)+' de 7   ·   '+['2 min','3 min','3 min','1 min','1 min','2 min','3 min'][paso]:'Entre dos años · 2026 / 2027'
 el('titPaso').textContent=titulos[paso];el('atras').textContent=paso?'Atrás':'Cerrar'
 el('avanza').textContent=['Abrir el círculo','Ir al agua','Elegir mi carta','Abrir la puerta','Cruzar el umbral','Cerrar el círculo','Leer lo que me llevo','Guardar mi resumen'][paso]
 let p=t=>linea('p',t),v=t=>linea('p',t,'cita')
 if(paso===0){
  foto(1);p('Elige una puerta de casa. A este lado deja un cuenco con agua, un boli y dos papelitos. Al otro, pon una luz y un objeto que te encante. Puede ser una concha de aquel viaje o tu taza favorita.')
  p('Si lo prefieres, hazlo en la mesa. Una mano representa el año que se va. La otra, el que empieza.')
  p('Enciende la luz. Dibuja con el dedo un círculo en el agua. Mientras vuelve a quedarse quieta, di tu nombre en voz alta.')
  v('«Estoy aquí. Este ratito es mío. Abro el círculo».')
  linea('p','Puedes parar cuando quieras, sentir el suelo bajo tus pies y buscar compañía si lo necesitas.','priv')
 }else if(paso===1){
  p('Deja el móvil a un lado. Apoya las manos en las piernas. Puedes mantener los ojos abiertos. Entre una frase y otra me callaré para que te dé tiempo a volver allí.')
  sonido('recuerda','Meditación con Alex · 3 minutos')
  p('Si te apetece, busca en el móvil una foto en la que te quedarías cinco minutos más. ¿Qué se oía? Agradece solo lo que te nazca.')
  escribir(0,'Gracias por aquel día en que…')
 }else if(paso===2){
  foto(16);p('En el primer papel escribe lo que ya no te apetece seguir arrastrando. Puede ser algo tan de andar por casa como ese «ya lo hago yo» que te sale incluso cuando no puedes más.')
  p('Léelo una vez. Rómpelo despacito sobre el cuenco. Toca el agua con las yemas de los dedos. Al sacarlas, abre las dos manos.')
  v('«Hasta aquí. Hoy dejo de llevarte de esta manera».')
  p('Si aún no es el momento, dobla el papel y déjalo a un lado. Puedes darle tiempo.')
  escribir(1,'En ese huequito, me doy permiso para…','Por ejemplo, pedir que me echen una mano')
 }else if(paso===3){
  if(actual===undefined){
   p('Imagina la puerta entreabierta. Toca una carta y fíjate en el primer detalle que te llame la atención.')
   const opciones=linea('div','','mano')
   mano.forEach((valor,i)=>{const b=document.createElement('button');b.setAttribute('aria-label','Elegir la carta '+(i+1)+' de 5');b.style.setProperty('--g',(i-2)*2+'deg');b.onclick=()=>{bolsa.push(...mano.filter(n=>n!==valor));mostrar(valor);dibujar()};opciones.append(b)})
   p('Si prefieres quedarte con La Luna, la carta del PDF, sigue adelante con ella.')
  }
  let n=actual??17;const img=linea('img','','centro');img.src=ruta(n);img.alt=mazo[n][0];linea('h3',mazo[n][0]);p(mazo[n][1]);v(mazo[n][2])
 }else if(paso===4){
  foto((actual??17)+1);p('Pide algo que te haga ilusión de verdad. Incluso eso que te da un poco de corte decir en voz alta.')
  p('Cierra los ojos si te apetece. Es un martes cualquiera de 2027 y ya hay un poquito de eso en tu vida. ¿Dónde estás? ¿A qué huele? ¿Cómo te mueves? ¿Qué haces distinto nada más levantarte?')
  v('¿Qué parte de ese sueño quieres traer a esta orilla?')
  p('Escríbelo en el segundo papel como si estuviera ocurriendo. Dóblalo hacia ti. Sujétalo contra el pecho.')
  escribir(2,'En mi martes de 2027…')
 }else if(paso===5){
  p('Toma tu deseo en la mano y mira la luz al otro lado de la puerta. Cuando te apetezca, dale al play. Cruza la puerta diciendo lo que vas a invitar a tu vida. Si estás en la mesa, pasa el papel de una mano a la otra.')
  v('«Le hago sitio a…»')
  sonido('baile','Bailar la vida · 1 minuto y 32 segundos')
  p('A ver qué pasa si empieza un hombro. ¿Y el otro? Se puede bailar con los pies, en una silla, con los dedos. Hazlo a tu manera. Este es tu primer baile del nuevo ciclo.')
 }else if(paso===6){
  foto(42);p('Abrázate un momento. Deja tu deseo junto a la luz. Me encantaría que mañana, cuando lo veas, ya sepas por dónde vas a empezar.')
  if(respuestas[2])linea('p',respuestas[2],'espejo')
  escribir(3,'Me llevo esta palabra','Baile')
  escribir(4,'Mi primer gesto','Poner una canción entera antes del café')
  escribir(5,'¿Qué día le hago sitio?','El 2 de enero, al levantarme')
  p('Retira los trocitos de papel y tíralos a la basura. Vacía el cuenco. Apaga la luz que encendiste al comenzar. Guarda el deseo donde puedas volver a encontrarlo.')
  v('«Doy las gracias por lo vivido. Abro los brazos a lo que viene. Cierro el círculo».')
 }else{
  foto((actual??17)+1);for(const [k,val] of resumen()){linea('p',k,'cab');linea('p',val,'anota')}
  v('Gracias por cruzar conmigo. Y ahora… ¡a bailar la vida!');p('Con todo mi amor, Alex.')
  const pista=linea('button','¿Qué me propone mi carta para mañana? ↓','link salto')
  pista.onclick=()=>{const destino=el('continuacion')?.querySelector('.manana');if(destino){destino.focus({preventScroll:true});destino.scrollIntoView({block:'start'})}}
  const fin=linea('button','Ver y guardar mi carta','link');fin.onclick=()=>{el('historia').click()}
  linea('p','Solo se comparte la carta. Tus respuestas son privadas.','priv')
  document.dispatchEvent(new Event('ritual:fin'))
  const borrar=linea('button','Borrar mis respuestas','link');el('continuacion')?.append(borrar);borrar.onclick=()=>{if(confirm('¿Borrar lo que has escrito?')){respuestas.fill('');paso=0;dibujar()}}
 }
 panel.scrollTop=0;el('titPaso').focus({preventScroll:true})
}
document.querySelectorAll('[data-inicio]').forEach(btn=>btn.onclick=()=>{panel.showModal();dibujar()})
el('atras').onclick=()=>{if(!paso)return panel.close();paso--;dibujar()}
el('avanza').onclick=()=>{
 if(paso===3&&actual===undefined)mostrar(17)
 if(paso<7){paso++;dibujar();return}
 let t='ENTRE DOS AÑOS   ·   2026 / 2027\n\n'+resumen().map(([k,v])=>k+'\n'+v).join('\n\n')+'\n\n'+(el('continuacion')?.dataset.recordatorio||'')+'\n\nVuelve la Luz · Alejandra Salama\n'
 descarga(new Blob([t],{type:'text/plain;charset=utf-8'}),'Mi-ritual-2027.txt')
 el('avanza').textContent='Guardar otra copia'
 el('continuacion')?.scrollIntoView({block:'nearest'})
}
panel.onclose=()=>{contenedor.querySelector('audio')?.pause();if(paso)document.querySelectorAll('[data-inicio]').forEach(b=>b.textContent=paso===7?'Ver mi resumen':'Seguir con mi ritual')}
