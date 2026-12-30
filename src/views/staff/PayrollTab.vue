<script setup>
import { computed, onMounted, ref } from 'vue'
import { api, errMsg } from '../../lib/api'
import { peso, fmtDate, todayKey, toCents, FROM } from '../../lib/format'
import { payslipPdf, payrollExcel } from '../../lib/report'
import { useSession } from '../../stores/session'
import { useToast } from '../../stores/toast'
import Modal from '../../components/Modal.vue'
import ReasonModal from '../../components/ReasonModal.vue'
const session = useSession(); const toast = useToast()
const month = todayKey().slice(0, 7)
// Kasalukuyang cut-off: 1–15 o 16–katapusan
const range = ref({ from: Number(todayKey().slice(8)) <= 15 ? `${month}-01` : `${month}-16`, to: todayKey() })
const paidIn = ref({ from: `${month}-01`, to: todayKey() })
const d = ref(null); const history = ref(null); const f = ref(null); const error = ref(''); const busy = ref(false); const voiding = ref(null)
async function load () { if (range.value.from && range.value.to) try { d.value = (await api.get('/payroll', { params: range.value })).data } catch (e) { toast.error(errMsg(e)) } }
async function loadHistory () { if (paidIn.value.from && paidIn.value.to) try { history.value = (await api.get('/payroll/history', { params: paidIn.value })).data } catch (e) { toast.error(errMsg(e)) } }
onMounted(() => { load(); loadHistory() })
const good = computed(() => (history.value || []).filter(x => !x.voidedAt))
const open = r => { error.value = ''; f.value = { r, additions: '', deductions: '', note: '', paidFrom: 'Kaha' } }
const cents = v => (String(v).trim() ? toCents(v) : 0)
const net = computed(() => { const a = cents(f.value?.additions); const k = cents(f.value?.deductions); return a === null || k === null ? null : f.value.r.gross + a - k })
async function pay () {
  if (net.value === null || net.value < 0) { error.value = 'I-check ang dagdag at kaltas.'; return }
  busy.value = true; error.value = ''
  try {
    const { data } = await api.post('/payroll', { employee: f.value.r.employee._id, from: d.value.from, to: d.value.to, additions: cents(f.value.additions), deductions: cents(f.value.deductions), note: f.value.note, paidFrom: f.value.paidFrom, net: net.value })
    f.value = null; toast.success(`Naitala ang sahod ni ${data.name}.`); load(); loadHistory()
  } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
const slip = x => payslipPdf(x, session.settings).catch(e => { console.error(e); toast.error('Hindi nagawa ang file. Subukan ulit.') })
</script>
<template>
  <div class="mt-6 grid max-w-md grid-cols-2 gap-3"><label><span class="label">Mula</span><input v-model="range.from" type="date" class="input" :max="range.to" @change="load"></label><label><span class="label">Hanggang</span><input v-model="range.to" type="date" class="input" :max="todayKey()" @change="load"></label></div>
  <template v-if="d">
    <p v-if="!d.rows.length" class="mt-6 text-soft">Walang sahod na babayaran sa saklaw na ito. Markahan muna ang attendance.</p>
    <ul v-else class="card mt-4 divide-y divide-line"><li v-for="r in d.rows" :key="r.employee._id" class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div class="min-w-0 flex-1 basis-56"><p class="font-semibold wrap-anywhere">{{ r.employee.name }}</p><p class="num text-sm text-soft">{{ r.days }} araw × {{ peso(r.employee.dailyRate) }}<template v-if="r.otHours">, OT {{ r.otHours }} oras ({{ peso(r.otPay) }})</template></p><p v-if="r.counts.Absent || r.counts['Vacation Leave'] || r.counts['Sick Leave']" class="text-sm text-soft">{{ [['Absent', 'absent'], ['Vacation Leave', 'vacation leave'], ['Sick Leave', 'sick leave']].filter(([k]) => r.counts[k]).map(([k, l]) => `${r.counts[k]} ${l}`).join(', ') }}</p><p v-if="r.olderDays" class="text-sm text-sun">May {{ r.olderDays }} araw pa bago ang {{ fmtDate(d.from) }} na hindi bayad.</p></div>
      <div class="flex items-center gap-4"><span class="num font-display text-2xl font-bold">{{ peso(r.gross) }}</span><button v-if="r.records" class="btn btn-mint" @click="open(r)">Bayaran</button></div>
    </li></ul>
    <p class="mt-3 max-w-prose text-sm text-soft">Present = 1 araw, half day = kalahati. OT = daily rate ÷ 8 × 1.25 kada oras. Walang bayad ang leave, day off, at holiday premium; ilagay sa Dagdag kung babayaran.</p>
  </template>
  <div class="mt-10 flex flex-wrap items-end justify-between gap-3"><h2 class="h2">Mga nabayaran na<span v-if="good.length" class="num">: {{ peso(good.reduce((t, x) => t + x.net, 0)) }}</span></h2>
    <div class="flex flex-wrap gap-2"><input v-model="paidIn.from" type="date" class="input !w-auto" aria-label="Nabayaran mula" @change="loadHistory"><input v-model="paidIn.to" type="date" class="input !w-auto" aria-label="Nabayaran hanggang" :max="todayKey()" @change="loadHistory"><button class="btn" :disabled="!good.length" @click="payrollExcel(good, paidIn.from, paidIn.to, session.settings)">Excel</button></div></div>
  <p v-if="history && !history.length" class="mt-2 text-soft">Wala pa.</p>
  <ul v-if="history?.length" class="card mt-3 divide-y divide-line"><li v-for="x in history" :key="x._id" class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"><div class="min-w-0"><p :class="['font-semibold wrap-anywhere', x.voidedAt && 'text-soft line-through']">{{ x.name }}</p><p class="text-soft">{{ fmtDate(x.from) }} hanggang {{ fmtDate(x.to) }}. Binayaran {{ fmtDate(x.paidDate) }}, {{ FROM[x.paidFrom] }}</p><p v-if="x.note" class="wrap-anywhere text-soft">{{ x.additions ? `Dagdag ${peso(x.additions)}. ` : '' }}{{ x.deductions ? `Kaltas ${peso(x.deductions)}. ` : '' }}{{ x.note }}</p><p v-if="x.voidedAt" class="text-rose">Void: {{ x.voidReason }}</p></div>
    <div class="flex items-center gap-3"><span class="num font-semibold">{{ peso(x.net) }}</span><template v-if="!x.voidedAt"><button class="btn btn-sm" @click="slip(x)">Payslip</button><button class="cursor-pointer py-1 text-rose" @click="voiding = x">Void</button></template></div></li></ul>
  <Modal v-if="f" :title="`Sahod ni ${f.r.employee.name}`" @close="f = null">
    <form class="grid gap-4" @submit.prevent="pay">
      <p class="text-sm text-soft">{{ fmtDate(d.from) }} hanggang {{ fmtDate(d.to) }}: {{ f.r.days }} araw<template v-if="f.r.otHours">, OT {{ f.r.otHours }} oras</template>. Sahod: <span class="num text-fg">{{ peso(f.r.gross) }}</span></p>
      <div class="grid grid-cols-2 gap-4"><label><span class="label">Dagdag (₱)</span><input v-model="f.additions" class="input" inputmode="decimal" placeholder="0"></label><label><span class="label">Kaltas (₱)</span><input v-model="f.deductions" class="input" inputmode="decimal" placeholder="0"></label></div>
      <label v-if="cents(f.additions) || cents(f.deductions)"><span class="label">Para saan ang dagdag o kaltas</span><input v-model="f.note" class="input" minlength="3" maxlength="200" placeholder="Hal. Bale, SSS, holiday" required></label>
      <label><span class="label">Galing sa</span><select v-model="f.paidFrom" class="input"><option v-for="(l, k) in FROM" :key="k" :value="k">{{ l }}</option></select></label>
      <div><p class="text-sm text-soft">Ibibigay sa empleyado</p><p class="num font-display text-4xl font-bold">{{ net === null ? '—' : net < 0 ? 'Sobra ang kaltas' : peso(net) }}</p></div>
      <p v-if="error" class="text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-mint" :disabled="busy || net === null || net < 0">Itala na nabayaran</button>
    </form>
  </Modal>
  <ReasonModal v-if="voiding" title="I-void ang sahod" :note="`${voiding.name}, ${peso(voiding.net)}. Mabubura ito sa gastos at pwede nang bayaran ulit ang mga araw.`" :url="`/payroll/${voiding._id}/void`" action="I-void" @close="voiding = null" @done="voiding = null; toast.success('Na-void.'); load(); loadHistory()" />
</template>
