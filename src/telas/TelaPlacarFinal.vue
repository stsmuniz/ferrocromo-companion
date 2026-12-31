<script setup>
import Placar from '../components/Placar.vue'
import { partidaSeguinte } from '../core/fim.js'
import { confirmarInicio } from '../core/partida.js'
import { usePartida } from '../usePartida.js'

const { estado, comecar, novaPartida } = usePartida()
// Mesmos jogadores e mesmos times
const revanche = () => {
  const nova = partidaSeguinte(estado.value)
  nova.serie = estado.value.serie
  nova.jogadores = estado.value.jogadores.map((j) => ({ ...j }))
  comecar(confirmarInicio(nova))
}
</script>

<template>
  <div class="corpo">
    <h1>PLACAR<br>FINAL</h1>
    <Placar />
  </div>
  <div class="rodape coluna">
    <button class="principal" @click="novaPartida">NOVA PARTIDA</button>
    <button @click="revanche">REVANCHE</button>
  </div>
</template>
