<script setup>
defineProps({ vida: { type: Number, required: true }, maximo: { type: Number, required: true } })
defineEmits(['muda'])
const passos = [-5, -1, 1, 5]
const sinal = (n) => (n > 0 ? `+${n}` : `−${-n}`)
</script>

<template>
  <div class="vida">
    <button v-for="p in passos.slice(0, 2)" :key="p" :aria-label="`Vida ${sinal(p)}`" @click="$emit('muda', p)">{{ sinal(p) }}</button>
    <strong :class="{ baixa: vida <= 5 }">{{ vida }}<small>/{{ maximo }}</small></strong>
    <button v-for="p in passos.slice(2)" :key="p" :aria-label="`Vida ${sinal(p)}`" @click="$emit('muda', p)">{{ sinal(p) }}</button>
  </div>
</template>
