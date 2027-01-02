<script setup>
import BIcon from '../../components/BIcon.vue'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api, errMsg } from '../../lib/api'
import { fmtDate, fmtHour, peso, shiftDay, todayKey, toCents, weekOf } from '../../lib/format'
import { useSession } from '../../stores/session'
import { useToast } from '../../stores/toast'
import ClassFields from '../../components/ClassFields.vue'
import Modal from '../../components/Modal.vue'
import WeeklyEditor from '../../components/WeeklyEditor.vue'
import WeekNav from '../../components/WeekNav.vue'
import WeekTable from '../../components/WeekTable.vue'
const session = useSession(); const toast = useToast(); const route = useRoute(); const router = useRouter()
const now = weekOf(todayKey())
const weekly = computed(() => route.query.tab === 'weekly')
// Nasa link ang linggo para bumalik dito pagkatapos buksan ang isang class
const week = computed({ get: () => (/^\d{4}-\d\d-\d\d$/.test(route.query.week) ? weekOf(route.query.week) : now), set: w => router.replace({ query: w === now ? {} : { week: w } }) })
const list = ref(null); const f = ref(null); const error = ref(''); const busy = ref(false)
let seq = 0
async function load () {
  if (weekly.value) return
  const n = ++seq
  try { const { data } = await api.get('/classes', { params: { from: week.value, to: shiftDay(week.value, 6) } }); if (n === seq) list.value = data } catch (e) { toast.error(errMsg(e)) }
}
watch([week, weekly], load, { immediate: true })
const items = computed(() => (list.value || []).map(c => ({ ...c, col: c.date })))
// Lunes hanggang Sabado; lalabas lang ang Linggo kapag may class
const cols = computed(() => [0, 1, 2, 3, 4, 5, 6].map(n => shiftDay(week.value, n)).filter((d, n) => n < 6 || items.value.some(c => c.date === d)).map(d => ({ key: d, label: fmtDate(d, { weekday: 'long' }), sub: d === todayKey() ? 'Today' : fmtDate(d, { month: 'short', day: 'numeric' }), on: d === todayKey() })))
const open = () => { error.value = ''; f.value = { title: '', coach: '', coachId: null, date: todayKey(), startTime: '18:00', endTime: '19:00', capacity: 20, regularFee: '', memberFee: '' } }
async function save () {
  busy.value = true; error.value = ''
  try {
    await api.post('/classes', { ...f.value, capacity: Number(f.value.capacity), regularFee: toCents(f.value.regularFee), memberFee: toCents(f.value.memberFee) })
    const w = weekOf(f.value.date); f.value = null; toast.success('Class added.'); if (w === week.value) load(); else week.value = w
  } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
</script>
<template>
  <div class="flex flex-wrap items-center justify-between gap-3"><h1 class="h1"><BIcon name="calendar" class="mr-2 align-[-.15em]" />Classes</h1><button v-if="!weekly" class="btn" @click="open">Post a one-time class</button></div>
  <div class="mt-4 flex flex-wrap gap-2"><RouterLink :to="{ query: {} }" replace :class="['btn btn-sm', !weekly && 'btn-brand']" :aria-current="!weekly || undefined">Classes and sign-ups</RouterLink><RouterLink :to="{ query: { tab: 'weekly' } }" replace :class="['btn btn-sm', weekly && 'btn-brand']" :aria-current="weekly || undefined">Weekly schedule</RouterLink></div>
  <WeeklyEditor v-if="weekly" />
  <template v-else>
    <WeekNav v-model="week" :min="session.isOwner ? undefined : now" />
    <p v-if="list && !list.length" class="mt-6 text-soft">No classes this week. Set up the weekly schedule, or post a one-time class.</p>
    <WeekTable v-if="items.length" class="mt-4" :cols="cols" :items="items">
      <template #item="{ item: c, table }"><RouterLink :to="`/classes/${c._id}`" :class="table ? 'block flex-1 rounded-lg bg-raised px-1 py-2 text-center hover:outline-2 hover:outline-brand' : 'flex items-center justify-between gap-4 px-4 py-3 hover:bg-raised'">
        <span class="min-w-0"><span v-if="!table" class="num block text-sm text-soft">{{ fmtHour(c.startTime) }} to {{ fmtHour(c.endTime) }}</span><span :class="['block font-semibold wrap-anywhere', c.status === 'Cancelled' && 'line-through']">{{ c.title }}</span><span v-if="c.coach" :class="['block text-soft wrap-anywhere', table ? 'text-xs' : 'text-sm']">{{ c.coach }}</span><span v-if="!table" class="num block text-sm text-soft">{{ peso(c.regularFee) }}, member {{ peso(c.memberFee) }}</span></span>
        <span v-if="c.status === 'Cancelled'" class="text-sm font-semibold text-rose">Cancelled</span>
        <span v-else :class="['num font-bold', table ? 'text-base' : 'font-display text-2xl', c.booked >= c.capacity && 'text-sun']">{{ c.booked }}/{{ c.capacity }}</span>
      </RouterLink></template>
    </WeekTable>
    <p v-if="items.length" class="mt-3 text-sm text-soft">Signed up / slots. Open a class to mark attendance, or to edit or cancel that date only.</p>
  </template>
  <Modal v-if="f" title="One-time class" @close="f = null">
    <form class="grid grid-cols-2 gap-4" @submit.prevent="save">
      <ClassFields :f="f"><label class="col-span-2"><span class="label">Date</span><input v-model="f.date" type="date" class="input" :min="todayKey()" required></label></ClassFields>
      <p v-if="error" class="col-span-2 text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-brand col-span-2" :disabled="busy">Post</button>
    </form>
  </Modal>
</template>
