<script>
// Isang beses lang ang intro kada bukas ng app: hindi na uulit pagka-logout
const INTRO_MS = 4000
let introDone = false
</script>
<script setup>
import PasswordInput from '../components/PasswordInput.vue'
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api, errMsg } from '../lib/api'
import { useSession } from '../stores/session'
import AuthShell from '../components/AuthShell.vue'
import InstallLink from '../components/InstallLink.vue'
import GymContact from '../components/GymContact.vue'
const router = useRouter(); const session = useSession()
const login = ref(''); const password = ref(''); const error = ref(''); const busy = ref(false)
const gym = ref({ gymName: 'KALIBOX' })
const ready = ref(introDone); const failed = ref(''); const slow = ref(false)
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
let gone = false
onUnmounted(() => { gone = true })

// Nagsisimula ang 4 segundo kapag lumabas na ang picture (o pagkalipas ng 4 na segundo kung mabagal ang internet)
let shown
const picture = new Promise(resolve => { shown = resolve })
const intro = introDone ? Promise.resolve() : Promise.race([picture, wait(4000)]).then(() => wait(INTRO_MS))

async function connect () {
  failed.value = ''
  const t = setTimeout(() => { slow.value = true }, 8000)
  let problem = ''
  try {
    const { data } = await api.get('/auth/setup')
    if (gone) return
    if (!data.done) return router.replace('/setup')
    gym.value = data
  } catch (e) { problem = errMsg(e) } finally { clearTimeout(t); slow.value = false }
  await intro
  if (gone || ready.value) return
  if (problem) failed.value = problem
  else ready.value = introDone = true
}
onMounted(connect)
async function submit () {
  busy.value = true; error.value = ''
  try { session.apply((await api.post('/auth/login', { login: login.value, password: password.value })).data); router.push('/') } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
</script>
<template>
  <AuthShell :ready="ready" :failed="failed" :message="slow ? 'Waking up the server. This can take up to one minute.' : undefined" @shown="shown" @retry="connect">
    <form @submit.prevent="submit">
      <h1 class="font-display text-3xl leading-none font-bold">Welcome to {{ gym.gymName }}</h1>
      <label class="mt-5 block"><span class="label">Mobile number or username</span><input v-model="login" class="input" autocomplete="username" autocapitalize="none" required></label>
      <PasswordInput v-model="password" label="Password" class="mt-3" autocomplete="current-password" />
      <p v-if="error" class="mt-3 text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-brand mt-5 w-full" :disabled="busy">{{ busy ? 'One moment…' : 'Log in' }}</button>
      <p class="mt-3 text-center text-sm text-soft">No account yet? <RouterLink to="/register" class="inline-block py-1 font-semibold text-brand underline">Register</RouterLink><br>Forgot your password? Go to the front desk.</p>
      <InstallLink />
      <GymContact class="mt-4 border-t border-line pt-3" :gym="gym" />
    </form>
  </AuthShell>
</template>
