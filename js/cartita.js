// Una sola tirada pública. La portada no necesita cuenta ni datos del diario.
(() => {
  const dialogo = document.getElementById('carta-del-dia');
  const ancla = '#' + dialogo.id;
  const origen = 'https://vuelve-la-luz-beta.vercel.app';
  const clave = 'vuelve-la-luz:oraculo-herom:diaria';
  const espera = dialogo.querySelector('.cartita-espera');
  const estado = espera.querySelector('[role="status"]');
  const reintentar = espera.querySelector('button');
  const lectura = dialogo.querySelector('article');
  const imagen = lectura.querySelector('img');
  const recargarImagen = lectura.querySelector('.cartita-reintentar');
  const cerrar = dialogo.querySelector('.cartita-cerrar');
  const apoyo = new Set([7, 13, 17, 18, 22, 24, 44]);
  let enMemoria;
  let solicitud;

  function fechaLocal() {
    const hoy = new Date();
    return [hoy.getFullYear(), hoy.getMonth() + 1, hoy.getDate()].join('-');
  }

  function numeroDeHoy(fecha) {
    let previa = enMemoria;
    try {
      previa = JSON.parse(localStorage.getItem(clave)) || previa;
    } catch { /* Si el navegador bloquea el almacenamiento, basta con la memoria. */ }
    return previa?.fecha === fecha && Number.isInteger(previa.numero) ? previa.numero : null;
  }

  // Respeta los párrafos, listas y énfasis del oráculo sin insertar HTML recibido.
  function conEnfasis(elemento, texto) {
    for (const parte of texto.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/)) {
      if (!parte.startsWith('*') || !parte.endsWith('*') || parte.length < 3) {
        elemento.append(parte);
        continue;
      }
      const doble = parte.startsWith('**');
      const enfasis = document.createElement(doble ? 'strong' : 'em');
      enfasis.textContent = doble ? parte.slice(2, -2) : parte.slice(1, -1);
      elemento.append(enfasis);
    }
  }

  function mensajeDeCarta(texto) {
    const cuerpo = document.createDocumentFragment();
    let lista;
    for (const linea of texto.split('\n').map(s => s.trim())) {
      if (/^-[ \t]+/.test(linea)) {
        if (!lista) {
          lista = document.createElement('ul');
          cuerpo.append(lista);
        }
        const punto = document.createElement('li');
        conEnfasis(punto, linea.replace(/^-[ \t]+/, ''));
        lista.append(punto);
        continue;
      }
      lista = null;
      if (!linea) continue;
      const titulo = linea.match(/^\*\*([^*]+)\*\*$/);
      const bloque = document.createElement(titulo ? 'h4' : 'p');
      if (titulo) bloque.textContent = titulo[1];
      else conEnfasis(bloque, linea);
      cuerpo.append(bloque);
    }
    return cuerpo;
  }

  function mostrar(carta, fecha) {
    enMemoria = { fecha, numero: carta.numero };
    const volver = lectura.querySelector('.cartita-volver');
    try {
      localStorage.setItem(clave, JSON.stringify(enMemoria));
      volver.hidden = false;
    } catch { volver.hidden = true; }
    imagen.hidden = false;
    recargarImagen.hidden = true;
    imagen.alt = carta.titulo + ', carta del oráculo Vuelve la Luz';
    imagen.src = carta.imagen;
    lectura.querySelector('.cartita-mensaje').replaceChildren(mensajeDeCarta(carta.mensaje));
    lectura.querySelector('.cartita-apoyo').hidden = !apoyo.has(carta.numero);
    espera.hidden = true;
    lectura.hidden = false;
    lectura.querySelector('h3').textContent = carta.titulo;
    dialogo.scrollTop = 0;
  }

  async function sacar() {
    const fecha = fechaLocal();
    const numero = numeroDeHoy(fecha);
    if (numero && enMemoria?.fecha === fecha && numero === enMemoria.numero && !lectura.hidden) return;
    solicitud?.abort();
    const intento = new AbortController();
    solicitud = intento;
    const limite = setTimeout(() => intento.abort(), 15000);
    lectura.hidden = true;
    espera.hidden = false;
    reintentar.hidden = true;
    estado.textContent = numero ? 'Abriendo tu carta…' : 'Sacando tu carta…';
    const url = new URL('/api/oraculo/cartita', origen);
    if (numero) url.searchParams.set('numero', numero);
    try {
      const respuesta = await fetch(url, {
        signal: intento.signal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store'
      });
      if (!respuesta.ok) throw new Error();
      const carta = await respuesta.json();
      if (intento !== solicitud || !dialogo.open) return;
      // La edición de las ilustraciones puede cambiar independientemente de la portada.
      const arte = new URL(carta.imagen, origen);
      if (!Number.isInteger(carta.numero) || !carta.titulo?.trim() || !carta.mensaje?.trim()
        || arte.origin !== origen || !arte.pathname.startsWith('/images/oraculo/herom/')) {
        throw new Error();
      }
      mostrar({ ...carta, imagen: arte.href }, fecha);
    } catch {
      if (intento !== solicitud || !dialogo.open) return;
      estado.textContent = 'No se ha podido abrir tu carta. Comprueba tu conexión e inténtalo de nuevo.';
      reintentar.hidden = false;
    } finally { clearTimeout(limite); }
  }

  imagen.addEventListener('error', () => {
    imagen.hidden = true;
    recargarImagen.hidden = false;
  });
  recargarImagen.addEventListener('click', () => {
    recargarImagen.hidden = true;
    imagen.hidden = false;
    imagen.src = imagen.src;
  });
  reintentar.addEventListener('click', () => { cerrar.focus(); sacar(); });

  function actualizar() {
    if (location.hash === ancla) {
      if (!dialogo.open) dialogo.showModal();
      dialogo.scrollTop = 0;
      sacar();
    } else if (dialogo.open) dialogo.close();
  }

  for (const enlace of document.querySelectorAll('a[href="#carta-del-dia"]')) {
    enlace.addEventListener('click', evento => {
      if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.altKey) return;
      evento.preventDefault();
      if (location.hash !== ancla) history.pushState({ desdePortada: true }, '', ancla);
      actualizar();
    });
  }
  cerrar.addEventListener('click', () => dialogo.close());
  dialogo.addEventListener('click', evento => {
    if (evento.target === dialogo) dialogo.close();
  });
  dialogo.addEventListener('close', () => {
    solicitud?.abort();
    if (location.hash !== ancla) return;
    if (history.state?.desdePortada) history.back();
    else history.replaceState(history.state, '', location.pathname + location.search);
  });
  window.addEventListener('hashchange', actualizar);
  actualizar();
})();
