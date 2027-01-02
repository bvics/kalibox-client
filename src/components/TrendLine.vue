<script setup>
// Isang linya ng pag-unlad. Hover, tap, o arrow keys para sa bawat tuldok; nasa listahan sa ibaba ang lahat ng halaga.
import { computed, ref, watch } from 'vue'
import { fmtDate } from '../lib/format'
const props = defineProps({ points: { type: Array, required: true }, format: { type: Function, required: true }, label: { type: String, required: true }, note: { type: String, default: '' } })
const at = ref(null)
watch(() => props.points, () => { at.value = null })
const t = d => Date.parse(`${d}T00:00:00Z`)
const lo = computed(() => Math.min(...props.points.map(p => p.value))); const hi = computed(() => Math.max(...props.points.map(p => p.value)))
const dots = computed(() => {
  const a = t(props.points[0].date); const w = t(props.points.at(-1).date) - a
  return props.points.map(p => ({ ...p, x: w ? (t(p.date) - a) / w * 100 : 50, y: hi.value === lo.value ? 50 : (hi.value - p.value) / (hi.value - lo.value) * 100 }))
})
const shown = computed(() => dots.value[at.value ?? dots.value.length - 1])
function point (e) {
  const r = e.currentTarget.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * 100
  at.value = dots.value.reduce((b, d, i) => (Math.abs(d.x - x) < Math.abs(dots.value[b].x - x) ? i : b), 0)
}
function key (e) {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
  if (!step) return
  e.preventDefault(); at.value = Math.min(dots.value.length - 1, Math.max(0, (at.value ?? dots.value.length - 1) + step))
}
</script>
<template>
  <figure>
    <figcaption class="num text-sm text-soft" aria-live="polite"><strong class="text-fg">{{ format(shown.value) }}</strong> {{ fmtDate(shown.date) }}<template v-if="note">. {{ note }}</template></figcaption>
    <div class="mt-4 flex gap-3">
      <div class="num relative h-32 shrink-0 text-right text-[11px] text-soft" aria-hidden="true"><span class="invisible block h-0">{{ format(hi).length > format(lo).length ? format(hi) : format(lo) }}</span><span :class="['absolute right-0 whitespace-nowrap', hi === lo ? 'top-1/2 -translate-y-1/2' : '-top-2']">{{ format(hi) }}</span><span v-if="hi !== lo" class="absolute right-0 -bottom-2 whitespace-nowrap">{{ format(lo) }}</span></div>
      <div class="min-w-0 flex-1 px-1.5">
        <div class="relative h-32 cursor-crosshair touch-pan-y" tabindex="0" role="img" :aria-label="`${label}. Use the arrow keys for each date; the history below has all the values.`" @pointermove="point" @pointerdown="point" @pointerleave="at = null" @keydown="key" @blur="at = null">
          <span class="absolute inset-x-0 top-0 border-t border-line"></span><span class="absolute inset-x-0 bottom-0 border-t border-line"></span>
          <span v-if="at !== null" class="absolute inset-y-0 border-l border-soft" :style="{ left: `${shown.x}%` }"></span>
          <svg class="absolute inset-0 size-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline :points="dots.map(d => `${d.x},${d.y}`).join(' ')" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke" class="text-brand" /></svg>
          <span v-for="d in dots" :key="d.date" :class="['absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-panel bg-[var(--text-color-brand)]', d === shown ? 'size-3.5' : 'size-2.5']" :style="{ left: `${d.x}%`, top: `${d.y}%` }"></span>
        </div>
        <div class="num mt-3 flex justify-between gap-2 text-[11px] text-soft" aria-hidden="true"><span>{{ fmtDate(points[0].date) }}</span><span>{{ fmtDate(points.at(-1).date) }}</span></div>
      </div>
    </div>
  </figure>
</template>
