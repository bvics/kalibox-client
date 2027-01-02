<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import QRCode from 'qrcode'
import { api, errMsg } from '../../lib/api'
import { peso, fmtDate, fmtDay, fmtHour, fmtTime } from '../../lib/format'
import { useSession } from '../../stores/session'
import BIcon from '../../components/BIcon.vue'
import MemberPhoto from '../../components/MemberPhoto.vue'
import Modal from '../../components/Modal.vue'
import PhotoInput from '../../components/PhotoInput.vue'
import QrScanner from '../../components/QrScanner.vue'
import { useToast } from '../../stores/toast'
import GettingStarted from '../../components/GettingStarted.vue'
import GymContact from '../../components/GymContact.vue'
const session = useSession()
const d = ref(null); const svg = ref(''); const error = ref('')
const m = computed(() => d.value?.member.membership)
const tone = computed(() => ({ Active: 'bg-mint text-ink', Expiring: 'bg-sun text-ink', Expired: 'bg-[#d61f4f] text-white', None: 'bg-raised' })[m.value?.monthly ? m.value.monthlyStatus : m.value?.status])
async function load () {
  try { d.value = (await api.get('/me/pass')).data; svg.value = d.value.qr && await QRCode.toString(d.value.qr, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' }); error.value = '' } catch (e) { error.value = errMsg(e) }
}
const toast = useToast(); const photo = ref(''); const busy = ref(false); const scanning = ref(false); const scanError = ref('')
async function savePhoto () {
  busy.value = true
  try { await api.post('/me/photo', { photo: photo.value }); photo.value = ''; toast.success('Picture saved.'); await load() } catch (e) { toast.error(errMsg(e)) } finally { busy.value = false }
}
async function checkIn (code) {
  if (busy.value) return
  busy.value = true; scanError.value = ''
  try { await api.post('/me/checkin', { code }); scanning.value = false; toast.success('You are checked in.'); await load() } catch (e) { scanError.value = errMsg(e); await load(); if (d.value?.device.waiting) { scanning.value = false; tick() } } finally { busy.value = false }
}
const again = () => { if (!document.hidden) load() }
// 5 minuto lang ang bisa ng QR kaya nire-refresh; mas madalas habang hinihintay ang staff
let timer; let gone = false; let waited = false
function tick () {
  const w = !!d.value?.device.waiting
  clearTimeout(timer)
  // Pagkatapos ng pasya, isang mabilis na ulit: baka hindi pa naitatala ang check-in nang magtanong tayo
  timer = setTimeout(async () => { if (!document.hidden) await load(); if (!gone) tick() }, w ? 5000 : waited ? 3000 : 120000)
  waited = w
}
onMounted(() => { load(); tick(); document.addEventListener('visibilitychange', again) })
onBeforeUnmount(() => { gone = true; clearTimeout(timer); document.removeEventListener('visibilitychange', again) })
</script>
<template>
  <p v-if="error" class="mb-4 text-rose" role="alert">{{ error }}</p>
  <div v-if="d" class="mx-auto max-w-md">
    <form v-if="!d.member.photo" class="card mb-4 grid gap-3 p-4" @submit.prevent="savePhoto">
      <h2 class="h2">Add your picture</h2>
      <p class="text-sm text-soft">This is required to check in. Your whole face must be visible. Only staff and admins can see it, and it can only be changed at the front desk.</p>
      <PhotoInput v-model="photo" />
      <button v-if="photo" class="btn btn-brand" :disabled="busy">Save picture</button>
    </form>
    <template v-else>
      <div v-if="d.device.waiting" class="card mb-4 border-2 !border-rose p-4" role="status"><p class="text-lg font-bold text-rose">You are using a different phone</p><p class="mt-1 text-sm">You are not checked in yet. Go to the front desk so staff can verify you.</p></div>
      <div v-else-if="d.device.state === 'other'" class="card mb-4 border-2 !border-rose p-4"><p class="font-bold text-rose">This is not your registered phone</p><p class="mt-1 text-sm">If you changed phones, scan the front desk QR so staff can approve it.</p></div>
      <div v-if="d.checkin" class="card mb-4 p-4" role="status"><p class="flex items-center gap-2 text-lg font-bold text-mint"><BIcon name="check" />You are checked in today</p><p class="text-sm text-soft">{{ fmtTime(d.checkin.lastScanAt || d.checkin.createdAt) }}<template v-if="d.checkin.rate && !d.checkin.payment">. Please pay <span class="num font-semibold text-fg">{{ peso(d.checkin.rate) }}</span> at the front desk.</template></p></div>
      <button class="btn btn-brand mb-4 min-h-14 w-full text-lg" @click="scanError = ''; scanning = true"><span class="flex items-center gap-2"><BIcon name="qr" />{{ d.checkin ? 'Scan again' : 'Scan to check in' }}</span></button>
      <GettingStarted v-if="!d.device.waiting && d.device.state !== 'other'" />
    </template>
    <article :class="['overflow-hidden rounded-2xl', tone]">
      <div class="flex items-center gap-4 p-5"><MemberPhoto v-if="d.member.photo" path="/me/photo" :v="d.member.photo" :name="d.member.name" class="size-20 rounded-xl" /><div class="min-w-0"><h1 class="text-2xl leading-tight font-bold break-words">{{ d.member.name }}</h1><p class="mt-1">{{ d.member.memberNo }}</p></div></div>
      <div v-if="svg" class="mx-5 rounded-xl bg-white p-5" role="img" aria-label="Your gym pass QR code" v-html="svg" />
      <p class="p-5 text-lg font-semibold">
        <span v-if="m.monthly" class="block">Monthly plan until {{ fmtDate(m.monthlyUntil) }}{{ m.monthlyStatus === 'Expiring' ? '. Renew at the front desk.' : '' }}</span>
        <span v-else-if="m.monthlyUntil" class="block">Monthly plan expired on {{ fmtDate(m.monthlyUntil) }}.</span>
        <template v-if="m.monthly && !m.active"><span class="text-base font-normal">{{ m.status === 'None' ? 'No annual membership' : `Annual membership expired on ${fmtDate(m.validUntil)}` }}</span></template>
        <template v-else-if="m.status === 'Active'">{{ m.monthlyUntil ? 'Annual membership until' : 'Active until' }} {{ fmtDate(m.validUntil) }}</template>
        <template v-else-if="m.status === 'Expiring'">{{ m.daysLeft ? `${m.daysLeft} ${m.daysLeft === 1 ? 'day' : 'days'} left` : 'Last day' }}. Renew at the front desk for {{ peso(d.member.membershipPrice) }}.</template>
        <template v-else-if="m.status === 'Expired'">Expired on {{ fmtDate(m.validUntil) }}. Renew for {{ peso(d.member.membershipPrice) }} to get the member rate.</template>
        <template v-else>You have no annual membership yet. {{ peso(d.member.membershipPrice) }} for the first year.</template>
      </p>
    </article>
    <p v-if="svg" class="mt-3 text-center text-sm text-soft">If your camera does not work, show this QR at the front desk. It changes regularly, so a screenshot will not work.</p>
    <p v-else-if="d.device.state === 'new' && d.member.photo" class="mt-3 text-center text-sm text-soft">The phone you use for your first check-in will be registered to your account.</p>
    <RouterLink v-if="d.unpaid.length" to="/wallet" class="mt-4 block rounded-xl border border-rose bg-panel p-4 text-sm"><strong class="text-rose">Unpaid:</strong> {{ d.unpaid.map(u => `${u.gymClass.title} (${peso(u.fee)})`).join(', ') }}</RouterLink>
    <div class="mt-4 grid grid-cols-2 gap-4"><RouterLink to="/wallet" class="card p-4"><span class="text-sm text-soft">Wallet</span><span class="num block text-xl font-bold wrap-anywhere">{{ peso(d.member.walletBalance) }}</span></RouterLink><div class="card p-4"><span class="text-sm text-soft">Visits this month</span><span class="num block text-xl font-bold wrap-anywhere">{{ d.visits }}</span></div></div>
    <RouterLink to="/schedule" class="card mt-4 block p-4"><span class="text-sm text-soft">Your next class</span><template v-if="d.next"><span class="block text-lg font-bold wrap-anywhere">{{ d.next.title }}</span><span class="block text-sm">{{ fmtDay(d.next.date) }}, {{ fmtHour(d.next.startTime) }}<template v-if="d.next.coach">, {{ d.next.coach }}</template></span></template><span v-else class="block text-brand">None yet. See the schedule.</span></RouterLink>
    <p v-if="d.recent.length" class="mt-4 text-sm text-soft">Recent visits: {{ d.recent.map(x => fmtDate(x, { month: 'short', day: 'numeric' })).join(', ') }}</p>
    <GymContact class="mt-6" :gym="session.settings" />
    <RouterLink to="/waiver" class="mt-3 inline-flex min-h-9 items-center text-sm text-brand hover:underline">Membership waiver</RouterLink>
    <Modal v-if="scanning" title="Scan the front desk QR" @close="scanning = false">
      <QrScanner :paused="busy" @code="checkIn" />
      <p v-if="scanError" class="mt-3 text-sm text-rose" role="alert">{{ scanError }}</p>
      <p v-else class="mt-3 text-sm text-soft">{{ busy ? 'One moment…' : 'Point the camera at the QR posted at the front desk.' }}</p>
    </Modal>
  </div>
</template>
