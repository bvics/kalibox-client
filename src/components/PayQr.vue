<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { api } from '../lib/api'
import { qrImage, readQrPh } from '../lib/qrph'
import { useSession } from '../stores/session'
import { useToast } from '../stores/toast'
/*
| GCash o AUB ng gym (`via`): QR, number at pangalan. Para sa member (`save`: may button para i-save ang QR,
| dahil hindi nila ma-scan ang sarili nilang screen) at sa front desk (iha-harap sa customer).
*/
const props = defineProps({ via: { type: String, default: 'GCash' }, save: Boolean })
const session = useSession(); const toast = useToast()
const s = computed(() => { const x = session.settings || {}; const k = props.via.toLowerCase(); return { qr: x[`${k}Qr`], number: x[`${k}Number`], name: x[`${k}Name`] } })
const img = ref('')
const payee = computed(() => readQrPh(s.value.qr)?.name)
watch(() => s.value.qr, async q => { img.value = q ? await qrImage(q).catch(() => '') : '' }, { immediate: true })
// Laging bago: baka pinalitan na ng owner ang GCash habang bukas ang app
onMounted(async () => { try { session.settings = (await api.get('/auth/me')).data.settings } catch { /* gamitin ang nasa app */ } })
async function copy () {
  try { await navigator.clipboard.writeText(s.value.number); toast.success('Number copied.') } catch { toast.error('Could not copy. Press and hold the number instead.') }
}
</script>
<template>
  <div v-if="s.number || s.qr" class="rounded-lg border border-line bg-paper p-4 text-center">
    <template v-if="img">
      <img :src="img" :alt="`Gym ${via} QR`" width="640" height="640" class="mx-auto w-full max-w-60 rounded-lg">
      <p v-if="payee" class="mt-2 text-sm text-soft">Name shown in {{ via }}: <span class="text-fg">{{ payee }}</span></p>
      <a v-if="save" :href="img" :download="`kalibox-${via.toLowerCase()}-qr.png`" class="btn btn-sm mt-3">Save QR</a>
    </template>
    <div v-if="s.number" :class="img && 'mt-4'">
      <p class="font-display text-3xl font-bold wrap-anywhere select-all">{{ s.number }}</p>
      <p v-if="s.name">{{ s.name }}</p>
      <button v-if="save" type="button" class="btn btn-sm mt-2" @click="copy">Copy number</button>
    </div>
  </div>
  <p v-else class="text-sm text-sun">The gym has no {{ via }} details in the app yet. {{ session.isStaff ? 'An admin can add them in Settings.' : 'Please ask at the front desk.' }}</p>
</template>
