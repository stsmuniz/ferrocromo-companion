// Screen Wake Lock: pede ao navegador para não apagar a tela. É opcional: onde
// não existe ou é recusado, o app segue normal. O navegador solta o pedido
// quando a aba sai da frente, então ele é refeito na volta.
export function telaAcesa(nav = globalThis.navigator, doc = globalThis.document) {
  let querida = false
  let trava = null
  let pedindo = false

  async function pedir() {
    if (!querida || trava || pedindo || !nav?.wakeLock || doc.visibilityState !== 'visible') return
    pedindo = true
    try {
      const nova = await nav.wakeLock.request('screen')
      if (!querida) await nova.release()
      else {
        trava = nova
        nova.addEventListener?.('release', () => { if (trava === nova) trava = null })
      }
    } catch { /* recusado (bateria fraca, por exemplo) */ }
    pedindo = false
  }

  const voltou = () => pedir()
  doc.addEventListener('visibilitychange', voltou)

  return {
    async ligar() { querida = true; await pedir() },
    async desligar() {
      querida = false
      const velha = trava
      trava = null
      try { await velha?.release() } catch { /* já solta */ }
    },
    async encerrar() { doc.removeEventListener('visibilitychange', voltou); await this.desligar() },
  }
}
