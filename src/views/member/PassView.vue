<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import QRCode from 'qrcode'
import { api, errMsg } from '../../lib/api'
import { peso, fmtDate, fmtDay, fmtHour } from '../../lib/format'
import { useSession } from '../../stores/session'
import GymContact from '../../components/GymContact.vue'
const session = useSession()
const d = ref(null); const svg = ref(''); const error = ref('')
const m = computed(() => d.value?.member.membership)
const tone = computed(() => ({ Active: 'bg-mint text-ink', Expiring: 'bg-sun text-ink', Expired: 'bg-[#d61f4f] text-white', None: 'bg-raised' })[m.value?.status])
async function load () {
  try { d.value = (await api.get('/me/pass')).data; svg.value = await QRCode.toString(d.value.qr, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' }); error.value = '' } catch (e) { error.value = errMsg(e) }
}
const again = () => { if (!document.hidden) load() }
onMounted(() => { load(); document.addEventListener('visibilitychange', again) })
onBeforeUnmount(() => document.removeEventListener('visibilitychange', again))
</script>
<template>
  <p v-if="error" class="mb-4 text-rose" role="alert">{{ error }}</p>
  <div v-if="d" class="mx-auto max-w-md">
    <article :class="['overflow-hidden rounded-2xl', tone]">
      <div class="p-5"><h1 class="text-2xl leading-tight font-bold break-words">{{ d.member.name }}</h1><p class="mt-1">{{ d.member.memberNo }}</p></div>
      <div class="mx-5 rounded-xl bg-white p-5" role="img" aria-label="QR code ng gym pass mo" v-html="svg" />
      <p class="p-5 text-lg font-semibold">
        <template v-if="m.status === 'Active'">Active hanggang {{ fmtDate(m.validUntil) }}</template>
        <template v-else-if="m.status === 'Expiring'">{{ m.daysLeft ? `${m.daysLeft} araw na lang` : 'Huling araw na' }}. Mag-renew sa front desk.</template>
        <template v-else-if="m.status === 'Expired'">Nag-expire noong {{ fmtDate(m.validUntil) }}. Mag-renew para sa member rate.</template>
        <template v-else>Wala ka pang annual membership. {{ peso(session.settings.membershipFee) }} para sa 1 taon.</template>
      </p>
    </article>
    <p class="mt-3 text-center text-sm text-soft">Ipakita ito sa front desk. Huwag ipasa sa iba.</p>
    <RouterLink v-if="d.unpaid.length" to="/wallet" class="mt-4 block rounded-xl border border-rose bg-panel p-4 text-sm"><strong class="text-rose">Hindi pa bayad:</strong> {{ d.unpaid.map(u => `${u.gymClass.title} (${peso(u.fee)})`).join(', ') }}</RouterLink>
    <div class="mt-4 grid grid-cols-2 gap-4"><RouterLink to="/wallet" class="card p-4"><span class="text-sm text-soft">Wallet</span><span class="num block text-xl font-bold wrap-anywhere">{{ peso(d.member.walletBalance) }}</span></RouterLink><div class="card p-4"><span class="text-sm text-soft">Punta ngayong buwan</span><span class="num block text-xl font-bold wrap-anywhere">{{ d.visits }}</span></div></div>
    <RouterLink to="/schedule" class="card mt-4 block p-4"><span class="text-sm text-soft">Susunod mong class</span><template v-if="d.next"><span class="block text-lg font-bold wrap-anywhere">{{ d.next.title }}</span><span class="block text-sm">{{ fmtDay(d.next.date) }}, {{ fmtHour(d.next.startTime) }}<template v-if="d.next.coach">, {{ d.next.coach }}</template></span></template><span v-else class="block text-brand">Wala pa. Tingnan ang schedule.</span></RouterLink>
    <p v-if="d.recent.length" class="mt-4 text-sm text-soft">Mga huling punta: {{ d.recent.map(x => fmtDate(x, { month: 'short', day: 'numeric' })).join(', ') }}</p>
    <GymContact class="mt-6" :gym="session.settings" />
  </div>
</template>
