<script setup>
import { computed } from 'vue'
import BIcon from './BIcon.vue'
import { fmtDate, shiftDay, todayKey, weekOf } from '../lib/format'
const props = defineProps({ min: String, max: String }) // Lunes ng pinakauna at pinakahuling linggo
const week = defineModel({ type: String, required: true })
const now = weekOf(todayKey()); const o = { month: 'short', day: 'numeric' }
const name = computed(() => ({ [now]: 'This week', [shiftDay(now, 7)]: 'Next week', [shiftDay(now, -7)]: 'Last week' })[week.value])
</script>
<template>
  <div class="mt-4 flex flex-wrap items-center gap-2">
    <button class="btn btn-sm" aria-label="Previous week" :disabled="!!min && week <= min" @click="week = shiftDay(week, -7)"><BIcon name="back" /></button>
    <button class="btn btn-sm" aria-label="Following week" :disabled="!!max && week >= max" @click="week = shiftDay(week, 7)"><BIcon name="back" class="rotate-180" /></button>
    <p class="num ml-1 font-semibold" aria-live="polite">{{ name ? `${name}, ` : '' }}{{ fmtDate(week, o) }} to {{ fmtDate(shiftDay(week, 6), o) }}</p>
  </div>
</template>
