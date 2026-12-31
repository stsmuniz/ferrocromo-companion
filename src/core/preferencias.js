// Preferências de tela: ficam fora da partida e do "Desfazer".
export const CHAVE_PREFERENCIAS = 'ferrocromo:preferencias'
const PADRAO = { girado: false, crt: true }

export function carregarPreferencias(armazenamento) {
  try {
    return { ...PADRAO, ...JSON.parse(armazenamento.getItem(CHAVE_PREFERENCIAS) ?? '{}') }
  } catch {
    return { ...PADRAO }
  }
}

export function salvarPreferencias(armazenamento, preferencias) {
  try { armazenamento.setItem(CHAVE_PREFERENCIAS, JSON.stringify(preferencias)) } catch { /* sem armazenamento */ }
}
