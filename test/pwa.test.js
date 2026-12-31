// Offline e tela acesa. O build de verdade é servido de uma subpasta, como no
// GitHub Pages; depois o servidor é desligado. Sem Edge, esses testes são pulados.
import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { telaAcesa } from '../src/tela-acesa.js'
import { criarHistorico } from '../src/core/historico.js'
import { salvar } from '../src/core/salvar.js'
import { dados, preparar, lutar } from './apoio.js'

const raiz = fileURLToPath(new URL('..', import.meta.url))
const navegador = await chromium.launch({ channel: 'msedge' }).catch(() => null)
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' }

/** Navegador e documento de mentira para o Wake Lock. */
function falso({ recusa = false, semApi = false } = {}) {
  const travas = []
  let aoMudar
  const doc = { visibilityState: 'visible', addEventListener: (_, f) => { aoMudar = f }, removeEventListener: () => {} }
  const nav = semApi ? {} : {
    wakeLock: {
      request: async () => {
        if (recusa) throw new Error('recusado')
        const trava = { solta: false, ouvintes: [], addEventListener: (_, f) => trava.ouvintes.push(f),
          release: async () => { trava.solta = true; trava.ouvintes.forEach((f) => f()) } }
        travas.push(trava)
        return trava
      },
    },
  }
  return { nav, doc, travas, mudar: async (estado) => { doc.visibilityState = estado; await aoMudar() } }
}

describe('tela acesa', () => {
  it('@spec:AC-024 prende a tela ligada, repede na volta da aba e solta no fim', async () => {
    const f = falso()
    const luz = telaAcesa(f.nav, f.doc)
    await luz.ligar()
    expect(f.travas).toHaveLength(1)
    await f.travas[0].release() // o navegador solta quando a aba some
    await f.mudar('hidden')
    expect(f.travas).toHaveLength(1)
    await f.mudar('visible')
    expect(f.travas).toHaveLength(2)
    await luz.desligar()
    expect(f.travas[1].solta).toBe(true)
    await f.mudar('visible')
    expect(f.travas).toHaveLength(2)
  })

  it('@spec:AC-024 sem suporte ou recusado, nada quebra', async () => {
    for (const caso of [{ semApi: true }, { recusa: true }]) {
      const f = falso(caso)
      const luz = telaAcesa(f.nav, f.doc)
      await expect(luz.ligar()).resolves.toBeUndefined()
      await expect(luz.desligar()).resolves.toBeUndefined()
    }
  })

  it('não deixa trava presa se o combate acaba antes da resposta', async () => {
    const f = falso()
    const luz = telaAcesa(f.nav, f.doc)
    const pedido = luz.ligar()
    await luz.desligar()
    await pedido
    expect(f.travas.every((t) => t.solta)).toBe(true)
  })
})

