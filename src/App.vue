<script setup>
import { computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { telaAcesa } from './tela-acesa.js'
import { ligarOffline } from './offline.js'
import { fornecerPartida, territorioPorId } from './usePartida.js'
import Placar from './components/Placar.vue'
import MenuPartida from './components/MenuPartida.vue'
import DadoModal from './components/DadoModal.vue'
import TelaInicio from './telas/TelaInicio.vue'
import TelaTerritorio from './telas/TelaTerritorio.vue'
import TelaCombatentes from './telas/TelaCombatentes.vue'
import TelaCombate from './telas/TelaCombate.vue'
import TelaFimCombate from './telas/TelaFimCombate.vue'
import TelaPlacarFinal from './telas/TelaPlacarFinal.vue'

const { estado, aviso, preferencias, folha } = fornecerPartida()

// a tela só fica presa acesa durante o combate
const luz = telaAcesa()
watch(() => estado.value?.fase === 'combate', (lutando) => (lutando ? luz.ligar() : luz.desligar()), { immediate: true })
onBeforeUnmount(() => luz.encerrar())
onMounted(() => { if (import.meta.env.PROD) ligarOffline((texto) => { aviso.value = texto }) })

const tela = computed(() => {
  const e = estado.value
  if (!e) return TelaInicio
  if (e.fase === 'preparo') return e.combate ? TelaCombatentes : TelaTerritorio
  return { combate: TelaCombate, fimCombate: TelaFimCombate, fimPartida: TelaPlacarFinal }[e.fase] ?? TelaInicio
})
const titulo = computed(() => {
  const e = estado.value
  if (!e) return ''
  return e.fase === 'combate'
    ? `${territorioPorId(e.combate.territorio).nome} · rodada ${e.combate.rodada}`
    : `Ferrocromo · combate ${e.numeroCombate}`
})
</script>

<template>
  <div class="tela" :class="{ capa: !estado }">
    <div v-if="estado" class="topo">
      <span class="rot cresce">{{ titulo }}</span>
      <Placar v-if="estado.fase !== 'combate'" pequeno />
      <button aria-label="Menu" @click="folha = 'menu'">☰</button>
    </div>
    <div v-if="aviso" class="mod aviso" role="alert" @click="aviso = ''">{{ aviso }}</div>
    <component :is="tela" />
    <MenuPartida />
    <DadoModal />
    <div v-if="preferencias.crt" class="crt" />
  </div>
</template>
