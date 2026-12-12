/* 주노헤어 헤어 스튜디오 — Service Worker
 *
 * 원칙
 *  - HTML 내비게이션과 JS·JSON은 항상 "네트워크 우선". 캐시는 오프라인일 때만 쓰는 보조 수단이다.
 *  - 아이콘·사진 같은 정적 에셋만 캐시를 먼저 보여 주고 뒤에서 갱신한다(stale-while-revalidate).
 *  - API(hair-studio.shootjh.workers.dev)와 외부 오리진 요청은 아예 가로채지 않는다.
 *  - 배포 후 코드를 바꾸면 VERSION만 올리면 이전 캐시가 지워진다.
 */
const VERSION = 'hs-2026-12-12-1';
const HTML_CACHE = VERSION + '-html';
const ASSET_CACHE = VERSION + '-assets';

const PRECACHE = [
  '/',
  '/index.html',
  '/color.html',
  '/stores.json',
  '/store-config.js',
  '/pwa-install.js',
  '/manifest-client.json',
  '/manifest-admin.json',
  '/icons/client-192.png',
  '/icons/client-512.png',
  '/icons/admin-192.png',
  '/icons/admin-512.png'
];

const ASSET_RE = /\.(?:png|jpe?g|webp|gif|svg|ico|avif|woff2?|ttf|otf)$/i;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(ASSET_CACHE);
    // 하나가 실패해도 설치는 계속되도록 개별 add + catch
    await Promise.all(PRECACHE.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter((k) => k !== HTML_CACHE && k !== ASSET_CACHE).map((k) => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting' || (event.data && event.data.type === 'SKIP_WAITING')) {
    self.skipWaiting();
  }
});

async function put(cacheName, request, response) {
  if (!response || response.status !== 200 || response.type === 'opaque') return;
  try {
    const cache = await caches.open(cacheName);
    await cache.put(request, response.clone());
  } catch (e) { /* 저장 실패는 무시 */ }
}

/* 네트워크 우선 — 실패하면 캐시, 그것도 없으면 오프라인 안내 */
async function networkFirst(request, cacheName, fallbackUrls) {
  try {
    const response = await fetch(request);
    put(cacheName, request, response);
    return response;
  } catch (e) {
    const cache = await caches.open(cacheName);
    const hit = await cache.match(request, { ignoreSearch: true });
    if (hit) return hit;
    for (const url of fallbackUrls || []) {
      const fb = await cache.match(url);
      if (fb) return fb;
    }
    return offlineResponse(request);
  }
}

/* 캐시 먼저 — 뒤에서 최신본으로 갱신(아이콘 교체가 다음 실행에 반영된다) */
async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request, { ignoreSearch: true });
  const network = fetch(request)
    .then((response) => { put(cacheName, request, response); return response; })
    .catch(() => null);
  if (hit) return hit;
  const fresh = await network;
  return fresh || Response.error();
}

function offlineResponse(request) {
  const isNavigate = request.mode === 'navigate';
  if (!isNavigate) return new Response('', { status: 504, statusText: 'Offline' });
  const html = '<!doctype html><html lang="ko"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<title>오프라인</title><style>body{margin:0;min-height:100dvh;display:flex;align-items:center;' +
    'justify-content:center;background:#F6F1E7;color:#1E1C1A;font:15px/1.6 -apple-system,system-ui,sans-serif;' +
    'text-align:center;padding:24px}strong{display:block;font-size:17px;margin-bottom:6px}' +
    'a{display:inline-block;margin-top:14px;color:#B9925F}</style></head><body><div>' +
    '<strong>인터넷 연결이 끊겼어요</strong>연결이 돌아오면 다시 시도해 주세요.' +
    '<a href="/">새로 고치기</a></div></body></html>';
  return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  let url;
  try { url = new URL(request.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;   // API·외부 CDN은 그대로 네트워크로
  if (url.pathname.indexOf('/api/') === 0) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, HTML_CACHE, [url.pathname, '/index.html', '/']));
    return;
  }

  if (ASSET_RE.test(url.pathname)) {
    event.respondWith(staleWhileRevalidate(request, ASSET_CACHE));
    return;
  }

  event.respondWith(networkFirst(request, ASSET_CACHE, []));
});
