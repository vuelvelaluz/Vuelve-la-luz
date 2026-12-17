(() => {
  const selector = document.querySelector('.eleccion');
  const enlaces = [...selector.querySelectorAll('a')];
  const secciones = enlaces.map(a => document.querySelector(a.hash));
  const audios = [...document.querySelectorAll('.pista audio')];
  const video = document.querySelector('.video-podcast');
  const inicioVideo = video.querySelector('a');
  const avisoVideo = video.querySelector('small');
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
    marco.src = 'https://www.youtube-nocookie.com/embed/LKAdcDRykGk?playsinline=1&autoplay=1';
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

  function prepararReproductor(audio) {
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
  let inicial = secciones.findIndex(s => s.id === 'reflexiones');
  function destino() {
    const elemento = document.getElementById(location.hash.slice(1));
    const indice = secciones.findIndex(seccion => seccion.contains(elemento));
    elegir(indice >= 0 ? indice : Math.max(0, inicial));
    const detalle = elemento?.closest('details');
    if (detalle) detalle.open = true;
    if (elemento && (indice >= 0 || detalle)) {
      const objetivo = secciones.includes(elemento) ? selector : elemento;
      requestAnimationFrame(() => objetivo.scrollIntoView({ behavior: 'instant', block: 'start' }));
    }
  }
  window.addEventListener('hashchange', destino);
  destino();

  // Las fichas editadas a mano conservan el texto, el vídeo y las copias de audio.
  audios.forEach(prepararReproductor);

  function crearPista(ep) {
    const pista = document.createElement('article');
    pista.className = 'pista';
    pista.id = 'episodio-' + encodeURIComponent(ep.id);
    pista.dataset.guid = ep.id;
    pista.setAttribute('aria-labelledby', pista.id + '-titulo');
    const texto = document.createElement('div');
    texto.className = 'texto-pista';
    const titulo = document.createElement('h3');
    titulo.id = pista.id + '-titulo';
    titulo.textContent = ep.titulo;
    texto.append(titulo);
    if (ep.resumen) {
      const resumen = document.createElement('p');
      resumen.textContent = ep.resumen;
      texto.append(resumen);
    }

    const ficha = document.createElement('div');
    ficha.className = 'ficha-pista';
    if (ep.duracion) {
      const duracion = document.createElement('time');
      duracion.dateTime = 'PT' + ep.duracion + 'S';
      duracion.textContent = reloj(ep.duracion);
      ficha.append(duracion);
    }
    for (const [nombre, url] of [['Spotify', ep.spotify], ['Apple Podcasts', ep.apple]]) {
      if (!url) continue;
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.target = '_blank';
      enlace.rel = 'noopener noreferrer';
      enlace.setAttribute('aria-label', 'Escuchar ' + ep.titulo + ' en ' + nombre);
      enlace.textContent = nombre.split(' ')[0] + ' ↗';
      ficha.append(enlace);
    }
    const audio = document.createElement('audio');
    audio.preload = 'none';
    audio.controls = true;
    audio.setAttribute('aria-label', 'Escuchar ' + ep.titulo);
    const fuente = document.createElement('source');
    fuente.src = ep.audio;
    audio.append(fuente);
    pista.append(texto, ficha, audio);
    audios.push(audio);
    prepararReproductor(audio);
    return pista;
  }

  function incorporar(nuevos) {
    const conocidos = new Set([...document.querySelectorAll('.episodios [data-guid]')].map(p => p.dataset.guid));
    // Una sustitución mantiene el GUID. Respetar la escucha y las pausas en curso.
    const porId = new Map(nuevos.map(ep => [ep.id, ep]));
    for (const audio of audios) {
      const ep = porId.get(audio.closest('[data-guid]')?.dataset.guid);
      const fuente = audio.querySelector('source');
      if (!ep || !fuente || ep.audio === fuente.src) continue;
      if (!audio.ended && (!audio.paused || audio.currentTime > 0)) continue;
      fuente.removeAttribute('type');
      fuente.src = ep.audio;
      audio.load();
    }
    const fuentes = new Set(audios.map(a => a.querySelector('source').src));
    const meta = document.querySelector('script[type="application/ld+json"]');
    const serie = JSON.parse(meta.textContent);
    const datos = [];
    // Se insertan de una vez por sección para respetar el orden del RSS.
    for (const [i, panel] of secciones.entries()) {
      const grupo = document.createDocumentFragment();
      for (const ep of nuevos) {
        if (ep.seccion !== panel.id || conocidos.has(ep.id) || fuentes.has(ep.audio)) continue;
        conocidos.add(ep.id);
        fuentes.add(ep.audio);
        const pista = crearPista(ep);
        grupo.append(pista);
        const duracion = pista.querySelector('time')?.dateTime;
        datos.push({
          '@type': 'PodcastEpisode', name: ep.titulo, description: ep.resumen,
          url: serie.url + '#' + pista.id, datePublished: new Date(ep.fecha).toISOString(),
          partOfSeries: { '@id': serie['@id'] }, sameAs: [ep.spotify, ep.apple].filter(Boolean),
          timeRequired: duracion,
          associatedMedia: { '@type': 'AudioObject', contentUrl: ep.audio, duration: duracion }
        });
      }
      if (!grupo.childElementCount) continue;
      panel.querySelector('h2').after(grupo);
      const n = panel.querySelectorAll('article').length;
      enlaces[i].querySelector('small').textContent = n + (n === 1 ? ' episodio' : ' episodios');
    }
    if (!datos.length) return;
    serie.episode.unshift(...datos);
    meta.textContent = JSON.stringify(serie);
    if (location.hash.startsWith('#episodio-')) destino();
  }

  async function sincronizar() {
    try {
      const [{ leerCanal }, respuesta] = await Promise.all([
        import('./canal-podcast.js?v=20261213'),
        fetch('https://vuelve-la-luz-beta.vercel.app/api/podcast', {
          credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(12000)
        })
      ]);
      if (!respuesta.ok) throw new Error('Canal no disponible');
      const episodios = leerCanal(await respuesta.json());
      if (!episodios.length) throw new Error('Canal vacío');
      incorporar(episodios);
      // Respetar enlaces directos y no interrumpir una escucha iniciada.
      inicial = secciones.findIndex(s => [...s.querySelectorAll('[data-guid]')].some(p => p.dataset.guid === episodios[0].id));
      if ((!location.hash || location.hash === '#podcast') && inicial >= 0 &&
          secciones[inicial].hidden && !video.querySelector('iframe') &&
          !audios.some(a => !a.paused || a.currentTime > 0)) elegir(inicial);
    } catch {
      // La selección original sigue disponible si falla el canal o la conexión.
      document.getElementById('aviso-canal').hidden = false;
    }
  }
  sincronizar();
})();
