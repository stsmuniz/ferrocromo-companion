<script setup>
defineProps({ rotulo: { type: String, required: true }, valor: { type: Number, required: true }, base: { type: Number, default: null } })
defineEmits(['muda'])
</script>

<template>
  <div class="ctr">
    <span class="rot">{{ rotulo }}</span>
    <button :aria-label="`Diminuir ${rotulo}`" @click="$emit('muda', -1)">−</button>
    <b :class="{ sobe: base !== null && valor > base, desce: base !== null && valor < base }">{{ valor }}</b>
    <button :aria-label="`Aumentar ${rotulo}`" @click="$emit('muda', 1)">+</button>
  </div>
</template>
