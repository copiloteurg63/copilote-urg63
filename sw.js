const VERSION = "2.43.14-eb7aba5245", CACHE = "copilote-numero-" + VERSION, FICHIERS = ["./", "assets/AssetManifest.bin", "assets/AssetManifest.bin.json", "assets/FontManifest.json", "assets/NOTICES", "assets/assets/bloc.v2.txt", "assets/assets/fond.jpg", "assets/assets/manifeste.v2.json", "assets/fonts/LICENCES.txt", "assets/fonts/MaterialIcons-Regular.otf", "assets/fonts/NotoColorEmoji.ttf", "assets/fonts/NotoSansSymbols.ttf", "assets/fonts/Roboto-Bold.ttf", "assets/fonts/Roboto-Italic.ttf", "assets/fonts/Roboto-Medium.ttf", "assets/fonts/Roboto-Regular.ttf", "assets/shaders/ink_sparkle.frag", "assets/shaders/stretch_effect.frag", "favicon.png", "flutter_bootstrap.js", "icons/Icon-192.png", "icons/Icon-512.png", "icons/Icon-maskable-192.png", "icons/Icon-maskable-512.png", "main.dart.js", "manifest.json"];

const CHROMIUM = typeof Intl !== "undefined" && typeof Intl.v8BreakIterator !== "undefined";
const MOTEUR = CHROMIUM ? "canvaskit/chromium/" : "canvaskit/";
const SERIE = 13, ETAT = "contenu-garde/programme", BLOC = "contenu-garde/bloc.v2.txt";
const garde = async (f) => { const r = await (await caches.open("copilote-contenu")).match(f); return r ? r.text() : ""; };
const autres = async () => (await caches.keys()).filter((k) => k.startsWith("copilote-numero-") && k !== CACHE);
async function serieGardee() {
  try {
    const t = await garde(BLOC), json = (b) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), (x) => x.charCodeAt(0))));
    return (t.startsWith("{") ? json(JSON.parse(t.slice(0, t.indexOf("\n"))).charge) : json(t.split(":", 2)[1])).serie;
  } catch (_) { return 0; }
}
async function programme(ouverture) {
  const etat = await garde(ETAT).catch(() => "");
  if (etat === "ok") {
    if (ouverture) for (const k of await autres()) await caches.delete(k);
    return CACHE;
  }
  const ancien = etat === "attente" && (await autres())[0];
  if (!ancien) return CACHE;
  if (!ouverture || await serieGardee() < SERIE) return ancien;
  await (await caches.open("copilote-contenu")).delete(ETAT);
  return CACHE;
}
self.addEventListener("install", (e) => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await c.addAll([...FICHIERS, MOTEUR + "canvaskit.js", MOTEUR + "canvaskit.wasm"].map((f) => new Request(f, { cache: "reload" })));
  await self.skipWaiting();
})()));
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  const vieux = (await caches.keys()).filter((k) => k.startsWith("smur63-")), sus = await autres();
  if (await garde(ETAT).catch(() => "") !== "ok") sus.shift();
  await Promise.all([...vieux, ...sus].map((k) => caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url), base = new URL(self.registration.scope);
  if (e.request.method !== "GET" || u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return;
  if (u.pathname.startsWith(base.pathname + "contenu/")) return;
  e.respondWith((async () => {
    const ouverture = e.request.mode === "navigate", nom = await programme(ouverture), c = await caches.open(nom);
    const copie = await c.match(ouverture ? "./" : e.request, { ignoreSearch: true });
    if (copie) return copie;
    const r = await fetch(e.request);
    if (nom === CACHE && r.ok && r.type === "basic") c.put(e.request, r.clone());
    return r;
  })());
});
