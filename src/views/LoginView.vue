<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api, errMsg } from '../lib/api'
import { useSession } from '../stores/session'
import GymContact from '../components/GymContact.vue'
const router = useRouter(); const session = useSession()
const login = ref(''); const password = ref(''); const error = ref(''); const busy = ref(false); const slow = ref(false)
const gym = ref({ gymName: 'KALIBOX' })
onMounted(async () => {
  const t = setTimeout(() => { slow.value = true }, 4000)
  try {
    const { data } = await api.get('/auth/setup')
    if (!data.done) router.replace('/setup')
    else gym.value = data
  } catch (e) { error.value = errMsg(e) } finally { clearTimeout(t); slow.value = false }
})
async function submit () {
  busy.value = true; error.value = ''
  try { session.apply((await api.post('/auth/login', { login: login.value, password: password.value })).data); router.push('/') } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
</script>
<template>
  <main class="grid min-h-dvh lg:grid-cols-2">
    <div class="flex flex-col items-center justify-center gap-5 border-b-4 border-brand bg-black p-6 text-center lg:gap-8 lg:border-r-4 lg:border-b-0 lg:p-12">
      <h1><img src="/logo.png" :alt="gym.gymName" width="472" height="576" class="h-44 w-auto sm:h-64 lg:h-[min(60vh,32rem)]"></h1>
      <GymContact :gym="gym" />
    </div>
    <form class="mx-auto w-full max-w-sm self-center p-6" @submit.prevent="submit">
      <p v-if="slow" class="mb-4 text-sm text-sun" role="status">Ginigising ang server. Hanggang isang minuto ito.</p>
      <label class="block"><span class="label">Mobile number o username</span><input v-model="login" class="input" autocomplete="username" autocapitalize="none" required></label>
      <label class="mt-4 block"><span class="label">Password</span><input v-model="password" type="password" class="input" autocomplete="current-password" required></label>
      <p v-if="error" class="mt-4 text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-brand mt-6 w-full" :disabled="busy">{{ busy ? 'Sandali…' : 'Mag-login' }}</button>
      <p class="mt-6 text-sm text-soft">Wala pang account o nakalimutan ang password? Pumunta sa front desk.</p>
    </form>
  </main>
</template>
