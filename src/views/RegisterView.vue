<script setup>
import PasswordInput from '../components/PasswordInput.vue'
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api, errMsg } from '../lib/api'
import PhotoInput from '../components/PhotoInput.vue'
import InstallLink from '../components/InstallLink.vue'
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
  if (f.value.password !== f.value.again) { error.value = 'The passwords do not match.'; return }
  if (!f.value.photo) { error.value = 'Please take your picture first.'; return }
  busy.value = true; error.value = ''
  try { await api.post('/registrations', { name: f.value.name, phone: f.value.phone, password: f.value.password, photo: f.value.photo }); sent.value = true } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
</script>
<template>
  <AuthShell :ready="ready" :failed="failed" @retry="connect">
    <div v-if="sent" role="status">
      <h1 class="h1">Sent</h1>
      <p class="mt-3 text-soft">Go to the front desk to have your account approved. Then log in with <span class="num font-semibold text-fg">{{ f.phone }}</span> and the password you created.</p>
      <RouterLink to="/login" class="btn btn-brand mt-6 w-full">Go to login</RouterLink>
    </div>
    <form v-else @submit.prevent="save">
      <h1 class="font-display text-3xl leading-none font-bold">Register</h1>
      <div class="mt-5"><p class="label">Your picture (whole face visible)</p><PhotoInput v-model="f.photo" /><p class="mt-2 text-sm text-soft">Only staff and admins can see this, so they can recognize you at the front desk.</p></div>
      <label class="mt-4 block"><span class="label">Full name</span><input v-model="f.name" class="input" autocomplete="name" maxlength="80" required></label>
      <label class="mt-3 block"><span class="label">Mobile number (used to log in)</span><input v-model="f.phone" class="input" type="tel" autocomplete="username" placeholder="09XXXXXXXXX" required></label>
      <PasswordInput v-model="f.password" label="Password (at least 8 characters)" class="mt-3" autocomplete="new-password" minlength="8" />
      <PasswordInput v-model="f.again" label="Repeat password" class="mt-3" autocomplete="new-password" />
      <p v-if="error" class="mt-3 text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-brand mt-5 w-full" :disabled="busy">{{ busy ? 'One moment…' : 'Register' }}</button>
      <p class="mt-3 text-center text-sm text-soft">Already have an account? <RouterLink to="/login" class="inline-block py-1 font-semibold text-brand underline">Log in</RouterLink></p>
      <InstallLink />
    </form>
  </AuthShell>
</template>
