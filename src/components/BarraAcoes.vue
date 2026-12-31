<script setup>
import { usePartida, dados } from '../usePartida.js'
import { passarVez } from '../core/combate.js'

defineProps({
  ativa: { type: Boolean, default: true }, // desfazer e passar a vez; o d6 fica sempre ligado
  virado: Boolean, // barra do lado girado: o dado abre virado
})
const { jogar, desfazer, podeDesfazer, rolar } = usePartida()
</script>

<template>
  <button class="desfazer" :disabled="!ativa || !podeDesfazer" @click="desfazer">↶ DESFAZER</button>
  <button class="d6" @click="rolar(virado)">⚄ d6</button>
  <button class="principal cresce passar" :disabled="!ativa" @click="jogar((e) => passarVez(e, dados.regras))">PASSAR A VEZ</button>
</template>
