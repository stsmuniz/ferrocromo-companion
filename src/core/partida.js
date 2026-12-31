// Estado da partida. Funções puras: recebem o estado e devolvem um novo, sem alterar o recebido.
export const VERSAO = 1
export const copiar = (v) => JSON.parse(JSON.stringify(v))
export const emTimes = (e) => e.modo !== '1x1'

const MODOS = { 2: '1x1', 4: '2x2', 6: '3x3' }

export function novaPartida({ quantidade = 2, nomes = [] } = {}) {
  if (!MODOS[quantidade]) throw new Error(`Quantidade de jogadores inválida: ${quantidade}`)
  return {
    versao: VERSAO,
    fase: 'inicio',
    modo: MODOS[quantidade],
    serie: quantidade === 2 ? 5 : 1,
    jogadores: Array.from({ length: quantidade }, (_, i) => ({ id: i, nome: nomes[i]?.trim() || `Jogador ${i + 1}`, lado: i % 2 })),
    placar: [0, 0],
    territoriosUsados: [],
    usos: {},
    ultimoPerdedor: null,
    numeroCombate: 1,
    combate: null,
    resultado: null,
  }
}

export function definirTime(estado, jogadorId, lado) {
  const e = copiar(estado)
  e.jogadores[jogadorId].lado = lado
  return e
}

/** Times do mesmo tamanho: a única condição que impede avançar. */
export const timesValidos = (estado) =>
  estado.jogadores.filter((j) => j.lado === 0).length === estado.jogadores.length / 2

/** Nos times: combate único (1) ou melhor de três (3). */
export function definirSerie(estado, serie) {
  if (!emTimes(estado) || ![1, 3].includes(serie)) throw new Error('Série inválida para este modo')
  return { ...copiar(estado), serie }
}

export function confirmarInicio(estado) {
  if (!timesValidos(estado)) throw new Error('Os dois times precisam ter o mesmo tamanho')
  return { ...copiar(estado), fase: 'preparo' }
}

export const nomeDoLado = (estado, lado) =>
  emTimes(estado) ? `Time ${'AB'[lado]}` : estado.jogadores.find((j) => j.lado === lado).nome

export const vitoriasNecessarias = (estado, regras) =>
  emTimes(estado) ? (estado.serie === 3 ? 2 : 1) : regras.vitorias1x1
