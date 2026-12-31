<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import Folha from './Folha.vue'
import CabecalhoModulo from './CabecalhoModulo.vue'
import CartaItem from './CartaItem.vue'
import { usePartida, dados } from '../usePartida.js'

const { estado, folha, preferencias, rolar, encerrar, terminar, desfazer, podeDesfazer } = usePartida()
// iPhone não deixa página entrar em tela cheia: lá o botão não aparece.
const temTelaCheia = !!document.documentElement.requestFullscreen
const cheia = ref(!!document.fullscreenElement)
const ler = () => { cheia.value = !!document.fullscreenElement }
onMounted(() => document.addEventListener('fullscreenchange', ler))
onUnmounted(() => document.removeEventListener('fullscreenchange', ler))
const alternarTelaCheia = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())?.catch(() => {})
const versao = typeof __VERSAO__ === 'string' ? __VERSAO__ : ''
const busca = ref('')
const filtrar = (lista) => lista.filter((c) => c.nome.toLowerCase().includes(busca.value.toLowerCase()))
const combatentes = computed(() => filtrar(dados.combatentes))
const territorios = computed(() => filtrar(dados.territorios))
</script>

<template>
  <Folha v-if="folha" @fecha="folha = null">
    <template v-if="folha === 'menu'">
      <CabecalhoModulo titulo="Menu" :codigo="versao" />
      <button @click="folha = null; rolar()">ROLAR DADO</button>
      <button @click="folha = 'cartas'">CARTAS</button>
      <button :disabled="!podeDesfazer" @click="folha = null; desfazer()">↶ DESFAZER</button>
      <button v-if="temTelaCheia" @click="alternarTelaCheia">TELA CHEIA: {{ cheia ? 'LIGADA' : 'DESLIGADA' }}</button>
      <button @click="preferencias.crt = !preferencias.crt">EFEITO CRT: {{ preferencias.crt ? 'LIGADO' : 'DESLIGADO' }}</button>
      <button v-if="estado?.fase === 'combate'" @click="folha = 'encerrar'">ENCERRAR COMBATE</button>
      <button v-if="estado && estado.fase !== 'fimPartida'" @click="folha = 'terminar'">TERMINAR PARTIDA</button>
      <button @click="folha = null">FECHAR</button>
    </template>
    <template v-else-if="folha === 'encerrar'">
      <CabecalhoModulo titulo="Quem venceu o combate" />
      <button v-for="l in [0, 1]" :key="l" @click="encerrar(l)">{{ estado.modo === '1x1' ? estado.jogadores[l].nome : `Time ${'AB'[l]}` }}</button>
      <button @click="encerrar(null)">EMPATE</button>
      <button @click="folha = null">VOLTAR</button>
    </template>
    <template v-else-if="folha === 'terminar'">
      <CabecalhoModulo titulo="Terminar a partida?" />
      <button class="principal" @click="terminar">SIM, TERMINAR</button>
      <button @click="folha = null">VOLTAR</button>
    </template>
    <template v-else>
      <CabecalhoModulo titulo="Cartas" />
      <button @click="folha = null">FECHAR</button>
      <input v-model="busca" placeholder="buscar…">
      <CartaItem v-for="c in combatentes" :key="c.id" :carta="c" completo />
      <CartaItem v-for="t in territorios" :key="t.id" :carta="t" />
    </template>
  </Folha>
</template>
