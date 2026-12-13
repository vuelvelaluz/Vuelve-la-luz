// El tipo de episodio de iTunes (full, bonus, trailer) no indica si es una práctica.
const limpiar = texto => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const etiqueta = /^\s*(?:\[(meditacion|reflexion)\]|#(meditacion|reflexion)\b)/i;
const reflexion = /\b(reflexion(?:es)?|aprendizajes?|masterclass|clase magistral|entrevista|conversacion|charla|relato|historia|lo que aprendi)\b/;
const practica = /\b(meditacion(?:es)?|(?:visualizacion|pausa|relajacion|respiracion) guiada|respiracion (?:alterna|consciente|profunda|diafragmatica|cuadrada)|pranayama|nadi shodhana|yoga nidra|escaneo corporal|practica (?:guiada|de (?:respiracion|mindfulness|atencion plena))|vamos a meditar|te (?:guio en esta practica|invito a meditar)|ejercicio de (?:respiracion|relajacion|atencion plena))\b/;

export function seccion(titulo, descripcion) {
  // Una indicación expresa en Spotify permite corregir el resultado sin editar la web.
  const tipo = limpiar(descripcion).match(etiqueta) || limpiar(titulo).match(etiqueta);
  if (tipo) return (tipo[1] || tipo[2]) === 'meditacion' ? 'meditaciones' : 'reflexiones';
  if (/^(meditacion|meditaciones|respiracion|relajacion|visualizacion|mindfulness|practica guiada)\b/.test(limpiar(titulo))) return 'meditaciones';
  if (reflexion.test(limpiar(titulo))) return 'reflexiones';
  if (practica.test(limpiar(titulo))) return 'meditaciones';
  // En las descripciones importa qué se presenta primero. Una meditación
  // puede invitar a tener una conversación, y una charla puede tratar de meditar.
  const inicio = limpiar(descripcion.slice(0, 500));
  const guia = inicio.search(practica);
  const relato = inicio.search(reflexion);
  return guia >= 0 && (relato < 0 || guia < relato) ? 'meditaciones' : 'reflexiones';
}

export function segundos(valor) {
  if (!/^\d+(?::[0-5]?\d){0,2}$/.test(valor)) return 0;
  const n = valor.split(':').reduce((s, parte) => 60 * s + Number(parte), 0);
  return Number.isSafeInteger(n) ? n : 0;
}

function textoPlano(html) {
  // El contenido de la plantilla es inerte. Solo se usa el texto, nunca los nodos del RSS.
  const plantilla = document.createElement('template');
  plantilla.innerHTML = html.replace(/<br\s*\/?>|<\/(?:p|li|div)>/gi, '\n');
  plantilla.content.querySelectorAll('script,style,iframe').forEach(el => el.remove());
  return plantilla.content.textContent.trim();
}

function sinEtiqueta(texto) {
  const marca = limpiar(texto).match(etiqueta);
  return (marca ? texto.slice(marca[0].length).replace(/^[\s·:|—–-]+/, '') : texto).trim();
}

function enlace(valor, audio = false) {
  try {
    const url = new URL(valor);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return '';
    if (audio) {
      if (url.hostname === 'anchor.fm' && url.pathname.startsWith('/s/11b5d5c48/podcast/play/')) return url.href;
      if (url.hostname.endsWith('.spotifycdn.com') || url.hostname.endsWith('.scdn.co')) return url.href;
    } else {
      if (url.hostname === 'open.spotify.com' && /^\/episode\/[a-zA-Z0-9]+/.test(url.pathname)) return url.href;
      if (['podcasters.spotify.com', 'creators.spotify.com'].includes(url.hostname) &&
          /^\/pod\/(?:show|profile)\/vuelve-la-luz7\/episodes\//.test(url.pathname)) return url.href;
    }
  } catch { /* Una URL incorrecta no debe ocultar el resto del canal. */ }
  return '';
}

export function leerCanal({ rss, apple = {} }) {
  if (typeof rss !== 'string' || /<!DOCTYPE/i.test(rss)) throw new Error('Canal no válido');
  const xml = new DOMParser().parseFromString(rss, 'application/xml');
  const canal = xml.querySelector('rss > channel');
  if (xml.querySelector('parsererror') || canal?.querySelector('title')?.textContent.trim() !== 'Vuelve la Luz') {
    throw new Error('Canal no disponible');
  }
  const episodios = [];
  for (const item of canal.querySelectorAll('item')) {
    const campo = nombre => item.getElementsByTagName(nombre)[0]?.textContent.trim() || '';
    const itunes = nombre => item.getElementsByTagNameNS('http://www.itunes.com/dtds/podcast-1.0.dtd', nombre)[0]?.textContent.trim() || '';
    const id = campo('guid');
    const titulo = campo('title');
    const fecha = Date.parse(campo('pubDate'));
    const archivo = item.querySelector('enclosure');
    const audio = enlace(archivo?.getAttribute('url'), true);
    if (!id || !titulo || !audio || !Number.isFinite(fecha) || fecha > Date.now() ||
        !archivo.getAttribute('type')?.startsWith('audio/') || /^(yes|true)$/i.test(itunes('block'))) continue;
    const descripcion = textoPlano(campo('description') || itunes('summary'));
    const intro = sinEtiqueta(descripcion).split(/\n+/)[0].replace(/\s+/g, ' ');
    const appleId = apple[id];
    episodios.push({
      id, fecha, audio, titulo: sinEtiqueta(titulo) || titulo,
      seccion: seccion(titulo, descripcion),
      resumen: intro.length > 220 ? intro.slice(0, 217).replace(/\s+\S*$/, '') + '…' : intro,
      duracion: segundos(itunes('duration')),
      spotify: enlace(campo('link')),
      apple: Number.isSafeInteger(appleId) && appleId > 0
        ? 'https://podcasts.apple.com/es/podcast/vuelve-la-luz/id6846817538?i=' + appleId : ''
    });
  }
  return episodios.sort((a, b) => b.fecha - a.fecha);
}
