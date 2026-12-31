import { copiar, emTimes } from './partida.js'

const ATRIBUTOS = ['atk', 'df', 'satk', 'sdef']

export const listarTerritorios = (estado, territorios) =>
  territorios.map((t) => ({ ...t, usado: estado.territoriosUsados.includes(t.id) }))

/** null = sem limite (combate único em times). */
export const limiteDeUsos = (estado, regras) =>
  !emTimes(estado) ? regras.usos1x1 : estado.serie === 3 ? regras.timesUsosMelhorDeTres : null

export function listarCombatentes(estado, jogadorId, combatentes, regras) {
  const limite = limiteDeUsos(estado, regras)
  return combatentes.map((c) => {
    const usos = estado.usos[`${jogadorId}:${c.id}`] ?? 0
    return { ...c, usos, semUsos: limite !== null && usos >= limite }
  })
}

export function escolherTerritorio(estado, territorioId) {
  const e = copiar(estado)
  e.fase = 'preparo'
  e.combate = { territorio: territorioId, escolhas: {}, primeiro: e.ultimoPerdedor }
  return e
}

export function escolherCombatente(estado, jogadorId, cartaId) {
  const e = copiar(estado)
  e.combate.escolhas[jogadorId] = cartaId
  return e
}

/** Lado que ataca primeiro. Do combate 2 em diante já vem o perdedor, e pode ser trocado. */
export function definirPrimeiro(estado, lado) {
  const e = copiar(estado)
  e.combate.primeiro = lado
  return e
}

export const prontoParaLutar = (estado) =>
  !!estado.combate && estado.combate.primeiro !== null &&
  estado.jogadores.every((j) => estado.combate.escolhas[j.id])

/** Ordem dos turnos: A1, B1, A2, B2..., começando pelo lado com a iniciativa. */
export function ordemDosTurnos(estado, primeiro) {
  const a = estado.jogadores.filter((j) => j.lado === primeiro)
  const b = estado.jogadores.filter((j) => j.lado !== primeiro)
  return a.flatMap((j, i) => [j.id, b[i].id])
}

const regraAlcanca = (alvo, carta) =>
  alvo === 'Todos' || (alvo === 'Conectados' ? carta.conectado : !carta.conectado)

function criarLutador(carta, territorio) {
  const base = { vida: carta.vida, atk: carta.atk, df: carta.df, satk: carta.satk, sdef: carta.sdef }
  const l = { carta: carta.id, base, ...base, vidaMax: carta.vida, energia: 0 }
  for (const m of territorio.modificadores) {
    if (m.tipo !== carta.tipo) continue
    if (m.atributo === 'vida') {
      l.vidaMax = Math.max(1, l.vidaMax + m.valor)
      l.vida = l.vidaMax
    } else l[m.atributo] += m.valor
  }
  const r = territorio.regra
  if (r?.codigo === 'ATRIBUTO' && regraAlcanca(r.alvo, carta)) l[r.atributo] += r.valor
  for (const a of ATRIBUTOS) l[a] = Math.max(0, l[a])
  return l
}

function energiaDeInicio(carta, territorio, regras) {
  if (carta.tipo !== 'Planejamento') return 0
  let energia = carta.faccao === 'Humano' ? regras.planejamentoHumano : regras.planejamento
  const r = territorio.regra
  if (r?.codigo === 'PLANEJAMENTO_MAIS' && regraAlcanca(r.alvo, carta)) energia += r.valor
  return energia
}

export function iniciarCombate(estado, { combatentes, territorios, regras }) {
  if (!prontoParaLutar(estado)) throw new Error('Faltam combatentes ou quem ataca primeiro')
  const e = copiar(estado)
  const { escolhas, primeiro, territorio: territorioId } = e.combate
  const territorio = territorios.find((t) => t.id === territorioId)
  const bonusSegundo = emTimes(e) ? regras.timesSegundo
    : e.numeroCombate === 1 ? regras.segundoCombate1 : regras.segundo
  const lutadores = {}
  for (const j of e.jogadores) {
    const carta = combatentes.find((c) => c.id === escolhas[j.id])
    const l = criarLutador(carta, territorio)
    l.energia = energiaDeInicio(carta, territorio, regras) + (j.lado !== primeiro ? bonusSegundo : 0)
    lutadores[j.id] = l
    const chave = `${j.id}:${carta.id}`
    e.usos[chave] = (e.usos[chave] ?? 0) + 1
  }
  const ordem = ordemDosTurnos(e, primeiro)
  lutadores[ordem[0]].energia += regras.reator
  e.combate = { territorio: territorioId, primeiro, ordem, vez: ordem[0], rodada: 1, lutadores }
  e.fase = 'combate'
  return e
}
