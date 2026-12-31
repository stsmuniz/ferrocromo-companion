<script setup>
import { computed } from 'vue'
import CabecalhoModulo from '../components/CabecalhoModulo.vue'
import Placar from '../components/Placar.vue'
import { proximoCombate } from '../core/fim.js'
import { usePartida } from '../usePartida.js'

const { estado, jogar, nomeLado, folha, desfazer } = usePartida()
const r = computed(() => estado.value.resultado)
</script>

<template>
  <div class="corpo">
    <CabecalhoModulo titulo="Fim do combate" :codigo="r.combate" />
    <div class="big">{{ r.vencedor === null ? 'EMPATE' : nomeLado(r.vencedor) }}</div>
    <Placar />
    <div v-if="r.vencedorDaPartida !== null" class="mod aviso">{{ nomeLado(r.vencedorDaPartida) }} VENCEU A PARTIDA</div>
    <div v-if="r.quebraEquipamento !== null" class="mod">{{ estado.jogadores[r.quebraEquipamento].nome }} quebra 1 equipamento.</div>
    <button @click="desfazer">↶ DESFAZER</button>
  </div>
  <div class="rodape coluna">
    <button class="principal" @click="jogar(proximoCombate)">PRÓXIMO COMBATE</button>
    <button @click="folha = 'terminar'">TERMINAR PARTIDA</button>
  </div>
</template>
