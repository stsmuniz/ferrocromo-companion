<script setup>
import { computed, ref, watch } from 'vue'
import CabecalhoModulo from '../components/CabecalhoModulo.vue'
import PainelCombatente from '../components/PainelCombatente.vue'
import BarraAcoes from '../components/BarraAcoes.vue'
import Placar from '../components/Placar.vue'
import { ajustar, alternarExposto, emMorteSubita } from '../core/combate.js'
import { botaoDeFim } from '../core/fim.js'
import { usePartida, dados, combatentePorId } from '../usePartida.js'

const { estado, jogar, times, preferencias, encerrar, rolar } = usePartida()
const combate = computed(() => estado.value.combate)
const jogadores = computed(() => estado.value.jogadores)
const fim = computed(() => botaoDeFim(estado.value))
const girado = computed(() => !times.value && preferencias.girado)
const foco = ref(combate.value.vez) // times: painel aberto; segue a vez
watch(() => combate.value.vez, (v) => { foco.value = v })
const muda = (id, campo, delta) => jogar((e) => ajustar(e, id, campo, delta))
const expoe = (id) => jogar((e) => alternarExposto(e, id))
</script>

<template>
  <div class="corpo arena">
    <div v-if="emMorteSubita(estado, dados.regras)" class="mod aviso inteiro">
      MORTE SÚBITA · todos perdem {{ (combate.rodada - dados.regras.morteSubitaRodada + 1) * dados.regras.morteSubitaDano }} nesta rodada
    </div>

    <div class="lado">
      <div v-if="!times" class="assento" :class="{ girado }">
        <PainelCombatente giravel :lutador="combate.lutadores[0]" :jogador="jogadores[0]" :vez="combate.vez === 0"
          @gira="preferencias.girado = !preferencias.girado" @muda="(c, d) => muda(0, c, d)" @expoe="expoe(0)" />
        <div v-if="girado" class="barra"><BarraAcoes :ativa="combate.vez === 0" virado /></div>
      </div>
      <div v-else class="duas">
        <div v-for="l in [0, 1]" :key="l">
          <CabecalhoModulo :titulo="`Time ${'AB'[l]}`" />
          <button v-for="j in jogadores.filter((j) => j.lado === l)" :key="j.id" class="mod mini item"
            :class="{ vez: combate.vez === j.id, marcado: foco === j.id, caido: !combate.lutadores[j.id].vida }" @click="foco = j.id">
            <span class="rot">{{ j.nome }} · ⚡{{ combate.lutadores[j.id].energia }}{{ combate.lutadores[j.id].exposto ? ' · EXPOSTO' : '' }}</span>
            <span>{{ combatentePorId(combate.lutadores[j.id].carta).nome }}</span>
            <b>{{ combate.lutadores[j.id].vida }}</b>
          </button>
        </div>
      </div>
    </div>

    <div class="centro">
      <Placar />
      <button v-if="fim" class="principal fim-combate" @click="encerrar(fim.vencedor)">
        {{ fim.tipo === 'terminar' ? 'TERMINAR COMBATE' : 'REGISTRAR EMPATE' }}
      </button>
      <div class="controles"><BarraAcoes /></div>
    </div>

    <div class="lado">
      <div v-if="!times" class="assento">
        <PainelCombatente :lutador="combate.lutadores[1]" :jogador="jogadores[1]" :vez="combate.vez === 1" @muda="(c, d) => muda(1, c, d)" @expoe="expoe(1)" />
        <div v-if="girado" class="barra"><BarraAcoes :ativa="combate.vez === 1" /></div>
      </div>
      <PainelCombatente v-else :lutador="combate.lutadores[foco]" :jogador="jogadores[foco]" :vez="combate.vez === foco"
        @muda="(c, d) => muda(foco, c, d)" @expoe="expoe(foco)" />
    </div>
  </div>
  <div class="rodape em-pe" :class="{ oculto: girado }"><BarraAcoes /></div>
</template>
