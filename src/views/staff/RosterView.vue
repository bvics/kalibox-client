<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { api, errMsg } from '../../lib/api'
import { peso, fmtDay, fmtTime, fmtHour, todayKey, fromCents, toCents, payMethod, weekOf } from '../../lib/format'
import { useToast } from '../../stores/toast'
import { useAlerts } from '../../stores/alerts'
import ClassFields from '../../components/ClassFields.vue'
import Modal from '../../components/Modal.vue'
import PayModal from '../../components/PayModal.vue'
import PlanTags from '../../components/PlanTags.vue'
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
const quick = (r, method) => act(r._id, () => api.post(`/classes/signups/${r._id}/attend`, { method }), method ? `${r.name} has paid.` : '')
const attendOnly = r => quick(r)
const undo = r => act(r._id, () => api.post(`/classes/signups/${r._id}/unattend`))
const remove = r => { if (confirm(`Remove ${r.name} from the class?`)) act(r._id, () => api.delete(`${url}/signup`, { params: r.member ? { memberId: r.member._id } : { checkinId: r.checkin } })) }
const cancel = () => { if (confirm('Cancel this class? Let those who signed up know.')) act('cancel', () => api.post(`${url}/cancel`), 'Class cancelled.') }
async function search () { try { found.value = (await api.get('/members', { params: { q: q.value } })).data.members.filter(m => m.isActive).slice(0, 6); if (!found.value.length) toast.info('No matches.') } catch (e) { toast.error(errMsg(e)) } }
const add = m => act('add', async () => { await api.post(`${url}/signup`, { memberId: m._id }); found.value = []; q.value = '' }, `${m.name} added.`)
const addWalkIn = w => act(w._id, () => api.post(`${url}/signup`, { checkinId: w._id }), `${w.name} added.`)
const edit = () => { const x = c.value; formError.value = ''; f.value = { title: x.title, coach: x.coach, coachId: x.coachId || null, date: x.date, startTime: x.startTime, endTime: x.endTime, capacity: x.capacity, regularFee: fromCents(x.regularFee), memberFee: fromCents(x.memberFee) } }
async function save () {
  try { await api.patch(url, { ...f.value, capacity: Number(f.value.capacity), regularFee: toCents(f.value.regularFee), memberFee: toCents(f.value.memberFee) }); f.value = null; toast.success('Saved.'); load() } catch (e) { formError.value = errMsg(e) }
}
</script>
<template>
  <RouterLink :to="{ path: '/classes', query: c && weekOf(c.date) !== weekOf(todayKey()) ? { week: weekOf(c.date) } : {} }" class="inline-flex min-h-10 items-center gap-2 text-sm text-soft hover:text-fg"><BIcon name="back" />Classes</RouterLink>
  <p v-if="error" class="mt-4 text-rose" role="alert">{{ error }}</p>
  <template v-if="d">
    <div class="mt-2 flex flex-wrap items-end justify-between gap-3">
      <div><h1 class="h1">{{ c.title }}</h1><p class="mt-2 text-soft">{{ fmtDay(c.date) }}, {{ fmtHour(c.startTime) }} to {{ fmtHour(c.endTime) }}<template v-if="c.coach">, {{ c.coach }}</template></p><p class="num mt-1 text-sm">{{ d.roster.length }} of {{ c.capacity }} slots, {{ d.roster.filter(r => r.attended).length }} attended</p></div>
      <div v-if="c.status === 'Scheduled'" class="flex gap-2"><button class="btn btn-sm" @click="edit">Edit</button><button class="btn btn-sm text-rose" @click="cancel">Cancel class</button></div>
      <p v-else class="font-semibold text-rose">Cancelled</p>
    </div>
    <p v-if="!canMark && c.status === 'Scheduled'" class="mt-4 text-sm text-sun">Attendance can be marked on the day of the class.</p>
    <p v-if="!d.roster.length" class="mt-6 text-soft">No sign-ups yet.</p>
    <ul v-else class="card mt-6 divide-y divide-line">
      <li v-for="r in d.roster" :key="r._id" class="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3">
        <div class="min-w-0 flex-1 basis-48"><RouterLink v-if="r.member" :to="`/members/${r.member._id}`" class="block break-words font-semibold hover:underline">{{ r.name }}</RouterLink><p v-else class="break-words font-semibold">{{ r.name }}</p><p class="text-sm text-soft"><span class="num">{{ peso(r.fee) }}</span> <StatusBadge class="ml-1" :status="r.membership.status" /><PlanTags class="ml-2" :m="r.membership" /></p></div>
        <p v-if="r.payment" class="flex items-center gap-2 text-sm font-semibold text-mint"><BIcon name="check" />Attended, paid ({{ payMethod(r.payment) }})</p>
        <p v-else-if="r.attended && !r.fee" class="flex items-center gap-2 text-sm font-semibold text-mint"><BIcon name="check" />Attended, free</p>
        <div v-else-if="canMark" class="flex flex-wrap gap-2">
          <span v-if="r.attended" class="self-center text-sm font-semibold text-rose">Unpaid</span>
          <button v-if="r.fee" class="btn btn-sm btn-mint" :disabled="busy.has(r._id)" @click="quick(r, 'Cash')">{{ r.attended ? 'Paid, cash' : 'Attended + cash' }}</button>
          <button v-if="r.fee" class="btn btn-sm" @click="pay = { title: `${c.title}: ${r.name}`, amount: r.fee, url: `/classes/signups/${r._id}/attend`, balance: r.member ? r.member.walletBalance : null }">Other payment or discount</button>
          <button v-if="!r.attended" class="btn btn-sm" :disabled="busy.has(r._id)" @click="attendOnly(r)">{{ r.fee ? 'Attended, pay later' : 'Attended' }}</button>
          <button v-else class="btn btn-sm" :disabled="busy.has(r._id)" @click="undo(r)">Did not attend</button>
          <button v-if="!r.attended" class="btn btn-sm" aria-label="Remove" @click="remove(r)"><BIcon name="x" /></button>
        </div>
        <button v-else class="btn btn-sm" @click="remove(r)">Remove</button>
      </li>
    </ul>
    <form v-if="c.status === 'Scheduled'" class="mt-6 max-w-lg" @submit.prevent="search"><span class="label">Add member</span><div class="flex gap-2"><input v-model="q" class="input" aria-label="Search for a member" placeholder="Name or mobile" required><button class="btn">Search</button></div></form>
    <ul v-if="found.length" class="card mt-2 max-w-lg divide-y divide-line"><li v-for="m in found" :key="m._id"><button class="flex min-h-11 w-full cursor-pointer items-center justify-between px-4 text-left hover:bg-raised" @click="add(m)">{{ m.name }}<span class="text-sm text-soft">{{ m.memberNo }}</span></button></li></ul>
    <section v-if="c.status === 'Scheduled' && canMark && d.walkins.length" class="mt-6 max-w-lg"><h2 class="label">Walk-ins checked in {{ c.date === todayKey() ? 'today' : 'that day' }}</h2>
      <ul class="card divide-y divide-line"><li v-for="w in d.walkins" :key="w._id" class="flex min-h-11 items-center justify-between gap-3 px-4 py-2"><span class="min-w-0 break-words">{{ w.name }}<span class="ml-2 text-sm text-soft">{{ fmtTime(w.createdAt) }}{{ w.plan === 'Student' ? ', student' : '' }}</span></span><button class="btn btn-sm shrink-0" :aria-label="`Add ${w.name} to the class`" :disabled="busy.has(w._id)" @click="addWalkIn(w)">Add</button></li></ul></section>
  </template>
  <Modal v-if="f" title="Edit class" @close="f = null">
    <form class="grid grid-cols-2 gap-4" @submit.prevent="save">
      <ClassFields :f="f"><label class="col-span-2"><span class="label">Date</span><input v-model="f.date" type="date" class="input" required></label></ClassFields>
      <p v-if="c.slot" class="col-span-2 text-sm text-soft">This changes {{ fmtDay(c.date) }} only. To change every week, edit the weekly schedule.</p>
      <p v-if="formError" class="col-span-2 text-sm text-rose" role="alert">{{ formError }}</p>
      <button class="btn btn-brand col-span-2">Save</button>
    </form>
  </Modal>
  <PayModal v-if="pay" v-bind="pay" @close="pay = null" @paid="pay = null; toast.success('Payment recorded.'); load()" />
</template>
