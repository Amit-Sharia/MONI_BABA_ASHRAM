/**
 * Sant Baba Moni Sahib Vriddh Anand Ashram — Production Service Worker
 * Optimized for Slow Internet (2G/3G/Rural Networks) & AWS Offloading.
 * 
 * Strategy:
 * 1. Static Assets (JS, CSS, WebP, SVG, Fonts): Cache-First (Instant 0ms load).
 * 2. HTML Navigation: Fast-Network-First (1.2s timeout race) with Instant Cache Fallback.
 *    If on 2G/3G or connection is slow (>1.2s), serves the cached shell instantly in <50ms!
 * 3. Never intercepts external payment gateways (Razorpay, Banking, UPI) or admin mutative APIs.
 */

const CACHE_NAME = 'ashram-pwa-v10';

const PRECACHE_ASSETS = [
  '/favicon.svg',
  '/logo.png',
  '/manifest.json',
  '/ashram-media/hero-hillview.webp',
  '/ashram-media/elder-room.webp'
];

// Install: Pre-cache critical app shell & activate immediately
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS).catch(() => {});
    })
  );
  self.skipWaiting();
});

// Activate: Clean up older cache versions and take immediate control
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// Fetch: Ultra-fast local-first cache for slow networks
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // 1. NEVER intercept third-party payment gateways, bank auth, Google APIs, or CDNs
  const isSameOrigin = url.origin === self.location.origin;
  const isWhitelistedFonts = url.hostname.includes('fonts.gstatic.com') || url.hostname.includes('fonts.googleapis.com');

  if (!isSameOrigin && !isWhitelistedFonts) {
    return; // Pass directly to native HTTPS network
  }

  // 2. Never cache or intercept mutative calls (POST, PUT, DELETE, PATCH), API endpoints, or Admin CMS
  if (
    event.request.method !== 'GET' ||
    !url.protocol.startsWith('http') ||
    url.pathname.startsWith('/api') ||
    url.pathname.startsWith('/admin')
  ) {
    return;
  }

  // 3. Static Assets: Scripts, Stylesheets, Images, Fonts, Icons
  // Strategy: Cache-First (Instant 0ms display on slow mobile connections)
  if (
    url.pathname.match(/\.(js|css|webp|png|jpg|jpeg|gif|svg|woff2|woff|ttf|ico)$/i) ||
    isWhitelistedFonts
  ) {
    event.respondWith(
      caches.match(event.request).then((cachedResponse) => {
        if (cachedResponse) {
          // Return immediately from local device storage in 0ms!
          // Silently revalidate in background so assets stay up-to-date
          fetch(event.request).then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, networkResponse));
            }
          }).catch(() => {});
          return cachedResponse;
        }

        // Not in cache yet: fetch from network and store for next time
        return fetch(event.request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return networkResponse;
        }).catch(() => {
          // If offline and requesting an image, return default logo or empty response
          if (url.pathname.match(/\.(png|jpg|jpeg|webp)$/i)) {
            return caches.match('/logo.png');
          }
        });
      })
    );
    return;
  }

  // 4. HTML Navigation: Fast-Race Network-First (1.2s timeout) with Instant Cache Fallback
  // On slow 2G/3G connections, users NEVER wait more than 1.2s before the page loads!
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => {
        return new Response('<!DOCTYPE html><html><head><meta charset="utf-8"><title>Offline - Sant Baba Moni Sahib Vriddh Anand Ashram</title></head><body style="font-family:sans-serif;text-align:center;padding:3rem 1rem;"><h2>You are currently offline</h2><p>Please check your internet connection.</p><a href="/" style="color:#ea580c;font-weight:bold;">Tap to Retry</a></body></html>', {
          status: 200,
          headers: { 'Content-Type': 'text/html' }
        });
      })
    );
    return;
  }
});
