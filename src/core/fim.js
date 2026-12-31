import { copiar, emTimes, novaPartida, vitoriasNecessarias } from './partida.js'

export const ladosVivos = (estado) =>
  [...new Set(estado.jogadores.filter((j) => estado.combate.lutadores[j.id].vida > 0).map((j) => j.lado))]

/** O que o botão do meio da tela mostra agora. */
export function botaoDeFim(estado) {
  if (estado.fase !== 'combate') return null
  const vivos = ladosVivos(estado)
  if (vivos.length === 1) return { tipo: 'terminar', vencedor: vivos[0] }
  return vivos.length === 0 ? { tipo: 'empate', vencedor: null } : null
}

/** vencedor: 0, 1 ou null (empate). Serve ao botão do meio e ao "Encerrar combate" do menu. */
export function encerrarCombate(estado, vencedor, regras) {
  if (estado.fase !== 'combate') throw new Error('Não há combate em andamento')
  const e = copiar(estado)
  const empate = vencedor === null
  if (!empate) {
    e.placar[vencedor] += 1
    e.territoriosUsados.push(e.combate.territorio)
  }
  e.ultimoPerdedor = empate ? null : 1 - vencedor
  e.resultado = {
    combate: e.numeroCombate,
    vencedor,
    quebraEquipamento: !empate && !emTimes(e) ? e.ultimoPerdedor : null,
    vencedorDaPartida: !empate && e.placar[vencedor] >= vitoriasNecessarias(e, regras) ? vencedor : null,
  }
  e.fase = 'fimCombate'
  return e
}

export function proximoCombate(estado) {
  const e = copiar(estado)
  e.numeroCombate += 1
  e.combate = null
  e.resultado = null
  e.fase = 'preparo'
  return e
}

/** Só o botão "Terminar partida" leva aqui. */
export const terminarPartida = (estado) => ({ ...copiar(estado), fase: 'fimPartida' })

export const partidaSeguinte = (estado) =>
  novaPartida({ quantidade: estado.jogadores.length, nomes: estado.jogadores.map((j) => j.nome) })
