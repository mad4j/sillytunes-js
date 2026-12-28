// To add an animal: add it here, then list its two files in sw.js.
const ANIMALS = [
  { id: 'cat', name: 'Gatto', sound: 'cat_meow' },
  { id: 'dog', name: 'Cane', sound: 'dog_bark' },
  { id: 'cow', name: 'Mucca', sound: 'cow_moo' },
  { id: 'horse', name: 'Cavallo', sound: 'horse_neigh' },
  { id: 'pig', name: 'Maiale', sound: 'pig_oink' },
  { id: 'sheep', name: 'Pecora', sound: 'sheep_bleat' },
  { id: 'rooster', name: 'Gallo', sound: 'rooster' },
  { id: 'hen', name: 'Gallina', sound: 'hen_cluck' },
  { id: 'frog', name: 'Rana', sound: 'frog_croak' },
  { id: 'bird', name: 'Uccellino', sound: 'bird_chirp' },
  { id: 'crow', name: 'Corvo', sound: 'crow_caw' },
  { id: 'cricket', name: 'Grillo', sound: 'cricket_chirp' },
  { id: 'donkey', name: 'Asino', sound: 'donkey_bray' },
  { id: 'duck', name: 'Anatra', sound: 'duck_quack' },
  { id: 'goat', name: 'Capra', sound: 'goat_bleat' },
  { id: 'owl', name: 'Gufo', sound: 'owl_hoot' },
  { id: 'lion', name: 'Leone', sound: 'lion_roar' },
  { id: 'elephant', name: 'Elefante', sound: 'elephant_trumpet' },
];

const snackbar = document.getElementById('snackbar');
let snackbarTimer;

function showSnackbar(message, actionLabel, onAction) {
  clearTimeout(snackbarTimer);
  const button = snackbar.querySelector('button');
  snackbar.querySelector('span').textContent = message;
  button.hidden = !actionLabel;
  button.textContent = actionLabel || '';
  button.onclick = onAction || null;
  snackbar.hidden = false;
  if (!actionLabel) snackbarTimer = setTimeout(() => { snackbar.hidden = true; }, 4000);
}

function addRipple(card, event) {
  const rect = card.getBoundingClientRect();
  const size = 2 * Math.hypot(rect.width, rect.height);
  // Keyboard activation has no pointer position, so start from the center.
  const x = event.detail ? event.clientX - rect.left : rect.width / 2;
  const y = event.detail ? event.clientY - rect.top : rect.height / 2;
  const ripple = document.createElement('i');
  ripple.className = 'ripple';
  ripple.style.cssText = `width:${size}px;height:${size}px;left:${x - size / 2}px;top:${y - size / 2}px`;
  ripple.addEventListener('animationend', () => ripple.remove());
  card.append(ripple);
}

// Web Audio plays already decoded clips, while <audio> elements may still have
// to load or wake up on the first tap.
const audioContext = new AudioContext();
// Keep iOS audible when the ringer switch is on silent.
if (navigator.audioSession) navigator.audioSession.type = 'playback';

async function loadClip(sound) {
  const response = await fetch(`audio/${sound}.mp3`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return audioContext.decodeAudioData(await response.arrayBuffer());
}

function createCard({ id, name, sound }) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'card';
  card.dataset.animal = id;
  card.setAttribute('aria-label', name);

  const image = document.createElement('img');
  image.src = `icons/${id}.svg`;
  image.alt = '';
  card.append(image);

  let clip;
  const load = () => {
    clip = loadClip(sound);
    // Forget failures, so that the next tap retries.
    clip.catch(() => { clip = null; });
  };
  load();

  let source;
  let frame;
  let lastTap = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    card.classList.remove('playing');
    card.style.removeProperty('--progress');
    if (!source) return;
    source.onended = null;
    source.stop();
    source = null;
  };
  const play = (buffer) => {
    stop();
    source = audioContext.createBufferSource();
    source.buffer = buffer;
    source.connect(audioContext.destination);
    source.onended = stop;
    source.start();
    card.classList.add('playing');
    const startedAt = audioContext.currentTime;
    const update = () => {
      const progress = (audioContext.currentTime - startedAt) / buffer.duration;
      card.style.setProperty('--progress', Math.min(progress, 1));
      frame = requestAnimationFrame(update);
    };
    update();
  };

  card.addEventListener('click', async (event) => {
    addRipple(card, event);
    const tap = ++lastTap;
    // Autoplay policies require resuming synchronously within the tap.
    const resumed = audioContext.resume();
    if (!clip) load();
    try {
      const [buffer] = await Promise.all([clip, resumed]);
      // Taps made while loading must not start the clip more than once.
      if (tap === lastTap) play(buffer);
    } catch (error) {
      console.error(error);
      showSnackbar(`Impossibile riprodurre: ${name}`);
    }
  });

  return card;
}

