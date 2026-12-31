// @vitest-environment happy-dom
import { describe, it, expect, afterEach } from 'vitest'
import { mount, enableAutoUnmount } from '@vue/test-utils'
import { nextTick } from 'vue'
import App from '../src/App.vue'
import { criarHistorico } from '../src/core/historico.js'
import { salvar } from '../src/core/salvar.js'
import { dados, preparar, lutar } from './apoio.js'

enableAutoUnmount(afterEach)
afterEach(() => localStorage.clear())

async function abrir(estado) {
  if (estado) salvar(localStorage, criarHistorico(estado))
  const tela = mount(App)
  await nextTick()
  return tela
}
const botao = (alvo, texto) => {
  const achado = alvo.findAll('button').find((b) => b.text().includes(texto))
  if (!achado) throw new Error(`Sem botão: ${texto}`)
  return achado
}
const paineis = (tela) => tela.findAll('.painel')

describe('telas', () => {
  it('@spec:AC-012 o painel mostra a regra do tipo na versão da facção', async () => {
    const estado = lutar(preparar(), { nomes: ['Bastião-7', 'Muralha Remendada'] })
    const tela = await abrir(estado)
    const textos = paineis(tela).map((p) => p.find('.regra').text())
    estado.jogadores.forEach((j, i) => {
      const carta = dados.combatentes.find((c) => c.id === estado.combate.lutadores[j.id].carta)
      expect(textos[i]).toBe(`${carta.tipo}: ${carta.regraTipo}`)
    })
  })

  it('@spec:AC-027 consulto uma carta sem perder a partida', async () => {
    const tela = await abrir(lutar(preparar()))
    const antes = paineis(tela).map((p) => p.text())
    await botao(tela, '☰').trigger('click')
    await botao(tela, 'CARTAS').trigger('click')
    const carta = dados.combatentes[0]
    await tela.find('.folha input').setValue(carta.nome)
    const item = tela.find('.folha .item')
    expect(item.text()).toContain(`vida ${carta.vida}`)
    expect(item.text()).toContain(carta.regraTipo)
    for (const a of carta.ataques) expect(item.text()).toContain(a.nome)
    await tela.find('.folha input').setValue(dados.territorios[0].nome)
    expect(tela.find('.folha .item').text()).toContain(dados.territorios[0].nome)
    await botao(tela.find('.folha'), 'FECHAR').trigger('click')
    expect(paineis(tela).map((p) => p.text())).toEqual(antes)
  })

  it('@spec:AC-032 girado, cada painel tem sua barra; desfazer e passar só na vez, d6 nos dois', async () => {
    const tela = await abrir(lutar(preparar(), { primeiro: 0 }))
    await tela.find('.gira').trigger('click')
    const barras = tela.findAll('.barra')
    expect(barras).toHaveLength(2)
    expect(tela.find('.rodape.em-pe').classes()).toContain('oculto')
    expect(barras[0].find('.passar').element.disabled).toBe(false)
    expect(barras[1].find('.passar').element.disabled).toBe(true)
    expect(barras[1].find('.desfazer').element.disabled).toBe(true)
    expect(barras.map((b) => b.find('.d6').element.disabled)).toEqual([false, false])
    await barras[0].find('.passar').trigger('click')
    expect(barras[0].find('.passar').element.disabled).toBe(true)
    expect(barras[0].find('.desfazer').element.disabled).toBe(true)
    expect(barras[1].find('.passar').element.disabled).toBe(false)
    expect(barras[1].find('.desfazer').element.disabled).toBe(false)
  })

  it('o dado aparece com número de 1 a 6 e fecha', async () => {
    const tela = await abrir(lutar(preparar()))
    await tela.find('.rodape .d6').trigger('click')
    expect(Number(tela.find('output.face').text())).toBeGreaterThanOrEqual(1)
    expect(Number(tela.find('output.face').text())).toBeLessThanOrEqual(6)
    await botao(tela.find('.caixa-dado'), 'FECHAR').trigger('click')
    expect(tela.find('.caixa-dado').exists()).toBe(false)
  })

  it('partida inteira pelos botões: do início ao placar final e revanche', async () => {
    const tela = await abrir()
    await botao(tela, 'COMEÇAR').trigger('click')
    await tela.find('.grade .item').trigger('click')
    await tela.find('.grade .item').trigger('click')
    await tela.find('.grade .item').trigger('click')
    await tela.find('.primeiro').trigger('click')
    await botao(tela, 'LUTAR').trigger('click')
    expect(paineis(tela)).toHaveLength(2)
    for (let i = 0; i < 40 && !tela.find('.fim-combate').exists(); i++) {
      await paineis(tela)[1].find('[aria-label="Vida −5"]').trigger('click')
    }
    await tela.find('.fim-combate').trigger('click')
    expect(tela.find('.marcador').text()).toContain('1')
    await botao(tela, 'TERMINAR PARTIDA').trigger('click')
    await botao(tela, 'SIM, TERMINAR').trigger('click')
    expect(tela.text()).toContain('NOVA PARTIDA')
    await botao(tela, 'REVANCHE').trigger('click')
    expect(tela.text()).toContain('Território disputado')
  })

  it('times: divide, luta e troca o painel aberto', async () => {
    const tela = await abrir()
    await botao(tela, '4').trigger('click')
    await botao(tela, 'COMEÇAR').trigger('click')
    await botao(tela, 'CONTINUAR').trigger('click')
    await tela.find('.grade .item').trigger('click')
    for (let i = 0; i < 4; i++) await tela.findAll('.grade .item')[i].trigger('click')
    await tela.find('.primeiro').trigger('click')
    await botao(tela, 'LUTAR').trigger('click')
    const minis = tela.findAll('.mini')
    expect(minis).toHaveLength(4)
    expect(tela.find('.gira').exists()).toBe(false)
    const fechado = minis.find((m) => !m.classes('marcado'))
    await fechado.trigger('click')
    expect(fechado.classes()).toContain('marcado')
    expect(paineis(tela)).toHaveLength(1)
  })
})
