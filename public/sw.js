const CACHE_NAME = 'smp-pgri-japah-v2';
const STATIC_ASSETS = [
  '/',
  '/manifest.webmanifest',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/icon-maskable-512x512.png',
  '/icons/apple-touch-icon.png',
  '/icons/logo.png',
  '/favicon.ico'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  // Hanya tangani request GET ke origin yang sama atau aset statis
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // Jangan cache request API dinamis agar data presensi selalu realtime
  if (url.pathname.startsWith('/api/')) {
    return;
  }

  // Network First dengan Fallback ke Cache & Auto-Recovery 494
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
          return networkResponse;
        }

        // Jika server mengembalikan 494 (Header/Cookie Terlalu Besar) saat membuka halaman di HP
        if (
          networkResponse &&
          (networkResponse.status === 494 || networkResponse.status === 431) &&
          event.request.mode === 'navigate'
        ) {
          return new Response(
            `<!DOCTYPE html>
            <html lang="id">
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1">
              <title>Pembersihan Sesi...</title>
              <style>
                body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0f172a; color: white; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; box-sizing: border-box; text-align: center; }
                .card { background: #1e293b; border: 1px solid #334155; border-radius: 24px; padding: 32px 24px; max-width: 360px; width: 100%; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.5); }
                .icon { font-size: 40px; margin-bottom: 12px; }
                h3 { margin: 0 0 8px 0; font-size: 18px; font-weight: 800; }
                p { color: #94a3b8; font-size: 13px; margin: 0 0 20px 0; line-height: 1.5; }
                button { background: #2563eb; color: white; border: none; border-radius: 14px; padding: 12px; font-size: 14px; font-weight: 700; width: 100%; cursor: pointer; }
              </style>
            </head>
            <body>
              <div class="card">
                <div class="icon">🔄</div>
                <h3>Pembaruan Sesi Aplikasi</h3>
                <p>Membersihkan cookie lama agar aplikasi dapat dibuka kembali...</p>
                <button onclick="cleanAndRedirect()">Buka Ulang Aplikasi</button>
              </div>
              <script>
                function cleanAndRedirect() {
                  const cookies = document.cookie.split(';');
                  for (let i = 0; i < cookies.length; i++) {
                    const c = cookies[i];
                    const eqPos = c.indexOf('=');
                    const name = eqPos > -1 ? c.substr(0, eqPos).trim() : c.trim();
                    document.cookie = name + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/';
                    document.cookie = name + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;domain=' + window.location.hostname;
                  }
                  try { localStorage.clear(); } catch(e) {}
                  try { sessionStorage.clear(); } catch(e) {}
                  window.location.replace('/login');
                }
                setTimeout(cleanAndRedirect, 800);
              </script>
            </body>
            </html>`,
            { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
          );
        }

        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request);
      })
  );
});
