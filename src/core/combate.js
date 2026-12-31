import { copiar } from './partida.js'

const PISO_ZERO = ['vida', 'energia', 'atk', 'df', 'satk', 'sdef']

/** Botões + e −. Nada desce abaixo de 0; passar da vida máxima é permitido (a mesa decide). */
export function ajustar(estado, jogadorId, campo, delta) {
  if (!PISO_ZERO.includes(campo)) throw new Error(`Campo não ajustável: ${campo}`)
  const e = copiar(estado)
  const l = e.combate.lutadores[jogadorId]
  l[campo] = Math.max(0, l[campo] + delta)
  return e
}

/** Liga ou desliga Exposto (−1 DEF e −1 SDEF). Guarda o que tirou, para devolver o mesmo ao desligar. */
export function alternarExposto(estado, jogadorId) {
  const e = copiar(estado)
  const l = e.combate.lutadores[jogadorId]
  if (l.exposto) {
    l.df += l.exposto.df
    l.sdef += l.exposto.sdef
    delete l.exposto
  } else {
    l.exposto = { df: Math.min(1, l.df), sdef: Math.min(1, l.sdef) }
    l.df -= l.exposto.df
    l.sdef -= l.exposto.sdef
  }
  return e
}

export const emMorteSubita = (estado, regras) => estado.combate.rodada >= regras.morteSubitaRodada

/** Passa a vez ao próximo vivo, abrindo a rodada seguinte quando a ordem dá a volta. */
export function passarVez(estado, regras) {
  const e = copiar(estado)
  const c = e.combate
  const vivo = (id) => c.lutadores[id].vida > 0
  let i = c.ordem.indexOf(c.vez)
  let virou = false
  const avancar = () => {
    i = (i + 1) % c.ordem.length
    if (i !== 0 || virou) return
    virou = true
    c.rodada += 1
    if (c.rodada < regras.morteSubitaRodada) return
    const dano = (c.rodada - regras.morteSubitaRodada + 1) * regras.morteSubitaDano
    for (const id of c.ordem) c.lutadores[id].vida = Math.max(0, c.lutadores[id].vida - dano)
  }
  for (let passo = 0; passo < c.ordem.length; passo++) {
    avancar()
    if (!vivo(c.ordem[i])) continue
    c.vez = c.ordem[i]
    const mult = c.rodada >= regras.morteSubitaRodada ? regras.morteSubitaEnergiaMult : 1
    c.lutadores[c.vez].energia += regras.reator * mult
    break
  }
  return e
}
