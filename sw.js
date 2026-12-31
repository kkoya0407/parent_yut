/*
 * 서비스 워커: 앱 껍데기(HTML, 스크립트, 글꼴)를 저장해 두어 다시 열 때 빠르게 뜨고 홈 화면 앱으로 설치할 수 있게 한다.
 * 게임 데이터(Firebase)는 건드리지 않는다. 파일을 고쳐 배포했는데 예전 화면이 보이면 VERSION 을 올리면 된다.
 */
const VERSION = 'family-yut-v3';
const SHELL = ['./', 'index.html', 'firebase-config.js', 'manifest.json', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
const CDN_HOSTS = ['cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'cdn.tailwindcss.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => Promise.all(SHELL.map((url) => cache.add(url).catch(() => null))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 내 사이트 파일: 새 것을 먼저 받고, 안 되면 저장해 둔 것을 쓴다
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then((cache) => cache.put(req, copy)); }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('index.html')))
    );
    return;
  }

  // 버전이 고정된 CDN 파일: 저장해 둔 것을 먼저 쓴다
  if (CDN_HOSTS.indexOf(url.hostname) >= 0) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(VERSION).then((cache) => cache.put(req, copy)); }
        return res;
      }))
    );
  }
  // 그 밖(Firebase 등)은 브라우저가 그대로 처리한다
});
