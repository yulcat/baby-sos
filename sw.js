// 아기 SOS Service Worker — 오프라인 완전 지원
const CACHE_NAME = 'baby-sos-v1';
const ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
];

// 설치: 모든 에셋 캐싱
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(ASSETS);
    })
  );
  self.skipWaiting();
});

// 활성화: 오래된 캐시 삭제
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// 요청 인터셉트: 캐시 우선 (오프라인 우선)
self.addEventListener('fetch', event => {
  // 외부 URL은 패스
  if (!event.request.url.startsWith(self.location.origin)) return;

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;

      return fetch(event.request).then(response => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }
        const clone = response.clone();
        caches.open(CACHE_NAME).then(cache => {
          cache.put(event.request, clone);
        });
        return response;
      }).catch(() => {
        // 오프라인이고 캐시에도 없으면 기본 페이지
        return caches.match('/index.html');
      });
    })
  );
});
