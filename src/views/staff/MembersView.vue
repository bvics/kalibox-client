<script setup>
import BIcon from '../../components/BIcon.vue'
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { api, errMsg } from '../../lib/api'
import { peso, fmtDate, todayKey } from '../../lib/format'
import { useToast } from '../../stores/toast'
import { useAlerts } from '../../stores/alerts'
import { useSession } from '../../stores/session'
import Modal from '../../components/Modal.vue'
import PlanTags from '../../components/PlanTags.vue'
import StatusBadge from '../../components/StatusBadge.vue'
import TempPassword from '../../components/TempPassword.vue'
const router = useRouter(); const toast = useToast(); const alerts = useAlerts(); const session = useSession()
const q = ref(''); const status = ref(''); const page = ref(1); const data = ref(null)
const adding = ref(false); const f = ref({}); const error = ref(''); const busy = ref(false); const made = ref(null)
let seq = 0; let timer
async function load () {
  const n = ++seq
  try { const r = await api.get('/members', { params: { q: q.value, status: status.value, page: page.value } }); if (n === seq) data.value = r.data } catch (e) { toast.error(errMsg(e)) }
}
watch(q, () => { clearTimeout(timer); timer = setTimeout(() => { page.value = 1; load() }, 250) })
watch(status, () => { page.value = 1; load() })
onMounted(load)
const go = d => { page.value += d; load() }
async function add () {
  busy.value = true; error.value = ''
  try { const { data: d } = await api.post('/members', { ...f.value, validUntil: f.value.validUntil || undefined, monthlyUntil: f.value.monthlyUntil || undefined }); adding.value = false; made.value = d } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
</script>
<template>
  <div class="flex flex-wrap items-center justify-between gap-3"><h1 class="h1"><BIcon name="people" class="mr-2 align-[-.15em]" />Members</h1><button class="btn btn-brand" @click="f = { name: '', phone: '', notes: '', student: false, validUntil: '', monthlyUntil: '' }; error = ''; adding = true">Add member</button></div>
  <RouterLink to="/members/registrations" :class="['mt-4 flex min-h-11 items-center justify-between gap-3 rounded-xl px-4 py-2', alerts.data.pendingRegistrations ? 'bg-sun font-semibold text-ink' : 'border border-line bg-panel text-soft hover:text-fg']">
    <span>{{ alerts.data.pendingRegistrations ? `${alerts.data.pendingRegistrations} ${alerts.data.pendingRegistrations === 1 ? 'registration' : 'registrations'} waiting for approval` : 'Registrations' }}</span><span class="underline">View</span>
  </RouterLink>
  <div class="mt-4 grid gap-2 sm:grid-cols-[1fr_14rem]">
    <label><span class="sr-only">Search</span><input v-model="q" type="search" class="input" placeholder="Name, mobile, or KB no."></label>
    <label><span class="sr-only">Status</span><select v-model="status" class="input"><option value="">All statuses</option><option value="active">Active</option><option value="expiring">Expiring soon</option><option value="expired">Expired</option><option value="none">No membership</option><option value="monthly">On a monthly plan</option><option value="monthly-expired">Monthly plan expired</option><option value="student">Students</option></select></label>
  </div>
  <template v-if="data">
    <p v-if="!data.members.length" class="mt-6 text-soft">{{ q || status ? 'No matches.' : 'No members yet. Add the first one.' }}</p>
    <ul v-else class="card mt-4 divide-y divide-line overflow-hidden">
      <li v-for="m in data.members" :key="m._id"><RouterLink :to="`/members/${m._id}`" class="grid grid-cols-[1fr_auto] items-center gap-x-4 px-4 py-3 hover:bg-raised sm:grid-cols-[1fr_13rem_7rem]">
        <span class="min-w-0"><span class="block break-words font-semibold">{{ m.name }} <span v-if="!m.isActive" class="text-sm text-rose">(deactivated)</span></span><span class="text-sm text-soft">{{ m.memberNo }}, {{ m.phone }}</span><PlanTags class="block" :m="m.membership" /></span>
        <span class="text-right sm:text-left"><StatusBadge :status="m.membership.status" /><span v-if="m.membership.validUntil" class="block text-sm text-soft">{{ fmtDate(m.membership.validUntil) }}</span></span>
        <span class="num hidden text-right text-sm sm:block">{{ peso(m.walletBalance) }}</span>
      </RouterLink></li>
    </ul>
    <div v-if="data.total > 50" class="mt-4 flex items-center justify-between text-sm text-soft"><button class="btn btn-sm" :disabled="page === 1" @click="go(-1)">Previous</button><span class="num">Page {{ page }} of {{ Math.ceil(data.total / 50) }}</span><button class="btn btn-sm" :disabled="page * 50 >= data.total" @click="go(1)">Next</button></div>
  </template>
  <Modal v-if="adding" title="New member" @close="adding = false">
    <form class="grid gap-4" @submit.prevent="add">
      <label><span class="label">Full name</span><input v-model="f.name" class="input" maxlength="80" required></label>
      <label><span class="label">Mobile number (used to log in)</span><input v-model="f.phone" class="input" inputmode="tel" placeholder="09XXXXXXXXX" required></label>
      <label><span class="label">Notes (optional, visible to staff only)</span><input v-model="f.notes" class="input" maxlength="300"></label>
      <label class="flex min-h-11 items-center gap-3"><input v-model="f.student" type="checkbox" class="size-5 accent-brand">Student (check their school ID)</label>
      <label v-if="session.isOwner"><span class="label">Current expiration (for existing members)</span><input v-model="f.validUntil" type="date" class="input"><span class="mt-1 block text-sm text-soft">{{ f.validUntil && f.validUntil < todayKey() ? 'This date has passed: the member will show as Expired.' : 'No payment will be recorded. Leave blank for new members.' }}</span></label>
      <label v-if="session.isOwner"><span class="label">Monthly plan until (already paid before this app)</span><input v-model="f.monthlyUntil" type="date" class="input"></label>
      <p v-if="error" class="text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-brand" :disabled="busy">Save</button>
    </form>
  </Modal>
  <TempPassword v-if="made" :name="made.member.name" :login="made.member.phone" :password="made.tempPassword" @close="router.push(`/members/${made.member._id}`)" />
</template>
