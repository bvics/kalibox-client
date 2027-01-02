<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { api, errMsg } from '../../lib/api'
import { fmtDate, todayKey } from '../../lib/format'
import { bestByReps, dayNames, dayOf, fmtItem, fmtResult, groupRecords, keyOf, KINDS, loadTicks, sameName, saveTicks, trend } from '../../lib/training'
import { useSession } from '../../stores/session'
import { useToast } from '../../stores/toast'
import BIcon from '../../components/BIcon.vue'
import Modal from '../../components/Modal.vue'
import RecordForm from '../../components/RecordForm.vue'
import RoutineForm from '../../components/RoutineForm.vue'
import TrendLine from '../../components/TrendLine.vue'
const session = useSession(); const toast = useToast(); const route = useRoute()
const today = todayKey(); const me = session.user._id
const d = ref(null); const error = ref('')
const record = ref(null); const routine = ref(null); const openKey = ref(''); const reps = ref(null); const workoutId = ref('')
const tab = computed(() => (route.query.tab === 'routines' ? 'routines' : 'records'))

async function load () {
  error.value = ''
  try { d.value = (await api.get('/training')).data } catch (e) { error.value = errMsg(e) }
}
onMounted(load)
const groups = computed(() => groupRecords(d.value?.records || []))
const detail = computed(() => groups.value.find(g => g.key === openKey.value))
const byReps = computed(() => (detail.value ? bestByReps(detail.value) : []))
const line = computed(() => detail.value && trend(detail.value, reps.value))
const LOWER = 'Lower is better'
function show (g) {
  openKey.value = g.key
  // Ang bilang ng reps na pinakamaraming tala ang unang ipapakita sa graph
  const n = r => g.list.filter(x => x.reps === r).length
  reps.value = bestByReps(g).map(b => b.reps).reduce((a, r) => (a === null || n(r) > n(a) ? r : a), null)
}
async function saved (r) {
  const edited = !!record.value._id; const before = groups.value.find(g => g.key === keyOf(r))
  record.value = null; await load()
  const g = groups.value.find(x => x.key === keyOf(r))
  if (openKey.value && g) show(g)
  toast.success(!edited && before && g?.prs.has(r._id) ? `New PR! ${r.exercise}: ${fmtResult(r)}` : 'Record saved.')
}
async function removed () {
  record.value = null; await load()
  if (detail.value) show(detail.value); else openKey.value = '' // maaaring isinara na habang naglo-load
  toast.success('Record deleted.')
}

