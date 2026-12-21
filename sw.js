const cacheName = 'hwaba-4c213a343f6b';
const files = [
    "index.html",
    "portal.webmanifest",
    "shared/portal.css",
    "shared/portal.js",
    "shared/icon-192.png",
    "shared/icon-512.png",
    "thermodynamics/styles.css",
    "shared/vendor/base.css",
    "shared/vendor/fa-brands-400.woff2",
    "shared/vendor/fa-solid-900.woff2",
    "shared/vendor/icons.css",
    "shared/vendor/qrcode.js",
    "shared/vendor/three.min.js",
    "mechanics/One-dimensional%20collision.html",
    "mechanics/mass%20center%20of%20explosion%20.html",
    "waves/Doppler%20effect.html",
    "waves/longitudinal%20wave.html",
    "waves/transverse%20wave.html",
    "optics/optical%20platform.html",
    "thermodynamics/01-thermometer-equilibrium.html",
    "thermodynamics/02-heating-curve-latent-heat.html",
    "thermodynamics/03-conduction-bimetal.html",
    "thermodynamics/04-ideal-gas-kinetic.html",
    "thermodynamics/05-first-law-pv-cycle.html",
    "thermodynamics/06-heat-transfer-house.html",
    "thermodynamics/07-ideal-gas-blackboard.html",
    "thermodynamics/08-convection-water.html",
    "thermodynamics/09-thermal-radiation.html",
    "thermodynamics/10-equilibrium-weighted-average.html",
    "chemistry/chemical-changes.html",
    "chemistry/chemical-equations-conservation.html",
    "chemistry/matter-classification.html",
    "chemistry/reaction-rate-equilibrium.html"
];
const scope = self.registration.scope;
const urls = new Set(files.map(file => new URL(file, scope).href));
self.addEventListener('install', e => {
    e.waitUntil(caches.open(cacheName).then(cache => cache.addAll(
        files.map(file => new Request(new URL(file,scope), {cache:'reload'})))));
});
self.addEventListener('activate', e => {
    e.waitUntil((async () => {
        for (const name of await caches.keys()) {
            if (name.startsWith('hwaba-') && name !== cacheName) await caches.delete(name);
        }
        await self.clients.claim();
    })());
});
self.addEventListener('fetch', e => {
    if (e.request.method !== 'GET') return;
    const url = new URL(e.request.url);
    url.search = '';
    url.hash = '';
    const key = url.href === scope ? new URL('index.html',scope).href : url.href;
    if (!urls.has(key)) return;
    e.respondWith((async () => {
        const cache = await caches.open(cacheName);
        const local = await cache.match(key);
        if (local && !navigator.onLine) return local;
        try {
            const response = await fetch(e.request);
            return response.ok || !local ? response : local;
        } catch (err) {
            if (local) return local;
            throw err;
        }
    })());
});
