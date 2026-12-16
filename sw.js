// مصروفي — Service Worker: يعمل دون إنترنت بعد أول تحميل، والتحديثات تصل فوراً
var CACHE = "masroufi-v14.1.1";
var FILES = [
  "./",
  "index.html",
  "css/style.css",
  "js/storage.js",
  "js/render.js",
  "js/app.js",
  "manifest.json",
  "assets/icons/icon.svg",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/maskable-512.png","assets/splash/splash-wallet-1170x2532.png","assets/splash/splash-wallet-1290x2796.png","assets/splash/splash-wallet-750x1334.png",
  "assets/icons/icon-180.png"
];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).catch(function () {}));
  self.skipWaiting();
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }));
  self.clients.claim();
});
// الشبكة أولاً (ليصل التحديث)، والذاكرة احتياط عند انقطاع الإنترنت
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  e.respondWith(
    Promise.race([fetch(e.request, {cache:"no-cache"}), new Promise(function (res) { setTimeout(function () { res(null); }, 5000); })]).then(function (res) {
      if(!res) throw new Error("timeout");
      if(res.ok){ var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }).catch(function () {}); }
      return res;
    }).catch(function () {
      return caches.match(e.request).then(function (hit) { return hit || caches.match("index.html"); });
    })
  );
});
