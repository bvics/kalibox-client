<script setup>
import { computed, onMounted, ref } from 'vue'
import { api } from '../lib/api'
import { useSession } from '../stores/session'
// Mga field na pareho sa isang class at sa weekly schedule
const props = defineProps({ f: { type: Object, required: true }, titles: { type: Array, default: () => [] } })
const session = useSession(); const coaches = ref(null)
onMounted(async () => { try { coaches.value = (await api.get('/classes/coaches')).data } catch { coaches.value = [] } })
// Kasama ang kasalukuyang coach kahit wala na sa listahan. Ang 'old' ay dating pangalan na walang commission.
const options = computed(() => { const x = props.f; const list = coaches.value || []; return x.coachId && !list.some(c => c._id === x.coachId) ? [...list, { _id: x.coachId, name: x.coach }] : list })
const old = props.f.coachId ? '' : props.f.coach
const pick = computed({ get: () => props.f.coachId || (props.f.coach ? 'old' : ''), set: v => { props.f.coachId = v && v !== 'old' ? v : null; props.f.coach = v === 'old' ? old : options.value.find(c => c._id === v)?.name || '' } })
</script>
<template>
  <label class="col-span-2"><span class="label">Class</span><input v-model="f.title" class="input" list="kinds" maxlength="60" placeholder="E.g. Hybrid, Advanced" required></label><datalist id="kinds"><option v-for="t in titles" :key="t" :value="t" /></datalist>
  <div class="col-span-2"><label><span class="label">Coach (optional)</span><select v-model="pick" class="input"><option value="">No coach</option><option v-if="old" value="old">{{ old }} (no commission)</option><option v-for="c in options" :key="c._id" :value="c._id">{{ c.name }}</option></select></label>
    <p v-if="coaches && !coaches.length" class="mt-1 text-sm text-soft">No coaches yet. {{ session.isOwner ? 'Add them in Attendance and payroll, Employees.' : 'An admin can add them in Employees.' }}</p></div>
  <slot />
  <label><span class="label">Start</span><input v-model="f.startTime" type="time" class="input" required></label>
  <label><span class="label">End</span><input v-model="f.endTime" type="time" class="input" required></label>
  <label><span class="label">Regular fee (₱)</span><input v-model="f.regularFee" class="input" inputmode="decimal" required></label>
  <label><span class="label">Member fee (₱)</span><input v-model="f.memberFee" class="input" inputmode="decimal" required></label>
  <p class="col-span-2 -mt-2 text-sm text-soft">Enter 0 if the class is free.</p>
  <label class="col-span-2"><span class="label">Number of slots</span><input v-model="f.capacity" type="number" min="1" max="500" class="input" required></label>
</template>
