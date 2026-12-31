/** 1d6. A fonte de sorteio é injetável para o teste. */
export const rolarD6 = (sorteio = Math.random) => Math.floor(sorteio() * 6) + 1
