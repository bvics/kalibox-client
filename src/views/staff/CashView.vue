<script setup>
import BIcon from '../../components/BIcon.vue'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api, errMsg } from '../../lib/api'
import { peso, fmtDate, fmtTime, fmtStamp, todayKey, toCents, fromCents, variance } from '../../lib/format'
import { useSession } from '../../stores/session'
import { useToast } from '../../stores/toast'
import { useAlerts } from '../../stores/alerts'
import { cashLines } from '../../lib/report'
import Modal from '../../components/Modal.vue'
import ReasonModal from '../../components/ReasonModal.vue'
const session = useSession(); const toast = useToast(); const alerts = useAlerts()
const route = useRoute()
const date = ref(session.isOwner && /^\d{4}-\d\d-\d\d$/.test(route.query.date) ? route.query.date : todayKey()); const d = ref(null); const busy = ref(false); const error = ref('')
const opening = ref(null); const move = ref(null); const count = ref(null); const reopening = ref(false); const history = ref(null)
const isToday = computed(() => date.value === todayKey())
const closed = computed(() => d.value?.day?.status === 'Closed')
const s = computed(() => d.value.summary)
const lines = computed(() => cashLines({ cash: s.value }, true))
const moveTitle = m => (m.owner ? (m.type === 'In' ? 'Added by owner' : 'Taken by owner') : m.type === 'In' ? 'Cash in' : 'Cash out')
const startMove = (type, owner) => { error.value = ''; move.value = { type, owner, amount: '', reason: '' } }
const MOVE_NOTE = {
  In: 'Money added to the drawer that did not come from the owner, such as change. This is not income.', Out: 'Money taken from the drawer, such as a bank deposit. If something was bought or paid for, record it under Expenses.',
  ownerIn: 'The owner\'s personal money added to the drawer, such as change or capital. This is not income.', ownerOut: 'Money the owner took from the drawer, such as a remittance, personal use, or repayment for something they paid for. This is not a gym expense.'
}
let seq = 0
async function load () {
  if (!date.value) return
  const n = ++seq
  try { const { data } = await api.get('/cash', { params: { date: date.value } }); if (n === seq) d.value = data } catch (e) { toast.error(errMsg(e)) }
}
onMounted(load); watch(date, load)
async function run (fn, ok) {
  busy.value = true; error.value = ''
  try { await fn(); toast.success(ok); await load(); alerts.refresh(); return true } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}

const editOpening = () => { error.value = ''; opening.value = { edit: !!d.value.day, amount: d.value.day ? fromCents(d.value.day.opening) : fromCents(d.value.suggestedOpening), owner: d.value.day?.openingOwner ? fromCents(d.value.day.openingOwner) : '' } }
async function saveOpening () {
  const amount = toCents(opening.value.amount)
  if (amount === null) { error.value = 'Enter a valid amount. If the drawer is empty, enter 0.'; return }
  const openingOwner = String(opening.value.owner).trim() ? toCents(opening.value.owner) : 0
  if (openingOwner === null) { error.value = 'Enter a valid amount from the owner.'; return }
  if (openingOwner > amount) { error.value = 'The amount from the owner cannot be more than the opening cash.'; return }
  const body = { date: date.value, opening: amount, openingOwner }
  if (await run(() => (opening.value.edit ? api.put('/cash/opening', body) : api.post('/cash/open', body)), 'Opening cash saved.')) opening.value = null
}
async function saveMove () {
  const amount = toCents(move.value.amount)
  if (!amount) { error.value = 'Enter a valid amount.'; return }
  if (await run(() => api.post('/cash/moves', { ...move.value, amount, date: date.value }), 'Recorded.')) move.value = null
}
async function removeMove (t) {
  if (!confirm(`Delete "${t.label}" of ${peso(Math.abs(t.amount))}?`)) return
  busy.value = true
  try { await api.delete(`/cash/moves/${t._id}`); load() } catch (e) { toast.error(errMsg(e)) } finally { busy.value = false }
}

