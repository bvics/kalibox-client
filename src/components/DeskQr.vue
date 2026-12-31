<script setup>
import { onMounted, ref } from 'vue'
import { api, errMsg } from '../lib/api'
import { qrImage } from '../lib/qrph'
import { deskQrHtml, printHtml } from '../lib/receipt'
import { useSession } from '../stores/session'
import { useToast } from '../stores/toast'
import Modal from './Modal.vue'
const emit = defineEmits(['close'])
const session = useSession(); const toast = useToast()
const img = ref(''); const error = ref(''); const busy = ref(false)
async function run (method) {
  busy.value = true; error.value = ''
  try { img.value = await qrImage((await api[method]('/checkins/desk-qr')).data.qr) } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
onMounted(() => run('get'))
function print () { try { printHtml(deskQrHtml(img.value, session.settings), 'QR ng front desk') } catch (e) { toast.error(e.message) } }
async function renew () {
  if (!confirm('Gumawa ng bagong QR? Hindi na gagana ang nakapaskil ngayon, kaya kailangan itong palitan ng bagong print.')) return
  await run('post'); if (!error.value) toast.success('Napalitan ang QR. I-print at ipaskil ang bago.')
}
</script>
<template>
  <Modal title="QR ng front desk" @close="emit('close')">
    <p class="text-sm text-soft">I-print at ipaskil sa front desk. Ito ang i-scan ng member gamit ang app niya para mag-check in.</p>
    <p v-if="error" class="mt-3 text-sm text-rose" role="alert">{{ error }}</p>
    <img v-if="img" :src="img" alt="QR ng front desk" width="640" height="640" class="mx-auto mt-4 size-64 max-w-full">
    <div class="mt-4 flex flex-wrap gap-2">
      <button class="btn btn-brand flex-1" :disabled="!img || busy" @click="print">I-print</button>
      <button v-if="session.isOwner" class="btn flex-1" :disabled="busy" @click="renew">Gumawa ng bago</button>
    </div>
  </Modal>
</template>
