<script setup>
import PasswordInput from '../../components/PasswordInput.vue'
import BIcon from '../../components/BIcon.vue'
import { computed, onMounted, ref, watch } from 'vue'
import { api, errMsg } from '../../lib/api'
import { fromCents, toCents, ROLE } from '../../lib/format'
import { pushState, enablePush, disablePush } from '../../lib/push'
import { qrFromFile, qrImage, readQrPh } from '../../lib/qrph'
import { useSession } from '../../stores/session'
import { useToast } from '../../stores/toast'
import RateFields from '../../components/RateFields.vue'
import TempPassword from '../../components/TempPassword.vue'
const session = useSession(); const toast = useToast()
const s = session.settings
const f = ref({ ...s, staffDiscountMax: s.staffDiscountMax ?? 0, membershipFee: fromCents(s.membershipFee), regularDayRate: fromCents(s.regularDayRate), memberDayRate: fromCents(s.memberDayRate) })
const push = ref(''); const staff = ref([]); const blank = () => ({ name: '', login: '', password: '', role: 'Staff' }); const n = ref(blank()); const temp = ref(null); const busy = ref(false)
const PUSH = { on: 'On for this device.', off: 'Off for this device.', denied: 'Notifications are blocked. Allow them in your browser settings.', unsupported: 'Not supported here. On iPhone, add the app to your Home Screen first and open it there.', 'no-sw': 'This only works in the deployed app.' }
const loadStaff = async () => { if (session.isOwner) staff.value = (await api.get('/staff')).data }
onMounted(async () => { push.value = await pushState(); loadStaff().catch(e => toast.error(errMsg(e))) })
async function run (fn, ok) { busy.value = true; try { await fn(); if (ok) toast.success(ok) } catch (e) { toast.error(e.response || e.isAxiosError ? errMsg(e) : e.message) } finally { busy.value = false } }
const save = () => run(async () => { const v = f.value; session.settings = (await api.put('/settings', { ...v, expiringDays: Number(v.expiringDays), staffDiscountMax: Number(v.staffDiscountMax), membershipFee: toCents(v.membershipFee), regularDayRate: toCents(v.regularDayRate), memberDayRate: toCents(v.memberDayRate) })).data }, 'Settings saved.')
const togglePush = () => run(async () => { try { await (push.value === 'on' ? disablePush() : enablePush()) } finally { push.value = await pushState() } })
const addStaff = () => { const ok = `New ${n.value.role === 'Owner' ? 'admin' : 'staff'} account added.`; return run(async () => { await api.post('/staff', n.value); n.value = blank(); await loadStaff() }, ok) }
const qrImg = ref(''); const qrError = ref('')
const qrName = computed(() => readQrPh(f.value.gcashQr)?.name)
const qrUnsaved = computed(() => (f.value.gcashQr || '') !== (session.settings.gcashQr || ''))
watch(() => f.value.gcashQr, async q => { qrImg.value = q ? await qrImage(q).catch(() => '') : '' }, { immediate: true })
async function pickQr (e) {
  const file = e.target.files[0]; e.target.value = ''; qrError.value = ''
  if (!file) return
  try { f.value.gcashQr = await qrFromFile(file) } catch (err) { qrError.value = err.message }
}
const toggle = u => (u.role === 'Owner' && u.isActive && !confirm(`Deactivate admin ${u.name}? They will be logged out right away and can no longer log in.`)) || run(async () => { await api.patch(`/staff/${u._id}`, { isActive: !u.isActive }); await loadStaff() })
const reset = u => { if (confirm(`Reset the password of ${u.name}?`)) run(async () => { temp.value = { name: u.name, login: u.login, password: (await api.post(`/staff/${u._id}/reset-password`)).data.tempPassword } }) }
</script>
<template>
  <h1 class="h1"><BIcon name="gear" class="mr-2 align-[-.15em]" />Settings</h1>
  <section class="card mt-6 flex flex-wrap items-center justify-between gap-4 p-5"><div class="min-w-0 flex-1 basis-60"><h2 class="h2">Push notifications</h2><p class="mt-1 text-sm text-soft">{{ PUSH[push] }}</p></div><button v-if="push === 'on' || push === 'off'" class="btn" :disabled="busy" @click="togglePush">{{ push === 'on' ? 'Turn off' : 'Turn on' }}</button></section>
  <template v-if="session.isOwner">
    <form class="card mt-6 grid gap-4 p-5" @submit.prevent="save">
      <h2 class="h2">Gym and prices</h2>
      <label><span class="label">Gym name</span><input v-model="f.gymName" class="input" maxlength="80" required></label>
      <div class="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <label><span class="label">Address</span><input v-model="f.address" class="input" maxlength="160"></label>
        <label><span class="label">Contact number</span><input v-model="f.contactNumber" class="input" inputmode="tel" maxlength="30"></label>
      </div>
      <RateFields v-model="f" />
      <div class="grid gap-4 sm:grid-cols-2">
        <label><span class="label">Reminder before expiration (days)</span><input v-model="f.expiringDays" type="number" min="1" max="90" class="input" required></label>
        <label><span class="label">Maximum staff discount (%)</span><input v-model="f.staffDiscountMax" type="number" min="0" max="100" class="input" aria-describedby="disc-help" required></label>
      </div>
      <p id="disc-help" class="text-sm text-soft">If 0, only admins can give discounts. Admins have no limit.</p>
      <p class="text-sm text-soft">New prices only apply to future check-ins.</p>
      <h2 class="h2 mt-4">GCash for payments</h2>
      <p class="text-sm text-soft">Shown to members when they load their wallet, and at the front desk for GCash payments.</p>
      <div class="grid gap-4 sm:grid-cols-2">
        <label><span class="label">Gym GCash number</span><input v-model="f.gcashNumber" class="input" inputmode="tel" placeholder="09XXXXXXXXX" maxlength="30"></label>
        <label><span class="label">GCash account name</span><input v-model="f.gcashName" class="input" maxlength="80"></label>
      </div>
      <div class="flex flex-wrap items-center gap-5">
        <img v-if="qrImg" :src="qrImg" alt="Gym GCash QR" width="640" height="640" class="size-40 rounded-lg">
        <div class="min-w-0 flex-1 basis-56">
          <p class="label">GCash QR code</p>
          <p v-if="f.gcashQr" class="text-sm">{{ qrName ? `Account name: ${qrName}` : 'QR read successfully.' }}</p>
          <p v-else class="text-sm text-soft">In the GCash app, open the QR for receiving money, save the picture, then upload it here.</p>
          <div class="mt-3 flex flex-wrap gap-2">
            <label class="btn has-focus-visible:outline-2 has-focus-visible:outline-brand">{{ f.gcashQr ? 'Change QR' : 'Upload QR' }}<input type="file" accept="image/*" class="sr-only" aria-label="GCash QR code" @change="pickQr"></label>
            <button v-if="f.gcashQr" type="button" class="btn" @click="f.gcashQr = ''">Remove</button>
          </div>
          <p v-if="qrError" class="mt-2 text-sm text-rose" role="alert">{{ qrError }}</p>
          <p v-else-if="qrUnsaved" class="mt-2 text-sm text-sun" role="status">Not saved yet. Press Save.</p>
        </div>
      </div>
      <button class="btn btn-brand justify-self-start" :disabled="busy">Save</button>
    </form>
    <section class="card mt-6 p-5"><h2 class="h2">Admins and staff</h2>
      <ul class="mt-3 divide-y divide-line"><li v-for="u in staff" :key="u._id" class="flex flex-wrap items-center justify-between gap-2 py-3"><span>{{ u.name }} <span class="text-soft">{{ u.login }}, {{ ROLE[u.role] }}</span> <span v-if="!u.isActive" class="text-rose">(deactivated)</span></span><span v-if="u._id === session.user._id" class="text-sm text-soft">This is you. <RouterLink to="/password" class="inline-block py-1 text-brand underline">Change password</RouterLink></span><span v-else class="flex gap-2"><button class="btn btn-sm" @click="reset(u)">Reset password</button><button class="btn btn-sm" @click="toggle(u)">{{ u.isActive ? 'Deactivate' : 'Activate' }}</button></span></li></ul>
      <form class="mt-4 grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[8rem_1fr_1fr_1fr_auto]" @submit.prevent="addStaff"><label><span class="label">Account type</span><select v-model="n.role" class="input"><option value="Staff">Staff</option><option value="Owner">Admin</option></select></label><label><span class="label">Name</span><input v-model="n.name" class="input" autocomplete="off" required></label><label><span class="label">Username</span><input v-model="n.login" class="input" autocomplete="off" autocapitalize="none" required></label><PasswordInput v-model="n.password" label="Temporary password" autocomplete="new-password" minlength="8" /><button class="btn" :disabled="busy">Add</button></form>
      <p v-if="n.role === 'Owner'" class="mt-3 rounded-lg bg-sun p-3 text-sm text-ink" role="status">A new admin has the same access as you: they can see income, salaries, and all reports, and can reset your password or deactivate your account. Only give this to someone you fully trust.</p>
    </section>
  </template>
  <TempPassword v-if="temp" v-bind="temp" @close="temp = null" />
</template>
