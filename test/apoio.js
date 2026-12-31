import combatentesJson from '../data/combatentes.json'
import territoriosJson from '../data/territorios.json'
import regrasJson from '../data/regras.json'
import { novaPartida, confirmarInicio } from '../src/core/partida.js'
import { escolherTerritorio, escolherCombatente, definirPrimeiro, iniciarCombate } from '../src/core/preparo.js'

export const dados = { combatentes: combatentesJson, territorios: territoriosJson, regras: regrasJson }
export const { combatentes, territorios, regras } = dados
export const id = (lista, nome) => {
  const achado = lista.find((x) => x.nome === nome)
  if (!achado) throw new Error(`Não existe: ${nome}`)
  return achado.id
}

export const preparar = (quantidade = 2) => confirmarInicio(novaPartida({ quantidade }))

/** Leva um estado em preparo até o combate. */
export function lutar(estado, { territorio = 'Arena de Duelo', nomes, primeiro = 0 } = {}) {
  const padrao = ['Bastião-7', 'Muralha Remendada', 'Canhão-9', 'Chapeiro', 'Lâmina-Zero', 'Sucateiro']
  let e = escolherTerritorio(estado, id(territorios, territorio))
  e.jogadores.forEach((j, i) => { e = escolherCombatente(e, j.id, id(combatentes, (nomes ?? padrao)[i])) })
  return iniciarCombate(definirPrimeiro(e, primeiro), dados)
}
