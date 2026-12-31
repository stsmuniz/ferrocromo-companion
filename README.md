# Ferrocromo · Companion

Webapp para acompanhar uma partida física de **Ferrocromo**, um jogo de cartas de mechas:
vida, energia e atributos de cada combatente, placar, rolador de d6 e consulta das cartas.

**Usar:** https://stsmuniz.github.io/ferrocromo-companion/

Depois de aberto uma vez, funciona sem internet. No celular dá para adicionar à tela inicial.
Durante o combate o app pede ao navegador para não apagar a tela.

A partida fica salva só no próprio aparelho. Nada é enviado a lugar nenhum.

## Desenvolver

```sh
npm ci
npm run dev      # servidor local
npm test         # os testes de tela precisam do Microsoft Edge
npm run build    # gera dist/
npm run preview  # serve o build, já com o modo sem internet
```

No Windows, rode os testes com a letra do disco em maiúscula (`C:`).

Os dados das cartas ficam em `data/*.json`. `npm run dados` os regera a partir das planilhas do jogo,
que não fazem parte deste repositório.

Cada envio para `main` roda os testes e publica no GitHub Pages.

## Licenças

As fontes Orbitron, Rajdhani e Share Tech Mono usam a SIL Open Font License
([textos](public/licencas/)). O jogo, suas cartas e textos são do autor; todos os direitos reservados.
