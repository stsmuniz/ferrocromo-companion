<script setup>
import { usePartida } from '../usePartida.js'
defineProps({ pequeno: Boolean })
const { estado, nomeLado } = usePartida()
</script>

<template>
  <span v-if="pequeno" class="rot placar-topo">{{ estado.placar[0] }} × {{ estado.placar[1] }}</span>
  <div v-else class="marcador">
    <div><span class="rot">{{ nomeLado(0) }}</span><b>{{ estado.placar[0] }}</b></div>
    <i>×</i>
    <div><span class="rot">{{ nomeLado(1) }}</span><b>{{ estado.placar[1] }}</b></div>
  </div>
</template>
