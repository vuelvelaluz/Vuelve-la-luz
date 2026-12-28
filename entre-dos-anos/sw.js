const nombre='vll-entre-2027-v11'
const url=new URL(self.registration.scope)
const core=['./','index.html','app.webmanifest','cabecera.svg','flor.svg','icon-192.png','icon-512.png','mazo.js','cuaderno.js?ed=11','muestra.js','ritual.js?ed=11','cartita.css?ed=11','ritual.css?ed=9','ciclo.css?ed=9','fonts/nunito-sans-normal.woff2','fonts/fraunces-normal.woff2','fonts/fraunces-italic.woff2','reverso-flor-de-la-vida-original.jpeg','cartas/01.webp','cartas/18.webp','cartas/29.webp','cartas/41.webp','cartas/42.webp']
self.addEventListener('install',e=>e.waitUntil(caches.open(nombre).then(c=>c.addAll(core.map(file=>new Request(new URL(file,url),{cache:"reload"})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('vll-entre-')&&n!==nombre).map(n=>caches.delete(n))))))
self.addEventListener('fetch',e=>{
 let u=new URL(e.request.url)
 if(e.request.method!=='GET'||u.origin!==url.origin||!u.pathname.startsWith(url.pathname)||u.hash||e.request.headers.has('range'))return
 if(!core.map(s=>new URL(s,url).href).includes(u.href))return
 e.respondWith(fetch(e.request,{cache:'no-cache'}).catch(()=>caches.match(e.request)))
})
