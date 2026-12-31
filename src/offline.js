// Liga o service worker. Uma versão nova nunca recarrega sozinha no meio da
// partida: ela só entra quando o app for fechado, e aqui a gente avisa.
export function ligarOffline(avisar, nav = globalThis.navigator) {
  if (!nav?.serviceWorker) return
  nav.serviceWorker.register('./sw.js').then((registro) => {
    registro.addEventListener('updatefound', () => {
      const novo = registro.installing
      novo?.addEventListener('statechange', () => {
        if (novo.state === 'installed' && nav.serviceWorker.controller) {
          avisar('Há uma versão nova: feche o app e abra de novo.')
        }
      })
    })
  }).catch(() => { /* sem service worker o app funciona, só não abre sem internet */ })
}
