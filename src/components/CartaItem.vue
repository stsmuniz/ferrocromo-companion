<script setup>
// Um combatente ou um território: usado na escolha e na consulta.
import { computed } from 'vue'

const props = defineProps({
  carta: { type: Object, required: true },
  etiqueta: { type: String, default: '' },
  apagado: Boolean,
  marcado: Boolean,
  completo: Boolean, // consulta: mostra ataques
})
const combatente = computed(() => 'vida' in props.carta)
const NOMES = { vida: 'VIDA', atk: 'ATK', df: 'DEF', satk: 'SATK', sdef: 'SDEF' }
const modificadores = computed(() => (props.carta.modificadores ?? [])
  .map((m) => `${m.valor > 0 ? '▲' : '▼'} ${m.tipo} ${NOMES[m.atributo]} ${m.valor > 0 ? '+' : ''}${m.valor}`)
  .join(' · ') || 'Sem modificadores.')
</script>

<template>
  <button type="button" class="mod item" :class="{ apagado, marcado }">
    <h3>{{ carta.nome }}{{ etiqueta ? ` · ${etiqueta}` : '' }}</h3>
    <template v-if="combatente">
      <span>{{ carta.tipo }} · {{ carta.faccao }}{{ carta.conectado ? ' · Conectado' : '' }}</span>
      <span class="sub">vida {{ carta.vida }} · atk {{ carta.atk }} · def {{ carta.df }} · satk {{ carta.satk }} · sdef {{ carta.sdef }}</span>
      <template v-if="completo">
        <span class="sub">{{ carta.regraTipo }}</span>
        <span v-for="a in carta.ataques" :key="a.nome" class="sub">
          <strong>{{ a.nome }}</strong> ({{ a.categoria }}{{ a.custo ? `, ⚡${a.custo}` : '' }}, poder {{ a.poder }}) {{ a.texto }}
        </span>
      </template>
    </template>
    <template v-else>
      <span>{{ modificadores }}</span>
      <span v-if="carta.regraTexto" class="sub">{{ carta.regraTexto }}</span>
    </template>
  </button>
</template>
