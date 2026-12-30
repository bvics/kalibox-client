<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { api } from '../lib/api'
import { qrImage, readQrPh } from '../lib/qrph'
import { useSession } from '../stores/session'
import { useToast } from '../stores/toast'
/*
| GCash ng gym: QR, number at pangalan. Para sa member (`save`: may button para i-save ang QR,
| dahil hindi nila ma-scan ang sarili nilang screen) at sa front desk (iha-harap sa customer).
*/
defineProps({ save: Boolean })
const session = useSession(); const toast = useToast()
const s = computed(() => session.settings || {})
const img = ref('')
const payee = computed(() => readQrPh(s.value.gcashQr)?.name)
watch(() => s.value.gcashQr, async q => { img.value = q ? await qrImage(q).catch(() => '') : '' }, { immediate: true })
// Laging bago: baka pinalitan na ng owner ang GCash habang bukas ang app
onMounted(async () => { try { session.settings = (await api.get('/auth/me')).data.settings } catch { /* gamitin ang nasa app */ } })
async function copy () {
  try { await navigator.clipboard.writeText(s.value.gcashNumber); toast.success('Nakopya ang number.') } catch { toast.error('Hindi makopya. Pindutin nang matagal ang number.') }
}
</script>
<template>
  <div v-if="s.gcashNumber || s.gcashQr" class="rounded-lg border border-line bg-paper p-4 text-center">
    <template v-if="img">
      <img :src="img" alt="GCash QR ng gym" width="640" height="640" class="mx-auto w-full max-w-60 rounded-lg">
      <p v-if="payee" class="mt-2 text-sm text-soft">Lalabas sa GCash: <span class="text-fg">{{ payee }}</span></p>
      <a v-if="save" :href="img" download="kalibox-gcash-qr.png" class="btn btn-sm mt-3">I-save ang QR</a>
    </template>
    <div v-if="s.gcashNumber" :class="img && 'mt-4'">
      <p class="font-display text-3xl font-bold select-all">{{ s.gcashNumber }}</p>
      <p v-if="s.gcashName">{{ s.gcashName }}</p>
      <button v-if="save" type="button" class="btn btn-sm mt-2" @click="copy">Kopyahin ang number</button>
    </div>
  </div>
  <p v-else class="text-sm text-sun">Wala pang GCash ang gym sa app. {{ session.isStaff ? 'Ilalagay ito ng owner sa Settings.' : 'Magtanong muna sa front desk.' }}</p>
</template>