/* ---------- Routines ---------- */
const due = r => r.days.includes(dayOf(today))
const routines = computed(() => (d.value?.routines || []).slice().sort((a, b) => due(b) - due(a)))
const ticks = ref(loadTicks(me, today))
const workout = computed(() => d.value?.routines.find(r => r._id === workoutId.value))
const done = r => (ticks.value[r._id] || []).length
function tick (r, i) {
  const l = ticks.value[r._id] || []
  ticks.value = { ...ticks.value, [r._id]: l.includes(i) ? l.filter(x => x !== i) : [...l, i] }
  saveTicks(me, today, ticks.value)
}
const clear = id => { const { [id]: _, ...rest } = ticks.value; ticks.value = rest; saveTicks(me, today, rest) }
const bestFor = name => groups.value.find(g => sameName(g.name, name))?.best
const fromItem = i => ({ exercise: i.exercise, ...(i.weight && { value: i.weight, unit: i.unit, kind: 'Weight', reps: parseInt(i.reps) || null }) })
// Nag-iba ang mga exercise kaya hindi na tugma ang mga na-check
async function routineSaved (r) { clear(r._id); routine.value = null; await load(); toast.success('Routine saved.') }
async function routineRemoved () { clear(routine.value._id); routine.value = null; await load(); toast.success('Routine deleted.') }
</script>
<template>
  <h1 class="h1"><BIcon name="trophy" class="mr-2 align-[-.15em]" />My Training</h1>
  <p class="mt-2 text-soft">Your personal records and workout plans. Only you can see this page.</p>
  <nav class="mt-5 grid max-w-sm grid-cols-2 gap-2" aria-label="My Training"><RouterLink v-for="[k, t] in [['records', 'Records'], ['routines', 'Routines']]" :key="k" :to="{ query: k === 'records' ? {} : { tab: k } }" replace :class="['btn', tab === k && 'btn-brand']" :aria-current="tab === k ? 'page' : undefined">{{ t }}</RouterLink></nav>
  <div v-if="error" class="mt-6" role="alert"><p>{{ error }}</p><button v-if="!session.viewer" class="btn mt-3" @click="load">Try again</button></div>

  <section v-if="d && tab === 'records'" class="mt-6" aria-label="Records">
    <button class="btn btn-brand" @click="record = {}">Add record</button>
    <p v-if="!groups.length" class="mt-5 text-soft">No records yet. Add your best lift, such as your Back Squat, and the app will track your progress.</p>
    <ul v-else class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <li v-for="g in groups" :key="g.key"><button type="button" class="card flex h-full w-full cursor-pointer flex-col p-4 text-left hover:bg-raised" @click="show(g)">
        <span class="font-semibold wrap-anywhere">{{ g.name }}</span>
        <span class="num mt-1 text-2xl font-bold">{{ fmtResult(g.best) }}</span>
        <span class="mt-1 text-sm text-soft">{{ fmtDate(g.best.date) }}<template v-if="g.gain">, <span class="font-semibold text-mint">{{ g.gain }}</span></template></span>
      </button></li>
    </ul>
  </section>

  <section v-else-if="d" class="mt-6" aria-label="Routines">
    <button v-if="routines.length < d.limits.routines" class="btn btn-brand" @click="routine = {}">New routine</button>
    <p v-if="!routines.length" class="mt-5 text-soft">No routines yet. Plan the exercises, sets, and reps for each day you train.</p>
    <ul v-else class="mt-4 grid items-start gap-3 md:grid-cols-2">
      <li v-for="r in routines" :key="r._id" :class="['card p-4', due(r) && 'outline-2 -outline-offset-2 outline-brand']">
        <div class="flex items-start justify-between gap-3"><div class="min-w-0"><h2 class="h2 wrap-anywhere">{{ r.name }}</h2><p class="text-sm text-soft">{{ r.days.length ? dayNames(r.days) : 'Any day' }}<strong v-if="due(r)" class="text-brand"> (today)</strong></p></div><button type="button" class="-m-1 grid size-10 shrink-0 cursor-pointer place-items-center text-soft hover:text-fg" :aria-label="`Edit ${r.name}`" @click="routine = r"><BIcon name="pencil" /></button></div>
        <ul class="mt-3 divide-y divide-line text-sm"><li v-for="(i, k) in r.items" :key="k" class="flex justify-between gap-3 py-1.5"><span class="min-w-0 wrap-anywhere">{{ i.exercise }}</span><span class="num max-w-[55%] shrink-0 text-right wrap-anywhere text-soft">{{ fmtItem(i) }}</span></li></ul>
        <p v-if="r.note" class="mt-2 text-sm whitespace-pre-line wrap-anywhere text-soft">{{ r.note }}</p>
        <button type="button" class="btn mt-4 w-full" @click="workoutId = r._id">{{ done(r) === r.items.length ? 'Workout done' : done(r) ? `Continue workout (${done(r)} of ${r.items.length})` : 'Start workout' }}</button>
      </li>
    </ul>
  </section>

  <!-- Isang dialog lang ang bukas: nagtatago ang detalye habang nasa form -->
  <RecordForm v-if="record" :start="record" :records="d.records" @close="record = null" @done="saved" @removed="removed" />
  <RoutineForm v-else-if="routine" :start="routine" :records="d.records" :max="d.limits.items" @close="routine = null" @done="routineSaved" @removed="routineRemoved" />
  <Modal v-else-if="detail" :title="detail.name" @close="openKey = ''">
    <p class="num text-2xl font-bold">{{ fmtResult(detail.best) }}</p>
    <p class="text-sm text-soft">{{ KINDS[detail.kind] }}, {{ fmtDate(detail.best.date) }}</p>
    <fieldset v-if="byReps.length > 1" class="mt-4"><legend class="label">Best for each number of reps</legend><div class="flex flex-wrap gap-2"><label v-for="b in byReps" :key="b.reps" class="btn btn-sm num has-checked:border-brand has-checked:bg-brand has-checked:text-white has-focus-visible:outline-2"><input v-model="reps" type="radio" name="reps" :value="b.reps" class="sr-only">{{ b.label }}: {{ b.best.value }} {{ b.best.unit }}</label></div></fieldset>
    <TrendLine v-if="line.points.length > 1" class="mt-5" :points="line.points" :format="line.format" :label="`Progress of ${detail.name}`" :note="detail.kind === 'Time' ? LOWER : ''" />
    <p v-else class="mt-4 text-sm text-soft">Add a record from another day to see your progress here.</p>
    <button type="button" class="btn btn-brand mt-5 w-full" @click="record = { exercise: detail.name, kind: detail.kind, unit: detail.list[0].unit }">Add record</button>
    <h3 class="mt-6 font-semibold">History</h3>
    <ul class="mt-1 divide-y divide-line"><li v-for="r in detail.list" :key="r._id" class="flex items-start justify-between gap-3 py-2.5 text-sm"><div class="min-w-0"><p class="num font-semibold">{{ fmtResult(r) }}<span v-if="detail.prs.has(r._id)" class="ml-2 rounded bg-[#198754] px-1.5 py-0.5 text-xs text-white">PR</span></p><p class="text-soft">{{ fmtDate(r.date) }}</p><p v-if="r.note" class="mt-0.5 whitespace-pre-line wrap-anywhere">{{ r.note }}</p></div><button type="button" class="-my-1 grid size-10 shrink-0 cursor-pointer place-items-center text-soft hover:text-fg" :aria-label="`Edit ${fmtResult(r)}, ${fmtDate(r.date)}`" @click="record = r"><BIcon name="pencil" /></button></li></ul>
  </Modal>
  <Modal v-else-if="workout" :title="workout.name" @close="workoutId = ''">
    <p v-if="workout.note" class="mb-3 text-sm whitespace-pre-line wrap-anywhere text-soft">{{ workout.note }}</p>
    <ul class="divide-y divide-line"><li v-for="(i, k) in workout.items" :key="k" class="flex items-center justify-between gap-3 py-2">
      <label class="flex min-h-11 min-w-0 cursor-pointer items-center gap-3"><input type="checkbox" class="size-5 shrink-0 accent-brand" :checked="(ticks[workout._id] || []).includes(k)" @change="tick(workout, k)"><span class="min-w-0"><span class="block font-semibold wrap-anywhere">{{ i.exercise }}</span><span class="num block text-sm wrap-anywhere text-soft">{{ fmtItem(i) }}<template v-if="bestFor(i.exercise)"><br>Best: {{ fmtResult(bestFor(i.exercise)) }}</template></span></span></label>
      <button type="button" class="btn btn-sm shrink-0" :aria-label="`Add record for ${i.exercise}`" @click="record = fromItem(i)">Add record</button>
    </li></ul>
    <p class="mt-4 text-sm text-soft" role="status">{{ done(workout) === workout.items.length ? 'Workout done. Great job!' : `${done(workout)} of ${workout.items.length} done. The checks clear tomorrow.` }}</p>
    <button type="button" class="btn btn-brand mt-4 w-full" @click="workoutId = ''">Close</button>
  </Modal>
</template>
