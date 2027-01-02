<script setup>
// GCash o AUB ng gym sa Settings: numero, pangalan, at QR (laman lang ang itinatabi, hindi ang picture)
import { computed, ref, watch } from 'vue'
import { qrFromFile, qrImage, readQrPh } from '../lib/qrph'
import { useSession } from '../stores/session'
const props = defineProps({ via: { type: String, required: true } })
const f = defineModel({ type: Object, required: true })
const session = useSession()
const k = props.via.toLowerCase(); const QR = `${k}Qr`
const img = ref(''); const error = ref('')
const payee = computed(() => readQrPh(f.value[QR])?.name)
const unsaved = computed(() => (f.value[QR] || '') !== (session.settings[QR] || ''))
watch(() => f.value[QR], async q => { img.value = q ? await qrImage(q).catch(() => '') : '' }, { immediate: true })
async function pick (e) {
  const file = e.target.files[0]; e.target.value = ''; error.value = ''
  if (!file) return
  try { f.value[QR] = await qrFromFile(file) } catch (err) { error.value = err.message }
}
</script>
<template>
  <h2 class="h2 mt-4">{{ via }} for payments</h2>
  <div class="grid gap-4 sm:grid-cols-2">
    <label><span class="label">{{ via === 'GCash' ? 'Gym GCash number' : 'AUB account number' }}</span><input v-model="f[`${k}Number`]" class="input" inputmode="tel" :placeholder="via === 'GCash' ? '09XXXXXXXXX' : ''" maxlength="30"></label>
    <label><span class="label">{{ via }} account name</span><input v-model="f[`${k}Name`]" class="input" maxlength="80"></label>
  </div>
  <div class="flex flex-wrap items-center gap-5">
    <img v-if="img" :src="img" :alt="`Gym ${via} QR`" width="640" height="640" class="size-40 rounded-lg">
    <div class="min-w-0 flex-1 basis-56">
      <p class="label">{{ via }} QR code</p>
      <p v-if="f[QR]" class="text-sm">{{ payee ? `Account name: ${payee}` : 'QR read successfully.' }}</p>
      <p v-else class="text-sm text-soft">In the {{ via }} app, open the QR for receiving money, save the picture, then upload it here.</p>
      <div class="mt-3 flex flex-wrap gap-2">
        <label class="btn has-focus-visible:outline-2 has-focus-visible:outline-brand">{{ f[QR] ? 'Change QR' : 'Upload QR' }}<input type="file" accept="image/*" class="sr-only" :aria-label="`${via} QR code`" @change="pick"></label>
        <button v-if="f[QR]" type="button" class="btn" :aria-label="`Remove ${via} QR`" @click="f[QR] = ''">Remove</button>
      </div>
      <p v-if="error" class="mt-2 text-sm text-rose" role="alert">{{ error }}</p>
      <p v-else-if="unsaved" class="mt-2 text-sm text-sun" role="status">Not saved yet. Press Save.</p>
    </div>
  </div>
</template>
