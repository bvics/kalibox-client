<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { api, errMsg } from '../../lib/api'
import { peso, fmtDate, fmtTime, todayKey, payMethod } from '../../lib/format'
import { contactLine, recordsExcel } from '../../lib/report'
import { printReceipt, SIZES } from '../../lib/receipt'
import { printer, printOn } from '../../lib/printer'
import { useSession } from '../../stores/session'
import { useAlerts } from '../../stores/alerts'
import { useToast } from '../../stores/toast'
import BIcon from '../../components/BIcon.vue'
import Modal from '../../components/Modal.vue'
import PayModal from '../../components/PayModal.vue'
import PaymentActions from '../../components/PaymentActions.vue'
import PaymentNotes from '../../components/PaymentNotes.vue'
const session = useSession(); const toast = useToast(); const alerts = useAlerts()
const range = ref({ from: todayKey(), to: todayKey() })
const d = ref(null); const error = ref(''); const q = ref(''); const show = ref('all'); const pay = ref(null); const printing = ref(null)
let seq = 0
async function load () {
  if (!range.value.from || !range.value.to) return
  const n = ++seq
  // Staff: laging ngayong araw, kahit naiwang bukas ang page
  try { const { data } = await api.get('/records', { params: session.isOwner ? range.value : {} }); if (n === seq) { d.value = data; error.value = '' } } catch (e) { if (n === seq) { d.value = null; error.value = errMsg(e) } }
}
onMounted(load); watch(range, load, { deep: true })
const refresh = () => { load(); alerts.refresh() }
const FILTERS = {
  all: ['All', () => true], checkin: ['Check-in at walk-in', r => r.kind === 'CheckIn'], membership: ['Membership', r => r.kind === 'Membership'],
  monthly: ['Monthly plan', r => r.kind === 'Monthly' || r.plan === 'Monthly'], class: ['Class', r => r.kind === 'Class'], unpaid: ['Unpaid', r => r.unpaid > 0], voided: ['Voided', r => r.payment?.voidedAt]
}
const rows = computed(() => {
  const s = q.value.trim().toLowerCase()
  return d.value.rows.filter(r => FILTERS[show.value][1](r) && (!s || `${r.name} ${r.memberNo || ''}`.toLowerCase().includes(s)))
})
const several = computed(() => d.value && d.value.from !== d.value.to)
const span = computed(() => (several.value ? `${fmtDate(d.value.from)} to ${fmtDate(d.value.to)}` : fmtDate(d.value.from)))
const tiles = computed(() => { const t = d.value.totals; return [['Total payments', peso(t.revenue)], ['Cash', peso(t.Cash)], ['GCash', peso(t.GCash)], ['AUB', peso(t.AUB)], ['Wallet', peso(t.Wallet)], ['Check-ins', t.visits], ['Unpaid', peso(t.unpaid)]] })
const charge = r => { pay.value = { title: `${r.what}: ${r.name}`, amount: r.unpaid, url: r.payUrl, balance: r.member ? r.walletBalance : null } }
const KEY = 'kalibox_receipt'
const last = ref(localStorage.getItem(KEY) || '80')
function print (size) { last.value = size; localStorage.setItem(KEY, size); send(() => printReceipt(printing.value, session.settings, size)) }
const quick = () => send(() => printOn(printing.value, session.settings))
// Tawagin agad: hinaharang ng phone ang print na hindi galing sa pindot
async function send (fn) { const job = (async () => fn())(); printing.value = null; try { await job } catch (e) { toast.error(e.message) } }
const printList = () => window.print()
</script>
<template>
  <div class="print-wide">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div><h1 class="h1"><BIcon name="records" class="mr-2 align-[-.15em]" />Payment records</h1><p v-if="d" class="mt-1 text-sm text-soft">{{ session.isOwner ? '' : 'Today, ' }}{{ span }}</p><p class="mt-2 hidden print:block">{{ session.settings.gymName }}<br>{{ contactLine(session.settings) }}</p></div>
      <div class="no-print flex flex-wrap gap-2"><button class="btn" :disabled="!d" @click="recordsExcel(rows, d, session.settings)">Excel</button><button class="btn" :disabled="!d" @click="printList">Print list</button></div>
    </div>
    <div class="no-print mt-4 grid items-end gap-3 sm:grid-cols-2 lg:flex">
      <div v-if="session.isOwner" class="grid grid-cols-2 gap-3"><label><span class="label">From</span><input v-model="range.from" type="date" class="input" :max="todayKey()"></label><label><span class="label">To</span><input v-model="range.to" type="date" class="input" :max="todayKey()"></label></div>
      <label class="lg:w-52"><span class="label">Show</span><select v-model="show" class="input"><option v-for="([l], k) in FILTERS" :key="k" :value="k">{{ l }}</option></select></label>
      <label class="lg:flex-1"><span class="label">Search</span><input v-model="q" type="search" class="input" placeholder="Name or member number" autocomplete="off"></label>
    </div>
    <p v-if="error" class="mt-6 text-rose" role="alert">{{ error }}</p>
    <template v-if="d">
      <dl class="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-7"><div v-for="[l, v] in tiles" :key="l" class="card min-w-0 p-4"><dt class="text-sm text-soft">{{ l }}</dt><dd class="num mt-1 text-lg font-bold wrap-anywhere">{{ v }}</dd></div></dl>
      <p v-if="!rows.length" class="mt-6 text-soft">{{ d.rows.length ? 'No matches.' : 'No records yet. Every check-in and payment will appear here.' }}</p>
      <div v-else class="card mt-4 lg:overflow-x-auto">
        <table class="table num stack">
          <thead><tr><th>Time</th><th class="w-1/4">Name</th><th>Description</th><th>Membership</th><th>Payment</th><th class="!text-right">Amount</th><th class="no-print !text-right">Actions</th></tr></thead>
          <tbody><tr v-for="r in rows" :key="r.kind + r._id" :class="r.payment?.voidedAt && 'bg-paper'">
            <td class="whitespace-nowrap text-soft"><span v-if="several" class="block">{{ fmtDate(r.date, { month: 'short', day: 'numeric' }) }}</span>{{ fmtTime(r.at) }}</td>
            <td><RouterLink v-if="r.member" :to="`/members/${r.member}`" class="font-semibold wrap-anywhere hover:underline">{{ r.name }}</RouterLink><span v-else class="font-semibold wrap-anywhere">{{ r.name }}</span><span v-if="r.memberNo" class="block text-sm text-soft">{{ r.memberNo }}</span></td>
            <td><span :class="r.payment?.voidedAt ? 'line-through' : ['Membership', 'Monthly'].includes(r.kind) && 'font-semibold text-brand'">{{ r.what }}</span><PaymentNotes v-if="r.payment" :p="r.payment" /><span v-if="r.payment?.voidedAt" class="block text-sm wrap-anywhere text-rose">Voided by {{ r.payment.voidedByName }}: {{ r.payment.voidReason }}</span></td>
            <td class="text-sm"><template v-if="r.member"><span v-if="!r.validUntil" class="text-soft">No membership</span><span v-else-if="r.validUntil < r.date" class="text-rose">Expired {{ fmtDate(r.validUntil) }}</span><span v-else class="text-mint">Until {{ fmtDate(r.validUntil) }}</span><span v-if="r.monthlyUntil" class="block text-mint">Monthly until {{ fmtDate(r.monthlyUntil) }}</span><span v-else-if="r.plan" class="block text-brand">{{ r.plan === 'Monthly' ? 'Monthly plan' : 'Student' }}</span></template><span v-else class="text-soft">Not a member</span></td>
            <td><span v-if="r.unpaid" class="font-semibold text-rose">Unpaid</span><span v-else-if="r.paidOn" class="text-soft">Paid {{ fmtDate(r.paidOn, { month: 'short', day: 'numeric' }) }}</span><template v-else>{{ r.payment ? payMethod(r.payment) : 'Free' }}<span v-if="r.payment?.reference" class="block text-sm wrap-anywhere text-soft">{{ r.payment.reference }}</span></template></td>
            <td :class="['text-right font-semibold', r.payment?.voidedAt && 'text-soft line-through', r.unpaid && 'text-rose']">{{ peso(r.unpaid || r.payment?.amount || 0) }}</td>
            <td class="no-print"><div class="flex justify-end gap-2">
              <button v-if="r.unpaid" class="btn btn-sm btn-mint" @click="charge(r)">Charge</button>
              <button v-if="r.payment && !r.payment.voidedAt" class="btn btn-sm !px-2.5" :aria-label="`Print receipt of ${r.name}`" title="Print receipt" @click="printing = r"><BIcon name="printer" /></button>
              <PaymentActions v-if="r.payment && !r.payment.voidedAt && session.canEdit(r.payment.date)" :p="r.payment" icons @done="refresh" />
            </div></td>
          </tr></tbody>
        </table>
      </div>
    </template>
  </div>
  <PayModal v-if="pay" v-bind="pay" @close="pay = null" @paid="pay = null; toast.success('Payment recorded.'); refresh()" />
  <Modal v-if="printing" title="Print receipt" @close="printing = null">
    <p class="text-sm text-soft">{{ printing.name }}: {{ printing.what }}, {{ peso(printing.payment.amount) }}. {{ printer.ready ? '' : 'Choose the paper size.' }}</p>
    <button v-if="printer.ready" class="btn btn-brand mt-4 min-h-12 w-full" autofocus @click="quick"><BIcon name="printer" />Print ({{ printer.width }}mm)</button>
    <div class="mt-4 grid gap-2"><template v-for="(l, k) in SIZES" :key="k"><button v-if="!printer.ready || k === 'A4'" :class="['btn', !printer.ready && last === k && 'btn-brand']" @click="print(k)">{{ l }}</button></template></div>
    <RouterLink to="/printer" class="mt-3 inline-block py-1 text-sm text-brand underline">{{ printer.ready ? 'Change printer setup' : 'Have a thermal printer? Set it up to print in one tap' }}</RouterLink>
  </Modal>
</template>
