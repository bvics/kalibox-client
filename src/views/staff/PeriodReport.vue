<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { api, errMsg } from '../../lib/api'
import { peso, signed, fmtDate, todayKey, TYPE } from '../../lib/format'
import { average, contactLine, periodExcel, periodPdf, PERIOD_COLS, OWNER_KIND, ownerNet } from '../../lib/report'
import { useSession } from '../../stores/session'
import { useToast } from '../../stores/toast'
import BIcon from '../../components/BIcon.vue'
import DayBars from '../../components/DayBars.vue'
const props = defineProps({ yearly: Boolean })
const session = useSession(); const toast = useToast()
const now = todayKey(); const thisYear = Number(now.slice(0, 4)); const thisMonth = Number(now.slice(5, 7))
const custom = ref(false); const month = ref(thisMonth); const year = ref(thisYear)
const range = ref({ from: `${now.slice(0, 7)}-01`, to: now })
const perDay = ref(false) // YTD: kabuuan o average kada araw
const r = ref(null); const error = ref(''); const loading = ref(false); const busy = ref(false)
const pad = n => String(n).padStart(2, '0')
const params = computed(() => {
  if (!props.yearly && custom.value) return range.value.from && range.value.to ? { ...range.value } : null
  if (!Number.isInteger(year.value) || year.value < 2000 || year.value > thisYear) return null
  if (props.yearly) return { year: year.value }
  const m = `${year.value}-${pad(month.value)}`
  return { from: `${m}-01`, to: `${m}-${pad(new Date(Date.UTC(year.value, month.value, 0)).getUTCDate())}` }
})
let seq = 0
async function load () {
  if (!params.value) return
  const n = ++seq; loading.value = true
  try { const { data } = await api.get('/reports/period', { params: params.value }); if (n === seq) { r.value = data; error.value = '' } } catch (e) { if (n === seq) { r.value = null; error.value = errMsg(e) } } finally { if (n === seq) loading.value = false }
}
onMounted(load); watch(params, load)
watch(year, y => { if (y === thisYear && month.value > thisMonth) month.value = thisMonth })