describe.skipIf(!navegador)('app publicado numa subpasta', () => {
  let pasta, servidor, endereco, versaoNova = false

  async function subir(porta = 0) {
    servidor = createServer((pedido, resposta) => {
      const caminho = new URL(pedido.url, 'http://x').pathname
      try {
        if (!caminho.startsWith('/repositorio/')) throw new Error('fora da subpasta')
        const arquivo = caminho.slice('/repositorio/'.length) || 'index.html'
        let corpo = readFileSync(join(pasta, arquivo))
        if (versaoNova && arquivo === 'sw.js') corpo = corpo.toString().replace(/VERSAO = "/, 'VERSAO = "nova-')
        resposta.writeHead(200, { 'content-type': TIPOS[extname(arquivo)] ?? 'application/octet-stream' }).end(corpo)
      } catch {
        resposta.writeHead(404).end()
      }
    })
    await new Promise((ok) => servidor.listen(porta, '127.0.0.1', ok))
    endereco = `http://127.0.0.1:${servidor.address().port}/repositorio/`
  }
  const derrubar = () => new Promise((ok) => { servidor.closeAllConnections(); servidor.close(ok) })

  beforeAll(async () => {
    pasta = mkdtempSync(join(tmpdir(), 'ferrocromo-'))
    // processo separado: dentro do Vitest o NODE_ENV é "test" e o build sairia sem o service worker
    execFileSync(process.execPath, [join(raiz, 'node_modules/vite/bin/vite.js'), 'build', '--outDir', pasta, '--emptyOutDir', '--logLevel', 'silent'],
      { cwd: raiz, env: { ...process.env, NODE_ENV: 'production' } })
    await subir()
  }, 120000)
  afterAll(async () => {
    await navegador?.close()
    if (servidor?.listening) await derrubar()
    if (pasta) rmSync(pasta, { recursive: true, force: true })
  })

  const pronto = (pagina) => pagina.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) {
      await new Promise((ok) => navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true }))
    }
  })

  it('@spec:AC-023 depois de aberto uma vez, abre e funciona sem servidor, com as cartas e as fontes', async () => {
    const contexto = await navegador.newContext({ viewport: { width: 390, height: 844 } })
    const pagina = await contexto.newPage()
    const falhas = []
    contexto.on('requestfailed', (r) => falhas.push(r.url()))
    contexto.on('response', (r) => { if (r.status() >= 400) falhas.push(r.url()) })
    await pagina.goto(endereco)
    await pronto(pagina)
    const porta = servidor.address().port
    await derrubar()
    await contexto.setOffline(true)

    await pagina.reload()
    await pagina.getByRole('button', { name: 'CARTAS' }).click()
    expect(await pagina.locator('.folha .item').count()).toBe(dados.combatentes.length + dados.territorios.length)
    await pagina.getByRole('button', { name: 'FECHAR' }).click()
    await pagina.getByRole('button', { name: 'COMEÇAR' }).click()
    await pagina.waitForSelector('.grade .item')
    const fontes = await pagina.evaluate(async () => {
      await document.fonts.ready
      return [...document.fonts].filter((f) => f.status === 'error').length
    })
    expect(fontes).toBe(0)
    expect(falhas).toEqual([])
    await contexto.close()
    await subir(porta)
  }, 60000)

  it('@spec:AC-025 numa subpasta tudo carrega, e nenhum caminho começa com "/"', async () => {
    for (const arquivo of ['index.html', 'manifest.webmanifest', 'sw.js']) {
      expect(readFileSync(join(pasta, arquivo), 'utf8'), arquivo).not.toMatch(/(href|src)="\/|["']\/(assets|icone)|url\(\//)
    }
    const contexto = await navegador.newContext()
    const pagina = await contexto.newPage()
    const falhas = []
    contexto.on('requestfailed', (r) => falhas.push(r.url()))
    contexto.on('response', (r) => { if (r.status() >= 400) falhas.push(r.url()) })
    await pagina.goto(endereco)
    await pronto(pagina) // o service worker baixa a lista inteira, ícones inclusive
    const manifesto = await (await contexto.request.get(endereco + 'manifest.webmanifest')).json()
    for (const icone of manifesto.icons) {
      expect((await contexto.request.get(new URL(icone.src, endereco).href)).status(), icone.src).toBe(200)
    }
    expect(falhas).toEqual([])
    await contexto.close()
  }, 60000)

  it('@spec:AC-024 no app, a trava é pedida no combate e solta quando ele acaba', async () => {
    const contexto = await navegador.newContext({ viewport: { width: 390, height: 844 } })
    await contexto.addInitScript(() => {
      window.travas = []
      Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => {
        const trava = { solta: false, release: async () => { trava.solta = true } }
        window.travas.push(trava)
        return trava
      } } })
    })
    let item
    salvar({ setItem: (chave, valor) => { item = [chave, valor] } }, criarHistorico(lutar(preparar())))
    await contexto.addInitScript(([chave, valor]) => localStorage.setItem(chave, valor), item)
    const pagina = await contexto.newPage()
    await pagina.goto(endereco)
    await pagina.waitForSelector('.arena')
    const travas = () => pagina.evaluate(() => window.travas.map((t) => t.solta))
    expect(await travas()).toEqual([false])
    await pagina.getByRole('button', { name: 'Menu' }).click()
    await pagina.getByRole('button', { name: 'ENCERRAR COMBATE' }).click()
    await pagina.getByRole('button', { name: 'EMPATE' }).click()
    expect(await travas()).toEqual([true])
    await contexto.close()
  }, 60000)

  it('versão nova só avisa, não recarrega no meio da partida', async () => {
    const contexto = await navegador.newContext()
    const pagina = await contexto.newPage()
    await pagina.goto(endereco)
    await pronto(pagina)
    await pagina.reload()
    await pagina.evaluate(() => { window.mesmaPagina = true })
    versaoNova = true
    await pagina.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update())
    await pagina.getByRole('alert').filter({ hasText: 'versão nova' }).waitFor({ timeout: 20000 })
    expect(await pagina.evaluate(() => window.mesmaPagina)).toBe(true)
    await contexto.close()
  }, 60000)
})

if (!navegador) it.skip('sem Edge instalado: offline não testado', () => {})
