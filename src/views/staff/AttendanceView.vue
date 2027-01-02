<script setup>
import BIcon from '../../components/BIcon.vue'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api, errMsg } from '../../lib/api'
import { todayKey } from '../../lib/format'
import { useSession } from '../../stores/session'
import { useToast } from '../../stores/toast'
import PayrollTab from './PayrollTab.vue'
import EmployeesTab from './EmployeesTab.vue'
const session = useSession(); const toast = useToast(); const route = useRoute(); const router = useRouter()
const TABS = [['daily', 'Daily'], ['payroll', 'Payroll'], ['employees', 'Employees']]
const tab = computed(() => (session.isOwner && TABS.some(t => t[0] === route.query.tab) ? route.query.tab : 'daily'))
const LABEL = { Present: 'Present', 'Half Day': 'Half day', OT: 'With OT', Absent: 'Absent', 'Day Off': 'Day off', 'Vacation Leave': 'Vacation leave', 'Sick Leave': 'Sick leave' }
const date = ref(todayKey()); const rows = ref(null); const busy = ref(false)
let seq = 0
async function load () {
  if (!date.value) return
  const n = ++seq
  try {
    const { data } = await api.get('/attendance', { params: { date: date.value } })
    if (n === seq) rows.value = data.rows.map(r => ({ ...r.employee, saved: r.record, status: r.record?.status || '', otHours: r.record?.otHours || '', remarks: r.record?.remarks || '' }))
  } catch (e) { toast.error(errMsg(e)) }
}
onMounted(load); watch(date, load); watch(tab, t => { if (t === 'daily') { rows.value = null; load() } })
const changed = computed(() => (rows.value || []).filter(r => !r.saved?.locked && (r.status !== (r.saved?.status || '') || (r.status && (r.remarks !== (r.saved?.remarks || '') || (r.status === 'OT' && Number(r.otHours) !== r.saved?.otHours))))))
const allPresent = () => { for (const r of rows.value) if (!r.status) r.status = 'Present' }
async function save () {
  busy.value = true
  try { await api.put('/attendance', { date: date.value, entries: changed.value.map(r => ({ employee: r._id, status: r.status || null, otHours: Number(r.otHours) || 0, remarks: r.remarks })) }); toast.success('Attendance saved.'); await load() } catch (e) { toast.error(errMsg(e)) } finally { busy.value = false }
}
</script>
<template>
  <h1 class="h1"><BIcon name="badge" class="mr-2 align-[-.15em]" />{{ session.isOwner ? 'Attendance and payroll' : 'Staff attendance' }}</h1>
  <div v-if="session.isOwner" class="mt-4 flex flex-wrap gap-2"><button v-for="[k, l] in TABS" :key="k" :class="['btn', tab === k && 'btn-brand']" :aria-pressed="tab === k" @click="router.replace({ query: k === 'daily' ? {} : { tab: k } })">{{ l }}</button></div>
  <PayrollTab v-if="tab === 'payroll'" />
  <EmployeesTab v-else-if="tab === 'employees'" />
  <template v-else>
    <div class="mt-6 flex flex-wrap items-center gap-2"><input v-if="session.isOwner" v-model="date" type="date" class="input !w-auto" aria-label="Date" :max="todayKey()"><p v-else class="text-soft">Today</p><button v-if="rows?.some(r => !r.status)" class="btn" @click="allPresent">Mark all unmarked as present</button></div>
    <p v-if="rows && !rows.length" class="mt-6 text-soft">No employees yet. {{ session.isOwner ? 'Add them under "Employees".' : 'Ask an admin to add them.' }}</p>
    <ul v-if="rows?.length" class="card mt-4 divide-y divide-line">
      <li v-for="r in rows" :key="r._id" class="grid items-center gap-3 px-4 py-3 sm:grid-cols-[1fr_11rem_14rem]">
        <div class="min-w-0"><p class="font-semibold wrap-anywhere">{{ r.name }}</p><p class="text-sm text-soft">{{ r.position }}<template v-if="r.saved?.locked"> (already paid in payroll)</template></p></div>
        <select v-model="r.status" class="input" :aria-label="`Status of ${r.name}`" :disabled="r.saved?.locked"><option value="">Not marked</option><option v-for="(l, k) in LABEL" :key="k" :value="k">{{ l }}</option></select>
        <div v-if="r.status" class="flex gap-2"><input v-if="r.status === 'OT'" v-model="r.otHours" class="input !w-20 shrink-0" inputmode="decimal" placeholder="Hours" :aria-label="`OT hours of ${r.name}`" :disabled="r.saved?.locked"><input v-model="r.remarks" class="input" maxlength="200" placeholder="Note (optional)" :aria-label="`Note for ${r.name}`" :disabled="r.saved?.locked"></div>
      </li>
    </ul>
    <button v-if="rows?.length" class="btn btn-brand mt-4" :disabled="busy || !changed.length" @click="save">{{ changed.length ? `Save (${changed.length} changed)` : 'Save' }}</button>
  </template>
</template>
