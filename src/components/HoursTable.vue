<script setup>
import { computed } from 'vue'
import { fmtHour, todayKey, WEEKDAYS } from '../lib/format'
const props = defineProps({ info: { type: Object, required: true } })
const now = new Date(`${todayKey()}T00:00:00Z`).getUTCDay()
const rows = computed(() => WEEKDAYS.map(d => ({ ...d, h: props.info.hours.find(x => x.day === d.day) })))
</script>
<template>
  <dl class="divide-y divide-line"><div v-for="r in rows" :key="r.day" :class="['flex flex-wrap justify-between gap-x-4 py-2.5', r.day === now && 'font-bold']"><dt>{{ r.name }}<span v-if="r.day === now" class="text-brand"> (today)</span></dt><dd :class="['num', !r.h && 'text-soft']">{{ r.h ? `${fmtHour(r.h.open)} to ${fmtHour(r.h.close)}` : 'Closed' }}</dd></div></dl>
  <p v-if="info.note" class="mt-3 text-sm whitespace-pre-line wrap-anywhere text-soft">{{ info.note }}</p>
</template>
