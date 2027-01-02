<script setup>
import { ref, watch } from 'vue'
import Modal from './Modal.vue'
import { api, errMsg, newRequestId } from '../lib/api'
import { todayKey } from '../lib/format'
import { KINDS, kindOf, names } from '../lib/training'
// start: ang itatamang tala (may _id), o mga panimulang laman
const props = defineProps({ start: { type: Object, required: true }, records: { type: Array, required: true } })
const emit = defineEmits(['close', 'done', 'removed'])
const s = props.start; const today = todayKey(); const rid = newRequestId()
const timed = ['Time', 'Hold'].includes(s.kind) && s.value
const f = ref({
  exercise: s.exercise || '', kind: s.kind || kindOf(s.exercise || '', props.records) || 'Weight', date: s.date || today, note: s.note || '',
  value: s.value && !timed ? String(s.value) : '', min: timed ? String(Math.floor(s.value / 60)) : '', sec: timed ? String(s.value % 60) : '',
  unit: s.unit || props.records.find(r => r.unit)?.unit || 'kg', reps: s.reps ? String(s.reps) : ''
})
const busy = ref(false); const error = ref('')
// Kusang napipili ang uri kapag kilala ang exercise
watch(() => f.value.exercise, n => { const k = kindOf(n, props.records); if (k && !s._id) f.value.kind = k })
const list = names(props.records)
const int = v => (/^\d+$/.test(v.trim()) ? Number(v) : NaN)
function read () {
  const { exercise, kind, date, note, unit } = f.value; const b = { exercise, kind, date, note }
  if (kind === 'Weight') {
    const value = Number(f.value.value.replace(',', '.'))
    if (!(value > 0)) throw new Error('Enter a valid weight.')
    return { ...b, value, unit, reps: int(f.value.reps) }
  }
  if (kind === 'Reps') return { ...b, value: int(f.value.value) }
  const [m, sec] = [int(f.value.min || '0'), int(f.value.sec || '0')]
  if (Number.isNaN(m) || !(sec < 60)) throw new Error('Enter the minutes, and the seconds from 0 to 59.')
  if (!m && !sec) throw new Error('Enter the time.')
  return { ...b, value: m * 60 + sec }
}
async function save () {
  error.value = ''
  let b; try { b = read() } catch (e) { error.value = e.message; return }
  if (Number.isNaN(b.reps) || Number.isNaN(b.value)) { error.value = 'Enter the reps as a whole number.'; return }
  busy.value = true
  try { emit('done', (await (s._id ? api.put(`/training/records/${s._id}`, b) : api.post('/training/records', { ...b, requestId: rid }))).data) } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
async function remove () {
  if (!confirm('Delete this record? This cannot be undone.')) return
  busy.value = true; error.value = ''
  try { await api.delete(`/training/records/${s._id}`); emit('removed') } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
</script>
<template>
  <Modal :title="s._id ? 'Edit record' : 'Add record'" @close="emit('close')">
    <form class="grid gap-4" @submit.prevent="save">
      <label><span class="label">Exercise</span><input v-model="f.exercise" class="input" list="exercises" required maxlength="60" autocomplete="off" placeholder="Choose or type your own"></label>
      <datalist id="exercises"><option v-for="n in list" :key="n" :value="n" /></datalist>
      <label><span class="label">What to record</span><select v-model="f.kind" class="input"><option v-for="(t, k) in KINDS" :key="k" :value="k">{{ t }}</option></select></label>
      <div v-if="f.kind === 'Weight'" class="grid grid-cols-[1fr_4.5rem_1fr] gap-2">
        <label><span class="label">Weight</span><input v-model="f.value" class="input" inputmode="decimal" required maxlength="7"></label>
        <label><span class="label">Unit</span><select v-model="f.unit" class="input"><option>kg</option><option>lb</option></select></label>
        <label><span class="label">Reps</span><input v-model="f.reps" class="input" inputmode="numeric" required maxlength="4"></label>
      </div>
      <label v-else-if="f.kind === 'Reps'"><span class="label">Reps</span><input v-model="f.value" class="input" inputmode="numeric" required maxlength="5"></label>
      <div v-else class="grid grid-cols-2 gap-2">
        <label><span class="label">Minutes</span><input v-model="f.min" class="input" inputmode="numeric" maxlength="3" placeholder="0"></label>
        <label><span class="label">Seconds</span><input v-model="f.sec" class="input" inputmode="numeric" maxlength="2" placeholder="0"></label>
      </div>
      <label><span class="label">Date</span><input v-model="f.date" type="date" class="input" required :max="today"></label>
      <label><span class="label">Note (optional)</span><textarea v-model="f.note" class="input" rows="2" maxlength="200"></textarea></label>
      <p v-if="error" class="text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-brand" :disabled="busy">Save</button>
      <button v-if="s._id" type="button" class="btn text-rose" :disabled="busy" @click="remove"><BIcon name="trash" />Delete record</button>
    </form>
  </Modal>
</template>
<script>
import BIcon from './BIcon.vue'
export default { components: { BIcon } }
</script>
