<script setup>
import BIcon from '../../components/BIcon.vue'
import { computed, nextTick, onMounted, ref } from 'vue'
import { api, errMsg } from '../../lib/api'
import { peso, fmtDate, fmtTime, payMethod } from '../../lib/format'
import { beep } from '../../lib/sound'
import { useSession } from '../../stores/session'
import { useAlerts } from '../../stores/alerts'
import { useToast } from '../../stores/toast'
import QrScanner from '../../components/QrScanner.vue'
import PayModal from '../../components/PayModal.vue'
import StatusBadge from '../../components/StatusBadge.vue'

const session = useSession(); const alerts = useAlerts(); const toast = useToast()
const card = ref(null); const today = ref([]); const result = ref(null); const code = ref(''); const matches = ref([])
const camera = ref(false); const busy = ref(false); const pay = ref(null); const walkName = ref('')
const s = computed(() => session.settings)
const m = computed(() => result.value?.member.membership)
const tone = computed(() => ({ Active: 'bg-mint text-ink', Expiring: 'bg-sun text-ink', Expired: 'panic', None: 'bg-raised' })[m.value?.status])
const load = async () => { today.value = (await api.get('/checkins')).data }
onMounted(() => load().catch(e => toast.error(errMsg(e))))

async function scan (body, silent) {
  if (busy.value) return
  busy.value = true
  try {
    if (body.memberId) alerts.handled(body.memberId)
    const { data } = await api.post('/checkins/scan', body)
    alerts.handled(data.member._id)
    result.value = data; matches.value = []; code.value = ''
    nextTick(() => card.value?.scrollIntoView({ block: 'nearest' }))
    if (!silent) beep({ Expired: 'panic', Expiring: 'warn' }[data.member.membership.status])
    load()
  } catch (e) { beep('warn'); toast.error(errMsg(e)) } finally { busy.value = false }
}
// Gumagana rin sa USB scanner: nagta-type ito ng code tapos Enter
async function submit () {
  const v = code.value.trim()
  if (!v) return
  if (/^KBX:|^KB-\d+$/i.test(v)) return scan({ code: v })
  try {
    matches.value = (await api.get('/members', { params: { q: v } })).data.members.filter(x => x.isActive).slice(0, 8)
    if (!matches.value.length) toast.error('Walang member na tumugma.')
  } catch (e) { toast.error(errMsg(e)) }
}
const payRate = () => { pay.value = { title: `Daily rate ni ${result.value.member.name}`, amount: result.value.checkin.rate, url: `/checkins/${result.value.checkin._id}/pay`, balance: result.value.member.walletBalance } }
const payFee = () => { pay.value = { title: `Membership ni ${result.value.member.name}`, amount: s.value.membershipFee, url: `/members/${result.value.member._id}/membership`, balance: result.value.member.walletBalance, note: m.value.active ? 'Idudugtong ang 1 taon sa kasalukuyang expiration.' : '1 taon mula ngayon.' } }
const payClass = u => { pay.value = { title: `${u.gymClass.title}, ${fmtDate(u.gymClass.date)}`, amount: u.fee, url: `/classes/signups/${u._id}/attend`, balance: result.value.member.walletBalance } }
const payOld = c => { pay.value = { title: `Daily rate, ${fmtDate(c.date)}`, amount: c.rate, url: `/checkins/${c._id}/pay`, balance: result.value.member.walletBalance } }
const payWalkIn = () => { pay.value = { title: 'Walk-in', amount: s.value.regularDayRate, url: '/checkins/walkin', body: { name: walkName.value }, note: walkName.value, walkin: true } }
const payRow = c => { pay.value = { title: `Daily rate ni ${c.name}`, amount: c.rate, url: `/checkins/${c._id}/pay`, balance: null, note: 'Para magbayad gamit ang wallet, i-scan ang QR ng member.' } }
async function paid () {
  const walkin = pay.value.walkin
  pay.value = null; walkName.value = walkin ? '' : walkName.value
  toast.success('Naitala ang bayad.')
  if (result.value && !walkin) await scan({ memberId: result.value.member._id }, true)
  else load()
  alerts.refresh()
}
</script>
<template>
  <h1 class="h1"><BIcon name="qr" class="mr-2 align-[-.15em]" />Front desk</h1>
  <RouterLink v-if="alerts.data.cash === 'None' || alerts.data.cash === 'Closed'" to="/cash" class="mt-4 flex min-h-11 items-center justify-between gap-3 rounded-xl bg-sun px-4 py-2 font-semibold text-ink">
    <span>{{ alerts.data.cash === 'None' ? 'Hindi pa bukas ang kaha ngayong araw' : 'Sarado na ang kaha ngayong araw' }}</span><span class="underline">{{ alerts.data.cash === 'None' ? 'Ilagay ang opening cash' : 'Tingnan' }}</span>
  </RouterLink>
  <div class="mt-6 grid gap-6 lg:grid-cols-[1fr_20rem]">
    <div class="min-w-0">
      <form class="flex flex-wrap gap-2 sm:flex-nowrap" @submit.prevent="submit">
        <label class="min-w-0 basis-full sm:flex-1 sm:basis-0"><span class="sr-only">QR, member number, pangalan o mobile number</span><input v-model="code" class="input" placeholder="I-scan ang QR o hanapin ang pangalan" autofocus autocomplete="off"></label>
        <button class="btn btn-brand flex-1 sm:flex-none" :disabled="busy">Check in</button>
        <button type="button" class="btn flex-1 sm:flex-none" :aria-pressed="camera" @click="camera = !camera">{{ camera ? 'Isara' : 'Camera' }}</button>
      </form>
      <div v-if="camera" class="mt-3 max-w-sm"><QrScanner :paused="busy || !!pay" @code="v => scan({ code: v })" /></div>
      <ul v-if="matches.length" class="card mt-2 divide-y divide-line overflow-hidden">
        <li v-for="x in matches" :key="x._id"><button class="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 px-4 py-2 text-left hover:bg-raised" @click="scan({ memberId: x._id })"><span class="min-w-0"><span class="block truncate font-semibold">{{ x.name }}</span><span class="text-sm text-soft">{{ x.memberNo }}, {{ x.phone }}</span></span><StatusBadge :status="x.membership.status" /></button></li>
      </ul>

      <section v-if="result" ref="card" class="card scroll-my-24 mt-4 overflow-hidden" aria-live="assertive">
        <div :class="['p-5', tone]">
          <p class="font-display text-3xl leading-tight font-bold break-words sm:text-4xl">{{ result.member.name }}</p>
          <p class="mt-2 text-lg font-semibold">
            <template v-if="m.status === 'Expired'">EXPIRED noong {{ fmtDate(m.validUntil) }}. Paalalahanan na mag-renew.</template>
            <template v-else-if="m.status === 'Expiring'">{{ m.daysLeft ? `${m.daysLeft} araw na lang bago mag-expire` : 'Huling araw na ng membership' }}</template>
            <template v-else-if="m.status === 'Active'">Active hanggang {{ fmtDate(m.validUntil) }}</template>
            <template v-else>Walang annual membership</template>
          </p>
        </div>
        <div class="p-5">
          <p class="text-sm text-soft">{{ result.already ? 'Naka-check in na kanina ngayong araw' : 'Naitala ang attendance' }}. Wallet: <span class="num text-fg">{{ peso(result.member.walletBalance) }}</span></p>
          <div class="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
            <p><span class="num font-display text-3xl font-bold">{{ peso(result.checkin.rate) }}</span> <span class="text-sm text-soft">{{ m.active ? 'member rate' : 'regular rate' }}</span></p>
            <p v-if="result.checkin.payment" class="font-semibold text-mint">Bayad na ({{ payMethod(result.checkin.payment) }})</p>
            <button v-else-if="result.checkin.rate" class="btn btn-mint" @click="payRate">Singilin</button>
          </div>
          <ul v-if="result.unpaid.length || result.oldRates.length" class="mt-4 rounded-lg border border-rose p-3 text-sm">
            <li v-for="u in result.unpaid" :key="u._id" class="flex items-center justify-between gap-3 py-1"><span>Hindi pa bayad: {{ u.gymClass.title }}, {{ fmtDate(u.gymClass.date) }}</span><button class="btn btn-sm shrink-0" @click="payClass(u)">Singilin {{ peso(u.fee) }}</button></li>
            <li v-for="c in result.oldRates" :key="c._id" class="flex items-center justify-between gap-3 py-1"><span>Hindi pa bayad: daily rate, {{ fmtDate(c.date) }}</span><button class="btn btn-sm shrink-0" @click="payOld(c)">Singilin {{ peso(c.rate) }}</button></li>
          </ul>
          <div class="mt-5 flex flex-wrap gap-2">
            <button :class="['btn', !m.active && 'btn-brand']" @click="payFee">{{ m.status === 'None' ? 'Gawing member' : 'I-renew' }} ({{ peso(s.membershipFee) }})</button>
            <RouterLink class="btn" :to="`/members/${result.member._id}`">Buksan ang profile</RouterLink>
          </div>
        </div>
      </section>

      <h2 class="h2 mt-8">Mga nag-check in ngayon <span class="num text-soft">{{ today.length }}</span></h2>
      <p v-if="!today.length" class="mt-2 text-soft">Wala pa. Lalabas dito ang bawat scan at walk-in.</p>
      <ul v-else class="card mt-3 divide-y divide-line">
        <li v-for="c in today" :key="c._id" class="flex items-center justify-between gap-3 px-4 py-3">
          <div class="min-w-0"><p class="truncate font-semibold">{{ c.name }}</p><p class="text-sm text-soft">{{ fmtTime(c.createdAt) }} <StatusBadge class="ml-1" :status="c.status" /></p></div>
          <span v-if="c.payment" class="num shrink-0 text-right text-sm text-mint">{{ peso(c.payment.amount) }} <template v-if="c.payment.method !== 'Split'">{{ c.payment.method }}</template><span v-else class="block text-soft">{{ payMethod(c.payment) }}</span></span>
          <button v-else-if="c.rate" class="btn btn-sm num shrink-0" @click="payRow(c)">Singilin {{ peso(c.rate) }}</button>
        </li>
      </ul>
    </div>
    <aside class="grid content-start gap-4">
      <form class="card p-4" @submit.prevent="payWalkIn">
        <h2 class="h2">Walk-in</h2>
        <label class="mt-3 block"><span class="label">Pangalan (opsyonal)</span><input v-model="walkName" class="input" maxlength="80"></label>
        <button class="btn mt-3 w-full">Singilin {{ peso(s.regularDayRate) }}</button>
      </form>
    </aside>
  </div>
  <PayModal v-if="pay" v-bind="pay" @close="pay = null" @paid="paid" />
</template>
