<script setup>
import PasswordInput from '../components/PasswordInput.vue'
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api, errMsg } from '../lib/api'
import { toCents } from '../lib/format'
import { useSession } from '../stores/session'
import AuthShell from '../components/AuthShell.vue'
import RateFields from '../components/RateFields.vue'
const router = useRouter()
const needsKey = ref(false); const busy = ref(false); const error = ref('')
const ready = ref(false); const failed = ref('')
const f = ref({ gymName: '', name: '', login: '', password: '', setupKey: '', membershipFee: '', regularDayRate: '', memberDayRate: '' })
async function connect () {
  failed.value = ''
  try {
    const { data } = await api.get('/auth/setup')
    if (data.done) return router.replace('/login')
    needsKey.value = data.needsKey; ready.value = true
  } catch (e) { failed.value = errMsg(e) }
}
onMounted(connect)
async function save () {
  busy.value = true; error.value = ''
  const v = f.value
  try {
    const { data } = await api.post('/auth/setup', { ...v, membershipFee: toCents(v.membershipFee), regularDayRate: toCents(v.regularDayRate), memberDayRate: toCents(v.memberDayRate) })
    useSession().apply(data); router.push('/')
  } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
</script>
<template>
  <AuthShell wide :ready="ready" :failed="failed" @retry="connect">
    <h1 class="h1">Set up the gym</h1>
    <p class="mt-2 text-soft">You only need to do this once. Prices can still be changed in Settings.</p>
    <form class="mt-6 grid gap-4" @submit.prevent="save">
      <label><span class="label">Gym name</span><input v-model="f.gymName" class="input" maxlength="80" required></label>
      <RateFields v-model="f" class="items-end" />
      <h2 class="h2 mt-2">Admin account</h2>
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="sm:col-span-2"><span class="label">Name</span><input v-model="f.name" class="input" autocomplete="name" required></label>
        <label><span class="label">Username</span><input v-model="f.login" class="input" autocomplete="username" autocapitalize="none" required></label>
        <PasswordInput v-model="f.password" label="Password (at least 8 characters)" autocomplete="new-password" minlength="8" />
      </div>
      <PasswordInput v-if="needsKey" v-model="f.setupKey" label="Setup key (from the server environment)" autocomplete="off" />
      <p v-if="error" class="text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-brand mt-2" :disabled="busy">Start</button>
    </form>
  </AuthShell>
</template>
