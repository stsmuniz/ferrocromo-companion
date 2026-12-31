import { test, expect } from 'vitest'
import { alternarExposto, ajustar, passarVez, emMorteSubita } from '../src/core/combate.js'
import { criarHistorico, aplicar, desfazer, podeDesfazer, LIMITE } from '../src/core/historico.js'
import { regras, preparar, lutar } from './apoio.js'

test('@spec:AC-009 (núcleo) + e − mudam o valor; vida e energia não descem de 0', () => {
  const e = lutar(preparar())
  expect(ajustar(e, 0, 'atk', 1).combate.lutadores[0].atk).toBe(5)
  expect(ajustar(e, 0, 'vida', -5).combate.lutadores[0].vida).toBe(20)
  expect(ajustar(e, 0, 'vida', -99).combate.lutadores[0].vida).toBe(0)
  expect(ajustar(e, 0, 'energia', -99).combate.lutadores[0].energia).toBe(0)
  expect(ajustar(e, 0, 'vida', 5).combate.lutadores[0].vida).toBe(30)
  expect(e.combate.lutadores[0].vida).toBe(25)
})

test('@spec:AC-010 (núcleo) passar a vez dá energia, guarda a sobra, conta a rodada e pula quem caiu', () => {
  let e = passarVez(lutar(preparar()), regras)
  expect(e.combate).toMatchObject({ vez: 1, rodada: 1 })
  expect(e.combate.lutadores[1].energia).toBe(3)
  e = passarVez(e, regras)
  expect(e.combate).toMatchObject({ vez: 0, rodada: 2 })
  expect(e.combate.lutadores[0].energia).toBe(4)

  let t = lutar(preparar(6), { primeiro: 1 })
  expect(t.combate.ordem).toEqual([1, 0, 3, 2, 5, 4])
  t = passarVez(ajustar(t, 0, 'vida', -99), regras)
  expect(t.combate.vez).toBe(3)
})

test('@spec:AC-011 (núcleo) morte súbita a partir da rodada 9: 1, 2, 3 de dano e reator em dobro', () => {
  let e = lutar(preparar())
  while (e.combate.rodada < 8) e = passarVez(e, regras)
  expect(emMorteSubita(e, regras)).toBe(false)
  e = passarVez(e, regras)
  const antes = e.combate.lutadores[0].energia
  e = passarVez(e, regras)
  expect(e.combate.rodada).toBe(9)
  expect(emMorteSubita(e, regras)).toBe(true)
  expect([e.combate.lutadores[0].vida, e.combate.lutadores[1].vida]).toEqual([24, 21])
  expect(e.combate.lutadores[0].energia - antes).toBe(4)
  e = passarVez(passarVez(e, regras), regras)
  expect([e.combate.lutadores[0].vida, e.combate.lutadores[1].vida]).toEqual([22, 19])
})

test('@spec:AC-013 (núcleo) desfazer volta tudo ao que era antes do último toque', () => {
  const inicio = lutar(preparar())
  let h = criarHistorico(inicio)
  h = aplicar(h, (e) => ajustar(e, 0, 'vida', -5))
  h = aplicar(h, (e) => passarVez(e, regras))
  h = desfazer(h)
  expect(h.atual.combate).toMatchObject({ vez: 0 })
  expect(h.atual.combate.lutadores[0].vida).toBe(20)
  h = desfazer(h)
  expect(h.atual).toEqual(inicio)
  expect(podeDesfazer(h)).toBe(false)
  expect(desfazer(h)).toBe(h)
  for (let i = 0; i < LIMITE + 5; i++) h = aplicar(h, (e) => ajustar(e, 0, 'atk', 1))
  expect(h.passados).toHaveLength(LIMITE)
})

test('Exposto tira 1 de DEF e SDEF e devolve o mesmo ao desligar', () => {
  const antes = lutar(preparar())
  const ligado = alternarExposto(antes, 0)
  const l = ligado.combate.lutadores[0]
  expect([l.df, l.sdef]).toEqual([antes.combate.lutadores[0].df - 1, antes.combate.lutadores[0].sdef - 1])
  expect(alternarExposto(ligado, 0)).toEqual(antes)
})
