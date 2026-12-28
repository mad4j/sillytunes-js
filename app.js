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

function createCard({ id, name, sound }) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'card';
  card.dataset.animal = id;

  const image = document.createElement('img');
  image.src = `icons/${id}.svg`;
  image.alt = '';
  const label = document.createElement('span');
  label.textContent = name;
  card.append(image, label);

  const audio = new Audio(`audio/${sound}.mp3`);
  audio.preload = 'auto';

  let frame;
  const update = () => {
    card.style.setProperty('--progress', audio.currentTime / audio.duration || 0);
    frame = requestAnimationFrame(update);
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    card.classList.remove('playing');
    card.style.removeProperty('--progress');
  };
  audio.addEventListener('playing', () => {
    cancelAnimationFrame(frame);
    card.classList.add('playing');
    update();
  });
  audio.addEventListener('ended', stop);
  audio.addEventListener('pause', stop);

  card.addEventListener('click', (event) => {
    addRipple(card, event);
    if (audio.error) audio.load();
    audio.currentTime = 0;
    audio.play().catch((error) => {
      if (error.name !== 'AbortError') showSnackbar(`Impossibile riprodurre: ${name}`);
    });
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

  navigator.serviceWorker.register('sw.js').then((registration) => {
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
