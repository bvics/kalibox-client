<script setup>
import { nextTick, ref } from 'vue'
import Modal from './Modal.vue'
import BIcon from './BIcon.vue'
import { api, errMsg } from '../lib/api'
import { WEEKDAYS } from '../lib/format'
import { names } from '../lib/training'
const props = defineProps({ start: { type: Object, required: true }, records: { type: Array, required: true }, max: { type: Number, required: true } })
const emit = defineEmits(['close', 'done', 'removed'])
const s = props.start; let n = 0
const unit = props.records.find(r => r.unit)?.unit || 'kg'
const row = i => ({ id: ++n, exercise: i?.exercise || '', sets: String(i?.sets || 3), reps: i?.reps || '', weight: i?.weight ? String(i.weight) : '', unit: i?.unit || unit })
const f = ref({ name: s.name || '', days: [...(s.days || [])], note: s.note || '', items: s.items ? s.items.map(row) : [row()] })
const busy = ref(false); const error = ref(''); const rows = ref(null)
const list = names(props.records)
async function add () { f.value.items.push(row({ unit: f.value.items.at(-1)?.unit, sets: 3 })); await nextTick(); rows.value.lastElementChild.querySelector('input').focus() }
function move (i, by) { const l = f.value.items; l.splice(i + by, 0, l.splice(i, 1)[0]) }
async function save () {
  error.value = ''; const items = []
  for (const i of f.value.items) {
    const weight = i.weight.trim() ? Number(i.weight.replace(',', '.')) : null
    if (weight !== null && !(weight > 0)) { error.value = `Enter a valid weight for ${i.exercise}, or leave it blank.`; return }
    if (!/^\d+$/.test(i.sets.trim())) { error.value = `Enter the sets of ${i.exercise} as a whole number.`; return }
    items.push({ exercise: i.exercise, sets: Number(i.sets), reps: i.reps, weight, unit: i.unit })
  }
  busy.value = true; const b = { name: f.value.name, days: f.value.days, note: f.value.note, items }
  try { emit('done', (await (s._id ? api.put(`/training/routines/${s._id}`, b) : api.post('/training/routines', b))).data) } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
async function remove () {
  if (!confirm(`Delete the routine ${s.name}? Your records will stay.`)) return
  busy.value = true; error.value = ''
  try { await api.delete(`/training/routines/${s._id}`); emit('removed') } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
</script>
<template>
  <Modal :title="s._id ? 'Edit routine' : 'New routine'" @close="emit('close')">
    <form class="grid gap-4" @submit.prevent="save">
      <label><span class="label">Routine name</span><input v-model="f.name" class="input" required maxlength="60" placeholder="Leg Day"></label>
      <fieldset><legend class="label">Days (optional)</legend><div class="grid grid-cols-4 gap-1.5 min-[360px]:grid-cols-7"><label v-for="d in WEEKDAYS" :key="d.day" class="btn min-h-10 px-0 text-xs has-checked:border-brand has-checked:bg-brand has-checked:text-white has-focus-visible:outline-2"><input v-model="f.days" type="checkbox" :value="d.day" :aria-label="d.name" class="sr-only">{{ d.short }}</label></div></fieldset>
      <datalist id="exercises"><option v-for="x in list" :key="x" :value="x" /></datalist>
      <ol ref="rows" class="grid gap-3">
        <li v-for="(i, k) in f.items" :key="i.id" class="grid gap-3 rounded-lg border border-line p-3">
          <div class="flex items-center justify-between gap-2"><h3 class="font-semibold">Exercise {{ k + 1 }}</h3><div class="-my-1 flex text-soft">
            <button type="button" class="grid size-10 cursor-pointer place-items-center hover:text-fg disabled:opacity-30" :disabled="!k" :aria-label="`Move exercise ${k + 1} up`" @click="move(k, -1)"><BIcon name="up" /></button>
            <button type="button" class="grid size-10 cursor-pointer place-items-center hover:text-fg disabled:opacity-30" :disabled="k === f.items.length - 1" :aria-label="`Move exercise ${k + 1} down`" @click="move(k, 1)"><BIcon name="down" /></button>
            <button type="button" class="grid size-10 cursor-pointer place-items-center hover:text-rose disabled:opacity-30" :disabled="f.items.length === 1" :aria-label="`Remove exercise ${k + 1}`" @click="f.items.splice(k, 1)"><BIcon name="trash" /></button>
          </div></div>
          <input v-model="i.exercise" class="input" list="exercises" required maxlength="60" autocomplete="off" :aria-label="`Exercise ${k + 1} name`" placeholder="Choose or type your own">
          <div class="grid grid-cols-2 gap-2">
            <label><span class="label">Sets</span><input v-model="i.sets" class="input" inputmode="numeric" required maxlength="2"></label>
            <label><span class="label">Reps or time</span><input v-model="i.reps" class="input" maxlength="20" placeholder="5 or 60 sec"></label>
            <label><span class="label">Weight (optional)</span><input v-model="i.weight" class="input" inputmode="decimal" maxlength="7"></label>
            <label><span class="label">Unit</span><select v-model="i.unit" class="input"><option>kg</option><option>lb</option></select></label>
          </div>
        </li>
      </ol>
      <button v-if="f.items.length < max" type="button" class="btn" @click="add">Add exercise</button>
      <label><span class="label">Note (optional)</span><textarea v-model="f.note" class="input" rows="2" maxlength="200"></textarea></label>
      <p v-if="error" class="text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-brand" :disabled="busy">Save</button>
      <button v-if="s._id" type="button" class="btn text-rose" :disabled="busy" @click="remove"><BIcon name="trash" />Delete routine</button>
    </form>
  </Modal>
</template>
