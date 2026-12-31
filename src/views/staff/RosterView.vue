<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { api, errMsg } from '../../lib/api'
import { peso, fmtDay, fmtHour, todayKey, fromCents, toCents, payMethod } from '../../lib/format'
import { useToast } from '../../stores/toast'
import { useAlerts } from '../../stores/alerts'
import Modal from '../../components/Modal.vue'
import PayModal from '../../components/PayModal.vue'
import StatusBadge from '../../components/StatusBadge.vue'
import BIcon from '../../components/BIcon.vue'
const route = useRoute(); const toast = useToast()
const d = ref(null); const error = ref(''); const busy = ref(new Set()); const pay = ref(null); const q = ref(''); const found = ref([]); const f = ref(null); const formError = ref('')
const c = computed(() => d.value?.gymClass)
const canMark = computed(() => c.value && c.value.status === 'Scheduled' && c.value.date <= todayKey())
const url = `/classes/${route.params.id}`
async function load () { try { d.value = (await api.get(url)).data } catch (e) { error.value = errMsg(e) } }
onMounted(load)
// Nakapila ang mga pindot: walang nawawala kahit sunod-sunod na minamarkahan ang iba't ibang member
let queue = Promise.resolve()
function act (key, fn, ok) {
  if (busy.value.has(key)) return
  busy.value.add(key)
  queue = queue.then(async () => {
    try { await fn(); if (ok) toast.success(ok); await load(); useAlerts().refresh() } catch (e) { toast.error(errMsg(e)) } finally { busy.value.delete(key) }
  })
}
const quick = (r, method) => act(r._id, () => api.post(`/classes/signups/${r._id}/attend`, { method }), method ? `Bayad si ${r.member.name}.` : '')
const attendOnly = r => quick(r)
const undo = r => act(r._id, () => api.post(`/classes/signups/${r._id}/unattend`))
const remove = r => { if (confirm(`Tanggalin si ${r.member.name} sa class?`)) act(r._id, () => api.delete(`${url}/signup`, { params: { memberId: r.member._id } })) }
const cancel = () => { if (confirm('I-cancel ang class? Sabihan ang mga naka-sign up.')) act('cancel', () => api.post(`${url}/cancel`), 'Na-cancel ang class.') }
async function search () { try { found.value = (await api.get('/members', { params: { q: q.value } })).data.members.filter(m => m.isActive).slice(0, 6); if (!found.value.length) toast.info('Walang tumugma.') } catch (e) { toast.error(errMsg(e)) } }
const add = m => act('add', async () => { await api.post(`${url}/signup`, { memberId: m._id }); found.value = []; q.value = '' }, `Naidagdag si ${m.name}.`)
const edit = () => { const x = c.value; formError.value = ''; f.value = { title: x.title, coach: x.coach, date: x.date, startTime: x.startTime, endTime: x.endTime, capacity: x.capacity, regularFee: fromCents(x.regularFee), memberFee: fromCents(x.memberFee) } }
async function save () {
  try { await api.patch(url, { ...f.value, capacity: Number(f.value.capacity), regularFee: toCents(f.value.regularFee), memberFee: toCents(f.value.memberFee) }); f.value = null; toast.success('Na-save.'); load() } catch (e) { formError.value = errMsg(e) }
}
</script>
<template>
  <RouterLink to="/classes" class="inline-flex min-h-10 items-center gap-2 text-sm text-soft hover:text-fg"><BIcon name="back" />Classes</RouterLink>
  <p v-if="error" class="mt-4 text-rose" role="alert">{{ error }}</p>
  <template v-if="d">
    <div class="mt-2 flex flex-wrap items-end justify-between gap-3">
      <div><h1 class="h1">{{ c.title }}</h1><p class="mt-2 text-soft">{{ fmtDay(c.date) }}, {{ fmtHour(c.startTime) }} hanggang {{ fmtHour(c.endTime) }}<template v-if="c.coach">, {{ c.coach }}</template></p><p class="num mt-1 text-sm">{{ d.roster.length }} sa {{ c.capacity }} slots, {{ d.roster.filter(r => r.attended).length }} dumalo</p></div>
      <div v-if="c.status === 'Scheduled'" class="flex gap-2"><button class="btn btn-sm" @click="edit">I-edit</button><button class="btn btn-sm text-rose" @click="cancel">I-cancel ang class</button></div>
      <p v-else class="font-semibold text-rose">Cancelled</p>
    </div>
    <p v-if="!canMark && c.status === 'Scheduled'" class="mt-4 text-sm text-sun">Mamamarkahan ang attendance sa mismong araw ng class.</p>
    <p v-if="!d.roster.length" class="mt-6 text-soft">Wala pang naka-sign up.</p>
    <ul v-else class="card mt-6 divide-y divide-line">
      <li v-for="r in d.roster" :key="r._id" class="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3">
        <div class="min-w-0 flex-1 basis-48"><RouterLink :to="`/members/${r.member._id}`" class="block break-words font-semibold hover:underline">{{ r.member.name }}</RouterLink><p class="text-sm text-soft"><span class="num">{{ peso(r.fee) }}</span> <StatusBadge class="ml-1" :status="r.membership.status" /></p></div>
        <p v-if="r.payment" class="flex items-center gap-2 text-sm font-semibold text-mint"><BIcon name="check" />Dumalo, bayad ({{ payMethod(r.payment) }})</p>
        <p v-else-if="r.attended && !r.fee" class="flex items-center gap-2 text-sm font-semibold text-mint"><BIcon name="check" />Dumalo, libre</p>
        <div v-else-if="canMark" class="flex flex-wrap gap-2">
          <span v-if="r.attended" class="self-center text-sm font-semibold text-rose">Hindi pa bayad</span>
          <button v-if="r.fee" class="btn btn-sm btn-mint" :disabled="busy.has(r._id)" @click="quick(r, 'Cash')">{{ r.attended ? 'Bayad, cash' : 'Dumalo + cash' }}</button>
          <button v-if="r.fee" class="btn btn-sm" @click="pay = { title: `${c.title}: ${r.member.name}`, amount: r.fee, url: `/classes/signups/${r._id}/attend`, balance: r.member.walletBalance }">GCash / Hati / Wallet / Discount</button>
          <button v-if="!r.attended" class="btn btn-sm" :disabled="busy.has(r._id)" @click="attendOnly(r)">{{ r.fee ? 'Dumalo, bayad mamaya' : 'Dumalo' }}</button>
          <button v-else class="btn btn-sm" :disabled="busy.has(r._id)" @click="undo(r)">Hindi dumalo</button>
          <button v-if="!r.attended" class="btn btn-sm" aria-label="Tanggalin" @click="remove(r)"><BIcon name="x" /></button>
        </div>
        <button v-else class="btn btn-sm" @click="remove(r)">Tanggalin</button>
      </li>
    </ul>
    <form v-if="c.status === 'Scheduled'" class="mt-6 max-w-lg" @submit.prevent="search"><span class="label">Magdagdag ng member</span><div class="flex gap-2"><input v-model="q" class="input" aria-label="Hanapin ang member" placeholder="Pangalan o mobile" required><button class="btn">Hanapin</button></div></form>
    <ul v-if="found.length" class="card mt-2 max-w-lg divide-y divide-line"><li v-for="m in found" :key="m._id"><button class="flex min-h-11 w-full cursor-pointer items-center justify-between px-4 text-left hover:bg-raised" @click="add(m)">{{ m.name }}<span class="text-sm text-soft">{{ m.memberNo }}</span></button></li></ul>
  </template>
  <Modal v-if="f" title="I-edit ang class" @close="f = null">
    <form class="grid grid-cols-2 gap-4" @submit.prevent="save">
      <label class="col-span-2"><span class="label">Class</span><input v-model="f.title" class="input" maxlength="60" required></label>
      <label class="col-span-2 sm:col-span-1"><span class="label">Coach</span><input v-model="f.coach" class="input" maxlength="60"></label>
      <label class="col-span-2 sm:col-span-1"><span class="label">Petsa</span><input v-model="f.date" type="date" class="input" required></label>
      <label><span class="label">Simula</span><input v-model="f.startTime" type="time" class="input" required></label>
      <label><span class="label">Tapos</span><input v-model="f.endTime" type="time" class="input" required></label>
      <label><span class="label">Regular fee (₱)</span><input v-model="f.regularFee" class="input" inputmode="decimal" required></label>
      <label><span class="label">Member fee (₱)</span><input v-model="f.memberFee" class="input" inputmode="decimal" required></label>
      <label class="col-span-2"><span class="label">Ilang slots</span><input v-model="f.capacity" type="number" min="1" max="500" class="input" required></label>
      <p v-if="formError" class="col-span-2 text-sm text-rose" role="alert">{{ formError }}</p>
      <button class="btn btn-brand col-span-2">I-save</button>
    </form>
  </Modal>
  <PayModal v-if="pay" v-bind="pay" @close="pay = null" @paid="pay = null; toast.success('Naitala ang bayad.'); load()" />
</template>
