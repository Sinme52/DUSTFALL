// Cache only the static game files. Save data stays in localStorage.
const cacheName = 'dustfall-sortie-v10';
const assets = [
  'index.html', 'style.css', 'story.js', 'camera.js', 'effects.js', 'assets/plumes.webp', 'stage.js', 'flight.js', 'fleet.js', 'aftermath.js', 'game.js', 'battle.js', 'hero.js', 'title.js', 'poses.js', 'archive.js', 'armory.js', 'media.js', 'bank.js', 'audio.js', 'comms.js', 'assets/comm.webp', 'main.js',
  'assets/cover.webp', 'assets/dunes.webp', 'assets/models.webp', 'assets/desert.webp', 'assets/sector.webp'
].map(path => new URL(path, self.registration.scope).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(assets)));
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const key = request.url === self.registration.scope ? assets[0] : request.url;
  if (!assets.includes(key)) return;
  event.respondWith(loadGameFile(request, key));
});

async function loadGameFile(request, key) {
  let response;
  try {
    response = await fetch(request);
    if (response.status < 500) return response;
  } catch (error) {
    // A connection failure can produce no HTTP response at all.
  }
  const saved = await caches.match(key, {cacheName});
  return saved || response || Response.error();
}
