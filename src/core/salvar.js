// Salva a partida e o "desfazer". O armazenamento (localStorage) é injetado.
import { VERSAO } from './partida.js'

export const CHAVE = 'ferrocromo:partida'

/** Devolve false quando não deu para salvar (armazenamento cheio ou bloqueado). */
export function salvar(armazenamento, historico) {
  try {
    armazenamento.setItem(CHAVE, JSON.stringify({ versao: VERSAO, historico }))
    return true
  } catch {
    return false
  }
}

/** { historico, descartado }: descartado = havia algo salvo que não dá para usar. */
export function carregar(armazenamento) {
  try {
    const texto = armazenamento.getItem(CHAVE)
    if (texto === null) return { historico: null, descartado: false }
    const { versao, historico } = JSON.parse(texto)
    if (versao === VERSAO && historico?.atual?.jogadores && Array.isArray(historico.passados))
      return { historico, descartado: false }
    return { historico: null, descartado: true }
  } catch {
    return { historico: null, descartado: true }
  }
}

export function apagar(armazenamento) {
  try { armazenamento.removeItem(CHAVE) } catch { /* sem armazenamento, nada a apagar */ }
}
