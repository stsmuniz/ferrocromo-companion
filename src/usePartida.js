// Liga o núcleo (funções puras) ao Vue: estado, desfazer, salvamento, dado e preferências.
import { computed, inject, provide, reactive, ref, shallowRef, watch } from 'vue'
import combatentes from '../data/combatentes.json'
import territorios from '../data/territorios.json'
import regras from '../data/regras.json'
import { criarHistorico, aplicar, desfazer, podeDesfazer } from './core/historico.js'
import { salvar, carregar, apagar } from './core/salvar.js'
import { carregarPreferencias, salvarPreferencias } from './core/preferencias.js'
import { rolarD6 } from './core/dado.js'
import { nomeDoLado, emTimes } from './core/partida.js'
import { encerrarCombate, terminarPartida } from './core/fim.js'

export const dados = { combatentes, territorios, regras }
export const combatentePorId = (id) => combatentes.find((c) => c.id === id)
export const territorioPorId = (id) => territorios.find((t) => t.id === id)

const CHAVE = Symbol('partida')
const armazem = () => {
  try { return window.localStorage } catch { return null }
}

export function criarPartida() {
  const salvo = carregar(armazem())
  const historico = shallowRef(salvo.historico)
  const estado = computed(() => historico.value?.atual ?? null)
  const aviso = ref(salvo.descartado ? 'A partida salva não pôde ser lida e foi descartada.' : '')
  const preferencias = reactive(carregarPreferencias(armazem()))
  watch(preferencias, (p) => salvarPreferencias(armazem(), p))
  watch(historico, (h) => {
    if (!h) apagar(armazem())
    else if (!salvar(armazem(), h)) aviso.value = 'Não foi possível salvar: a partida se perde se fechar o app.'
  })

  const folha = ref(null) // null | menu | cartas | encerrar | terminar
  const dado = reactive({ aberto: false, valor: 1, virado: false, giro: 0 })

  const jogar = (acao) => { historico.value = aplicar(historico.value, acao) }

  return {
    estado, aviso, preferencias, folha, dado, jogar,
    comecar: (partida) => { historico.value = criarHistorico(partida) },
    novaPartida: () => { historico.value = null; folha.value = null },
    desfazer: () => { historico.value = desfazer(historico.value) },
    podeDesfazer: computed(() => !!historico.value && podeDesfazer(historico.value)),
    times: computed(() => !!estado.value && emTimes(estado.value)),
    nomeLado: (lado) => nomeDoLado(estado.value, lado),
    encerrar: (vencedor) => { folha.value = null; jogar((e) => encerrarCombate(e, vencedor, regras)) },
    terminar: () => { folha.value = null; jogar(terminarPartida) },
    rolar: (virado = false) => Object.assign(dado, { aberto: true, valor: rolarD6(), virado, giro: dado.giro + 1 }),
  }
}

export function fornecerPartida() {
  const partida = criarPartida()
  provide(CHAVE, partida)
  return partida
}
export const usePartida = () => inject(CHAVE)
