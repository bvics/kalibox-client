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
  try { const { data: d } = await api.post('/members', { ...f.value, validUntil: f.value.validUntil || undefined }); adding.value = false; made.value = d } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
</script>
<template>
  <div class="flex flex-wrap items-center justify-between gap-3"><h1 class="h1"><BIcon name="people" class="mr-2 align-[-.15em]" />Members</h1><button class="btn btn-brand" @click="f = { name: '', phone: '', notes: '', validUntil: '' }; error = ''; adding = true">Magdagdag ng member</button></div>
  <RouterLink to="/members/registrations" :class="['mt-4 flex min-h-11 items-center justify-between gap-3 rounded-xl px-4 py-2', alerts.data.pendingRegistrations ? 'bg-sun font-semibold text-ink' : 'border border-line bg-panel text-soft hover:text-fg']">
    <span>{{ alerts.data.pendingRegistrations ? `${alerts.data.pendingRegistrations} nag-register, naghihintay ng approval` : 'Mga nag-register' }}</span><span class="underline">Tingnan</span>
  </RouterLink>
  <div class="mt-4 grid gap-2 sm:grid-cols-[1fr_14rem]">
    <label><span class="sr-only">Hanapin</span><input v-model="q" type="search" class="input" placeholder="Pangalan, mobile, o KB no."></label>
    <label><span class="sr-only">Status</span><select v-model="status" class="input"><option value="">Lahat ng status</option><option value="active">Active</option><option value="expiring">Malapit mag-expire</option><option value="expired">Expired</option><option value="none">Walang membership</option></select></label>
  </div>
  <template v-if="data">
    <p v-if="!data.members.length" class="mt-6 text-soft">{{ q || status ? 'Walang tumugma.' : 'Wala pang member. Idagdag ang una.' }}</p>
    <ul v-else class="card mt-4 divide-y divide-line overflow-hidden">
      <li v-for="m in data.members" :key="m._id"><RouterLink :to="`/members/${m._id}`" class="grid grid-cols-[1fr_auto] items-center gap-x-4 px-4 py-3 hover:bg-raised sm:grid-cols-[1fr_13rem_7rem]">
        <span class="min-w-0"><span class="block break-words font-semibold">{{ m.name }} <span v-if="!m.isActive" class="text-sm text-rose">(deactivated)</span></span><span class="text-sm text-soft">{{ m.memberNo }}, {{ m.phone }}</span></span>
        <span class="text-right sm:text-left"><StatusBadge :status="m.membership.status" /><span v-if="m.membership.validUntil" class="block text-sm text-soft">{{ fmtDate(m.membership.validUntil) }}</span></span>
        <span class="num hidden text-right text-sm sm:block">{{ peso(m.walletBalance) }}</span>
      </RouterLink></li>
    </ul>
    <div v-if="data.total > 50" class="mt-4 flex items-center justify-between text-sm text-soft"><button class="btn btn-sm" :disabled="page === 1" @click="go(-1)">Nauna</button><span class="num">Pahina {{ page }} ng {{ Math.ceil(data.total / 50) }}</span><button class="btn btn-sm" :disabled="page * 50 >= data.total" @click="go(1)">Susunod</button></div>
  </template>
  <Modal v-if="adding" title="Bagong member" @close="adding = false">
    <form class="grid gap-4" @submit.prevent="add">
      <label><span class="label">Buong pangalan</span><input v-model="f.name" class="input" maxlength="80" required></label>
      <label><span class="label">Mobile number (ito ang pang-login niya)</span><input v-model="f.phone" class="input" inputmode="tel" placeholder="09XXXXXXXXX" required></label>
      <label><span class="label">Notes (opsyonal, staff lang ang nakakakita)</span><input v-model="f.notes" class="input" maxlength="300"></label>
      <label v-if="session.isOwner"><span class="label">Kasalukuyang expiration (kung dati nang member)</span><input v-model="f.validUntil" type="date" class="input"><span class="mt-1 block text-sm text-soft">{{ f.validUntil && f.validUntil < todayKey() ? 'Tapos na ang petsang ito: lalabas siyang Expired.' : 'Walang itatalang bayad. Iwang blangko kung bago.' }}</span></label>
      <p v-if="error" class="text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-brand" :disabled="busy">I-save</button>
    </form>
  </Modal>
  <TempPassword v-if="made" :name="made.member.name" :login="made.member.phone" :password="made.tempPassword" @close="router.push(`/members/${made.member._id}`)" />
</template>
