<script setup>
defineEmits(['fecha'])
</script>

<template>
  <div class="veu" @click.self="$emit('fecha')"><div class="folha"><slot /></div></div>
</template>
