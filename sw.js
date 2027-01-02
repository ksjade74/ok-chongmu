// 인터넷이 없거나 느려도 앱이 열리게 파일을 휴대폰에 담아 둔다.
// 영수증 글자 읽는 파일(ocr)은 커서 처음 쓸 때 한 번만 받아 따로 담아 둔다. 그 파일을 바꾸면 읽기 번호를 바꾼다.
// 앱 파일을 하나라도 고치면 아래 판 번호를 꼭 바꾼다. 안 바꾸면 휴대폰에는 예전 앱이 계속 나온다.
const 판 = "옥총무-2027-01-02-12";
const 읽기 = "옥총무-읽기-1";
const 파일 = ["./", "style.css", "calc.js", "moim.js", "app.js", "settings.js", "config.js", "box.js", "share.js", "handover.js", "view.html", "view.js", "qr.js", "qr/qrcode.js", "qr/jsQR.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "icon-mask.png", "logo.svg"];

self.addEventListener("install", (e) => e.waitUntil(
  caches.open(판).then((c) => c.addAll(파일.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith("옥총무-") && n !== 판 && n !== 읽기).map((n) => caches.delete(n))))));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  if (e.request.url.startsWith(`${self.registration.scope}ocr/`)) return e.respondWith(caches.open(읽기).then(async (c) => {
    const 있음 = await c.match(e.request);
    if (있음) return 있음;
    const r = await fetch(e.request);
    if (r.ok) await c.put(e.request, r.clone());
    return r;
  }));
  const 회원화면 = new URL(e.request.url).pathname.endsWith("/view.html");
  e.respondWith(caches.open(판).then((c) => c.match(회원화면 ? "view.html" : e.request.mode === "navigate" ? "./" : e.request)).then((r) => r || fetch(e.request)));
});
