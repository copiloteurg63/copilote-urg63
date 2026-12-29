/* Service worker de Copilote Urg 63, accès par numéro. Ne garde que le programme et le contenu chiffré (WEB-2).
   Une version nouvelle s'installe en arrière-plan. Elle sert dès la recharge ou l'ouverture suivante, même si une autre fenêtre
   reste ouverte. Une page déjà ouverte n'est jamais rechargée : la saisie et une RCP en cours continuent. */
const VERSION = "2.43.10-6524288ce4", CACHE = "copilote-numero-" + VERSION, FICHIERS = ["./", "assets/AssetManifest.bin", "assets/AssetManifest.bin.json", "assets/FontManifest.json", "assets/NOTICES", "assets/assets/bloc.v2.txt", "assets/assets/fond.jpg", "assets/assets/manifeste.v2.json", "assets/fonts/LICENCES.txt", "assets/fonts/MaterialIcons-Regular.otf", "assets/fonts/NotoColorEmoji.ttf", "assets/fonts/NotoSansSymbols.ttf", "assets/fonts/Roboto-Bold.ttf", "assets/fonts/Roboto-Italic.ttf", "assets/fonts/Roboto-Medium.ttf", "assets/fonts/Roboto-Regular.ttf", "assets/shaders/ink_sparkle.frag", "assets/shaders/stretch_effect.frag", "favicon.png", "flutter_bootstrap.js", "icons/Icon-192.png", "icons/Icon-512.png", "icons/Icon-maskable-192.png", "icons/Icon-maskable-512.png", "main.dart.js", "manifest.json"];
const CHROMIUM = typeof ImageDecoder !== "undefined" && typeof Intl !== "undefined" && typeof Intl.v8BreakIterator !== "undefined";
const MOTEUR = CHROMIUM ? "canvaskit/chromium/" : "canvaskit/";
self.addEventListener("install", (e) => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await c.addAll([...FICHIERS, MOTEUR + "canvaskit.js", MOTEUR + "canvaskit.wasm"].map((f) => new Request(f, { cache: "reload" })));
  await self.skipWaiting(); // après la copie complète seulement : une copie incomplète laisse l'ancienne version en place
})()));
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  const ks = await caches.keys();
  await Promise.all(ks.filter((k) => (k.startsWith("copilote-numero-") || k.startsWith("smur63-")) && k !== CACHE).map((k) => caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url), base = new URL(self.registration.scope);
  if (e.request.method !== "GET" || u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return;
  if (u.pathname.startsWith(base.pathname + "contenu/")) return; // canal de mise à jour : toujours le réseau
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const garde = await c.match(e.request.mode === "navigate" ? "./" : e.request, { ignoreSearch: true });
    if (garde) return garde;
    const r = await fetch(e.request);
    if (r.ok && r.type === "basic") c.put(e.request, r.clone());
    return r;
  })());
});
