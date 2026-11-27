/**
 * service-worker.js — PatrónAI Pro PWA
 * Cachea assets estáticos para modo offline.
 * Versión: debe actualizarse en cada deploy para invalidar caché.
 */

const CACHE_STATIC = 'patronai-static-v155';

// Assets que se cachean en la instalación
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/css/styles.css',
  '/css/monetization.css',
  '/js/constants.js',
  '/js/svg-utils.js',
  '/js/grading.js',
  '/js/instructions.js',
  '/js/share.js',
  '/js/pattern-engine.js',
  '/js/custom-garments.js',
  '/js/image-library.js',
  '/js/pdf-export.js',
  '/js/atelier.js',
  '/js/atelier-ui.js',
  '/js/firebase-config.js',
  '/js/auth-tier.js',
  '/js/payment.js',
  '/js/affiliate.js',
  '/js/atelier-panel.js',
  '/js/drafter-ui.js',
  '/js/pattern-drafter.js',
  '/js/app.js',
  '/js/patterns/franela.js',
  '/js/patterns/blusa.js',
  '/js/patterns/camisa.js',
  '/js/patterns/falda.js',
  '/js/patterns/vestido.js',
  '/js/patterns/pantalon.js',
  '/js/patterns/short.js',
  '/js/patterns/blazer.js',
  '/js/patterns/chaleco.js',
  '/js/patterns/falda-lapiz.js',
  '/js/patterns/vestido-cruzado.js',
  '/js/clients.js',
  '/js/measurement-profiles.js',
  '/js/saved-patterns.js',
  '/js/measure-table.js',
  '/js/sistemas/sistemas-ui.js',
  '/js/mi-tienda.js',
  '/js/mi-tienda-ui.js',
  '/js/toolbar-config.js',
  '/js/bloques.js',
  '/js/bloques-ui.js',
  '/js/pizarra.js',
  '/js/pizarra-ui.js',
  '/js/mis-sistemas.js',
  '/js/mis-sistemas-ui.js',
  '/js/materiales.js',
  '/js/materiales-ui.js',
  '/js/notas-usuario.js',
  '/js/wizard.js',
  '/js/pattern-grading.js',
  '/js/piece-bases.js',
  '/js/entrevista-sistema.js',
  '/js/help-panel.js',
  '/js/paywall.js',
  '/js/jspdf.umd.min.js',
  '/js/manuals.js',
  '/js/manuals-ui.js',
  '/tienda.html',
  '/js/tienda.js',
  '/admin.html',
  '/js/tienda-admin.js',
  '/marketplace.html',
  '/js/marketplace.js',
  '/js/resenas.js',
];

// URLs que NUNCA se cachean (siempre van a la red)
const NEVER_CACHE = [
  '/api/',
  'firestore.googleapis.com',
  'identitytoolkit.googleapis.com',
  'stripe.com',
  'js.stripe.com',
];

function shouldNeverCache(url) {
  return NEVER_CACHE.some(pattern => url.includes(pattern));
}

// ── Instalación: cachear assets estáticos ────────────────────────
self.addEventListener('install', event => {
  console.log('[SW] Instalando PatrónAI v155...');
  event.waitUntil(
    caches.open(CACHE_STATIC).then(cache => {
      return cache.addAll(STATIC_ASSETS);
    }).then(() => {
      console.log('[SW] Assets cacheados ✓');
      return self.skipWaiting();
    })
  );
});

// ── Activación: limpiar cachés viejas ────────────────────────────
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys
          .filter(key => key !== CACHE_STATIC)
          .map(key => {
            console.log('[SW] Eliminando caché vieja:', key);
            return caches.delete(key);
          })
      );
    }).then(() => self.clients.claim())
  );
});

// ── Fetch: network-first para HTML/JS/CSS (siempre código fresco),
//          cache-first solo como respaldo si la red falla ──────────
self.addEventListener('fetch', event => {
  const url = event.request.url;

  // Ignorar esquemas no-http (chrome-extension://, etc.)
  if (!url.startsWith('http')) return;

  // Nunca cachear APIs, Firebase, Stripe
  if (shouldNeverCache(url)) {
    event.respondWith(fetch(event.request));
    return;
  }

  // Solo cachear GET
  if (event.request.method !== 'GET') return;

  const isCodeAsset = event.request.destination === 'document' ||
    /\.(js|css)(\?.*)?$/.test(url);

  if (isCodeAsset) {
    // Network-first: siempre intenta traer la versión nueva primero.
    // Solo cae a caché si no hay conexión (modo offline).
    event.respondWith(
      fetch(event.request).then(response => {
        if (response && response.status === 200 && response.type !== 'opaque') {
          const clone = response.clone();
          caches.open(CACHE_STATIC).then(cache => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => {
        return caches.match(event.request).then(cached => {
          if (cached) return cached;
          if (event.request.destination === 'document') return caches.match('/index.html');
        });
      })
    );
    return;
  }

  // Resto de assets (imágenes, fuentes, etc.): cache-first está bien,
  // cambian poco entre deploys.
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;

      return fetch(event.request).then(response => {
        if (!response || response.status !== 200 || response.type === 'opaque') {
          return response;
        }
        const clone = response.clone();
        caches.open(CACHE_STATIC).then(cache => cache.put(event.request, clone));
        return response;
      }).catch(() => {
        if (event.request.destination === 'document') {
          return caches.match('/index.html');
        }
      });
    })
  );
});

// ── Mensaje desde la app para forzar actualización ──────────────
self.addEventListener('message', event => {
  if (event.data?.action === 'skipWaiting') {
    self.skipWaiting();
  }
});
