<script setup>
// Ang weekly schedule na inuulit linggo-linggo; staff at admin ang nag-e-edit
import { computed, onMounted, ref } from 'vue'
import { api, errMsg } from '../lib/api'
import { fmtHour, fromCents, toCents, WEEKDAYS } from '../lib/format'
import { useToast } from '../stores/toast'
import BIcon from './BIcon.vue'
import ClassFields from './ClassFields.vue'
import Modal from './Modal.vue'
import WeekTable from './WeekTable.vue'
const emit = defineEmits(['count'])
const toast = useToast()
const list = ref(null); const f = ref(null); const error = ref(''); const busy = ref(false)
const cols = WEEKDAYS.map(d => ({ key: d.day, label: d.name }))
const items = computed(() => (list.value || []).map(x => ({ ...x, col: x.day })))
const titles = computed(() => [...new Set(items.value.map(x => x.title))])
async function load () { try { list.value = (await api.get('/classes/weekly')).data; emit('count', list.value.length) } catch (e) { toast.error(errMsg(e)) } }
onMounted(load)
// Ang presyo at slots ay kinukuha sa huling inilagay, para hindi paulit-ulit
let last = { capacity: 20, regularFee: '', memberFee: '' }
function add (day, row) { error.value = ''; f.value = { title: '', coach: '', coachId: null, startTime: row?.startTime || '07:30', endTime: row?.endTime || '08:30', ...last, days: day === undefined ? [1, 2, 3, 4, 5] : [day] } }
function edit (x) { error.value = ''; f.value = { id: x._id, day: x.day, title: x.title, coach: x.coach, coachId: x.coachId || null, startTime: x.startTime, endTime: x.endTime, capacity: x.capacity, regularFee: fromCents(x.regularFee), memberFee: fromCents(x.memberFee), days: [x.day] } }
const keptNote = n => (n ? ` ${n} ${n === 1 ? 'class' : 'classes'} with sign-ups or separate changes stayed the same.` : '')
async function run (fn, ok) {
  busy.value = true; error.value = ''
  try { const { data } = await fn(); f.value = null; toast.success(ok + keptNote(data.kept)); await load() } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
function save () {
  const { id, day, ...x } = f.value
  last = { capacity: x.capacity, regularFee: x.regularFee, memberFee: x.memberFee }
  const body = { ...x, capacity: Number(x.capacity), regularFee: toCents(x.regularFee), memberFee: toCents(x.memberFee) }
  run(() => (id ? api.put(`/classes/weekly/${id}`, body) : api.post('/classes/weekly', body)), 'Schedule saved.')
}
const names = days => WEEKDAYS.filter(d => days.includes(d.day)).map(d => d.short).join(', ')
const remove = () => { if (confirm(`Remove this class from the weekly schedule (${names(f.value.days)})?`)) run(() => api.post(`/classes/weekly/${f.value.id}/remove`, { days: f.value.days }), 'Removed from the schedule.') }
</script>
<template>
  <div class="mt-4 flex flex-wrap items-center justify-between gap-3"><p class="max-w-prose text-soft">This repeats every week. Members can sign up for classes in the next 2 weeks.</p><button class="btn btn-brand" @click="add()">Add class</button></div>
  <p v-if="list && !list.length" class="mt-6 text-soft">The weekly schedule is empty. Press Add class to start.</p>
  <WeekTable v-if="list?.length" class="mt-4" :cols="cols" :items="items" edit>
    <template #item="{ item, table }"><button :class="table ? 'min-h-11 flex-1 rounded-lg bg-raised px-1 py-2 text-center hover:outline-2 hover:outline-brand' : 'flex min-h-11 w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-raised'" class="cursor-pointer" :aria-label="table ? `Edit ${item.title}, ${cols.find(c => c.key === item.day).label} ${fmtHour(item.startTime)}` : undefined" @click="edit(item)">
      <span class="min-w-0"><span class="block font-semibold wrap-anywhere">{{ item.title }}</span><span v-if="item.coach" :class="['block text-soft wrap-anywhere', table ? 'text-xs' : 'text-sm']">{{ item.coach }}</span></span>
      <span v-if="!table" class="num shrink-0 text-sm text-soft">{{ fmtHour(item.startTime) }} to {{ fmtHour(item.endTime) }}</span>
    </button></template>
    <template #empty="{ col, row }"><button class="grid min-h-11 flex-1 cursor-pointer place-items-center rounded-lg text-lg text-soft hover:bg-raised hover:text-fg" :aria-label="`Add class, ${col.label} ${fmtHour(row.startTime)}`" @click="add(col.key, row)">+</button></template>
    <template #day="{ col }"><button class="btn btn-sm" :aria-label="`Add class on ${col.label}`" @click="add(col.key)">Add</button></template>
  </WeekTable>
  <Modal v-if="f" :title="f.id ? 'Edit weekly class' : 'Add weekly class'" @close="f = null">
    <form class="grid grid-cols-2 gap-4" @submit.prevent="save">
      <ClassFields :f="f" :titles="titles">
        <fieldset class="col-span-2"><legend class="label">Days</legend><div class="flex flex-wrap gap-2"><label v-for="d in WEEKDAYS" :key="d.day" class="btn btn-sm cursor-pointer has-checked:border-brand has-checked:bg-brand has-checked:text-white has-focus-visible:outline-2"><input v-model="f.days" type="checkbox" :value="d.day" :disabled="f.day === d.day" class="sr-only" :aria-label="d.name">{{ d.short }}</label></div>
          <p v-if="f.id" class="mt-2 text-sm text-soft">Choose more days to change or add the same class there too.</p></fieldset>
      </ClassFields>
      <p v-if="error" class="col-span-2 text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-brand col-span-2" :disabled="busy || !f.days.length">Save</button>
      <button v-if="f.id" type="button" class="btn col-span-2 text-rose" :disabled="busy" @click="remove">Remove from {{ names(f.days) }}</button>
    </form>
  </Modal>
</template>