const startCount = async close => { error.value = ''; await load(); count.value = { close, byBill: true, pcs: {}, total: '', remarks: '' } }
const counted = computed(() => {
  const c = count.value
  if (!c) return null
  if (!c.byBill) return toCents(c.total)
  let sum = 0
  for (const v of d.value.denominations) {
    const p = String(c.pcs[v] ?? '').trim()
    if (p && !/^\d+$/.test(p)) return null
    sum += v * Number(p || 0)
  }
  return Object.values(c.pcs).some(p => String(p).trim()) ? sum : null
})
const diff = computed(() => (counted.value === null ? null : counted.value - s.value.expected))
async function saveCount () {
  const c = count.value
  if (counted.value === null) { error.value = 'Enter the cash you counted.'; return }
  const body = { date: date.value, remarks: c.remarks, ...(c.byBill ? { denominations: Object.fromEntries(Object.entries(c.pcs).map(([k, v]) => [k, Number(v || 0)])) } : { counted: counted.value }) }
  if (await run(() => api.post(c.close ? '/cash/close' : '/cash/count', body), c.close ? 'Cash drawer closed.' : 'Count saved.')) count.value = null
  else load() // baka may pumasok na bayad habang nagbibilang
}
async function loadHistory () { try { history.value.rows = (await api.get('/cash/history', { params: { from: history.value.from, to: history.value.to } })).data } catch (e) { toast.error(errMsg(e)) } }
function openHistory () { history.value = { from: `${todayKey().slice(0, 7)}-01`, to: todayKey(), rows: null }; loadHistory() }
</script>
<template>
  <div class="flex flex-wrap items-center justify-between gap-3">
    <h1 class="h1"><BIcon name="cash" class="mr-2 align-[-.15em]" />Cash drawer</h1>
    <div v-if="session.isOwner" class="flex flex-wrap gap-2"><input v-model="date" type="date" class="input !w-auto" aria-label="Date" :max="todayKey()"><button class="btn" @click="openHistory">History</button></div>
  </div>
  <template v-if="d">
    <section v-if="!d.day" class="card mt-6 p-5">
      <h2 class="h2">{{ isToday ? 'The cash drawer is not open yet today' : 'No cash drawer record for this day' }}</h2>
      <p class="mt-1 text-soft">Count the cash in the drawer before you start (for change) and enter it here.</p>
      <button class="btn btn-brand mt-4" @click="editOpening">Enter opening cash</button>
    </section>
    <template v-else>
      <section v-if="closed" class="card mt-6 p-5">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div><h2 class="text-soft">Closed. Count result</h2><p :class="['num mt-1 font-display text-4xl font-bold', variance(d.day.closing.variance)[1]]">{{ variance(d.day.closing.variance)[0] }}</p></div>
          <button v-if="session.isOwner" class="btn" @click="reopening = true">Reopen</button>
        </div>
        <dl class="num mt-4 grid max-w-md grid-cols-[1fr_auto] gap-y-1"><dt>Expected in drawer</dt><dd class="text-right font-semibold">{{ peso(d.day.closing.expected) }}</dd><dt>Actual count</dt><dd class="text-right font-semibold">{{ peso(d.day.closing.counted) }}</dd></dl>
        <p v-if="d.day.closing.denominations?.length" class="num mt-3 text-sm text-soft">{{ d.day.closing.denominations.map(x => `${peso(x.value)} × ${x.count}`).join(', ') }}</p>
        <p v-if="d.day.closing.remarks" class="mt-3 wrap-anywhere">Explanation: {{ d.day.closing.remarks }}</p>
        <p class="mt-3 text-sm text-soft">Closed by {{ d.day.closing.byName }}, {{ fmtStamp(d.day.closing.at) }}</p>
        <p v-if="d.changedVariance !== null" class="mt-3 rounded-lg bg-sun p-3 text-sm text-ink">Cash came in or went out after closing. The drawer should now have {{ peso(s.expected) }} ({{ variance(d.changedVariance)[0].toLowerCase() }}). Ask an admin to reopen it, then count again.</p>
      </section>

      <div class="mt-6 grid gap-6 lg:grid-cols-2">
        <section class="card p-5">
          <div class="flex items-center justify-between gap-3"><h2 class="h2">Expected in drawer</h2><button v-if="!closed" class="btn btn-sm" @click="editOpening">Change opening cash</button></div>
          <dl class="num mt-3 grid grid-cols-[1fr_auto] gap-y-2"><template v-for="[k, v] in lines" :key="k"><dt :class="!v && 'text-soft'">{{ k }}</dt><dd :class="['text-right', !v && 'text-soft']">{{ v < 0 ? '−' : '' }}{{ peso(Math.abs(v)) }}</dd></template></dl>
          <p class="num mt-4 border-t border-line pt-4 font-display text-4xl font-bold">{{ peso(s.expected) }}</p>
          <p class="mt-1 text-sm text-soft">Opened by {{ d.day.openedByName }}, {{ fmtTime(d.day.openedAt) }}. GCash is not included.</p>
        </section>
        <section v-if="!closed" class="card flex flex-col gap-3 p-5">
          <h2 class="h2">Actions</h2>
          <button class="btn btn-brand" @click="startCount(true)">Count and close the drawer</button>
          <button v-if="isToday" class="btn" @click="startCount(false)">Count only, do not close</button>
          <div class="grid grid-cols-2 gap-3"><button class="btn" @click="startMove('In', false)">Cash in</button><button class="btn" @click="startMove('Out', false)">Cash out</button><button class="btn" @click="startMove('In', true)"><span>Money in from <span class="whitespace-nowrap">owner</span></span></button><button class="btn" @click="startMove('Out', true)"><span>Money out to <span class="whitespace-nowrap">owner</span></span></button></div>
          <RouterLink to="/expenses" class="btn">Record an expense</RouterLink>
        </section>
      </div>

      <section v-if="d.day.counts.length" class="mt-8"><h2 class="h2">Counts before closing</h2>
        <ul class="card mt-3 divide-y divide-line"><li v-for="c in d.day.counts" :key="c.at" class="flex justify-between gap-3 px-4 py-3 text-sm"><div class="min-w-0"><p class="num font-semibold">{{ peso(c.counted) }}</p><p class="wrap-anywhere text-soft">{{ fmtTime(c.at) }}, {{ c.byName }}<template v-if="c.remarks">. {{ c.remarks }}</template></p></div><p :class="['num shrink-0 font-semibold', variance(c.variance)[1]]">{{ variance(c.variance)[0] }}</p></li></ul>
      </section>
    </template>

    <section class="mt-8"><h2 class="h2">Other cash movements</h2>
      <p v-if="!d.timeline.length" class="mt-2 text-soft">None yet. Cash in, cash out, expenses, and voids will appear here.</p>
      <ul v-else class="card mt-3 divide-y divide-line"><li v-for="t in d.timeline" :key="t.kind + t._id" class="flex items-center justify-between gap-3 px-4 py-3 text-sm"><div class="min-w-0"><p class="font-medium wrap-anywhere">{{ t.label }}</p><p class="text-soft">{{ { Expense: 'Expenses', Refund: 'Returned' }[t.kind] || moveTitle({ type: t.kind, owner: t.owner }) }}, {{ fmtTime(t.at) }}<template v-if="t.by">, {{ t.by }}</template></p></div><div class="shrink-0 text-right"><p :class="['num font-semibold', t.amount > 0 && 'text-mint']">{{ t.amount > 0 ? '+' : '−' }}{{ peso(Math.abs(t.amount)) }}</p><button v-if="session.canEdit(date) && !closed && ['In', 'Out'].includes(t.kind)" class="cursor-pointer py-1 text-rose" :disabled="busy" @click="removeMove(t)">Delete</button></div></li></ul>
    </section>
    <section v-if="d.day?.log.length" class="mt-8"><h2 class="h2">Corrections</h2><ul class="mt-2 text-sm text-soft"><li v-for="l in d.day.log" :key="l.at" class="py-1 wrap-anywhere">{{ fmtStamp(l.at) }}, {{ l.byName }}: {{ l.text }}</li></ul></section>
  </template>

  <Modal v-if="opening" title="Opening cash" @close="opening = null">
    <form class="grid gap-4" @submit.prevent="saveOpening">
      <label><span class="label">Cash in the drawer before starting (₱)</span><input v-model="opening.amount" class="input num !text-2xl font-bold" inputmode="decimal" required></label>
      <label><span class="label">How much of this was newly added by the owner? (₱, optional)</span><input v-model="opening.owner" class="input num" inputmode="decimal" placeholder="0"></label>
      <p class="text-sm text-soft">Only the owner's personal money added now. Do not include what was left from yesterday.</p>
      <p v-if="!opening.edit && d.suggestedOpening !== null" class="text-sm text-soft">Last closing count: {{ peso(d.suggestedOpening) }}. Change it if anything was taken or added.</p>
      <p v-if="error" class="text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-brand" :disabled="busy">Save</button>
    </form>
  </Modal>
  <Modal v-if="move" :title="moveTitle(move)" @close="move = null">
    <form class="grid gap-4" @submit.prevent="saveMove">
      <p class="text-sm text-soft">{{ MOVE_NOTE[(move.owner ? 'owner' : '') + move.type] }}</p>
      <label><span class="label">Amount (₱)</span><input v-model="move.amount" class="input num !text-2xl font-bold" inputmode="decimal" required></label>
      <label><span class="label">Reason{{ move.owner ? ' (optional)' : '' }}</span><input v-model="move.reason" class="input" minlength="3" maxlength="200" :required="!move.owner"></label>
      <p v-if="error" class="text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-brand" :disabled="busy">Save</button>
    </form>
  </Modal>
  <Modal v-if="count" :title="count.close ? 'Count and close' : 'Count the cash'" @close="count = null">
    <form class="grid gap-4" @submit.prevent="saveCount">
      <button type="button" class="btn btn-sm justify-self-start" @click="count.byBill = !count.byBill">{{ count.byBill ? 'Enter the total only' : 'Count by denomination' }}</button>
      <div v-if="count.byBill" class="grid min-[340px]:grid-cols-2 gap-x-4 gap-y-2">
        <label v-for="v in d.denominations" :key="v" class="flex items-center gap-2"><span class="num w-14 shrink-0 text-right text-sm font-semibold">{{ v < 100 ? '25¢' : `₱${(v / 100).toLocaleString()}` }}</span><input v-model="count.pcs[v]" class="input num" inputmode="numeric" placeholder="0"></label>
      </div>
      <label v-else><span class="label">Total counted (₱)</span><input v-model="count.total" class="input num !text-2xl font-bold" inputmode="decimal"></label>
      <dl class="num grid grid-cols-[1fr_auto] gap-y-1 rounded-lg border border-line bg-paper p-4"><dt>Expected in drawer</dt><dd class="text-right">{{ peso(s.expected) }}</dd><dt>Counted</dt><dd class="text-right font-semibold">{{ peso(counted || 0) }}</dd><template v-if="diff !== null"><dt class="font-semibold">Result</dt><dd :class="['text-right font-semibold', variance(diff)[1]]">{{ variance(diff)[0] }}</dd></template></dl>
      <label v-if="diff"><span class="label">Explain why it is {{ diff < 0 ? 'short' : 'over' }}</span><input v-model="count.remarks" class="input" minlength="3" maxlength="300" required></label>
      <p v-if="error" class="text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-brand" :disabled="busy || counted === null">{{ count.close ? 'Close the drawer' : 'Save count' }}</button>
    </form>
  </Modal>
  <Modal v-if="history" title="Cash drawer history" @close="history = null">
    <div class="grid min-[340px]:grid-cols-2 gap-3"><label><span class="label">From</span><input v-model="history.from" type="date" class="input" @change="loadHistory"></label><label><span class="label">To</span><input v-model="history.to" type="date" class="input" :max="todayKey()" @change="loadHistory"></label></div>
    <p v-if="history.rows && !history.rows.length" class="mt-4 text-soft">No records in this period.</p>
    <ul v-if="history.rows?.length" class="mt-3 divide-y divide-line"><li v-for="h in history.rows" :key="h._id"><button class="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 py-2 text-left hover:underline" @click="date = h._id; history = null"><span>{{ fmtDate(h._id) }}<span v-if="h.closing" class="num block text-sm text-soft">Counted {{ peso(h.closing.counted) }}</span></span><span :class="['num text-right text-sm font-semibold', h.closing ? variance(h.closing.variance)[1] : 'text-sun']">{{ h.closing ? variance(h.closing.variance)[0] : 'Not closed' }}</span></button></li></ul>
  </Modal>
  <ReasonModal v-if="reopening" title="Reopen the cash drawer" note="The closing result will be cleared, but the previous count stays on record. Count and close again afterwards." url="/cash/reopen" :body="{ date }" action="Reopen" @close="reopening = false" @done="reopening = false; load(); alerts.refresh()" />
</template>
