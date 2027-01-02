<script setup>
import { onMounted, ref } from 'vue'
import { api, errMsg } from '../../lib/api'
import { fmtDate } from '../../lib/format'
import BIcon from '../../components/BIcon.vue'
import PasswordInput from '../../components/PasswordInput.vue'
const d = ref(null); const error = ref(''); const formError = ref(''); const busy = ref(false); const done = ref(false)
const f = ref({ gymName: '', password: '' })
async function load () { try { d.value = (await api.get('/super/clear')).data; error.value = '' } catch (e) { error.value = errMsg(e) } }
onMounted(load)
async function clear () {
  busy.value = true; formError.value = ''
  try { await api.post('/super/clear', f.value); done.value = true; f.value = { gymName: '', password: '' }; await load() } catch (e) { formError.value = errMsg(e) } finally { busy.value = false }
}
const rows = () => [['Members', d.value.members], ['Other admins and staff', d.value.staff], ['Payments', d.value.payments], ['Check-ins', d.value.checkins], ['Registrations', d.value.registrations], ['Others (load, classes, cash drawer, expenses, attendance, salaries, alerts, audit trail)', d.value.other]]
</script>
<template>
  <h1 class="h1"><BIcon name="trash" class="mr-2 align-[-.15em]" />Clear data</h1>
  <p class="mt-1 max-w-prose text-sm text-soft">Use this to delete test data before the gym starts. Do not use it once there are real members and payments.</p>
  <p v-if="error" class="mt-4 text-rose" role="alert">{{ error }}</p>
  <div v-if="d" class="mt-6 grid items-start gap-6 lg:grid-cols-2">
    <section class="card p-5"><h2 class="h2">Will be deleted</h2>
      <p v-if="done" class="mt-2 flex items-center gap-2 font-semibold text-mint" role="status"><BIcon name="check" />All clear. Ready to start.</p>
      <dl class="num mt-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-2"><template v-for="[k, v] in rows()" :key="k"><dt :class="!v && 'text-soft'">{{ k }}</dt><dd :class="['text-right font-semibold', !v && 'text-soft']">{{ v.toLocaleString() }}</dd></template></dl>
      <p v-if="d.from" class="mt-3 text-sm text-soft">Payments from {{ fmtDate(d.from) }} to {{ fmtDate(d.to) }}.</p>
      <h2 class="h2 mt-6">Will be kept</h2>
      <ul class="mt-2 list-disc pl-5"><li class="wrap-anywhere">Admin: <strong>{{ d.admin.name }}</strong> ({{ d.admin.login }})</li><li>Superadmin, plus Usage and Log</li><li>Settings: gym name, prices, GCash, AUB, and front desk QR</li><li>Weekly schedule of classes, and the coaches</li><li>The admin will be asked to go through the initial setup again</li></ul>
    </section>
    <form v-if="d.total" class="rounded-2xl border border-rose bg-panel p-5" @submit.prevent="clear">
      <h2 class="h2">This cannot be undone</h2>
      <p class="mt-1 text-sm text-soft">If you still need anything, back up first: <code>npm run backup</code> in the server folder.</p>
      <label class="mt-4 block"><span class="label">Type the gym name: <strong class="text-fg">{{ d.gymName }}</strong></span><input v-model="f.gymName" class="input" autocomplete="off" required></label>
      <PasswordInput v-model="f.password" label="Superadmin password" class="mt-4" autocomplete="current-password" />
      <p v-if="formError" class="mt-3 text-sm text-rose" role="alert">{{ formError }}</p>
      <button class="btn mt-5 w-full bg-rose text-ink hover:bg-rose/85" :disabled="busy || f.gymName.trim().toLowerCase() !== d.gymName.toLowerCase() || !f.password">{{ busy ? 'Deleting…' : 'Delete all of this' }}</button>
    </form>
  </div>
</template>
