(() => {
  const selector = document.querySelector('.eleccion');
  const enlaces = [...selector.querySelectorAll('a')];
  const secciones = enlaces.map(a => document.querySelector(a.hash));
  const audios = [...document.querySelectorAll('.pista audio')];
  const video = document.querySelector('.video-podcast');
  const inicioVideo = video.querySelector('a');
  const avisoVideo = video.querySelector('small');
  const apple = document.getElementById('apple-podcasts');
  const accesoApple = document.querySelector('.en-apple');
  const copiar = apple.querySelector('button');
  const rss = apple.querySelector('input');
  const estadoCopia = apple.querySelector('[role="status"]');
  // Hasta disponer de una ficha de catálogo, la app admite seguir el canal por URL.
  const puedeAbrirApp = /Mac|iPhone|iPad|iPod/.test(navigator.platform);
  if (puedeAbrirApp) {
    accesoApple.href = apple.querySelector('.abrir-apple').href;
    accesoApple.querySelector('span').textContent = '↗';
  }

  function mostrarApple(abierto) {
    apple.classList.toggle('abierta', abierto);
    accesoApple.setAttribute('aria-expanded', String(abierto));
  }
  accesoApple.addEventListener('click', evento => {
    if (evento.ctrlKey || evento.metaKey || evento.altKey || evento.shiftKey) return;
    if (!puedeAbrirApp) evento.preventDefault();
    const abrir = puedeAbrirApp || !apple.classList.contains('abierta');
    if (!abrir && location.hash === '#apple-podcasts') history.replaceState(history.state, '', '#podcast');
    mostrarApple(abrir);
    if (abrir && !puedeAbrirApp) apple.focus({ preventScroll: true });
  });
  copiar.hidden = false;
  apple.querySelector('.cerrar-apple').addEventListener('click', evento => {
    evento.preventDefault();
    if (location.hash === '#apple-podcasts') history.replaceState(history.state, '', '#podcast');
    mostrarApple(false);
    accesoApple.focus();
  });
  copiar.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(rss.value);
      estadoCopia.textContent = 'Enlace copiado. Ya puedes pegarlo en Apple Podcasts.';
    } catch {
      rss.select();
      estadoCopia.textContent = 'Selecciona «Copiar» para guardar el enlace.';
    }
  });

  // Las listas y los controles nativos siguen accesibles si no se ejecuta JavaScript.
  function detenerVideo() {
    video.querySelector('iframe')?.remove();
    inicioVideo.hidden = false;
    avisoVideo.hidden = false;
  }

  function pararOtros(actual) {
    for (const audio of audios) {
      if (audio !== actual) {
        audio.pause();
        audio.closest('.pista').classList.remove('activa');
        const controles = audio.parentElement.querySelector('.reproductor');
        if (controles) controles.hidden = true;
      }
    }
    detenerVideo();
  }

  inicioVideo.addEventListener('click', evento => {
    if (evento.ctrlKey || evento.metaKey || evento.altKey || evento.shiftKey) return;
    evento.preventDefault();
    pararOtros();
    const marco = document.createElement('iframe');
    marco.src = 'https://www.youtube-nocookie.com/embed/xGeU9T7TRss?playsinline=1&autoplay=1';
    marco.title = 'Las cartas como compañeras de viaje';
    marco.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    marco.allowFullscreen = true;
    inicioVideo.hidden = true;
    avisoVideo.hidden = true;
    video.append(marco);
    marco.focus();
  });

  function reloj(segundos) {
    const n = Math.max(0, Math.floor(segundos));
    return [Math.floor(n / 60), n % 60].map(v => String(v).padStart(2, '0')).join(':');
  }

  function boton(nombre, texto, accion) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', nombre);
    b.textContent = texto;
    b.addEventListener('click', accion);
    return b;
  }

  for (const audio of audios) {
    const pista = audio.closest('.pista');
    const nombre = pista.querySelector('h3').textContent;
    const aviso = document.createElement('p');
    aviso.className = 'aviso';
    aviso.setAttribute('role', 'status');
    aviso.hidden = true;
    const controles = document.createElement('div');
    controles.className = 'reproductor';
    controles.hidden = true;
    const tiempo = document.createElement('span');
    tiempo.className = 'transcurso';
    tiempo.textContent = '00:00';
    const barra = document.createElement('input');
    barra.type = 'range';
    barra.min = barra.value = 0;
    barra.disabled = true;
    barra.setAttribute('aria-label', 'Posición en ' + nombre);
    barra.addEventListener('input', () => { audio.currentTime = Number(barra.value); });
    function saltar(s) {
      if (Number.isFinite(audio.duration)) audio.currentTime = Math.min(audio.duration, Math.max(0, audio.currentTime + s));
    }
    controles.append(
      boton('Retroceder 15 segundos', '−15', () => saltar(-15)),
      tiempo, barra,
      boton('Avanzar 15 segundos', '+15', () => saltar(15))
    );
    function actualizar() {
      if (!Number.isFinite(audio.duration)) return;
      barra.disabled = false;
      barra.max = Math.ceil(audio.duration);
      barra.value = Math.floor(audio.currentTime);
      tiempo.textContent = reloj(audio.currentTime);
      barra.setAttribute('aria-valuetext', tiempo.textContent + ' de ' + reloj(Math.round(audio.duration)));
    }
    function estado() {
      const suena = !audio.paused && !audio.ended;
      play.setAttribute('aria-pressed', String(suena));
      play.setAttribute('aria-label', (suena ? 'Pausar ' : 'Escuchar ') + nombre);
    }
    function error() {
      estado();
      controles.hidden = true;
      aviso.textContent = 'No se ha podido reproducir el audio. Vuelve a intentarlo o ';
      const directo = document.createElement('a');
      directo.textContent = 'abre la grabación';
      directo.href = audio.querySelector('source').src;
      aviso.append(directo, '.');
      aviso.hidden = false;
    }
    const play = boton('Escuchar ' + nombre, '', () => {
      if (!audio.paused) { audio.pause(); return; }
      pararOtros(audio);
      if (!aviso.hidden) audio.load();
      aviso.hidden = true;
      audio.play().catch(e => { if (e.name !== 'AbortError') error(); });
    });
    play.className = 'reproducir';
    audio.addEventListener('play', () => {
      pararOtros(audio);
      pista.classList.add('activa');
      controles.hidden = false;
      estado();
    });
    audio.addEventListener('pause', estado);
    audio.addEventListener('ended', () => { estado(); controles.hidden = true; pista.classList.remove('activa'); });
    audio.addEventListener('durationchange', actualizar);
    audio.addEventListener('timeupdate', actualizar);
    audio.addEventListener('error', error);
    // Los episodios con copia propia pueden reproducirse aunque falle el primer servidor.
    audio.querySelector('source:last-of-type').addEventListener('error', error);
    estado();
    pista.prepend(play);
    pista.append(controles, aviso);
    pista.classList.add('con-play');
    audio.hidden = true;
  }

  for (const detalle of document.querySelectorAll('.tambien details')) {
    detalle.addEventListener('toggle', () => {
      if (!detalle.open) detalle.querySelector('audio')?.pause();
    });
  }

  selector.setAttribute('role','tablist');
  function elegir(indice) {
    enlaces.forEach((enlace, i) => {
      const seleccion = i === indice;
      enlace.tabIndex = seleccion ? 0 : -1;
      enlace.setAttribute('aria-selected', String(seleccion));
      if (!seleccion && !secciones[i].hidden) {
        secciones[i].querySelectorAll('audio').forEach(audio => audio.pause());
        if (secciones[i].contains(video)) detenerVideo();
      }
      secciones[i].hidden = !seleccion;
    });
  }
  function cambiar(i) {
    elegir(i);
    history.replaceState(history.state, '', enlaces[i].hash);
  }
  enlaces.forEach((enlace, i) => {
    enlace.setAttribute('role', 'tab');
    enlace.setAttribute('aria-controls', secciones[i].id);
    secciones[i].setAttribute('role', 'tabpanel');
    enlace.addEventListener('click', evento => {
      if (evento.ctrlKey || evento.metaKey || evento.altKey || evento.shiftKey) return;
      evento.preventDefault();
      cambiar(i);
    });
    enlace.addEventListener('keydown', evento => {
      const destinos = { ArrowRight: (i+1) % enlaces.length, ArrowLeft: (i+enlaces.length-1) % enlaces.length, Home: 0, End: enlaces.length-1, ' ': i };
      if (!Object.hasOwn(destinos, evento.key)) return;
      evento.preventDefault();
      const indice = destinos[evento.key];
      cambiar(indice);
      enlaces[indice].focus();
    });
  });
  function destino() {
    const elemento = document.getElementById(location.hash.slice(1));
    mostrarApple(elemento === apple);
    const indice = secciones.findIndex(seccion => seccion.contains(elemento));
    elegir(Math.max(0, indice));
    const detalle = elemento?.closest('details');
    if (detalle) detalle.open = true;
    if (elemento && (indice >= 0 || detalle)) {
      const objetivo = secciones.includes(elemento) ? selector : elemento;
      requestAnimationFrame(() => objetivo.scrollIntoView({ behavior: 'instant', block: 'start' }));
    }
  }
  window.addEventListener('hashchange', destino);
  destino();
})();
