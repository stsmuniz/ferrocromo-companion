<script setup>
import { reactive, ref } from 'vue'
import CabecalhoModulo from '../components/CabecalhoModulo.vue'
import { novaPartida, definirTime, definirSerie, timesValidos, confirmarInicio } from '../core/partida.js'
import { usePartida } from '../usePartida.js'

const { comecar, folha } = usePartida()
const quantidade = ref(2)
const nomes = reactive(Array.from({ length: 6 }, (_, i) => `Jogador ${i + 1}`))
const rascunho = ref(null) // 4 ou 6 jogadores: divisão em times

function continuar() {
  const partida = novaPartida({ quantidade: quantidade.value, nomes })
  if (quantidade.value === 2) comecar(confirmarInicio(partida))
  else rascunho.value = partida
}
</script>

<template>
  <template v-if="!rascunho">
    <div class="corpo inicio">
      <h1 class="marca">FERROCROMO</h1>
      <div class="form">
        <CabecalhoModulo titulo="Quantos jogam" />
        <div class="linha">
          <button v-for="n in [2, 4, 6]" :key="n" class="cresce" :class="{ principal: quantidade === n }"
            :aria-pressed="quantidade === n" @click="quantidade = n">{{ n }}</button>
        </div>
        <input v-for="i in quantidade" :key="i" v-model="nomes[i - 1]" :aria-label="`Nome do jogador ${i}`" @focus="$event.target.select()">
        <button @click="folha = 'cartas'">CARTAS</button>
      </div>
    </div>
    <div class="rodape"><button class="principal cresce" @click="continuar">COMEÇAR</button></div>
  </template>

  <template v-else>
    <div class="corpo">
      <CabecalhoModulo titulo="Times" />
      <span>Toque no jogador para trocar de time.</span>
      <div class="duas">
        <div v-for="l in [0, 1]" :key="l">
          <CabecalhoModulo :titulo="`Time ${'AB'[l]}`" />
          <button v-for="j in rascunho.jogadores.filter((j) => j.lado === l)" :key="j.id" class="mod item"
            @click="rascunho = definirTime(rascunho, j.id, 1 - l)">{{ j.nome }}</button>
        </div>
      </div>
      <CabecalhoModulo titulo="Partida" />
      <div class="linha">
        <button v-for="[n, texto] in [[1, 'COMBATE ÚNICO'], [3, 'MELHOR DE 3']]" :key="n" class="cresce"
          :class="{ principal: rascunho.serie === n }" @click="rascunho = definirSerie(rascunho, n)">{{ texto }}</button>
      </div>
    </div>
    <div class="rodape">
      <button @click="rascunho = null">VOLTAR</button>
      <button class="principal cresce" :disabled="!timesValidos(rascunho)" @click="comecar(confirmarInicio(rascunho))">CONTINUAR</button>
    </div>
  </template>
</template>
