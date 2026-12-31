// Desfazer: guarda os estados anteriores. Cada toque é uma entrada.
export const LIMITE = 200

export const criarHistorico = (estado) => ({ atual: estado, passados: [] })

export function aplicar(historico, acao) {
  const atual = acao(historico.atual)
  return { atual, passados: [...historico.passados, historico.atual].slice(-LIMITE) }
}

export const podeDesfazer = (historico) => historico.passados.length > 0

export function desfazer(historico) {
  if (!podeDesfazer(historico)) return historico
  return { atual: historico.passados.at(-1), passados: historico.passados.slice(0, -1) }
}
