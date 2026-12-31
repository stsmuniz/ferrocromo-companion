// Service worker: guarda o app inteiro no aparelho para abrir sem internet.
// A etapa de build (vite.config.js) troca as duas marcas abaixo.
const VERSAO = '__CACHE__'
const ARQUIVOS = __ARQUIVOS__
const PREFIXO = 'ferrocromo-' // o endereço github.io é dividido com outros sites
const CACHE = PREFIXO + VERSAO

self.addEventListener('install', (evento) => {
  // 'reload' ignora o cache do navegador: a versão nova vem inteira do servidor
  evento.waitUntil(caches.open(CACHE)
    .then((cache) => cache.addAll(ARQUIVOS.map((a) => new Request(a, { cache: 'reload' })))))
})

self.addEventListener('activate', (evento) => {
  evento.waitUntil(caches.keys()
    .then((nomes) => Promise.all(nomes.filter((n) => n.startsWith(PREFIXO) && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()))
})

self.addEventListener('fetch', (evento) => {
  const pedido = evento.request
  if (pedido.method !== 'GET' || new URL(pedido.url).origin !== self.location.origin) return
  evento.respondWith(caches.open(CACHE).then(async (cache) => {
    const guardado = await cache.match(pedido.mode === 'navigate' ? './index.html' : pedido, { ignoreVary: true })
    return guardado ?? fetch(pedido)
  }))
})