const monthName = (k, o = 'long') => fmtDate(`${k}-01`, { month: o })
const title = computed(() => (props.yearly ? 'Year to Date' : custom.value ? 'Custom dates' : 'Month to Date'))
const span = computed(() => `${fmtDate(r.value.from)} to ${fmtDate(r.value.to)}`)
const rows = computed(() => (perDay.value ? r.value.rows.map(average) : r.value.rows))
const money = f => !['visits'].includes(f)
const show = (f, v) => (money(f) ? signed(v) : v.toLocaleString('en-PH', { maximumFractionDigits: 1 }))
const tone = (f, v) => (f === 'net' ? `font-bold ${v < 0 ? 'text-rose' : 'text-mint'}` : f === 'revenue' ? 'font-semibold' : '')
const cards = computed(() => {
  const t = r.value.totals
  return [
    ['Number of payments', t.payments], ['Cash', peso(t.Cash)], ['GCash', peso(t.GCash)], ['AUB', peso(t.AUB)], ['Wallet', peso(t.Wallet)],
    [`${TYPE.Membership} (${t.memberships})`, peso(t.Membership)], [`${TYPE.Monthly} (${t.monthlies})`, peso(t.Monthly)], [TYPE.Class, peso(t.Class)], [TYPE.DayRate, peso(t.DayRate)], ['Wallet load, not income yet', peso(t.loads)],
    ['Gym visits', t.visits.toLocaleString()], ['Walk-in', t.walkIns.toLocaleString()], ['Discounts given', peso(t.discounts)], ['Cash shortage', peso(t.short)], ['Cash overage', peso(t.over)]
  ]
})
const bars = computed(() => r.value.rows.map(x => ({ date: props.yearly ? `${x.key}-01` : x.key, value: x.revenue })))
const kilo = c => (c >= 100000 ? `${Number((c / 100000).toFixed(1))}k` : String(c / 100))
async function out (fn) { busy.value = true; try { await fn(r.value, title.value, session.settings) } catch (e) { console.error(e); toast.error('Could not create the file. Please try again.') } finally { busy.value = false } }
const print = () => window.print()
</script>
<template>
  <div class="print-wide">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div><h1 class="h1"><BIcon name="chart" class="mr-2 align-[-.15em]" />{{ title }}</h1><p v-if="r" class="mt-1 text-sm text-soft">{{ span }}</p><p class="mt-2 hidden print:block">{{ session.settings.gymName }}<br>{{ contactLine(session.settings) }}</p></div>
      <div class="no-print flex flex-wrap gap-2"><button class="btn" :disabled="!r || busy" @click="out(periodExcel)">Excel</button><button class="btn" :disabled="!r || busy" @click="out(periodPdf)">PDF</button><button class="btn" :disabled="!r" @click="print">Print</button></div>
    </div>
    <div class="no-print mt-4 flex flex-wrap items-end gap-3">
      <div v-if="!yearly" class="flex gap-2"><button v-for="[v, l] in [[false, 'Month'], [true, 'Custom']]" :key="l" :class="['btn', custom === v && 'btn-brand']" :aria-pressed="custom === v" @click="custom = v">{{ l }}</button></div>
      <template v-if="custom"><label><span class="label">From</span><input v-model="range.from" type="date" class="input !w-auto" :max="now"></label><label><span class="label">To</span><input v-model="range.to" type="date" class="input !w-auto" :max="now"></label></template>
      <template v-else><label v-if="!yearly"><span class="label">Month</span><select v-model="month" class="input !w-auto"><option v-for="m in 12" :key="m" :value="m" :disabled="year === thisYear && m > thisMonth">{{ monthName(`2026-${pad(m)}`) }}</option></select></label><label><span class="label">Year</span><input v-model.number="year" type="number" class="input !w-24" min="2000" :max="thisYear"></label></template>
      <div v-if="yearly" class="flex gap-2"><button v-for="[v, l] in [[false, 'Total'], [true, 'Average per day']]" :key="l" :class="['btn', perDay === v && 'btn-brand']" :aria-pressed="perDay === v" @click="perDay = v">{{ l }}</button></div>
    </div>
    <p v-if="error" class="mt-6 text-rose" role="alert">{{ error }}</p>
    <p v-else-if="!r" class="mt-6 text-soft" role="status">Calculating…</p>
    <div v-if="r" :class="loading && 'opacity-60'">
      <div class="mt-5 grid gap-3 sm:grid-cols-3">
        <div v-for="[l, v, c] in [['Income', r.totals.revenue, ''], ['Expenses', r.totals.expenses, ''], ['Net', r.totals.net, r.totals.net < 0 ? 'text-rose' : 'text-mint']]" :key="l" class="card p-4"><p class="text-sm text-soft">{{ l }}</p><p :class="['num mt-1 text-2xl font-bold wrap-anywhere', c]">{{ signed(v) }}</p></div>
      </div>
      <div class="card mt-4 overflow-x-auto" tabindex="0" role="region" :aria-label="`${title} table`">
        <table class="num table period">
          <thead><tr><th>{{ yearly ? 'Month' : 'Date' }}</th><th v-if="yearly" class="!text-right">Days open</th><th v-for="[f, l] in PERIOD_COLS" :key="f" class="!text-right">{{ l }}</th></tr></thead>
          <tbody><tr v-for="x in rows" :key="x.key" :class="!x.openDays && !x.expenses && 'text-soft'"><th scope="row">{{ yearly ? monthName(x.key) : fmtDate(x.key, { weekday: 'short', month: 'short', day: 'numeric' }) }}</th><td v-if="yearly" class="text-right">{{ x.openDays }}</td><td v-for="[f] in PERIOD_COLS" :key="f" :class="['text-right', (x.openDays || x.expenses) && tone(f, x[f])]">{{ show(f, x[f]) }}</td></tr></tbody>
          <tfoot>
            <tr v-if="!perDay"><th scope="row">Total</th><td v-if="yearly" class="text-right">{{ r.totals.openDays }}</td><td v-for="[f] in PERIOD_COLS" :key="f" :class="['text-right', tone(f, r.totals[f])]">{{ show(f, r.totals[f]) }}</td></tr>
            <tr v-if="!yearly || perDay"><th scope="row">Average per day</th><td v-if="yearly" class="text-right">{{ r.totals.openDays }}</td><td v-for="[f] in PERIOD_COLS" :key="f" :class="['text-right', tone(f, average(r.totals)[f])]">{{ show(f, average(r.totals)[f]) }}</td></tr>
          </tfoot>
        </table>
      </div>
      <p class="mt-2 text-sm text-soft">Averages are divided by {{ r.totals.openDays }} days open (with a payment or gym visit). Bills: electricity, water, internet, rent, permits. Maintenance: repairs and equipment. Operations: supplies and others.</p>
      <DayBars v-if="r.rows.length <= 31" class="no-print mt-6" :title="yearly ? 'Income per month' : 'Income per day'" unit="Income" :days="bars" :format="peso" :tick="kilo" :monthly="yearly" :until="span" />
      <section v-if="r.owner" class="mt-8"><h2 class="h2">Owner's money</h2>
        <p v-if="!r.owner.count" class="mt-2 text-soft">No personal money from the owner was recorded in this period.</p>
        <div v-else class="card mt-3 p-5">
          <dl class="num grid grid-cols-[1fr_auto] gap-y-2"><template v-for="(l, k) in OWNER_KIND" :key="k"><dt>{{ l }}</dt><dd class="text-right">{{ k === 'ownerOut' && r.totals[k] ? '−' : '' }}{{ peso(r.totals[k]) }}</dd></template><dt class="border-t border-line pt-2 font-semibold">{{ ownerNet(r.totals) < 0 ? 'The owner took out more by' : 'The owner put in more by' }}</dt><dd class="border-t border-line pt-2 text-right font-semibold">{{ peso(Math.abs(ownerNet(r.totals))) }}</dd></dl>
          <p class="mt-3 text-sm text-soft">For this period only. Money the owner put in is not income, and money they took out is not an expense. Expenses they paid are already included in Expenses above.</p>
          <details class="mt-3 text-sm"><summary class="cursor-pointer py-1 font-semibold text-brand">View records ({{ r.owner.count }})</summary>
            <ul class="mt-1 divide-y divide-line"><li v-for="(o, i) in r.owner.rows" :key="i" class="flex justify-between gap-3 py-2"><span class="min-w-0 wrap-anywhere">{{ o.label }}<span class="block text-soft">{{ fmtDate(o.date) }}, {{ OWNER_KIND[o.kind] }}<template v-if="o.by">, {{ o.by }}</template></span></span><span class="num shrink-0 font-semibold">{{ o.kind === 'ownerOut' ? '−' : '' }}{{ peso(o.amount) }}</span></li></ul>
            <p v-if="r.owner.count > r.owner.rows.length" class="mt-1 text-soft">Only the latest {{ r.owner.rows.length }} are listed. Choose a shorter period to see the others.</p>
          </details>
        </div>
      </section>
      <h2 class="h2 mt-8">Breakdown</h2>
      <dl class="mt-3 grid grid-cols-1 gap-3 min-[340px]:grid-cols-2 lg:grid-cols-4"><div v-for="[l, v] in cards" :key="l" class="card min-w-0 p-4"><dt class="text-sm text-soft">{{ l }}</dt><dd class="num mt-1 text-lg font-bold wrap-anywhere">{{ v }}</dd></div></dl>
    </div>
  </div>
</template>
