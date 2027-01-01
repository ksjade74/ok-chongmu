// 인터넷이 없거나 느려도 앱이 열리게 파일을 휴대폰에 담아 둔다.
// 앱 파일을 하나라도 고치면 아래 판 번호를 꼭 바꾼다. 안 바꾸면 휴대폰에는 예전 앱이 계속 나온다.
const 판 = "옥총무-2027-01-01-1";
const 파일 = ["./", "style.css", "calc.js", "app.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", (e) => e.waitUntil(
  caches.open(판).then((c) => c.addAll(파일.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith("옥총무-") && n !== 판).map((n) => caches.delete(n))))));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(판).then((c) => c.match(e.request.mode === "navigate" ? "./" : e.request)).then((r) => r || fetch(e.request)));
});
