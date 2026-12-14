const cacheName = 'hwaba-__VERSION__';
const files = /*FILES*/[];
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
