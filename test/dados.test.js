import { test, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { exportar, serializar, PASTA_DADOS } from '../tools/exportar-dados.mjs'
import { dados } from './apoio.js'

// Os CSVs ficam fora do repositório do app: fora da pasta do jogo este teste é pulado (e não conta como prova).
test.skipIf(!existsSync(PASTA_DADOS))('@spec:AC-026 JSON igual aos CSVs: 32 combatentes, 20 territórios, sem notas de design', () => {
  const novo = exportar()
  for (const nome of Object.keys(novo)) {
    const gravado = readFileSync(new URL(`../data/${nome}.json`, import.meta.url), 'utf8').replace(/\r/g, '')
    expect(gravado, `${nome}.json está velho: rode npm run dados`).toBe(serializar(novo[nome]))
  }
  expect(dados.combatentes).toHaveLength(32)
  expect(dados.territorios).toHaveLength(20)
  expect(dados.combatentes.every((c) => c.ataques.length === 2)).toBe(true)
  expect(JSON.stringify(novo)).not.toMatch(/Nota de design|Exceção de preço|Recalibrado|orçamento/)
  expect(dados.combatentes[0]).toMatchObject({ nome: 'Bastião-7', atk: 4, df: 4, satk: 2, sdef: 4, vida: 25 })
})
