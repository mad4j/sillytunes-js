// Bump the version whenever a cached file changes, so installed apps update.
const PREFIX = 'sillytunes-';
const CACHE = `${PREFIX}v5`;

const ANIMALS = ['cat', 'dog', 'cow', 'horse', 'pig', 'sheep', 'rooster', 'hen', 'frog', 'bird', 'crow', 'cricket',
  'donkey', 'duck', 'goat', 'owl', 'lion', 'elephant'];
const SOUNDS = ['cat_meow', 'dog_bark', 'cow_moo', 'horse_neigh', 'pig_oink', 'sheep_bleat', 'rooster',
  'hen_cluck', 'frog_croak', 'bird_chirp', 'crow_caw', 'cricket_chirp',
  'donkey_bray', 'duck_quack', 'goat_bleat', 'owl_hoot', 'lion_roar', 'elephant_trumpet'];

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

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;

  event.respondWith(caches.open(CACHE).then(async (cache) => {
    const cached = await cache.match(request, { ignoreSearch: request.mode === 'navigate' });
    return cached || fetch(request);
  }));
});
