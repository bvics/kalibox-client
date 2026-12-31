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
import GcashInfo from '../../components/GcashInfo.vue'
import PayModal from '../../components/PayModal.vue'
import PaymentActions from '../../components/PaymentActions.vue'
import PaymentNotes from '../../components/PaymentNotes.vue'
import ReasonModal from '../../components/ReasonModal.vue'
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
const renew = () => { pay.value = { title: 'Annual membership', amount: session.settings.membershipFee, url: `${base()}/membership`, balance: d.value.member.walletBalance, note: d.value.member.membership.active ? 'Idudugtong ang 1 taon sa kasalukuyang expiration.' : '1 taon mula ngayon.' } }
// Mga class at daily rate na naiwang hindi bayad, kahit sa nakaraang araw
const unpaid = computed(() => [
  ...d.value.unpaid.map(u => ({ _id: u._id, what: u.gymClass.title, date: u.gymClass.date, amount: u.fee, url: `/classes/signups/${u._id}/attend` })),
  ...d.value.unpaidRates.map(c => ({ _id: c._id, what: 'Daily rate', date: c.date, amount: c.rate, url: `/checkins/${c._id}/pay` }))
])
const payClass = u => { pay.value = { title: `${u.what}, ${fmtDate(u.date)}`, amount: u.amount, url: u.url, balance: d.value.member.walletBalance } }
function doTopup () {
  const amount = toCents(topup.value.amount)
  if (!amount) { formError.value = 'Ilagay ang tamang halaga.'; return }
  run(async () => { await api.post(`${base()}/topup`, { ...topup.value, amount }); topup.value = null }, 'Naidagdag ang load.')
}
const photo = ref(null)
const savePhoto = () => run(async () => { await api.put(`${base()}/photo`, { photo: photo.value }); photo.value = null }, 'Na-save ang picture.')
const saveEdit = () => run(async () => { await api.patch(base(), edit.value); edit.value = null }, 'Na-save.')
const toggle = () => { if (confirm(d.value.member.isActive ? 'I-deactivate ang member? Hindi na siya makaka-login o makaka-check in.' : 'I-activate ulit ang member?')) run(() => api.patch(base(), { isActive: !d.value.member.isActive }), 'Na-save.') }
const newQr = () => { if (confirm('Gumawa ng bagong QR? Hindi na gagana ang luma.')) run(() => api.post(`${base()}/new-qr`), 'Napalitan ang QR. Makikita ito ng member sa app niya.') }
const reset = () => { if (confirm('I-reset ang password ng member?')) run(async () => { temp.value = (await api.post(`${base()}/reset-password`)).data.tempPassword }) }
</script>
<template>
  <RouterLink to="/members" class="inline-flex min-h-10 items-center gap-2 text-sm text-soft hover:text-fg"><BIcon name="back" />Members</RouterLink>
  <p v-if="error" class="mt-4 text-rose" role="alert">{{ error }}</p>
  <template v-if="d">
    <div class="mt-2 flex flex-wrap items-end justify-between gap-3">
      <div class="flex min-w-0 items-center gap-4"><MemberPhoto :path="`/members/${d.member._id}/photo`" :v="d.member.photo" :name="d.member.name" class="size-24 rounded-xl sm:size-28" /><div class="min-w-0"><h1 class="h1 break-words">{{ d.member.name }}</h1><p class="mt-2 text-soft">{{ d.member.memberNo }}, {{ d.member.phone }} <span v-if="!d.member.isActive" class="text-rose">(deactivated)</span></p><p class="mt-1 text-sm text-soft">Cellphone: {{ d.device ? `${d.device.label}, mula ${fmtDate(d.device.at)}` : 'wala pang naka-register' }}</p><p v-if="d.member.notes" class="mt-1 text-sm">{{ d.member.notes }}</p></div></div>
      <div class="flex flex-wrap gap-2"><button class="btn btn-sm" @click="formError = ''; edit = { name: d.member.name, phone: d.member.phone, notes: d.member.notes, ...(d.canSetExpiry && { validUntil: d.member.membership.validUntil || '' }) }">I-edit</button><button class="btn btn-sm" @click="formError = ''; photo = ''">{{ d.member.photo ? 'Palitan ang picture' : 'Lagyan ng picture' }}</button><button class="btn btn-sm" @click="newQr">Bagong QR</button><button class="btn btn-sm" @click="reset">Reset password</button><button class="btn btn-sm" @click="toggle">{{ d.member.isActive ? 'I-deactivate' : 'I-activate' }}</button></div>
    </div>
    <div class="mt-6 grid gap-4 md:grid-cols-2">
      <section class="card flex flex-col items-start p-5"><h2 class="text-soft">Membership</h2><StatusBadge class="mt-2 !font-display !text-xl !font-bold min-[340px]:!text-2xl sm:!text-3xl" :status="d.member.membership.status" /><p v-if="d.member.membership.validUntil" class="mt-1 text-sm text-soft">{{ d.member.membership.active ? 'Hanggang' : 'Nag-expire noong' }} {{ fmtDate(d.member.membership.validUntil) }}</p><button v-if="d.member.isActive" class="btn btn-brand mt-4" @click="renew">{{ d.member.membership.status === 'None' ? 'Gawing member' : 'I-renew' }} ({{ peso(session.settings.membershipFee) }})</button></section>
      <section class="card flex flex-col items-start p-5"><h2 class="text-soft">Wallet</h2><p class="num mt-2 font-display text-3xl font-bold">{{ peso(d.member.walletBalance) }}</p><p class="mt-1 text-sm text-soft">Magagamit sa daily rate, classes at membership</p><button v-if="d.member.isActive" class="btn btn-mint mt-4" @click="formError = ''; topup = { amount: '', method: 'Cash', reference: '', requestId: newRequestId() }">Mag-load</button></section>
    </div>
    <section v-if="unpaid.length" class="mt-4 rounded-xl border border-rose bg-panel p-4"><h2 class="font-semibold text-rose">Hindi pa bayad</h2><p v-for="u in unpaid" :key="u._id" class="mt-2 flex items-center justify-between gap-3 text-sm"><span>{{ u.what }}, {{ fmtDate(u.date) }}</span><button class="btn btn-sm shrink-0" @click="payClass(u)">Singilin {{ peso(u.amount) }}</button></p></section>

    <div class="mt-8 grid gap-6 lg:grid-cols-2">
      <section class="min-w-0"><h2 class="h2">{{ session.isOwner ? 'Mga bayad' : 'Mga bayad ngayong araw' }}</h2><p v-if="!d.payments.length" class="mt-2 text-soft">Wala pa.</p>
        <ul class="card mt-3 divide-y divide-line empty:hidden"><li v-for="p in d.payments" :key="p._id" class="flex items-center justify-between gap-3 px-4 py-3 text-sm"><div class="min-w-0"><p :class="['font-medium', p.voidedAt && 'text-soft line-through']">{{ p.description }}</p><p class="text-soft">{{ fmtStamp(p.createdAt) }}, {{ payMethod(p) }}, {{ p.staffName }}</p><PaymentNotes :p="p" /><p v-if="p.voidedAt" class="text-rose">Void: {{ p.voidReason }}</p></div><div class="shrink-0 text-right"><p class="num font-semibold">{{ peso(p.amount) }}</p><PaymentActions v-if="session.canEdit(p.date) && !p.voidedAt" :p="p" @done="load" /></div></li></ul>
      </section>
      <section class="min-w-0"><h2 class="h2">{{ session.isOwner ? 'Galaw ng wallet' : 'Galaw ng wallet ngayong araw' }}</h2><p v-if="!d.wallet.length" class="mt-2 text-soft">Wala pa.</p>
        <ul class="card mt-3 divide-y divide-line empty:hidden"><li v-for="t in d.wallet" :key="t._id" class="flex items-center justify-between gap-3 px-4 py-3 text-sm"><div class="min-w-0"><p :class="['font-medium', t.voidedAt && 'text-soft line-through']">{{ t.description }}</p><p class="wrap-anywhere text-soft">{{ fmtStamp(t.createdAt) }}, {{ t.staffName }}<template v-if="t.reference">, ref {{ t.reference }}</template></p></div><div class="shrink-0 text-right"><p :class="['num font-semibold', t.amount > 0 && 'text-mint']">{{ t.amount > 0 ? '+' : '−' }}{{ peso(Math.abs(t.amount)) }}</p><p class="num text-soft">{{ peso(t.balanceAfter) }}</p><button v-if="session.canEdit(t.date) && t.type === 'TopUp' && !t.voidedAt" class="cursor-pointer py-1 text-rose" @click="voiding = { title: 'I-void ang load', url: `/members/topups/${t._id}/void`, note: `Babawasan ng ${peso(t.amount)} ang wallet. Ibalik ang pera sa member kung natanggap.` }">Void</button></div></li></ul>
      </section>
    </div>
    <section v-if="session.isOwner" class="mt-8"><h2 class="h2">Mga huling punta</h2><p class="mt-2 text-soft">{{ d.checkins.map(c => fmtDate(c.date, { month: 'short', day: 'numeric' })).join(', ') || 'Wala pa.' }}</p></section>
  </template>
  <Modal v-if="topup" title="Mag-load ng wallet" @close="topup = null">
    <form class="grid gap-4" @submit.prevent="doTopup">
      <label><span class="label">Halaga (₱)</span><input v-model="topup.amount" class="input num !text-2xl font-bold" inputmode="decimal" autofocus required></label>
      <label><span class="label">Natanggap sa</span><select v-model="topup.method" class="input"><option>Cash</option><option>GCash</option></select></label>
      <GcashInfo v-if="topup.method === 'GCash'" />
      <label v-if="topup.method === 'GCash'"><span class="label">GCash reference number</span><input v-model="topup.reference" class="input" maxlength="40" required></label>
      <p v-if="formError" class="text-sm text-rose" role="alert">{{ formError }}</p>
      <button class="btn btn-mint" :disabled="busy">Idagdag ang load</button>
    </form>
  </Modal>
  <Modal v-if="photo !== null" :title="`Picture ni ${d.member.name}`" @close="photo = null">
    <form class="grid gap-4" @submit.prevent="savePhoto">
      <PhotoInput v-model="photo" upload :front="false" />
      <p v-if="formError" class="text-sm text-rose" role="alert">{{ formError }}</p>
      <button class="btn btn-brand" :disabled="busy || !photo">I-save ang picture</button>
    </form>
  </Modal>
  <Modal v-if="edit" title="I-edit ang member" @close="edit = null">
    <form class="grid gap-4" @submit.prevent="saveEdit">
      <label><span class="label">Buong pangalan</span><input v-model="edit.name" class="input" maxlength="80" required></label>
      <label><span class="label">Mobile number (pang-login)</span><input v-model="edit.phone" class="input" inputmode="tel" required></label>
      <label><span class="label">Notes</span><input v-model="edit.notes" class="input" maxlength="300"></label>
      <label v-if="d.canSetExpiry"><span class="label">Kasalukuyang expiration (kung dati nang member)</span><input v-model="edit.validUntil" type="date" class="input"><span class="mt-1 block text-sm text-soft">Walang itatalang bayad. Hindi na ito mababago kapag nagbayad na siya ng membership sa app.</span></label>
      <p v-if="formError" class="text-sm text-rose" role="alert">{{ formError }}</p>
      <button class="btn btn-brand" :disabled="busy">I-save</button>
    </form>
  </Modal>
  <PayModal v-if="pay" v-bind="pay" @close="pay = null" @paid="pay = null; toast.success('Naitala ang bayad.'); load()" />
  <ReasonModal v-if="voiding" v-bind="voiding" action="I-void" @close="voiding = null" @done="voiding = null; toast.success('Na-void.'); load()" />
  <TempPassword v-if="temp" :name="d.member.name" :login="d.member.phone" :password="temp" @close="temp = ''" />
</template>
