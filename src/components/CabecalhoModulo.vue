<script setup>
defineProps({ titulo: { type: String, required: true }, codigo: { type: [String, Number], default: '' } })
</script>

<template>
  <div class="cab"><i /><span class="rot">{{ titulo }}</span><s /><span class="rot">{{ codigo }}</span></div>
</template>
