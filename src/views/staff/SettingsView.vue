<script setup>
import { onMounted, ref } from 'vue'
import { api, errMsg } from '../../lib/api'
import { fromCents, toCents } from '../../lib/format'
import { pushState, enablePush, disablePush } from '../../lib/push'
import { useSession } from '../../stores/session'
import { useToast } from '../../stores/toast'
import RateFields from '../../components/RateFields.vue'
import TempPassword from '../../components/TempPassword.vue'
const session = useSession(); const toast = useToast()
const s = session.settings
const f = ref({ ...s, membershipFee: fromCents(s.membershipFee), regularDayRate: fromCents(s.regularDayRate), memberDayRate: fromCents(s.memberDayRate) })
const push = ref(''); const staff = ref([]); const n = ref({ name: '', login: '', password: '' }); const temp = ref(null); const busy = ref(false)
const PUSH = { on: 'Naka-on sa device na ito.', off: 'Naka-off sa device na ito.', denied: 'Naka-block ang notifications. Payagan ito sa settings ng browser.', unsupported: 'Hindi suportado rito. Sa iPhone, i-Add to Home Screen muna ang app at doon buksan.', 'no-sw': 'Gumagana lang ito sa naka-deploy na app.' }
const loadStaff = async () => { if (session.isOwner) staff.value = (await api.get('/staff')).data }
onMounted(async () => { push.value = await pushState(); loadStaff().catch(e => toast.error(errMsg(e))) })
async function run (fn, ok) { busy.value = true; try { await fn(); if (ok) toast.success(ok) } catch (e) { toast.error(e.response || e.isAxiosError ? errMsg(e) : e.message) } finally { busy.value = false } }
const save = () => run(async () => { const v = f.value; session.settings = (await api.put('/settings', { ...v, expiringDays: Number(v.expiringDays), membershipFee: toCents(v.membershipFee), regularDayRate: toCents(v.regularDayRate), memberDayRate: toCents(v.memberDayRate) })).data }, 'Na-save ang settings.')
const togglePush = () => run(async () => { try { await (push.value === 'on' ? disablePush() : enablePush()) } finally { push.value = await pushState() } })
const addStaff = () => run(async () => { await api.post('/staff', n.value); n.value = { name: '', login: '', password: '' }; await loadStaff() }, 'Naidagdag ang staff.')
const toggle = u => run(async () => { await api.patch(`/staff/${u._id}`, { isActive: !u.isActive }); await loadStaff() })
const reset = u => { if (confirm(`I-reset ang password ni ${u.name}?`)) run(async () => { temp.value = { name: u.name, login: u.login, password: (await api.post(`/staff/${u._id}/reset-password`)).data.tempPassword } }) }
</script>
<template>
  <h1 class="h1">Settings</h1>
  <section class="card mt-6 flex flex-wrap items-center justify-between gap-4 p-5"><div class="min-w-0 flex-1 basis-60"><h2 class="h2">Push notifications</h2><p class="mt-1 text-sm text-soft">{{ PUSH[push] }}</p></div><button v-if="push === 'on' || push === 'off'" class="btn" :disabled="busy" @click="togglePush">{{ push === 'on' ? 'I-off' : 'I-on' }}</button></section>
  <template v-if="session.isOwner">
    <form class="card mt-6 grid gap-4 p-5" @submit.prevent="save">
      <h2 class="h2">Gym at presyo</h2>
      <label><span class="label">Pangalan ng gym</span><input v-model="f.gymName" class="input" maxlength="80" required></label>
      <div class="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <label><span class="label">Address</span><input v-model="f.address" class="input" maxlength="160"></label>
        <label><span class="label">Contact number</span><input v-model="f.contactNumber" class="input" inputmode="tel" maxlength="30"></label>
      </div>
      <RateFields v-model="f" />
      <div class="grid gap-4 sm:grid-cols-3">
        <label><span class="label">Paalala bago mag-expire (araw)</span><input v-model="f.expiringDays" type="number" min="1" max="90" class="input" required></label>
        <label><span class="label">GCash number ng gym</span><input v-model="f.gcashNumber" class="input" maxlength="30"></label>
        <label><span class="label">Pangalan sa GCash</span><input v-model="f.gcashName" class="input" maxlength="80"></label>
      </div>
      <p class="text-sm text-soft">Ang GCash ay ipinapakita sa members kapag nagpapa-load. Ang bagong presyo ay para lang sa mga susunod na check-in.</p>
      <button class="btn btn-brand justify-self-start" :disabled="busy">I-save</button>
    </form>
    <section class="card mt-6 p-5"><h2 class="h2">Staff</h2>
      <ul class="mt-3 divide-y divide-line"><li v-for="u in staff" :key="u._id" class="flex flex-wrap items-center justify-between gap-2 py-3"><span>{{ u.name }} <span class="text-soft">{{ u.login }}, {{ u.role }}</span> <span v-if="!u.isActive" class="text-rose">(deactivated)</span></span><span v-if="u.role === 'Staff'" class="flex gap-2"><button class="btn btn-sm" @click="reset(u)">Reset password</button><button class="btn btn-sm" @click="toggle(u)">{{ u.isActive ? 'I-deactivate' : 'I-activate' }}</button></span></li></ul>
      <form class="mt-4 grid items-end gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]" @submit.prevent="addStaff"><label><span class="label">Pangalan</span><input v-model="n.name" class="input" autocomplete="off" required></label><label><span class="label">Username</span><input v-model="n.login" class="input" autocomplete="off" autocapitalize="none" required></label><label><span class="label">Temporary password</span><input v-model="n.password" class="input" autocomplete="off" minlength="8" required></label><button class="btn" :disabled="busy">Idagdag</button></form>
    </section>
  </template>
  <TempPassword v-if="temp" v-bind="temp" @close="temp = null" />
</template>
