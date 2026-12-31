import { test, expect } from 'vitest'
import { ajustar } from '../src/core/combate.js'
import { botaoDeFim, encerrarCombate, proximoCombate, terminarPartida, partidaSeguinte } from '../src/core/fim.js'
import { novaPartida, definirSerie, confirmarInicio } from '../src/core/partida.js'
import { listarTerritorios, listarCombatentes } from '../src/core/preparo.js'
import { combatentes, territorios, regras, preparar, lutar } from './apoio.js'

test('@spec:AC-015 (núcleo) o botão aparece quando só um lado está vivo e some se o outro voltar', () => {
  const e = lutar(preparar())
  expect(botaoDeFim(e)).toBeNull()
  const caiu = ajustar(e, 1, 'vida', -99)
  expect(botaoDeFim(caiu)).toEqual({ tipo: 'terminar', vencedor: 0 })
  expect(botaoDeFim(ajustar(caiu, 1, 'vida', 1))).toBeNull()

  let t = ajustar(lutar(preparar(4)), 1, 'vida', -99)
  expect(botaoDeFim(t)).toBeNull()
  t = ajustar(t, 3, 'vida', -99)
  expect(botaoDeFim(t)).toEqual({ tipo: 'terminar', vencedor: 0 })
})

test('@spec:AC-016 (núcleo) o lado vivo ganha 1 ponto e o perdedor do 1x1 quebra 1 equipamento', () => {
  const e = encerrarCombate(lutar(preparar()), 0, regras)
  expect(e.fase).toBe('fimCombate')
  expect(e.placar).toEqual([1, 0])
  expect(e.resultado).toMatchObject({ vencedor: 0, quebraEquipamento: 1 })
  expect(encerrarCombate(lutar(preparar(4)), 1, regras).resultado.quebraEquipamento).toBeNull()
})

test('@spec:AC-017 (núcleo) empate: sem ponto, usos gastos e território não conta', () => {
  let e = lutar(preparar())
  e = ajustar(ajustar(e, 0, 'vida', -99), 1, 'vida', -99)
  expect(botaoDeFim(e)).toEqual({ tipo: 'empate', vencedor: null })
  e = encerrarCombate(e, null, regras)
  expect(e.placar).toEqual([0, 0])
  expect(listarTerritorios(e, territorios).some((t) => t.usado)).toBe(false)
  expect(listarCombatentes(e, 0, combatentes, regras).find((c) => c.nome === 'Bastião-7').usos).toBe(1)
  expect(e.ultimoPerdedor).toBeNull()
})

test('@spec:AC-018 (núcleo) próximo combate volta ao preparo, sem energia nem bônus, com o placar', () => {
  const e = proximoCombate(encerrarCombate(lutar(preparar()), 0, regras))
  expect(e).toMatchObject({ fase: 'preparo', numeroCombate: 2, combate: null, resultado: null, placar: [1, 0] })
})

test('@spec:AC-019 (núcleo) anuncia o vencedor com 3 no 1x1, 2 na melhor de três e 1 no combate único', () => {
  const ate = (estado, n) => {
    const anuncios = []
    let e = estado
    for (let i = 0; i < n; i++) {
      e = encerrarCombate(lutar(e), 0, regras)
      anuncios.push(e.resultado.vencedorDaPartida)
      e = proximoCombate(e)
    }
    return anuncios
  }
  expect(ate(preparar(), 3)).toEqual([null, null, 0])
  expect(ate(preparar(4), 1)).toEqual([0])
  expect(ate(confirmarInicio(definirSerie(novaPartida({ quantidade: 4 }), 3)), 2)).toEqual([null, 0])
})

test('@spec:AC-020 (núcleo) encerrar na mão registra o resultado mesmo com todos vivos', () => {
  const e = lutar(preparar())
  expect(botaoDeFim(e)).toBeNull()
  expect(encerrarCombate(e, 1, regras)).toMatchObject({ fase: 'fimCombate', placar: [0, 1] })
  expect(encerrarCombate(e, null, regras)).toMatchObject({ fase: 'fimCombate', placar: [0, 0] })
})

test('@spec:AC-021 (núcleo) terminar a partida guarda o placar final e permite começar outra', () => {
  const e = terminarPartida(encerrarCombate(lutar(preparar()), 0, regras))
  expect(e).toMatchObject({ fase: 'fimPartida', placar: [1, 0] })
  expect(terminarPartida(lutar(preparar())).fase).toBe('fimPartida')
  expect(partidaSeguinte(e)).toMatchObject({ fase: 'inicio', placar: [0, 0], usos: {}, numeroCombate: 1 })
})
