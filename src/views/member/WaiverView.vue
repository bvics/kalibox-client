<script setup>
// Lumalabas pagka-login hangga't hindi sumasang-ayon; pagkatapos, mababasa ulit mula sa Dashboard
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api, errMsg } from '../../lib/api'
import { fmtDate } from '../../lib/format'
import { useSession } from '../../stores/session'
import AuthShell from '../../components/AuthShell.vue'
import WaiverText from '../../components/WaiverText.vue'
const session = useSession(); const router = useRouter()
const first = session.user.waiverDue
const w = ref(null); const ok = ref(false); const error = ref(''); const busy = ref(false)
const day = iso => fmtDate(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date(iso)))
async function load () { try { w.value = (await api.get('/me/waiver')).data } catch (e) { error.value = errMsg(e) } }
onMounted(load)
async function agree () {
  busy.value = true; error.value = ''
  try { await api.post('/me/waiver', { version: w.value.version }); session.user.waiverDue = false; router.push('/') } catch (e) {
    error.value = errMsg(e)
    if (e.response?.status === 409) { ok.value = false; await load() } // nabago habang binabasa
  } finally { busy.value = false }
}
function logout () { session.logout(); router.push('/login') }
</script>
<template>
  <component :is="first ? AuthShell : 'div'" v-bind="first ? { wide: true } : {}">
    <div :class="!first && 'mx-auto max-w-xl'">
      <h1 class="h1">Membership waiver</h1>
      <p v-if="first" class="mt-2 text-sm text-soft">Please read and agree before using the app.</p>
      <p v-else-if="w?.at" class="mt-2 text-sm text-soft">You agreed to the waiver on {{ day(w.at) }}.</p>
      <div v-if="w" :class="['mt-4', first ? 'max-h-[45dvh] min-h-40 overflow-y-auto rounded-lg border border-line p-4' : 'card p-5']" :tabindex="first ? 0 : undefined" :role="first ? 'region' : undefined" :aria-label="first ? 'Waiver' : undefined"><WaiverText :text="w.text" /></div>
      <p v-if="error" class="mt-4 text-sm text-rose" role="alert">{{ error }}</p>
      <button v-if="error && !w" class="btn mt-4 w-full" @click="error = ''; load()">Try again</button>
      <form v-if="first && w" class="mt-4" @submit.prevent="agree">
        <label class="flex cursor-pointer items-start gap-3 text-sm"><input v-model="ok" type="checkbox" required class="mt-0.5 size-5 shrink-0 accent-brand"><span>I have read and agree to this waiver.</span></label>
        <button class="btn btn-brand mt-4 w-full" :disabled="busy || !ok">Agree and continue</button>
      </form>
      <button v-if="first" type="button" class="mt-3 min-h-9 w-full cursor-pointer text-sm text-soft hover:text-fg" @click="logout">Log out</button>
    </div>
  </component>
</template>
