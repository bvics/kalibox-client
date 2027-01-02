<script setup>
// Backup ng lahat ng data, sine-save sa device ng admin
import { computed, ref } from 'vue'
import { api, errMsg } from '../lib/api'
import { fmtDate, todayKey } from '../lib/format'
import { save } from '../lib/report'
import { useSession } from '../stores/session'
import { useToast } from '../stores/toast'
import BIcon from './BIcon.vue'
const session = useSession(); const toast = useToast(); const busy = ref(false); const got = ref(0)
const last = computed(() => session.settings.lastBackupAt)
const days = computed(() => Math.floor((Date.now() - new Date(last.value)) / 86400000))
const dayOf = iso => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date(iso))
const size = b => (b < 1048576 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1048576).toFixed(1)} MB`)
async function backup () {
  busy.value = true; got.value = 0
  try {
    const { data } = await api.post('/backup', null, { responseType: 'blob', timeout: 0, onDownloadProgress: e => { got.value = e.loaded } })
    const time = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit' }).replace(':', '')
    save(data, `kalibox-backup-${todayKey()}-${time}.gz`)
    session.settings.lastBackupAt = new Date().toISOString()
    toast.success(`Backup saved (${size(data.size)}). Check your Downloads.`)
  } catch (e) {
    // Blob din ang sagot kapag may error
    if (e.response?.data instanceof Blob) { try { e.response.data = JSON.parse(await e.response.data.text()) } catch { e.response.data = null } }
    toast.error(errMsg(e))
  } finally { busy.value = false }
}
</script>
<template>
  <section class="card p-5" aria-label="Backup">
    <h2 class="h2">Backup</h2>
    <p class="mt-1 text-sm text-soft">Save a copy of all data to this device: members, payments, wallet, check-ins, classes, cash, expenses, payroll, and settings. Keep the file private, because it has personal information.</p>
    <p class="mt-3 text-sm" :class="(!last || days >= 7) && 'text-sun'">{{ last ? `Last backup: ${fmtDate(dayOf(last))}${days >= 7 ? `, ${days} days ago. Please back up again.` : ''}` : 'No backup yet.' }}</p>
    <button class="btn btn-brand mt-4" :disabled="busy || !!session.viewer" @click="backup"><BIcon name="download" />{{ busy ? (got ? `Saving… ${size(got)}` : 'Preparing…') : 'Back up now' }}</button>
  </section>
</template>
