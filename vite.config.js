import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, relative, resolve } from 'node:path'

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url)))

// Escreve dist/sw.js com a lista de tudo que o build gerou. O nome do cache é o
// hash do conteúdo: mudou um byte, muda a versão.
function offline() {
  let saida
  return {
    name: 'ferrocromo-offline',
    apply: 'build',
    configResolved(c) { saida = resolve(c.root, c.build.outDir) },
    closeBundle() {
      const arquivos = readdirSync(saida, { recursive: true, withFileTypes: true })
        .filter((e) => e.isFile() && e.name !== 'sw.js')
        .map((e) => relative(saida, join(e.parentPath, e.name)).replaceAll('\\', '/'))
        .sort()
      const soma = createHash('sha256')
      for (const a of arquivos) soma.update(a).update(readFileSync(join(saida, a)))
      const modelo = readFileSync(new URL('./sw.js', import.meta.url), 'utf8')
      writeFileSync(join(saida, 'sw.js'), modelo
        .replace("'__CACHE__'", JSON.stringify(soma.digest('hex').slice(0, 12)))
        .replace('= __ARQUIVOS__', '= ' + JSON.stringify(arquivos.map((a) => './' + a))))
    },
  }
}

export default defineConfig({
  base: './', // GitHub Pages serve de uma subpasta
  plugins: [vue(), offline()],
  define: { __VERSAO__: JSON.stringify(version) },
  test: { include: ['test/**/*.test.js'], testTimeout: 60000, hookTimeout: 60000 },
})
