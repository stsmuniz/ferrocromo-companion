<script setup>
import { computed, ref } from 'vue'
import CabecalhoModulo from '../components/CabecalhoModulo.vue'
import CartaItem from '../components/CartaItem.vue'
import { listarCombatentes, escolherCombatente, definirPrimeiro, iniciarCombate, prontoParaLutar } from '../core/preparo.js'
import { usePartida, dados, territorioPorId } from '../usePartida.js'

const { estado, jogar, nomeLado } = usePartida()
const faltando = () => estado.value.jogadores.find((j) => !estado.value.combate.escolhas[j.id])
const quem = ref(faltando()?.id ?? 0)
const busca = ref('')
const lista = computed(() => listarCombatentes(estado.value, quem.value, dados.combatentes, dados.regras)
  .filter((c) => c.nome.toLowerCase().includes(busca.value.toLowerCase())))

function escolher(carta) {
  jogar((e) => escolherCombatente(e, quem.value, carta.id))
  quem.value = faltando()?.id ?? quem.value
  busca.value = ''
}
</script>

<template>
  <div class="corpo grade">
    <CabecalhoModulo :titulo="territorioPorId(estado.combate.territorio).nome" codigo="combatentes" />
    <div class="linha quebra">
      <button @click="jogar((e) => ({ ...e, combate: null }))">← TERRITÓRIO</button>
      <button v-for="j in estado.jogadores" :key="j.id" class="cresce" :class="{ principal: quem === j.id }" @click="quem = j.id">
        {{ j.nome }}{{ estado.combate.escolhas[j.id] ? ' ✓' : '' }}
      </button>
    </div>
    <CabecalhoModulo titulo="Quem ataca primeiro" />
    <div class="linha">
      <button v-for="l in [0, 1]" :key="l" class="cresce primeiro" :class="{ principal: estado.combate.primeiro === l }"
        @click="jogar((e) => definirPrimeiro(e, l))">{{ nomeLado(l) }}</button>
    </div>
    <input v-model="busca" placeholder="buscar…">
    <CartaItem v-for="c in lista" :key="c.id" :carta="c" :etiqueta="c.semUsos ? 'sem usos' : ''" :apagado="c.semUsos"
      :marcado="estado.combate.escolhas[quem] === c.id" @click="escolher(c)" />
  </div>
  <div class="rodape">
    <button class="principal cresce" :disabled="!prontoParaLutar(estado)" @click="jogar((e) => iniciarCombate(e, dados))">LUTAR</button>
  </div>
</template>
