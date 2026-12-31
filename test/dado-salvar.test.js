import { test, expect } from 'vitest'
import { rolarD6 } from '../src/core/dado.js'
import { salvar, carregar, apagar, CHAVE } from '../src/core/salvar.js'
import { criarHistorico, aplicar, desfazer } from '../src/core/historico.js'
import { ajustar } from '../src/core/combate.js'
import { preparar, lutar } from './apoio.js'

const armazem = () => {
  const m = new Map()
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }
}

test('@spec:AC-014 (núcleo) o d6 dá um inteiro de 1 a 6', () => {
  expect([0, 0.17, 0.34, 0.5, 0.67, 0.999999].map((x) => rolarD6(() => x))).toEqual([1, 2, 3, 4, 5, 6])
  for (let i = 0; i < 200; i++) {
    const v = rolarD6()
    expect(Number.isInteger(v) && v >= 1 && v <= 6).toBe(true)
  }
})

test('@spec:AC-022 (núcleo) a partida salva volta como estava, com o desfazer', () => {
  const a = armazem()
  expect(carregar(a)).toEqual({ historico: null, descartado: false })
  const inicio = lutar(preparar())
  const h = aplicar(criarHistorico(inicio), (e) => ajustar(e, 0, 'vida', -3))
  expect(salvar(a, h)).toBe(true)
  const volta = carregar(a).historico
  expect(volta).toEqual(h)
  expect(desfazer(volta).atual).toEqual(inicio)
  apagar(a)
  expect(carregar(a).historico).toBeNull()
})

test('salvamento ilegível, de outra versão ou bloqueado não quebra o app', () => {
  const a = armazem()
  for (const ruim of ['{', JSON.stringify({ versao: 99, historico: {} })]) {
    a.setItem(CHAVE, ruim)
    expect(carregar(a)).toEqual({ historico: null, descartado: true })
  }
  const bloqueado = { getItem() { throw new Error() }, setItem() { throw new Error() }, removeItem() { throw new Error() } }
  expect(salvar(bloqueado, {})).toBe(false)
  expect(carregar(bloqueado).descartado).toBe(true)
  expect(() => apagar(bloqueado)).not.toThrow()
})