document.getElementById('animals').append(...ANIMALS.map(createCard));

const installButton = document.getElementById('install');
let installPrompt;

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event;
  installButton.hidden = false;
});

installButton.addEventListener('click', () => {
  installButton.hidden = true;
  installPrompt.prompt();
});

window.addEventListener('appinstalled', () => { installButton.hidden = true; });

const fullscreenButton = document.getElementById('fullscreen');
// Not available everywhere, e.g. Safari on iPhone.
fullscreenButton.hidden = !document.fullscreenEnabled;

fullscreenButton.addEventListener('click', () => {
  const toggled = document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
  toggled.catch((error) => console.error(error));
});

document.addEventListener('fullscreenchange', () => {
  const label = document.fullscreenElement ? 'Esci da schermo intero' : 'Schermo intero';
  fullscreenButton.setAttribute('aria-label', label);
  fullscreenButton.title = label;
  fullscreenButton.classList.toggle('active', Boolean(document.fullscreenElement));
});

const wakeLockButton = document.getElementById('wake-lock');
let keepAwake = false;
let wakeLock = null;
wakeLockButton.hidden = !('wakeLock' in navigator);

function setKeepAwake(enabled) {
  keepAwake = enabled;
  wakeLockButton.classList.toggle('active', enabled);
  wakeLockButton.setAttribute('aria-pressed', enabled);
  if (!enabled) {
    wakeLock?.release();
    wakeLock = null;
  }
}

async function acquireWakeLock() {
  try {
    const sentinel = await navigator.wakeLock.request('screen');
    // Toggled off, or already acquired by another call, while waiting.
    if (!keepAwake || (wakeLock && !wakeLock.released)) {
      sentinel.release();
      return;
    }
    wakeLock = sentinel;
    // The system may drop the lock (e.g. low battery). Hidden pages lose it too,
    // but those get it back as soon as they are visible again.
    sentinel.addEventListener('release', () => {
      if (sentinel === wakeLock && document.visibilityState === 'visible') setKeepAwake(false);
    });
  } catch (error) {
    console.error(error);
    if (!keepAwake || document.visibilityState !== 'visible') return;
    setKeepAwake(false);
    showSnackbar('Impossibile tenere acceso lo schermo');
  }
}

wakeLockButton.addEventListener('click', () => {
  setKeepAwake(!keepAwake);
  if (keepAwake) acquireWakeLock();
});

document.addEventListener('visibilitychange', () => {
  if (keepAwake && document.visibilityState === 'visible') acquireWakeLock();
});

const about = document.getElementById('about');
document.getElementById('version').textContent = `Versione ${APP_VERSION} (build ${APP_BUILD})`;
document.getElementById('info').addEventListener('click', () => about.showModal());
// The content covers the whole dialog, so only backdrop clicks target it.
about.addEventListener('click', (event) => {
  if (event.target === about) about.close();
});

if ('serviceWorker' in navigator) {
  let hasController = Boolean(navigator.serviceWorker.controller);
  let reloading = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // The first install also fires this event: only reload on updates.
    if (!hasController) {
      hasController = true;
      return;
    }
    if (reloading) return;
    reloading = true;
    location.reload();
  });

  // Also check version.js, imported by the worker, without the HTTP cache.
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((registration) => {
    const offerUpdate = (worker) => {
      showSnackbar('Nuova versione disponibile', 'Aggiorna', () => worker.postMessage('skipWaiting'));
    };
    if (registration.waiting) offerUpdate(registration.waiting);
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      worker.addEventListener('statechange', () => {
        if (worker.state !== 'installed') return;
        if (navigator.serviceWorker.controller) offerUpdate(worker);
        else showSnackbar('Pronta per funzionare offline');
      });
    });
  }).catch((error) => console.error('Service worker registration failed', error));
}
