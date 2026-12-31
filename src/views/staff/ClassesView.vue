<script setup>
import BIcon from '../../components/BIcon.vue'
import { computed, onMounted, ref } from 'vue'
import { api, errMsg } from '../../lib/api'
import { peso, fmtDay, fmtHour, todayKey, toCents } from '../../lib/format'
import { useSession } from '../../stores/session'
import { useToast } from '../../stores/toast'
import Modal from '../../components/Modal.vue'
const session = useSession(); const toast = useToast()
const list = ref(null); const past = ref(false); const f = ref(null); const error = ref(''); const busy = ref(false)
const shift = n => { const d = new Date(`${todayKey()}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
async function load () {
  try {
    const params = past.value ? { from: shift(-30), to: shift(-1) } : { from: todayKey(), to: shift(90) }
    const { data } = await api.get('/classes', { params })
    list.value = past.value ? data.reverse() : data
  } catch (e) { toast.error(errMsg(e)) }
}
onMounted(load)
const days = computed(() => Object.entries(Object.groupBy ? Object.groupBy(list.value || [], c => c.date) : (list.value || []).reduce((o, c) => { (o[c.date] ||= []).push(c); return o }, {})))
const open = () => { error.value = ''; f.value = { title: '', coach: '', date: todayKey(), startTime: '18:00', endTime: '19:00', capacity: 20, regularFee: '', memberFee: '', weeks: 1 } }
async function save () {
  busy.value = true; error.value = ''
  try {
    const { data } = await api.post('/classes', { ...f.value, capacity: Number(f.value.capacity), weeks: Number(f.value.weeks), regularFee: toCents(f.value.regularFee), memberFee: toCents(f.value.memberFee) })
    f.value = null; past.value = false; toast.success(data.length > 1 ? `Naidagdag ang ${data.length} classes.` : 'Naidagdag ang class.'); load()
  } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
</script>
<template>
  <div class="flex flex-wrap items-center justify-between gap-3"><h1 class="h1"><BIcon name="calendar" class="mr-2 align-[-.15em]" />Classes</h1><div class="flex gap-2"><button v-if="session.isOwner" class="btn" @click="past = !past; load()">{{ past ? 'Paparating' : 'Nakaraan' }}</button><button class="btn btn-brand" @click="open">Mag-post ng class</button></div></div>
  <p v-if="list && !list.length" class="mt-6 text-soft">{{ past ? 'Walang class sa nakaraang 30 araw.' : 'Wala pang naka-schedule. Mag-post ng class para makapag-sign up ang members.' }}</p>
  <section v-for="[date, items] in days" :key="date" class="mt-8">
    <h2 class="h2">{{ fmtDay(date) }}</h2>
    <ul class="card mt-3 divide-y divide-line overflow-hidden"><li v-for="c in items" :key="c._id"><RouterLink :to="`/classes/${c._id}`" class="grid grid-cols-[1fr_auto] items-center gap-4 px-4 py-3 hover:bg-raised sm:grid-cols-[9rem_1fr_auto]">
      <span class="num hidden text-soft sm:block">{{ fmtHour(c.startTime) }}</span>
      <span class="min-w-0"><span :class="['block break-words font-semibold', c.status === 'Cancelled' && 'line-through']">{{ c.title }}</span><span class="text-sm text-soft"><span class="sm:hidden">{{ fmtHour(c.startTime) }}. </span>{{ c.coach }} {{ peso(c.regularFee) }}, member {{ peso(c.memberFee) }}</span></span>
      <span v-if="c.status === 'Cancelled'" class="text-sm font-semibold text-rose">Cancelled</span>
      <span v-else :class="['num font-display text-2xl font-bold', c.booked >= c.capacity && 'text-sun']">{{ c.booked }}/{{ c.capacity }}</span>
    </RouterLink></li></ul>
  </section>
  <Modal v-if="f" title="Bagong class" @close="f = null">
    <form class="grid grid-cols-2 gap-4" @submit.prevent="save">
      <label class="col-span-2"><span class="label">Class</span><input v-model="f.title" class="input" list="kinds" maxlength="60" placeholder="Boxing, Zumba, CrossFit…" required><datalist id="kinds"><option>Boxing</option><option>Zumba</option><option>CrossFit</option></datalist></label>
      <label class="col-span-2 sm:col-span-1"><span class="label">Coach</span><input v-model="f.coach" class="input" maxlength="60"></label>
      <label class="col-span-2 sm:col-span-1"><span class="label">Petsa</span><input v-model="f.date" type="date" class="input" :min="todayKey()" required></label>
      <label><span class="label">Simula</span><input v-model="f.startTime" type="time" class="input" required></label>
      <label><span class="label">Tapos</span><input v-model="f.endTime" type="time" class="input" required></label>
      <label><span class="label">Regular fee (₱)</span><input v-model="f.regularFee" class="input" inputmode="decimal" required></label>
      <label><span class="label">Member fee (₱)</span><input v-model="f.memberFee" class="input" inputmode="decimal" required></label>
      <label><span class="label">Ilang slots</span><input v-model="f.capacity" type="number" min="1" max="500" class="input" required></label>
      <label><span class="label">Ulitin linggo-linggo</span><select v-model="f.weeks" class="input"><option :value="1">Isang beses lang</option><option v-for="n in [2, 4, 8, 12]" :key="n" :value="n">{{ n }} linggo</option></select></label>
      <p v-if="error" class="col-span-2 text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-brand col-span-2" :disabled="busy">I-post</button>
    </form>
  </Modal>
</template>
