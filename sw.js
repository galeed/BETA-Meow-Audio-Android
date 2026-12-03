/* =========================================================
   MEOW AUDIO APP — Service Worker v10.1
   Estrategia:
   - App shell (HTML/CSS/JS/iconos/fuentes): cache-first
   - Recursos externos (CDN): stale-while-revalidate
   - Audios locales: nunca se cachean (van por IndexedDB)
   ========================================================= */

const CACHE_NAME = 'meow-audio-v9.8.1';
const RUNTIME_CACHE = 'meow-runtime-v9.8.1';

// Archivos del app shell que SIEMPRE deben estar disponibles offline
const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.json',
  './favicon-16x16.png',
  './favicon-32x32.png',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-192-maskable.png',
  './icon-512.png',
  './icon-512-maskable.png',
  'https://cdnjs.cloudflare.com/ajax/libs/jsmediatags/3.9.5/jsmediatags.min.js',
  'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;600;700&family=Share+Tech+Mono&display=swap'
];

// Instalación: precachear el app shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        return Promise.all(
          APP_SHELL.map((url) =>
            cache.add(url).catch((err) => {
              console.warn('[SW] No se pudo cachear:', url, err);
            })
          )
        );
      })
      .then(() => self.skipWaiting())
  );
});

// Activación: limpiar cachés antiguas
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key !== RUNTIME_CACHE)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// Fetch: estrategia según tipo de recurso
self.addEventListener('fetch', (event) => {
  const req = event.request;

  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Ignorar blob:, data:, chrome-extension:
  if (!url.protocol.startsWith('http')) return;

  // Nunca interceptar audios locales
  if (req.destination === 'audio') return;

  // Peticiones de navegación (HTML) → network-first con fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Recursos del mismo origen → cache-first
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req)
          .then((res) => {
            if (!res || res.status !== 200) return res;
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
            return res;
          })
          .catch(() => cached);
      })
    );
    return;
  }

  // Recursos externos → stale-while-revalidate
  event.respondWith(
    caches.open(RUNTIME_CACHE).then((cache) =>
      cache.match(req).then((cached) => {
        const fetchPromise = fetch(req)
          .then((res) => {
            if (res && res.status === 200) {
              cache.put(req, res.clone());
            }
            return res;
          })
          .catch(() => cached);
        return cached || fetchPromise;
      })
    )
  );
});

// Mensajes desde el cliente
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (event.data && event.data.type === 'ENABLE_OFFLINE') {
    console.log('[SW] Modo offline activado por el usuario');
  }
  if (event.data && event.data.type === 'DISABLE_OFFLINE') {
    console.log('[SW] Modo offline desactivado');
  }
});

// ============================================================
// MEOW AUDIO v10.1 — LÓGICA DE ASCII Y GLITCH
// ============================================================
const asciiToggle = document.getElementById('asciiToggle');
const glitchToggle = document.getElementById('glitchToggle');

// --- 1. Fondo ASCII ---
let asciiEnabled = localStorage.getItem('meowAsciiEnabled') !== 'false'; // Por defecto ON

function applyAsciiMode(enabled) {
  if (enabled) {
    document.body.classList.remove('no-ascii');
    if (asciiToggle) asciiToggle.checked = true;
  } else {
    document.body.classList.add('no-ascii');
    if (asciiToggle) asciiToggle.checked = false;
  }
  localStorage.setItem('meowAsciiEnabled', String(enabled));
}

if (asciiToggle) {
  asciiToggle.checked = asciiEnabled;
  applyAsciiMode(asciiEnabled);

  asciiToggle.addEventListener('change', () => {
    asciiEnabled = asciiToggle.checked;
    applyAsciiMode(asciiEnabled);
    showToast(asciiEnabled ? '🔠 Fondo ASCII activado' : '🔠 Fondo ASCII desactivado');
  });
}

// --- 2. Efecto Glitch ---
let glitchEnabled = localStorage.getItem('meowGlitchEnabled') === 'true'; // Por defecto OFF

function applyGlitchMode(enabled) {
  if (enabled) {
    document.body.classList.add('glitch-active');
    if (glitchToggle) glitchToggle.checked = true;
  } else {
    document.body.classList.remove('glitch-active');
    if (glitchToggle) glitchToggle.checked = false;
  }
  localStorage.setItem('meowGlitchEnabled', String(enabled));
}

if (glitchToggle) {
  glitchToggle.checked = glitchEnabled;
  applyGlitchMode(glitchEnabled);

  glitchToggle.addEventListener('change', () => {
    glitchEnabled = glitchToggle.checked;
    applyGlitchMode(glitchEnabled);
    showToast(glitchEnabled ? '👾 Glitch activado' : '👾 Glitch desactivado');
  });
}