<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api, errMsg, newRequestId } from '../../lib/api'
import { peso, fmtDate, fmtStamp, toCents, payMethod } from '../../lib/format'
import { useSession } from '../../stores/session'
import { useToast } from '../../stores/toast'
import MemberPhoto from '../../components/MemberPhoto.vue'
import PhotoInput from '../../components/PhotoInput.vue'
import Modal from '../../components/Modal.vue'
import PayQr from '../../components/PayQr.vue'
import PlanTags from '../../components/PlanTags.vue'
import PayModal from '../../components/PayModal.vue'
import PaymentActions from '../../components/PaymentActions.vue'
import PaymentNotes from '../../components/PaymentNotes.vue'
import ReasonModal from '../../components/ReasonModal.vue'
import WaiverText from '../../components/WaiverText.vue'
import StatusBadge from '../../components/StatusBadge.vue'
import TempPassword from '../../components/TempPassword.vue'
import BIcon from '../../components/BIcon.vue'
const route = useRoute(); const session = useSession(); const toast = useToast()
const d = ref(null); const error = ref(''); const pay = ref(null); const voiding = ref(null); const temp = ref('')
const edit = ref(null); const topup = ref(null); const formError = ref(''); const busy = ref(false)
async function load () { try { d.value = (await api.get(`/members/${route.params.id}`)).data } catch (e) { error.value = errMsg(e) } }
onMounted(load)
watch(() => route.params.id, id => { if (id) { d.value = null; load() } })
const base = () => `/members/${d.value.member._id}`
async function run (fn, ok) {
  busy.value = true; formError.value = ''
  try { await fn(); if (ok) toast.success(ok); await load() } catch (e) { formError.value = errMsg(e); if (!edit.value && !topup.value && photo.value === null) toast.error(formError.value) } finally { busy.value = false }
}
const renew = () => { pay.value = { title: 'Annual membership', amount: d.value.member.membershipPrice, url: `${base()}/membership`, balance: d.value.member.walletBalance, note: d.value.member.membership.active ? '1 year will be added to the current expiration.' : '1 year from today.' } }
const m = computed(() => d.value.member.membership)
const payMonthly = () => { pay.value = { title: 'Monthly plan', amount: d.value.member.monthlyPrice, url: `${base()}/monthly`, balance: d.value.member.walletBalance, note: m.value.monthly ? '1 month will be added to the current expiration.' : '1 month from today. Covers daily visits and all classes.' } }
// Mga class at daily rate na naiwang hindi bayad, kahit sa nakaraang araw
const unpaid = computed(() => [
  ...d.value.unpaid.map(u => ({ _id: u._id, what: u.gymClass.title, date: u.gymClass.date, amount: u.fee, url: `/classes/signups/${u._id}/attend` })),
  ...d.value.unpaidRates.map(c => ({ _id: c._id, what: 'Daily rate', date: c.date, amount: c.rate, url: `/checkins/${c._id}/pay` }))
])
const payClass = u => { pay.value = { title: `${u.what}, ${fmtDate(u.date)}`, amount: u.amount, url: u.url, balance: d.value.member.walletBalance } }
function doTopup () {
  const amount = toCents(topup.value.amount)
  if (!amount) { formError.value = 'Enter a valid amount.'; return }
  run(async () => { await api.post(`${base()}/topup`, { ...topup.value, amount }); topup.value = null }, 'Load added.')
}
const photo = ref(null)
const waiver = ref(null)
const day = iso => fmtDate(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date(iso)))
async function showWaiver () { try { waiver.value = (await api.get(`${base()}/waiver`)).data } catch (e) { toast.error(errMsg(e)) } }
const savePhoto = () => run(async () => { await api.put(`${base()}/photo`, { photo: photo.value }); photo.value = null }, 'Picture saved.')
const saveEdit = () => run(async () => { await api.patch(base(), edit.value); edit.value = null }, 'Saved.')
const toggle = () => { if (confirm(d.value.member.isActive ? 'Deactivate this member? They will no longer be able to log in or check in.' : 'Reactivate this member?')) run(() => api.patch(base(), { isActive: !d.value.member.isActive }), 'Saved.') }
const newQr = () => { if (confirm('Create a new QR? The old one will stop working.')) run(() => api.post(`${base()}/new-qr`), 'QR replaced. The member can see it in their app.') }
const reset = () => { if (confirm('Reset this member\'s password?')) run(async () => { temp.value = (await api.post(`${base()}/reset-password`)).data.tempPassword }) }
</script>
<template>
  <RouterLink to="/members" class="inline-flex min-h-10 items-center gap-2 text-sm text-soft hover:text-fg"><BIcon name="back" />Members</RouterLink>
  <p v-if="error" class="mt-4 text-rose" role="alert">{{ error }}</p>
  <template v-if="d">
    <div class="mt-2 flex flex-wrap items-end justify-between gap-3">
      <div class="flex min-w-0 items-center gap-4"><MemberPhoto :path="`/members/${d.member._id}/photo`" :v="d.member.photo" :name="d.member.name" class="size-24 rounded-xl sm:size-28" /><div class="min-w-0"><h1 class="h1 break-words">{{ d.member.name }}</h1><p class="mt-2 text-soft">{{ d.member.memberNo }}, {{ d.member.phone }} <span v-if="!d.member.isActive" class="text-rose">(deactivated)</span><PlanTags class="ml-2" :m="{ student: m.student }" /></p><p class="mt-1 text-sm text-soft">Phone: {{ d.device ? `${d.device.label}, since ${fmtDate(d.device.at)}` : 'none registered yet' }}</p><p class="mt-1 text-sm text-soft">Waiver: <template v-if="d.member.waiver.at">agreed on {{ day(d.member.waiver.at) }}{{ d.member.waiver.due ? ', must agree again' : '' }}. <button type="button" class="cursor-pointer text-brand hover:underline" @click="showWaiver">View</button></template><template v-else>not agreed yet</template></p><p v-if="d.member.notes" class="mt-1 text-sm">{{ d.member.notes }}</p></div></div>
      <div class="flex flex-wrap gap-2"><button class="btn btn-sm" @click="formError = ''; edit = { name: d.member.name, phone: d.member.phone, notes: d.member.notes, student: m.student, ...(d.canSetMonthly && { monthlyUntil: m.monthlyUntil || '' }), ...(d.canSetExpiry && { validUntil: d.member.membership.validUntil || '' }) }">Edit</button><button class="btn btn-sm" @click="formError = ''; photo = ''">{{ d.member.photo ? 'Change picture' : 'Add picture' }}</button><button class="btn btn-sm" @click="newQr">New QR</button><button class="btn btn-sm" @click="reset">Reset password</button><button class="btn btn-sm" @click="toggle">{{ d.member.isActive ? 'Deactivate' : 'Activate' }}</button></div>
    </div>
    <Modal v-if="waiver" title="Membership waiver" @close="waiver = null"><p class="mb-4 text-sm text-soft">{{ d.member.name }} agreed to this on {{ day(waiver.at) }}.</p><WaiverText :text="waiver.text" /></Modal>
    <div class="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <section class="card flex flex-col items-start p-5"><h2 class="text-soft">Annual membership</h2><StatusBadge class="mt-2 !font-display !text-xl !font-bold min-[340px]:!text-2xl sm:!text-3xl" :status="d.member.membership.status" /><p v-if="d.member.membership.validUntil" class="mt-1 text-sm text-soft">{{ d.member.membership.active ? 'Until' : 'Expired on' }} {{ fmtDate(d.member.membership.validUntil) }}</p><button v-if="d.member.isActive" class="btn btn-brand mt-4" @click="renew">{{ d.member.membership.status === 'None' ? 'Make a member' : 'Renew annual' }} ({{ peso(d.member.membershipPrice) }})</button></section>
      <section class="card flex flex-col items-start p-5"><h2 class="text-soft">Monthly plan</h2><p :class="['mt-2 font-display text-xl font-bold min-[340px]:text-2xl sm:text-3xl', { Active: 'text-mint', Expiring: 'text-sun', Expired: 'text-rose', None: 'text-soft' }[m.monthlyStatus]]">{{ { Active: 'Active', Expiring: 'Expiring soon', Expired: 'Expired', None: 'No plan' }[m.monthlyStatus] }}</p><p v-if="m.monthlyUntil" class="mt-1 text-sm text-soft">{{ m.monthly ? 'Until' : 'Expired on' }} {{ fmtDate(m.monthlyUntil) }}</p><button v-if="d.member.isActive && d.member.monthlyPrice" class="btn btn-brand mt-4" @click="payMonthly">{{ m.monthlyUntil ? 'Renew monthly' : 'Start monthly' }} ({{ peso(d.member.monthlyPrice) }})</button></section>
      <section class="card flex flex-col items-start p-5"><h2 class="text-soft">Wallet</h2><p class="num mt-2 font-display text-3xl font-bold">{{ peso(d.member.walletBalance) }}</p><p class="mt-1 text-sm text-soft">Can be used for daily rates, classes, and membership</p><button v-if="d.member.isActive" class="btn btn-mint mt-4" @click="formError = ''; topup = { amount: '', method: 'Cash', reference: '', requestId: newRequestId() }">Add load</button></section>
    </div>
    <section v-if="unpaid.length" class="mt-4 rounded-xl border border-rose bg-panel p-4"><h2 class="font-semibold text-rose">Unpaid</h2><p v-for="u in unpaid" :key="u._id" class="mt-2 flex items-center justify-between gap-3 text-sm"><span>{{ u.what }}, {{ fmtDate(u.date) }}</span><button class="btn btn-sm shrink-0" @click="payClass(u)">Charge {{ peso(u.amount) }}</button></p></section>

    <div class="mt-8 grid gap-6 lg:grid-cols-2">
      <section class="min-w-0"><h2 class="h2">{{ session.isOwner ? 'Payments' : 'Payments today' }}</h2><p v-if="!d.payments.length" class="mt-2 text-soft">None yet.</p>
        <ul class="card mt-3 divide-y divide-line empty:hidden"><li v-for="p in d.payments" :key="p._id" class="flex items-center justify-between gap-3 px-4 py-3 text-sm"><div class="min-w-0"><p :class="['font-medium', p.voidedAt && 'text-soft line-through']">{{ p.description }}</p><p class="text-soft">{{ fmtStamp(p.createdAt) }}, {{ payMethod(p) }}, {{ p.staffName }}</p><PaymentNotes :p="p" /><p v-if="p.voidedAt" class="text-rose">Void: {{ p.voidReason }}</p></div><div class="shrink-0 text-right"><p class="num font-semibold">{{ peso(p.amount) }}</p><PaymentActions v-if="session.canEdit(p.date) && !p.voidedAt" :p="p" @done="load" /></div></li></ul>
      </section>
      <section class="min-w-0"><h2 class="h2">{{ session.isOwner ? 'Wallet transactions' : 'Wallet transactions today' }}</h2><p v-if="!d.wallet.length" class="mt-2 text-soft">None yet.</p>
        <ul class="card mt-3 divide-y divide-line empty:hidden"><li v-for="t in d.wallet" :key="t._id" class="flex items-center justify-between gap-3 px-4 py-3 text-sm"><div class="min-w-0"><p :class="['font-medium', t.voidedAt && 'text-soft line-through']">{{ t.description }}</p><p class="wrap-anywhere text-soft">{{ fmtStamp(t.createdAt) }}, {{ t.staffName }}<template v-if="t.reference">, ref {{ t.reference }}</template></p></div><div class="shrink-0 text-right"><p :class="['num font-semibold', t.amount > 0 && 'text-mint']">{{ t.amount > 0 ? '+' : '−' }}{{ peso(Math.abs(t.amount)) }}</p><p class="num text-soft">{{ peso(t.balanceAfter) }}</p><button v-if="session.canEdit(t.date) && t.type === 'TopUp' && !t.voidedAt" class="cursor-pointer py-1 text-rose" @click="voiding = { title: 'Void load', url: `/members/topups/${t._id}/void`, note: `${peso(t.amount)} will be deducted from the wallet. Return the money to the member if it was received.` }">Void</button></div></li></ul>
      </section>
    </div>
    <section v-if="session.isOwner" class="mt-8"><h2 class="h2">Recent visits</h2><p class="mt-2 text-soft">{{ d.checkins.map(c => fmtDate(c.date, { month: 'short', day: 'numeric' })).join(', ') || 'None yet.' }}</p></section>
  </template>
  <Modal v-if="topup" title="Add wallet load" @close="topup = null">
    <form class="grid gap-4" @submit.prevent="doTopup">
      <label><span class="label">Amount (₱)</span><input v-model="topup.amount" class="input num !text-2xl font-bold" inputmode="decimal" autofocus required></label>
      <label><span class="label">Received through</span><select v-model="topup.method" class="input"><option>Cash</option><option>GCash</option><option>AUB</option></select></label>
      <PayQr v-if="topup.method !== 'Cash'" :via="topup.method" />
      <label v-if="topup.method !== 'Cash'"><span class="label">{{ topup.method }} reference number</span><input v-model="topup.reference" class="input" maxlength="40" required></label>
      <p v-if="formError" class="text-sm text-rose" role="alert">{{ formError }}</p>
      <button class="btn btn-mint" :disabled="busy">Add load</button>
    </form>
  </Modal>
  <Modal v-if="photo !== null" :title="`Picture of ${d.member.name}`" @close="photo = null">
    <form class="grid gap-4" @submit.prevent="savePhoto">
      <PhotoInput v-model="photo" upload :front="false" />
      <p v-if="formError" class="text-sm text-rose" role="alert">{{ formError }}</p>
      <button class="btn btn-brand" :disabled="busy || !photo">Save picture</button>
    </form>
  </Modal>
  <Modal v-if="edit" title="Edit member" @close="edit = null">
    <form class="grid gap-4" @submit.prevent="saveEdit">
      <label><span class="label">Full name</span><input v-model="edit.name" class="input" maxlength="80" required></label>
      <label><span class="label">Mobile number (used to log in)</span><input v-model="edit.phone" class="input" inputmode="tel" required></label>
      <label><span class="label">Notes</span><input v-model="edit.notes" class="input" maxlength="300"></label>
      <label class="flex min-h-11 items-center gap-3"><input v-model="edit.student" type="checkbox" class="size-5 accent-brand">Student (check their school ID)</label>
      <label v-if="d.canSetExpiry"><span class="label">Current expiration (for existing members)</span><input v-model="edit.validUntil" type="date" class="input"><span class="mt-1 block text-sm text-soft">No payment will be recorded. This can no longer be changed once the member pays for a membership in the app.</span></label>
      <label v-if="d.canSetMonthly"><span class="label">Monthly plan until (already paid before this app)</span><input v-model="edit.monthlyUntil" type="date" class="input"></label>
      <p v-if="formError" class="text-sm text-rose" role="alert">{{ formError }}</p>
      <button class="btn btn-brand" :disabled="busy">Save</button>
    </form>
  </Modal>
  <PayModal v-if="pay" v-bind="pay" @close="pay = null" @paid="pay = null; toast.success('Payment recorded.'); load()" />
  <ReasonModal v-if="voiding" v-bind="voiding" action="Void" @close="voiding = null" @done="voiding = null; toast.success('Voided.'); load()" />
  <TempPassword v-if="temp" :name="d.member.name" :login="d.member.phone" :password="temp" @close="temp = ''" />
</template>
