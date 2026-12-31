// Lê os CSVs do jogo (../dados) e grava os JSON do app (data/). Uso: npm run dados
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const PASTA_DADOS = path.resolve(RAIZ, '..', 'dados')

/** CSV com ';', aspas e quebra de linha dentro de aspas. */
export function lerCsv(texto) {
  const linhas = [[]]
  let campo = '', aspas = false
  const t = texto.replace(/^\uFEFF/, '')
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (aspas) {
      if (c !== '"') campo += c
      else if (t[i + 1] === '"') { campo += '"'; i++ }
      else aspas = false
    } else if (c === '"' && campo === '') aspas = true
    else if (c === ';') { linhas.at(-1).push(campo); campo = '' }
    else if (c === '\n') { linhas.at(-1).push(campo); campo = ''; linhas.push([]) }
    else if (c !== '\r') campo += c
  }
  linhas.at(-1).push(campo)
  const [cab, ...resto] = linhas
  return resto.filter((l) => l.some((v) => v !== '')).map((l) => Object.fromEntries(cab.map((k, i) => [k, l[i] ?? ''])))
}

function numero(valor, onde) {
  const n = Number(String(valor).trim().replace(',', '.'))
  if (String(valor).trim() === '' || !Number.isFinite(n)) throw new Error(`Número inválido em ${onde}: "${valor}"`)
  return n
}

const ATRIBUTO = { VIDA: 'vida', HP: 'vida', ATK: 'atk', DEF: 'df', SATK: 'satk', SDEF: 'sdef' }
function atributo(nome, onde) {
  const a = ATRIBUTO[nome]
  if (!a) throw new Error(`Atributo desconhecido em ${onde}: "${nome}"`)
  return a
}

/** Regra curta do tipo na versão da facção. Mesmo texto de mesa/componentes.py, com os números dos parâmetros. */
export function regraTipo(tipo, faccao, p) {
  const h = faccao === 'Humano'
  const textos = {
    Blindado: () => `O primeiro ataque sofrido em cada combate causa ${h ? 1 : 2} a menos de dano (nunca menos que 1).`,
    Sobrecarga: () => `1 vez por combate, soma ${h ? `+${p.SOBRECARGA_HUMANO_FIXO}+1d6` : `+${p.SOBRECARGA_BONUS}`} a um ataque. Depois fica Exposto.`,
    Fúria: () => `+1 ATK e +1 SATK a cada ${h ? p.FURIA_VIDA_HUMANO : p.FURIA_VIDA_MECHANO} de vida perdida no combate, até +${p.FURIA_TETO}.`,
    Sabotagem: () => h
      ? `Ao causar dano, o alvo perde 1 na defesa usada, até −${p.SABOTAGEM_HUMANO_TETO}.`
      : `Ao causar dano, o alvo perde ${p.SABOTAGEM_MECHANO_POR_ACERTO} na defesa usada (o dobro se Conectado), até −${p.SABOTAGEM_MECHANO_TETO}.`,
    Emboscada: () => `O primeiro ataque no combate ignora ${p.EMBOSCADA_IGNORA} de DEF (ou SDEF).`,
    Reparo: () => `Restaura ${p.REPARO_CURA} de vida por ${h ? p.REPARO_CUSTO_HUMANO : p.REPARO_CUSTO_MECHANO} de energia, ` +
      `${h ? p.REPARO_USOS_HUMANO : 1} vez(es) por combate. Não gasta a ação.`,
    Planejamento: () => `No início do combate, ganha ${h ? p.PLANEJAMENTO_ENERGIA_HUMANO : p.PLANEJAMENTO_ENERGIA} de energia.`,
    Adaptação: () => `Depois da revelação, +${p.ADAPTACAO_BONUS} em ATK, DEF, SATK ou SDEF até o fim do combate.`,
  }
  if (!textos[tipo]) throw new Error(`Tipo desconhecido: "${tipo}"`)
  return textos[tipo]()
}

export function exportar(pasta = PASTA_DADOS) {
  const ler = (nome) => lerCsv(readFileSync(path.join(pasta, nome), 'utf8'))
  const p = Object.fromEntries(ler('parametros.csv').map((r) => [r['Parâmetro'], r['Valor']]))
  const par = (chave) => numero(p[chave], `parametros.csv ${chave}`)
  const nums = Object.fromEntries(Object.keys(p).map((k) => [k, Number(String(p[k]).replace(',', '.'))]))
  const ataques = ler('ataques.csv')

  const combatentes = ler('combatentes.csv').map((r) => ({
    id: r.ID, nome: r.Nome, faccao: r['Facção'], divisao: r['Divisão'], tipo: r.Tipo, conectado: r.Conectado === 'Sim',
    atk: numero(r.ATK, r.ID), df: numero(r.DEF, r.ID), satk: numero(r.SATK, r.ID), sdef: numero(r.SDEF, r.ID),
    vida: numero(r.HP, r.ID), raridade: r.Raridade, piloto: r.Piloto,
    regraTipo: regraTipo(r.Tipo, r['Facção'], nums),
    ataques: ataques.filter((a) => a['ID Combatente'] === r.ID).map((a) => ({
      nome: a.Ataque, categoria: a.Categoria, custo: numero(a.Custo, a.ID), poder: numero(a.Poder, a.ID), texto: a.Texto,
    })),
  }))

  const territorios = ler('territorios.csv').map((r) => ({
    id: r.ID, nome: r.Nome, faccao: r['Facção'], raridade: r.Raridade,
    modificadores: ['Favorecido 1', 'Favorecido 2', 'Desfavorecido'].filter((c) => r[`${c}: tipo`]).map((c) => ({
      tipo: r[`${c}: tipo`], atributo: atributo(r[`${c}: atributo`], r.ID), valor: numero(r[`${c}: valor`], r.ID),
    })),
    regraTexto: r['Regra especial'],
    regra: r['Regra (código)'] ? {
      codigo: r['Regra (código)'], alvo: r['Regra: alvo'],
      atributo: r['Regra: atributo'] ? atributo(r['Regra: atributo'], r.ID) : null,
      valor: numero(r['Regra: valor'], r.ID),
    } : null,
  }))

  const regras = {
    reator: par('REATOR_ENERGIA_POR_TURNO'),
    segundoCombate1: par('SEGUNDO_ATACANTE_ENERGIA_COMBATE1'),
    segundo: par('SEGUNDO_ATACANTE_ENERGIA'),
    planejamento: par('PLANEJAMENTO_ENERGIA'),
    planejamentoHumano: par('PLANEJAMENTO_ENERGIA_HUMANO'),
    morteSubitaRodada: par('MORTE_SUBITA_RODADA'),
    morteSubitaDano: par('MORTE_SUBITA_DANO'),
    morteSubitaEnergiaMult: par('MORTE_SUBITA_ENERGIA_MULT'),
    usos1x1: par('USOS_POR_HEROI'),
    vitorias1x1: par('COMBATES_PARA_VENCER'),
    // Modo em times: manual v0.10, seção 16 (não está em parametros.csv)
    timesSegundo: 2,
    timesUsosMelhorDeTres: 1,
  }
  return { combatentes, territorios, regras }
}

export const serializar = (valor) => JSON.stringify(valor, null, 1) + '\n'

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dados = exportar()
  mkdirSync(path.join(RAIZ, 'data'), { recursive: true })
  for (const [nome, valor] of Object.entries(dados)) writeFileSync(path.join(RAIZ, 'data', `${nome}.json`), serializar(valor))
  console.log(`${dados.combatentes.length} combatentes e ${dados.territorios.length} territórios exportados.`)
}
