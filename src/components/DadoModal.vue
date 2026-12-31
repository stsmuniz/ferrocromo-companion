<script setup>
import { usePartida } from '../usePartida.js'
const { dado, rolar } = usePartida()
</script>

<template>
  <div v-if="dado.aberto" class="veu centrado" @click.self="dado.aberto = false">
    <div :key="dado.giro" class="caixa-dado" :class="{ virado: dado.virado }" role="dialog" aria-label="Dado">
      <span class="rot">1d6</span>
      <output class="face">{{ dado.valor }}</output>
      <button class="principal" @click="rolar(dado.virado)">ROLAR DE NOVO</button>
      <button @click="dado.aberto = false">FECHAR</button>
    </div>
  </div>
</template>
