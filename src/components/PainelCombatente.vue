<script setup>
import { computed } from 'vue'
import CabecalhoModulo from './CabecalhoModulo.vue'
import Contador from './Contador.vue'
import ContadorVida from './ContadorVida.vue'
import { combatentePorId } from '../usePartida.js'

const props = defineProps({
  lutador: { type: Object, required: true },
  jogador: { type: Object, required: true },
  vez: Boolean,
  giravel: Boolean,
})
defineEmits(['muda', 'gira', 'expoe'])
const carta = computed(() => combatentePorId(props.lutador.carta))
const atributos = [['atk', 'ATK'], ['df', 'DEF'], ['satk', 'SATK'], ['sdef', 'SDEF']]
</script>

<template>
  <section class="mod painel" :class="{ vez, caido: lutador.vida === 0, exposto: lutador.exposto }">
    <div class="linha">
      <CabecalhoModulo class="cresce" :titulo="jogador.nome + (vez ? ' · sua vez' : '')" :codigo="carta.id" />
      <button v-if="giravel" class="gira" @click="$emit('gira')">⟲ GIRAR</button>
    </div>
    <div class="linha">
      <h3 class="cresce">{{ carta.nome }}</h3>
      <button class="selo" :aria-pressed="!!lutador.exposto" title="−1 DEF e −1 SDEF" @click="$emit('expoe')">EXPOSTO</button>
      <Contador rotulo="⚡" :valor="lutador.energia" @muda="(d) => $emit('muda', 'energia', d)" />
    </div>
    <span class="regra">{{ carta.tipo }}: {{ carta.regraTipo }}</span>
    <ContadorVida :vida="lutador.vida" :maximo="lutador.vidaMax" @muda="(d) => $emit('muda', 'vida', d)" />
    <div class="atrs">
      <Contador v-for="[campo, rotulo] in atributos" :key="campo" :rotulo="rotulo" :valor="lutador[campo]"
        :base="lutador.base[campo]" @muda="(d) => $emit('muda', campo, d)" />
    </div>
  </section>
</template>
