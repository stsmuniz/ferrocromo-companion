// @vitest-environment happy-dom
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { mount } from '@vue/test-utils'
import App from '../src/App.vue'

const ler = (nome) => readFileSync(`src/${nome}`, 'utf8') // o happy-dom troca o URL: caminho a partir da raiz
const forca = (svg) => Math.max(...[...svg.matchAll(/-opacity="([\d.]+)"/g)].map((m) => Number(m[1])))

// os quadros de um @keyframes do SVG, em ordem: {p: percentual do ciclo, aceso}
const quadros = (svg, nome) =>
  [...svg.match(new RegExp(`@keyframes ${nome}\\{((?:[\\d.]+%\\{opacity:[01]\\})+)\\}`))[1].matchAll(/([\d.]+)%\{opacity:([01])\}/g)].map(
    (m) => ({ p: Number(m[1]), aceso: m[2] === '1' }),
  )

describe('fundo de hexágonos', () => {
  it('@spec:AC-033 fraco, sem nomes, mais visível na tela inicial', () => {
    const capa = ler('mapa-capa.svg')
    const dentro = ler('mapa-dentro.svg')
    for (const svg of [capa, dentro]) {
      expect(svg).toContain('#FFB000')
      expect(svg).toContain('#7ef0a8')
      expect(svg).not.toContain('<text')
    }
    expect(forca(dentro)).toBeLessThan(forca(capa))
    expect(forca(capa)).toBeLessThan(0.4)
    const css = ler('estilo.css')
    expect(css).toContain("url('./mapa-dentro.svg')") // o build copia e o modo offline guarda
    expect(css).toContain(".tela.capa{background-image:url('./mapa-capa.svg')}")
    localStorage.clear()
    expect(mount(App).find('.tela').classes()).toContain('capa')
  })

  it('@spec:AC-034 algumas células mudam de mãos, e param para quem pede menos movimento', () => {
    for (const nome of ['mapa-capa.svg', 'mapa-dentro.svg']) {
      const svg = ler(nome)
      expect(svg).toContain('animation-timing-function:step-end') // sem esmaecer
      expect(svg).toContain('prefers-reduced-motion:reduce){.v,.b{animation:none}}')
      const ciclo = Number(svg.match(/animation-duration:([\d.]+)s/)[1])
      const atrasos = (classe) => [...svg.matchAll(new RegExp(`class="${classe}" style="animation-delay:-([\\d.]+)s"`, 'g'))].map((m) => Number(m[1]))
      expect(atrasos('v').length).toBeGreaterThan(10)
      expect(atrasos('b')).toEqual(atrasos('v')) // cada célula que muda tem o seu clarão, no mesmo tempo dela

      const clarao = quadros(svg, 'b')
      const acesos = clarao.filter((q) => q.aceso).map((q) => q.p)
      expect(acesos.length).toBe(4) // dois clarões ao tomar e dois ao voltar
      for (const [i, q] of clarao.entries()) {
        if (q.aceso) expect(((clarao[i + 1].p - q.p) / 100) * ciclo).toBeCloseTo(0.16, 2) // o clarão
      }
      expect(((acesos[1] - acesos[0]) / 100) * ciclo).toBeCloseTo(0.32, 2) // clarão + intervalo
      // a cor muda de estalo quando o segundo clarão acaba
      const trocas = quadros(svg, 'v').filter((q, i, v) => i > 0 && q.aceso !== v[i - 1].aceso)
      const fim = (inicio) => clarao.find((q) => q.p > inicio && !q.aceso).p
      expect(trocas.map((q) => q.p)).toEqual([fim(acesos[1]), fim(acesos[3])])

      // o ritmo que se vê: o fundo é cover, então cada tela mostra só um recorte do quadrado de 1200
      const celulas = [...svg.matchAll(/class="b" style="animation-delay:-([\d.]+)s" points="([^"]+)"/g)].map((m) => ({
        atraso: Number(m[1]),
        pontos: m[2].split(' ').map((p) => p.split(',').map(Number)),
      }))
      for (const [largura, altura] of [[390, 844], [844, 390], [360, 800]]) {
        const escala = Math.max(largura, altura) / 1200
        const [mx, my] = [largura / escala / 2, altura / escala / 2]
        const vistas = celulas.filter((cel) => cel.pontos.every(([x, y]) => Math.abs(x - 600) <= mx && Math.abs(y - 600) <= my))
        expect(vistas.length).toBe(celulas.length) // todas as que mudam aparecem, em pé e deitado
        const disputas = vistas
          .flatMap((cel) => [acesos[0], acesos[2]].map((p) => ((p / 100) * ciclo - cel.atraso + ciclo) % ciclo))
          .sort((a, b) => a - b)
        const folgas = disputas.map((t, i) => (disputas[i + 1] ?? disputas[0] + ciclo) - t) // com a emenda do ciclo
        expect(Math.min(...folgas)).toBeGreaterThanOrEqual(2)
        expect(Math.max(...folgas)).toBeLessThanOrEqual(4)
        expect(Math.max(...folgas) - Math.min(...folgas)).toBeGreaterThan(1) // sorteado, não um compasso fixo
      }
      expect(ciclo / 2).toBeGreaterThanOrEqual(90) // a sequência repete a cada meio ciclo
    }
  })
})
