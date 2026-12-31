<script setup>
// Isang serye ng bars kada araw. Hover, tap, o arrow keys para sa eksaktong halaga.
import { computed, ref } from 'vue'
import { fmtDate } from '../lib/format'
const props = defineProps({ title: { type: String, required: true }, days: { type: Array, required: true }, format: { type: Function, default: v => String(v) }, tick: { type: Function, default: v => String(v) }, unit: { type: String, required: true }, monthly: Boolean, until: { type: String, default: '' } })
const at = ref(null)
// Bilog na numero sa itaas ng guhit: 1, 2, 5 × 10ⁿ, laging hati sa dalawa
const max = computed(() => {
  const m = Math.max(2, ...props.days.map(d => d.value)); const p = 10 ** Math.floor(Math.log10(m))
  const t = [1, 2, 4, 6, 8, 10].map(k => k * p).find(k => k >= m)
  return t % 2 ? t + 1 : t
})
const day = d => fmtDate(d, props.monthly ? { month: 'long', year: 'numeric' } : { weekday: 'short', month: 'short', day: 'numeric' })
// Iniiwasang magsiksikan ang mga petsa kapag buong buwan
const every = computed(() => (props.days.length > 16 ? 3 : 1))
const label = (d, i) => (props.monthly ? fmtDate(d, { month: 'narrow' }) : i % every.value ? '' : Number(d.slice(8)))
const shown = computed(() => props.days[at.value])
const empty = computed(() => props.days.every(d => !d.value))
function point (e) { const r = e.currentTarget.getBoundingClientRect(); at.value = Math.min(props.days.length - 1, Math.max(0, Math.floor((e.clientX - r.left) / r.width * props.days.length))) }
function key (e) {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
  if (!step) return
  e.preventDefault(); at.value = Math.min(props.days.length - 1, Math.max(0, (at.value ?? props.days.length - 1) + step))
}
</script>
<template>
  <section class="card min-w-0 p-5">
    <h2 class="h2">{{ title }}</h2>
    <p class="num mt-1 min-h-5 text-sm text-soft" aria-live="polite"><template v-if="shown"><strong class="text-fg">{{ format(shown.value) }}</strong> {{ day(shown.date) }}</template><template v-else>{{ until || `${day(days[0].date)} hanggang ngayon` }}</template></p>
    <p v-if="empty" class="grid h-44 place-items-center text-soft">Wala pang record.</p>
    <div v-else class="mt-3 flex gap-2">
      <div class="num relative h-40 w-9 shrink-0 text-right text-[11px] text-soft" aria-hidden="true"><span class="absolute right-0 -top-2">{{ tick(max) }}</span><span class="absolute right-0 top-1/2 -translate-y-1/2">{{ tick(max / 2) }}</span><span class="absolute right-0 -bottom-2">0</span></div>
      <div class="min-w-0 flex-1">
        <div class="relative flex h-40 cursor-crosshair touch-pan-y items-end border-b border-line" tabindex="0" role="img" :aria-label="`${title}. Arrow keys para sa bawat ${monthly ? 'buwan' : 'araw'}; nasa table sa ibaba ang lahat.`" @pointermove="point" @pointerdown="point" @pointerleave="at = null" @keydown="key" @blur="at = null">
          <span class="absolute inset-x-0 top-0 border-t border-line"></span><span class="absolute inset-x-0 top-1/2 border-t border-line"></span>
          <span v-for="(d, i) in days" :key="d.date" :class="['relative flex h-full flex-1 items-end justify-center', at === i && 'bg-raised']"><span v-if="d.value" class="w-[70%] max-w-6 rounded-t bg-brand" :style="{ height: `max(2px, ${d.value / max * 100}%)` }"></span></span>
        </div>
        <div class="num mt-1 flex text-[11px] text-soft" aria-hidden="true"><span v-for="(d, i) in days" :key="d.date" :class="['flex-1 text-center', !until && i === days.length - 1 && 'font-bold text-fg']">{{ label(d.date, i) }}</span></div>
      </div>
    </div>
    <details v-if="!empty" class="mt-3 text-sm"><summary class="cursor-pointer py-1 text-brand">Tingnan bilang table</summary>
      <table class="num table mt-1"><thead><tr><th class="!px-0">{{ monthly ? 'Buwan' : 'Petsa' }}</th><th class="!px-0 text-right">{{ unit }}</th></tr></thead><tbody><tr v-for="d in days.toReversed()" :key="d.date"><td class="!px-0 !py-1.5">{{ day(d.date) }}</td><td class="!px-0 !py-1.5 text-right">{{ format(d.value) }}</td></tr></tbody></table>
    </details>
  </section>
</template>
