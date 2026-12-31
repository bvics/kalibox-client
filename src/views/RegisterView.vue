<script setup>
import PasswordInput from '../components/PasswordInput.vue'
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api, errMsg } from '../lib/api'
import PhotoInput from '../components/PhotoInput.vue'
import AuthShell from '../components/AuthShell.vue'
const router = useRouter()
// Galing sa login: nakakonekta na sa server, kaya lalabas agad ang card
const ready = ref(history.state?.back === '/login'); const failed = ref('')
const f = ref({ name: '', phone: '', password: '', again: '', photo: '' }); const error = ref(''); const busy = ref(false); const sent = ref(false)
async function connect () {
  failed.value = ''
  try {
    if (!(await api.get('/auth/setup')).data.done) return router.replace('/setup')
    ready.value = true
  } catch (e) { failed.value = errMsg(e) }
}
onMounted(() => { if (!ready.value) connect() })
async function save () {
  if (f.value.password !== f.value.again) { error.value = 'Hindi magkapareho ang password.'; return }
  if (!f.value.photo) { error.value = 'Kumuha muna ng picture mo.'; return }
  busy.value = true; error.value = ''
  try { await api.post('/registrations', { name: f.value.name, phone: f.value.phone, password: f.value.password, photo: f.value.photo }); sent.value = true } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
</script>
<template>
  <AuthShell :ready="ready" :failed="failed" @retry="connect">
    <div v-if="sent" role="status">
      <h1 class="h1">Naipadala na</h1>
      <p class="mt-3 text-soft">Pumunta sa front desk para ma-approve ang account mo. Pagkatapos, mag-login gamit ang <span class="num font-semibold text-fg">{{ f.phone }}</span> at ang password na ginawa mo.</p>
      <RouterLink to="/login" class="btn btn-brand mt-6 w-full">Pumunta sa login</RouterLink>
    </div>
    <form v-else @submit.prevent="save">
      <h1 class="font-display text-3xl leading-none font-bold">Mag-register</h1>
      <div class="mt-5"><p class="label">Picture mo (kita ang buong mukha)</p><PhotoInput v-model="f.photo" /><p class="mt-2 text-sm text-soft">Staff at admin lang ang makakakita nito, para makilala ka sa front desk.</p></div>
      <label class="mt-4 block"><span class="label">Buong pangalan</span><input v-model="f.name" class="input" autocomplete="name" maxlength="80" required></label>
      <label class="mt-3 block"><span class="label">Mobile number (ito ang pang-login mo)</span><input v-model="f.phone" class="input" type="tel" autocomplete="username" placeholder="09XXXXXXXXX" required></label>
      <PasswordInput v-model="f.password" label="Password (8 pataas)" class="mt-3" autocomplete="new-password" minlength="8" />
      <PasswordInput v-model="f.again" label="Ulitin ang password" class="mt-3" autocomplete="new-password" />
      <p v-if="error" class="mt-3 text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-brand mt-5 w-full" :disabled="busy">{{ busy ? 'Sandali…' : 'Mag-register' }}</button>
      <p class="mt-3 text-center text-sm text-soft">May account na? <RouterLink to="/login" class="inline-block py-1 font-semibold text-brand underline">Mag-login</RouterLink></p>
    </form>
  </AuthShell>
</template>
