// Bump the version whenever a cached file changes, so installed apps update.
const PREFIX = 'sillytunes-';
const CACHE = `${PREFIX}v3`;

const ANIMALS = ['cat', 'dog', 'cow', 'horse', 'pig', 'sheep', 'rooster', 'hen', 'frog', 'bird', 'crow', 'cricket'];
const SOUNDS = ['cat_meow', 'dog_bark', 'cow_moo', 'horse_neigh', 'pig_oink', 'sheep_bleat', 'rooster',
  'hen_cluck', 'frog_croak', 'bird_chirp', 'crow_caw', 'cricket_chirp'];

const ASSETS = [
  './',
  'index.html',
  'styles.css',
  'app.js',
  'manifest.webmanifest',
  'favicon.png',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  ...ANIMALS.map((id) => `icons/${id}.svg`),
  ...SOUNDS.map((name) => `audio/${name}.mp3`),
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) =>
    cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  // The origin may be shared (e.g. GitHub Pages): only delete our own caches.
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys
      .filter((key) => key.startsWith(PREFIX) && key !== CACHE)
      .map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') self.skipWaiting();
});

// Media elements (notably in Safari) require 206 responses to Range requests.
async function partial(response, range) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || (!match[1] && !match[2])) return response;
  const body = await response.blob();
  const start = match[1] ? Number(match[1]) : Math.max(body.size - Number(match[2]), 0);
  const end = match[1] && match[2] ? Math.min(Number(match[2]), body.size - 1) : body.size - 1;
  if (start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${body.size}` } });
  }
  const headers = new Headers(response.headers);
  headers.set('Content-Range', `bytes ${start}-${end}/${body.size}`);
  headers.set('Content-Length', end - start + 1);
  return new Response(body.slice(start, end + 1), { status: 206, headers });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;

  event.respondWith(caches.open(CACHE).then(async (cache) => {
    const cached = await cache.match(request, { ignoreSearch: request.mode === 'navigate' });
    if (!cached) return fetch(request);
    const range = request.headers.get('range');
    return range ? partial(cached, range) : cached;
  }));
});
