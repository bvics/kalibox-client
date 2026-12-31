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
const PUSH = { on: 'Naka-on sa device na ito.', off: 'Naka-off sa device na ito.', denied: 'Naka-block ang notifications. Payagan ito sa settings ng browser.', unsupported: 'Hindi suportado rito. Sa iPhone, i-Add to Home Screen muna ang app at doon buksan.', 'no-sw': 'Gumagana lang ito sa naka-deploy na app.' }
const loadStaff = async () => { if (session.isOwner) staff.value = (await api.get('/staff')).data }
onMounted(async () => { push.value = await pushState(); loadStaff().catch(e => toast.error(errMsg(e))) })
async function run (fn, ok) { busy.value = true; try { await fn(); if (ok) toast.success(ok) } catch (e) { toast.error(e.response || e.isAxiosError ? errMsg(e) : e.message) } finally { busy.value = false } }
const save = () => run(async () => { const v = f.value; session.settings = (await api.put('/settings', { ...v, expiringDays: Number(v.expiringDays), staffDiscountMax: Number(v.staffDiscountMax), membershipFee: toCents(v.membershipFee), regularDayRate: toCents(v.regularDayRate), memberDayRate: toCents(v.memberDayRate) })).data }, 'Na-save ang settings.')
const togglePush = () => run(async () => { try { await (push.value === 'on' ? disablePush() : enablePush()) } finally { push.value = await pushState() } })
const addStaff = () => { const ok = `Naidagdag ang ${n.value.role === 'Owner' ? 'admin' : 'staff'}.`; return run(async () => { await api.post('/staff', n.value); n.value = blank(); await loadStaff() }, ok) }
const qrImg = ref(''); const qrError = ref('')
const qrName = computed(() => readQrPh(f.value.gcashQr)?.name)
const qrUnsaved = computed(() => (f.value.gcashQr || '') !== (session.settings.gcashQr || ''))
watch(() => f.value.gcashQr, async q => { qrImg.value = q ? await qrImage(q).catch(() => '') : '' }, { immediate: true })
async function pickQr (e) {
  const file = e.target.files[0]; e.target.value = ''; qrError.value = ''
  if (!file) return
  try { f.value.gcashQr = await qrFromFile(file) } catch (err) { qrError.value = err.message }
}
const toggle = u => (u.role === 'Owner' && u.isActive && !confirm(`I-deactivate ang admin na si ${u.name}? Agad siyang mala-logout at hindi na makakapasok.`)) || run(async () => { await api.patch(`/staff/${u._id}`, { isActive: !u.isActive }); await loadStaff() })
const reset = u => { if (confirm(`I-reset ang password ni ${u.name}?`)) run(async () => { temp.value = { name: u.name, login: u.login, password: (await api.post(`/staff/${u._id}/reset-password`)).data.tempPassword } }) }
</script>
<template>
  <h1 class="h1"><BIcon name="gear" class="mr-2 align-[-.15em]" />Settings</h1>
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
      <div class="grid gap-4 sm:grid-cols-2">
        <label><span class="label">Paalala bago mag-expire (araw)</span><input v-model="f.expiringDays" type="number" min="1" max="90" class="input" required></label>
        <label><span class="label">Pinakamalaking discount ng staff (%)</span><input v-model="f.staffDiscountMax" type="number" min="0" max="100" class="input" aria-describedby="disc-help" required></label>
      </div>
      <p id="disc-help" class="text-sm text-soft">Kapag 0, admin lang ang makakapagbigay ng discount. Walang limit ang admin.</p>
      <p class="text-sm text-soft">Ang bagong presyo ay para lang sa mga susunod na check-in.</p>
      <h2 class="h2 mt-4">GCash na pagbabayaran</h2>
      <p class="text-sm text-soft">Ipinapakita sa members kapag nagpapa-load, at sa front desk kapag GCash ang bayad.</p>
      <div class="grid gap-4 sm:grid-cols-2">
        <label><span class="label">GCash number ng gym</span><input v-model="f.gcashNumber" class="input" inputmode="tel" placeholder="09XXXXXXXXX" maxlength="30"></label>
        <label><span class="label">Pangalan sa GCash</span><input v-model="f.gcashName" class="input" maxlength="80"></label>
      </div>
      <div class="flex flex-wrap items-center gap-5">
        <img v-if="qrImg" :src="qrImg" alt="GCash QR ng gym" width="640" height="640" class="size-40 rounded-lg">
        <div class="min-w-0 flex-1 basis-56">
          <p class="label">GCash QR code</p>
          <p v-if="f.gcashQr" class="text-sm">{{ qrName ? `Nakapangalan kay: ${qrName}` : 'Nabasa ang QR.' }}</p>
          <p v-else class="text-sm text-soft">Sa GCash app, buksan ang QR para tumanggap ng pera, i-save ang picture, saka i-upload dito.</p>
          <div class="mt-3 flex flex-wrap gap-2">
            <label class="btn has-focus-visible:outline-2 has-focus-visible:outline-brand">{{ f.gcashQr ? 'Palitan ang QR' : 'Mag-upload ng QR' }}<input type="file" accept="image/*" class="sr-only" aria-label="GCash QR code" @change="pickQr"></label>
            <button v-if="f.gcashQr" type="button" class="btn" @click="f.gcashQr = ''">Alisin</button>
          </div>
          <p v-if="qrError" class="mt-2 text-sm text-rose" role="alert">{{ qrError }}</p>
          <p v-else-if="qrUnsaved" class="mt-2 text-sm text-sun" role="status">Hindi pa ito naka-save. Pindutin ang I-save.</p>
        </div>
      </div>
      <button class="btn btn-brand justify-self-start" :disabled="busy">I-save</button>
    </form>
    <section class="card mt-6 p-5"><h2 class="h2">Mga admin at staff</h2>
      <ul class="mt-3 divide-y divide-line"><li v-for="u in staff" :key="u._id" class="flex flex-wrap items-center justify-between gap-2 py-3"><span>{{ u.name }} <span class="text-soft">{{ u.login }}, {{ ROLE[u.role] }}</span> <span v-if="!u.isActive" class="text-rose">(deactivated)</span></span><span v-if="u._id === session.user._id" class="text-sm text-soft">Ikaw ito. <RouterLink to="/password" class="inline-block py-1 text-brand underline">Palitan ang password</RouterLink></span><span v-else class="flex gap-2"><button class="btn btn-sm" @click="reset(u)">Reset password</button><button class="btn btn-sm" @click="toggle(u)">{{ u.isActive ? 'I-deactivate' : 'I-activate' }}</button></span></li></ul>
      <form class="mt-4 grid items-end gap-3 sm:grid-cols-2 xl:grid-cols-[8rem_1fr_1fr_1fr_auto]" @submit.prevent="addStaff"><label><span class="label">Uri ng account</span><select v-model="n.role" class="input"><option value="Staff">Staff</option><option value="Owner">Admin</option></select></label><label><span class="label">Pangalan</span><input v-model="n.name" class="input" autocomplete="off" required></label><label><span class="label">Username</span><input v-model="n.login" class="input" autocomplete="off" autocapitalize="none" required></label><PasswordInput v-model="n.password" label="Temporary password" autocomplete="new-password" minlength="8" /><button class="btn" :disabled="busy">Idagdag</button></form>
      <p v-if="n.role === 'Owner'" class="mt-3 rounded-lg bg-sun p-3 text-sm text-ink" role="status">Kapantay mo ang bagong admin: makikita niya ang kita, sahod, at lahat ng reports, at kaya niyang i-reset ang password mo o i-deactivate ang account mo. Ibigay lang ito sa lubos mong pinagkakatiwalaan.</p>
    </section>
  </template>
  <TempPassword v-if="temp" v-bind="temp" @close="temp = null" />
</template>
