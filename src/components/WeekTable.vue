<script setup>
// Ang linggo bilang table (oras × araw) sa malaking screen, at listahan kada araw sa cellphone
import { computed, onBeforeUnmount, ref } from 'vue'
import { fmtHour } from '../lib/format'
const props = defineProps({
  cols: { type: Array, required: true }, // { key, label, sub, on }
  items: { type: Array, required: true }, // { _id, col, startTime, endTime, ... }
  listFrom: { default: null }, // sa listahan, hindi ipinapakita ang mga araw bago nito
  edit: Boolean // ipakita ang mga bakanteng kahon at araw
})
const mq = matchMedia('(min-width: 64rem)'); const wide = ref(mq.matches)
const sync = () => { wide.value = mq.matches }
mq.addEventListener('change', sync); onBeforeUnmount(() => mq.removeEventListener('change', sync))
const at = (col, r) => props.items.filter(x => x.col === col && (!r || (x.startTime === r.startTime && x.endTime === r.endTime))).sort((a, b) => a.startTime.localeCompare(b.startTime))
const rows = computed(() => [...new Map(props.items.map(x => [`${x.startTime}|${x.endTime}`, { startTime: x.startTime, endTime: x.endTime }])).entries()].sort(([a], [b]) => a.localeCompare(b)).map(([key, r]) => ({ key, ...r })))
const days = computed(() => props.cols.filter(c => props.edit || ((!props.listFrom || c.key >= props.listFrom) && at(c.key).length)))
</script>
<template>
  <div v-if="wide" class="card overflow-hidden">
    <table class="w-full table-fixed border-collapse text-sm">
      <thead><tr class="bg-brand-dark text-white"><th scope="col" class="w-24 px-2 py-3 text-center">Time</th><th v-for="c in cols" :key="c.key" scope="col" class="px-1 py-2 text-center"><span class="block">{{ c.label }}</span><span v-if="c.sub" class="num block text-xs font-normal">{{ c.sub }}</span></th></tr></thead>
      <tbody><tr v-for="r in rows" :key="r.key" class="border-t border-line">
        <th scope="row" class="num px-2 py-3 text-center text-xs font-semibold">{{ fmtHour(r.startTime) }}<span class="block font-normal text-soft">to {{ fmtHour(r.endTime) }}</span></th>
        <td v-for="c in cols" :key="c.key" :class="['h-px border-l border-line p-1 align-top', c.on && 'bg-total']">
          <div class="flex h-full flex-col gap-1"><slot v-for="x in at(c.key, r)" :key="x._id" name="item" :item="x" :table="true" /><slot v-if="!at(c.key, r).length" name="empty" :col="c" :row="r" /></div>
        </td>
      </tr></tbody>
    </table>
  </div>
  <div v-else class="grid gap-6">
    <section v-for="c in days" :key="c.key"><div class="flex items-center justify-between gap-3"><h2 class="h2">{{ c.label }}<span v-if="c.sub" class="num ml-2 text-sm font-normal text-soft">{{ c.sub }}</span></h2><slot name="day" :col="c" /></div>
      <ul v-if="at(c.key).length" class="card mt-2 divide-y divide-line overflow-hidden"><li v-for="x in at(c.key)" :key="x._id"><slot name="item" :item="x" :table="false" /></li></ul>
    </section>
  </div>
</template>
