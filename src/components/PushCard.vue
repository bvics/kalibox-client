<script setup>
// Push notifications ng device na ito
import { onMounted, ref } from 'vue'
import { errMsg } from '../lib/api'
import { pushState, enablePush, disablePush } from '../lib/push'
import { useToast } from '../stores/toast'
const toast = useToast(); const push = ref(''); const busy = ref(false)
const PUSH = { on: 'On for this device.', off: 'Off for this device.', denied: 'Notifications are blocked. Allow them in your browser settings.', unsupported: 'Not supported here. On iPhone, add the app to your Home Screen first and open it there.', 'no-sw': 'This only works in the deployed app.' }
onMounted(async () => { push.value = await pushState() })
async function togglePush () {
  busy.value = true
  try { await (push.value === 'on' ? disablePush() : enablePush()) } catch (e) { toast.error(e.response || e.isAxiosError ? errMsg(e) : e.message) } finally { push.value = await pushState(); busy.value = false }
}
</script>
<template>
  <section class="card flex flex-wrap items-center justify-between gap-4 p-5"><div class="min-w-0 flex-1 basis-60"><h2 class="h2">Push notifications</h2><p class="mt-1 text-sm text-soft">{{ PUSH[push] }}</p></div><button v-if="push === 'on' || push === 'off'" class="btn" :disabled="busy" @click="togglePush">{{ push === 'on' ? 'Turn off' : 'Turn on' }}</button></section>
</template>
