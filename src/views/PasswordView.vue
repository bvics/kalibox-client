<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { api, errMsg } from '../lib/api'
import { useSession } from '../stores/session'
import AuthShell from '../components/AuthShell.vue'
import { useToast } from '../stores/toast'
const session = useSession(); const router = useRouter()
const min = session.isSuper ? 12 : 8
const first = session.user?.mustChangePassword
const f = ref({ current: '', next: '', again: '' }); const error = ref(''); const busy = ref(false)
async function save () {
  if (f.value.next !== f.value.again) { error.value = 'Hindi magkapareho ang bagong password.'; return }
  busy.value = true; error.value = ''
  try { session.apply((await api.post('/auth/password', f.value)).data); useToast().success('Napalitan na ang password.'); router.push('/') } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
</script>
<template>
  <component :is="first ? AuthShell : 'div'">
  <form class="mx-auto w-full max-w-sm" @submit.prevent="save">
    <h1 class="h1">Palitan ang password</h1>
    <p v-if="first" class="mt-2 text-sm text-soft">Gumawa ng sarili mong password bago magpatuloy.</p>
    <label class="mt-6 block"><span class="label">{{ first ? 'Temporary password' : 'Kasalukuyang password' }}</span><input v-model="f.current" type="password" class="input" autocomplete="current-password" required></label>
    <label class="mt-4 block"><span class="label">Bagong password ({{ min }} pataas)</span><input v-model="f.next" type="password" class="input" autocomplete="new-password" :minlength="min" required></label>
    <label class="mt-4 block"><span class="label">Ulitin ang bagong password</span><input v-model="f.again" type="password" class="input" autocomplete="new-password" required></label>
    <p v-if="error" class="mt-4 text-sm text-rose" role="alert">{{ error }}</p>
    <button class="btn btn-brand mt-6 w-full" :disabled="busy">I-save</button>
  </form>
  </component>
</template>
