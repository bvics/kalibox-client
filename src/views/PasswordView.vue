<script setup>
import PasswordInput from '../components/PasswordInput.vue'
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
  if (f.value.next !== f.value.again) { error.value = 'The new passwords do not match.'; return }
  busy.value = true; error.value = ''
  try { session.apply((await api.post('/auth/password', f.value)).data); useToast().success('Password changed.'); router.push('/') } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
</script>
<template>
  <component :is="first ? AuthShell : 'div'">
  <form class="mx-auto w-full max-w-sm" @submit.prevent="save">
    <h1 class="h1">Change password</h1>
    <p v-if="first" class="mt-2 text-sm text-soft">Create your own password before continuing.</p>
    <PasswordInput v-model="f.current" :label="first ? 'Temporary password' : 'Current password'" class="mt-6" autocomplete="current-password" />
    <PasswordInput v-model="f.next" :label="`New password (at least ${min} characters)`" class="mt-4" autocomplete="new-password" :minlength="min" />
    <PasswordInput v-model="f.again" label="Repeat new password" class="mt-4" autocomplete="new-password" />
    <p v-if="error" class="mt-4 text-sm text-rose" role="alert">{{ error }}</p>
    <button class="btn btn-brand mt-6 w-full" :disabled="busy">Save</button>
  </form>
  </component>
</template>
