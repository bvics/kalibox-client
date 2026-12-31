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
const rows = () => [['Members', d.value.members], ['Ibang admin at staff', d.value.staff], ['Mga bayad', d.value.payments], ['Mga check-in', d.value.checkins], ['Mga nag-register', d.value.registrations], ['Iba pa (load, classes, kaha, gastos, attendance, sahod, alerts, audit trail)', d.value.other]]
</script>
<template>
  <h1 class="h1"><BIcon name="trash" class="mr-2 align-[-.15em]" />Linisin ang data</h1>
  <p class="mt-1 max-w-prose text-sm text-soft">Para burahin ang test data bago magsimula ang gym. Huwag itong gamitin kapag may totoong members at bayad na.</p>
  <p v-if="error" class="mt-4 text-rose" role="alert">{{ error }}</p>
  <div v-if="d" class="mt-6 grid items-start gap-6 lg:grid-cols-2">
    <section class="card p-5"><h2 class="h2">Mabubura</h2>
      <p v-if="done" class="mt-2 flex items-center gap-2 font-semibold text-mint" role="status"><BIcon name="check" />Malinis na. Pwede nang magsimula.</p>
      <dl class="num mt-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-2"><template v-for="[k, v] in rows()" :key="k"><dt :class="!v && 'text-soft'">{{ k }}</dt><dd :class="['text-right font-semibold', !v && 'text-soft']">{{ v.toLocaleString() }}</dd></template></dl>
      <p v-if="d.from" class="mt-3 text-sm text-soft">Mga bayad mula {{ fmtDate(d.from) }} hanggang {{ fmtDate(d.to) }}.</p>
      <h2 class="h2 mt-6">Matitira</h2>
      <ul class="mt-2 list-disc pl-5"><li class="wrap-anywhere">Admin: <strong>{{ d.admin.name }}</strong> ({{ d.admin.login }})</li><li>Superadmin, ang Usage at Log</li><li>Settings: pangalan ng gym, mga presyo, GCash, at QR ng front desk</li></ul>
    </section>
    <form v-if="d.total" class="rounded-2xl border border-rose bg-panel p-5" @submit.prevent="clear">
      <h2 class="h2">Hindi na ito maibabalik</h2>
      <p class="mt-1 text-sm text-soft">Kung may kailangan pa, mag-backup muna: <code>npm run backup</code> sa server folder.</p>
      <label class="mt-4 block"><span class="label">I-type ang pangalan ng gym: <strong class="text-fg">{{ d.gymName }}</strong></span><input v-model="f.gymName" class="input" autocomplete="off" required></label>
      <PasswordInput v-model="f.password" label="Password ng superadmin" class="mt-4" autocomplete="current-password" />
      <p v-if="formError" class="mt-3 text-sm text-rose" role="alert">{{ formError }}</p>
      <button class="btn mt-5 w-full bg-rose text-ink hover:bg-rose/85" :disabled="busy || f.gymName.trim().toLowerCase() !== d.gymName.toLowerCase() || !f.password">{{ busy ? 'Binubura…' : 'Burahin ang lahat ng ito' }}</button>
    </form>
  </div>
</template>
