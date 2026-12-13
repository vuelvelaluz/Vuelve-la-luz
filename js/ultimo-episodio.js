import { leerCanal } from './canal-podcast.js?v=20261213';

const bloque = document.querySelector('#ultimo-episodio');
const titulo = bloque.querySelector('h2');
const etiqueta = bloque.querySelector('.estreno-etiqueta');
const resumen = bloque.querySelector('.estreno-resumen');
const audio = bloque.querySelector('audio');
const controles = bloque.querySelector('.estreno-controles');
const boton = controles.querySelector('button');
const barra = controles.querySelector('input');
const tiempo = controles.querySelector('.estreno-tiempo');
const total = controles.querySelector('.estreno-total');
const aviso = bloque.querySelector('.estreno-aviso');
const spotify = aviso.querySelector('a');
let pendiente;

function reloj(s) {
  return [Math.floor(s / 60), Math.floor(s % 60)].map(n => String(n).padStart(2, '0')).join(':');
}

function actualizarTiempo() {
  const duracion = audio.duration;
  if (!Number.isFinite(duracion) || !duracion) return;
  barra.disabled = false;
  barra.max = Math.ceil(duracion);
  barra.value = Math.floor(audio.currentTime);
  tiempo.textContent = reloj(audio.currentTime);
  total.textContent = reloj(Math.round(duracion));
  barra.setAttribute('aria-valuetext', tiempo.textContent + ' de ' + total.textContent);
}

function estado() {
  const suena = !audio.paused && !audio.ended && aviso.hidden;
  boton.setAttribute('aria-pressed', String(suena));
  boton.setAttribute('aria-label', (suena ? 'Pausar ' : 'Escuchar ') + titulo.textContent);
}

function fallo() {
  aviso.hidden = false;
  estado();
}

boton.addEventListener('click', () => {
  if (!audio.paused && aviso.hidden) return audio.pause();
  if (!aviso.hidden) audio.load();
  aviso.hidden = true;
  audio.play().catch(error => { if (error.name !== 'AbortError') fallo(); });
});
barra.addEventListener('input', () => { audio.currentTime = Number(barra.value); });
audio.addEventListener('timeupdate', actualizarTiempo);
audio.addEventListener('durationchange', actualizarTiempo);
audio.addEventListener('play', estado);
audio.addEventListener('pause', estado);
audio.addEventListener('error', fallo);
audio.addEventListener('ended', () => {
  estado();
  if (pendiente) mostrar(pendiente);
});

// La portada funciona con los controles nativos si no se carga el módulo.
audio.hidden = true;
controles.hidden = false;

function mostrar(episodio) {
  const cambia = episodio.audio !== audio.querySelector('source').src;
  // No sustituir el audio que alguien está escuchando o ha dejado en pausa.
  if (cambia && !audio.ended && (!audio.paused || audio.currentTime > 0)) {
    pendiente = episodio;
    etiqueta.textContent = 'Pódcast Vuelve la Luz';
    return;
  }
  pendiente = null;
  if (cambia) {
    const fuente = document.createElement('source');
    fuente.src = episodio.audio;
    audio.replaceChildren(fuente);
    audio.load();
    aviso.hidden = true;
    barra.disabled = true;
    barra.value = 0;
    barra.removeAttribute('aria-valuetext');
    tiempo.textContent = '00:00';
    total.textContent = episodio.duracion ? reloj(episodio.duracion) : '';
  }
  titulo.textContent = episodio.titulo.replace(/\s+\|\s+Meditación guiada$/i, '');
  resumen.textContent = episodio.resumen;
  resumen.hidden = !episodio.resumen;
  spotify.href = episodio.spotify || 'https://open.spotify.com/show/0ACIaTGMEiwe9MyrIYH69s';
  etiqueta.textContent = 'Último episodio del pódcast';
  estado();
}

// leerCanal descarta los audios futuros y ordena todas las secciones por fecha.
const intervalo = 5 * 60 * 1000;
let consultado = 0;
let temporizador;
async function consultar() {
  if (document.hidden || Date.now() - consultado < intervalo) return;
  consultado = Date.now();
  clearTimeout(temporizador);
  try {
    const respuesta = await fetch('https://vuelve-la-luz-beta.vercel.app/api/podcast', {
      credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(12000)
    });
    if (!respuesta.ok) throw new Error();
    const [ultimo] = leerCanal(await respuesta.json());
    if (!ultimo) throw new Error();
    mostrar(ultimo);
  } catch {
    // Conservar la última escucha disponible sin presentarla como una novedad verificada.
    etiqueta.textContent = 'Pódcast Vuelve la Luz';
  } finally {
    temporizador = setTimeout(consultar, intervalo);
  }
}
document.addEventListener('visibilitychange', consultar);
window.addEventListener('pageshow', consultar);
consultar();
