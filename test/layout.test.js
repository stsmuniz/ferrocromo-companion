// Mede as telas num navegador de verdade (Edge instalado). Sem Edge, os testes
// são pulados, e teste pulado não prova nada.
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { createServer } from 'vite'
import { chromium } from 'playwright-core'
import { fileURLToPath } from 'node:url'
import { criarHistorico } from '../src/core/historico.js'
import { salvar } from '../src/core/salvar.js'
import { preparar, lutar } from './apoio.js'

const raiz = fileURLToPath(new URL('..', import.meta.url))
const navegador = await chromium.launch({ channel: 'msedge' }).catch(() => null)

const EM_PE = [[360, 640], [390, 844], [820, 1180], [1440, 2560]]
const DEITADO = [[740, 360], [844, 390], [1180, 820], [1920, 1080]]

describe.skipIf(!navegador)('layout no navegador', () => {
  let servidor, url
  beforeAll(async () => {
    servidor = await createServer({ root: raiz, logLevel: 'silent', server: { port: 0 } })
    await servidor.listen()
    url = servidor.resolvedUrls.local[0]
  })
  afterAll(async () => { await navegador?.close(); await servidor?.close() })

  async function abrir([width, height], estado) {
    const contexto = await navegador.newContext({ viewport: { width, height } })
    if (estado) {
      let item // o mesmo formato que o app grava
      salvar({ setItem: (chave, valor) => { item = [chave, valor] } }, criarHistorico(estado))
      await contexto.addInitScript(([chave, valor]) => localStorage.setItem(chave, valor), item)
    }
    const pagina = await contexto.newPage()
    await pagina.goto(url)
    await pagina.waitForSelector(estado?.fase === 'combate' ? '.arena' : '.tela', { timeout: 10000 })
    return pagina
  }
  const caixa = (pagina, seletor, i = 0) => pagina.locator(seletor).nth(i).boundingBox()
  const sobra = (pagina) => pagina.evaluate(() => {
    const tela = document.querySelector('.tela').getBoundingClientRect()
    const corpo = document.querySelector('.corpo')
    return {
      esquerda: tela.left,
      direita: window.innerWidth - tela.right,
      rolaLado: Math.max(corpo.scrollWidth - corpo.clientWidth, document.documentElement.scrollWidth - window.innerWidth),
    }
  })
  const estados = () => [null, preparar(), preparar(4), lutar(preparar()), lutar(preparar(6))]

  it('@spec:AC-028 ocupa a largura toda, sem margem nem rolagem para os lados', async () => {
    for (const tamanho of [...EM_PE, ...DEITADO]) {
      for (const [i, estado] of estados().entries()) {
        const pagina = await abrir(tamanho, estado)
        expect(await sobra(pagina), `${tamanho} estado ${i}`).toEqual({ esquerda: 0, direita: 0, rolaLado: 0 })
        await pagina.context().close()
      }
    }
  }, 120000)

  it('@spec:AC-029 deitado: lados lado a lado, meio em ordem e tudo centrado na vertical', async () => {
    for (const tamanho of DEITADO) {
      const pagina = await abrir(tamanho, lutar(preparar()))
      const arena = await caixa(pagina, '.arena')
      const [a, b, placar, d6, passar, desfazer] = [
        await caixa(pagina, '.painel', 0), await caixa(pagina, '.painel', 1), await caixa(pagina, '.centro .marcador'),
        await caixa(pagina, '.centro .d6'), await caixa(pagina, '.centro .passar'), await caixa(pagina, '.centro .desfazer'),
      ]
      expect(a.x + a.width, `${tamanho}`).toBeLessThan(placar.x)
      expect(placar.x + placar.width).toBeLessThan(b.x)
      expect(Math.abs(a.y - b.y)).toBeLessThan(2)
      expect(placar.y).toBeLessThan(d6.y)
      expect(d6.y).toBeLessThan(passar.y)
      expect(passar.y).toBeLessThan(desfazer.y)
      const meio = arena.y + arena.height / 2
      for (const bloco of [a, b, { y: placar.y, height: desfazer.y + desfazer.height - placar.y }]) {
        expect(Math.abs(bloco.y + bloco.height / 2 - meio), `${tamanho} centro`).toBeLessThan(6)
      }
      await pagina.context().close()

      const lista = await abrir(tamanho, preparar())
      const [um, dois] = [await caixa(lista, '.grade .item', 0), await caixa(lista, '.grade .item', 1)]
      expect(Math.abs(um.y - dois.y), `${tamanho} colunas`).toBeLessThan(2)
      expect(dois.x).toBeGreaterThan(um.x)
      await lista.context().close()
    }
  }, 120000)

  it('o título FERROCROMO cabe numa linha só', async () => {
    for (const tamanho of [...EM_PE, ...DEITADO]) {
      const pagina = await abrir(tamanho)
      const titulo = await pagina.locator('h1.marca').evaluate((e) => {
        const faixa = document.createRange()
        faixa.selectNodeContents(e)
        const texto = faixa.getBoundingClientRect()
        const pai = e.parentElement.getBoundingClientRect()
        return { linhas: faixa.getClientRects().length, dentro: texto.left >= pai.left && texto.right <= pai.right }
      })
      expect(titulo, `${tamanho}`).toEqual({ linhas: 1, dentro: true })
      await pagina.context().close()
    }
  })

  it('1x1 cabe sem rolar, e o dado do meio é redondo', async () => {
    for (const tamanho of [...EM_PE, ...DEITADO]) {
      const pagina = await abrir(tamanho, lutar(preparar()))
      const sobraAltura = await pagina.locator('.arena').evaluate((e) => e.scrollHeight - e.clientHeight)
      expect(sobraAltura, `${tamanho} rolagem`).toBeLessThanOrEqual(0)
      if (tamanho[0] > tamanho[1]) {
        const d6 = await caixa(pagina, '.centro .d6')
        expect(Math.abs(d6.width - d6.height), `${tamanho} d6`).toBeLessThan(2)
      }
      await pagina.context().close()
    }
  })

  it('@spec:AC-030 placar grande: no meio em pé, no alto do centro deitado', async () => {
    for (const tamanho of [...EM_PE, ...DEITADO]) {
      const deitado = tamanho[0] > tamanho[1]
      const pagina = await abrir(tamanho, lutar(preparar()))
      const numero = await pagina.locator('.marcador b').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize))
      expect(numero, `${tamanho}`).toBeGreaterThanOrEqual(40)
      const [placar, a, b] = [await caixa(pagina, '.marcador'), await caixa(pagina, '.painel', 0), await caixa(pagina, '.painel', 1)]
      if (deitado) {
        expect(placar.x).toBeGreaterThan(a.x + a.width)
        expect(placar.x + placar.width).toBeLessThan(b.x)
        expect(placar.y + placar.height / 2).toBeLessThan((await caixa(pagina, '.centro .d6')).y)
      } else {
        expect(placar.y).toBeGreaterThanOrEqual(a.y + a.height - 1)
        expect(placar.y + placar.height).toBeLessThanOrEqual(b.y + 1)
      }
      await pagina.context().close()
    }
  }, 120000)

  it('@spec:AC-031 girar vira o painel de cima e os botões seguem funcionando', async () => {
    const pagina = await abrir([390, 844], lutar(preparar()))
    const giro = () => pagina.locator('.assento').first().evaluate((e) => getComputedStyle(e).transform)
    const vida = () => pagina.locator('.vida strong').first().innerText()
    expect(await giro()).toBe('none')
    await pagina.locator('.gira').click()
    expect(await giro()).toContain('matrix(-1')
    const antes = await vida()
    await pagina.locator('[aria-label="Vida −1"]').first().click()
    expect(await vida()).not.toBe(antes)
    await pagina.locator('.gira').click()
    expect(await giro()).toBe('none')
    await pagina.setViewportSize({ width: 844, height: 390 })
    expect(await pagina.locator('.gira').isVisible()).toBe(false)
    await pagina.context().close()

    const times = await abrir([390, 844], lutar(preparar(4)))
    expect(await times.locator('.gira').count()).toBe(0)
    await times.context().close()
  })

  it('@spec:AC-032 girado: barra abaixo de cada painel no sentido de quem lê, sem rodapé', async () => {
    const pagina = await abrir([390, 844], lutar(preparar()))
    await pagina.locator('.gira').click()
    expect(await pagina.locator('.rodape.em-pe').isVisible()).toBe(false)
    // de cabeça para baixo, "abaixo" do painel é acima na tela
    expect((await caixa(pagina, '.barra', 0)).y).toBeLessThan((await caixa(pagina, '.painel', 0)).y)
    expect((await caixa(pagina, '.barra', 1)).y).toBeGreaterThan((await caixa(pagina, '.painel', 1)).y)
    await pagina.context().close()
  })

  it('@spec:AC-014 o botão do dado fica no rodapé em pé e no meio deitado; resultado no meio da tela', async () => {
    for (const tamanho of [[390, 844], [844, 390]]) {
      const [largura, altura] = tamanho
      const pagina = await abrir(tamanho, lutar(preparar()))
      const onde = largura > altura ? '.centro .d6' : '.rodape .d6'
      await pagina.locator(onde).click()
      const c = await caixa(pagina, '.caixa-dado')
      expect(Math.abs(c.x + c.width / 2 - largura / 2)).toBeLessThan(3)
      expect(Math.abs(c.y + c.height / 2 - altura / 2)).toBeLessThan(3)
      expect(await pagina.locator('output.face').innerText()).toMatch(/^[1-6]$/)
      await pagina.context().close()
    }
  })
})

if (!navegador) it.skip('sem Edge instalado: layout não medido', () => {})
