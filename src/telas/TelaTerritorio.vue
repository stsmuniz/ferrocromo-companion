<script setup>
import { computed, ref } from 'vue'
import CabecalhoModulo from '../components/CabecalhoModulo.vue'
import CartaItem from '../components/CartaItem.vue'
import { listarTerritorios, escolherTerritorio } from '../core/preparo.js'
import { usePartida, dados } from '../usePartida.js'

const { estado, jogar } = usePartida()
const busca = ref('')
const lista = computed(() => listarTerritorios(estado.value, dados.territorios)
  .filter((t) => t.nome.toLowerCase().includes(busca.value.toLowerCase())))
</script>

<template>
  <div class="corpo grade">
    <CabecalhoModulo titulo="Território disputado" :codigo="dados.territorios.length" />
    <input v-model="busca" placeholder="buscar…">
    <CartaItem v-for="t in lista" :key="t.id" :carta="t" :etiqueta="t.usado ? 'usado' : ''" :apagado="t.usado"
      @click="jogar((e) => escolherTerritorio(e, t.id))" />
  </div>
</template>
