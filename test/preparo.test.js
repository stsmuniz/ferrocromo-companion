import { test, expect } from 'vitest'
import { novaPartida, definirTime, timesValidos, definirSerie, confirmarInicio } from '../src/core/partida.js'
import { listarTerritorios, listarCombatentes, escolherTerritorio } from '../src/core/preparo.js'
import { encerrarCombate, proximoCombate } from '../src/core/fim.js'
import { dados, combatentes, territorios, regras, id, preparar, lutar } from './apoio.js'

test('@spec:AC-001 (núcleo) 2 jogadores é o padrão, com nomes que podem ser trocados', () => {
  const e = novaPartida()
  expect(e.modo).toBe('1x1')
  expect(e.jogadores.map((j) => j.nome)).toEqual(['Jogador 1', 'Jogador 2'])
  expect(novaPartida({ nomes: ['Ana', '  '] }).jogadores.map((j) => j.nome)).toEqual(['Ana', 'Jogador 2'])
})

test('@spec:AC-002 (núcleo) 4 ou 6 jogadores formam dois times iguais, com série de 1 ou 3', () => {
  expect(novaPartida({ quantidade: 4 }).modo).toBe('2x2')
  const e = novaPartida({ quantidade: 6 })
  expect(e.modo).toBe('3x3')
  expect(e.serie).toBe(1)
  expect(definirSerie(e, 3).serie).toBe(3)
  expect(timesValidos(e)).toBe(true)
  const torto = definirTime(e, 0, 1)
  expect(timesValidos(torto)).toBe(false)
  expect(() => confirmarInicio(torto)).toThrow()
  expect(() => novaPartida({ quantidade: 3 })).toThrow()
})

test('@spec:AC-003 (núcleo) lista os 20 territórios e marca os usados em combate com vencedor', () => {
  let e = preparar()
  expect(listarTerritorios(e, territorios)).toHaveLength(20)
  e = proximoCombate(encerrarCombate(lutar(e, { territorio: 'Ferro-Velho' }), 0, regras))
  const usados = listarTerritorios(e, territorios).filter((t) => t.usado)
  expect(usados.map((t) => t.nome)).toEqual(['Ferro-Velho'])
})

test('@spec:AC-004 (núcleo) o combatente preenche os atributos da carta', () => {
  const l = lutar(preparar()).combate.lutadores[0]
  expect(l).toMatchObject({ vida: 25, vidaMax: 25, atk: 4, df: 4, satk: 2, sdef: 4 })
})

test('@spec:AC-005 (núcleo) o território soma no atributo e a regra da Terra-sem-nome vale para Conectados', () => {
  const c = lutar(preparar(), { territorio: 'Terra-sem-nome' }).combate
  // Bastião-7: Blindado +1 SDEF, Conectado −1
  expect([c.lutadores[0].base.sdef, c.lutadores[0].sdef]).toEqual([4, 4])
  // Muralha Remendada: Blindado +1, não Conectada
  expect([c.lutadores[1].base.sdef, c.lutadores[1].sdef]).toEqual([2, 3])
  const vida = lutar(preparar(), { territorio: 'Terra-sem-nome', nomes: ['Lâmina-Zero', 'Chapeiro'] }).combate.lutadores[0]
  expect([vida.base.vida, vida.vida, vida.vidaMax]).toEqual([22, 21, 21])
})

test('@spec:AC-006 (núcleo) combatente sem usos vem marcado, mas pode ser escolhido', () => {
  let e = preparar()
  for (let i = 0; i < 2; i++) e = proximoCombate(encerrarCombate(lutar(e), 0, regras))
  const bastiao = () => listarCombatentes(e, 0, combatentes, regras).find((c) => c.nome === 'Bastião-7')
  expect(bastiao()).toMatchObject({ usos: 2, semUsos: true })
  expect(() => lutar(e)).not.toThrow()
  let t = definirSerie(novaPartida({ quantidade: 4 }), 3)
  t = proximoCombate(encerrarCombate(lutar(confirmarInicio(t)), 0, regras))
  expect(listarCombatentes(t, 0, combatentes, regras).find((c) => c.nome === 'Bastião-7').semUsos).toBe(true)
})

test('@spec:AC-007 (núcleo) energia inicial: reator, segundo atacante, Planejamento e Fogueira', () => {
  const energia = (estado, opcoes) => Object.values(lutar(estado, opcoes).combate.lutadores).map((l) => l.energia)
  expect(energia(preparar())).toEqual([2, 1])
  const segundoCombate = proximoCombate(encerrarCombate(lutar(preparar()), 0, regras))
  expect(energia(segundoCombate, { primeiro: 1 })).toEqual([2, 2])
  expect(energia(preparar(), { nomes: ['Oráculo-3', 'Capitão de Retalhos'] })).toEqual([6, 4])
  expect(energia(preparar(), { nomes: ['Oráculo-3', 'Capitão de Retalhos'], territorio: 'Fogueira do Conselho' })).toEqual([7, 5])
  expect(energia(preparar(4))).toEqual([2, 2, 0, 2])
})

test('@spec:AC-008 (núcleo) do combate 2 em diante o perdedor já vem como primeiro, e dá para trocar', () => {
  const e = proximoCombate(encerrarCombate(lutar(preparar()), 0, regras))
  const preparo = escolherTerritorio(e, id(territorios, 'Rio Seco'))
  expect(preparo.combate.primeiro).toBe(1)
  expect(lutar(e, { primeiro: 0 }).combate.primeiro).toBe(0)
  expect(escolherTerritorio(preparar(), id(dados.territorios, 'Rio Seco')).combate.primeiro).toBeNull()
})
