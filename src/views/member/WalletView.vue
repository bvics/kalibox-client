<script setup>
import { onMounted, ref } from 'vue'
import { api, errMsg } from '../../lib/api'
import { peso, fmtStamp, toCents } from '../../lib/format'
import { useSession } from '../../stores/session'
import { useToast } from '../../stores/toast'
import Modal from '../../components/Modal.vue'
const s = useSession().settings; const toast = useToast()
const d = ref(null); const f = ref(null); const error = ref(''); const busy = ref(false)
async function load () { try { d.value = (await api.get('/wallet/mine')).data } catch (e) { toast.error(errMsg(e)) } }
onMounted(load)
async function send () {
  const amount = toCents(f.value.amount)
  if (!amount) { error.value = 'Ilagay ang tamang halaga.'; return }
  busy.value = true; error.value = ''
  try { await api.post('/wallet/requests', { amount, reference: f.value.reference }); f.value = null; toast.success('Naipadala. Papasok ang load kapag na-confirm ng staff.'); load() } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
const ST = { Pending: ['Hinihintay ang staff', 'text-sun'], Approved: ['Pumasok na', 'text-mint'], Rejected: ['Tinanggihan', 'text-rose'] }
</script>
<template>
  <div v-if="d" class="mx-auto max-w-xl">
    <h1 class="text-soft">Laman ng wallet</h1>
    <p class="num font-display text-5xl min-[340px]:text-6xl leading-none font-bold">{{ peso(d.balance) }}</p>
    <button class="btn btn-brand mt-5" @click="error = ''; f = { amount: '', reference: '' }">Magpa-load gamit ang GCash</button>
    <p class="mt-3 text-sm text-soft">Pwede ring mag-load ng cash sa front desk. Pang-gym lang ang load at hindi naipapalit sa cash.</p>
    <section v-if="d.requests.length" class="mt-8"><h2 class="h2">Mga load request</h2><ul class="card mt-3 divide-y divide-line"><li v-for="r in d.requests" :key="r._id" class="flex justify-between gap-3 px-4 py-3 text-sm"><div class="min-w-0"><p class="num font-semibold">{{ peso(r.amount) }}</p><p class="wrap-anywhere text-soft">Ref {{ r.reference }}</p></div><p :class="['text-right font-semibold', ST[r.status][1]]">{{ ST[r.status][0] }}<span v-if="r.reason" class="block font-normal">{{ r.reason }}</span></p></li></ul></section>
    <section class="mt-8"><h2 class="h2">History</h2><p v-if="!d.transactions.length" class="mt-2 text-soft">Wala pang galaw ang wallet mo.</p><ul v-else class="card mt-3 divide-y divide-line"><li v-for="t in d.transactions" :key="t._id" class="flex justify-between gap-3 px-4 py-3 text-sm"><div class="min-w-0"><p class="font-medium">{{ t.description }}</p><p class="text-soft">{{ fmtStamp(t.createdAt) }}</p></div><div class="num shrink-0 text-right"><p :class="['font-semibold', t.amount > 0 && 'text-mint']">{{ t.amount > 0 ? '+' : '−' }}{{ peso(Math.abs(t.amount)) }}</p><p class="text-soft">{{ peso(t.balanceAfter) }}</p></div></li></ul></section>
  </div>
  <Modal v-if="f" title="Magpa-load" @close="f = null">
    <form class="grid gap-4" @submit.prevent="send">
      <div v-if="s.gcashNumber" class="rounded-lg bg-ink p-4"><p class="text-sm text-soft">1. Magpadala sa GCash ng gym</p><p class="font-display text-3xl font-bold select-all">{{ s.gcashNumber }}</p><p>{{ s.gcashName }}</p></div>
      <p v-else class="text-sm text-sun">Wala pang GCash number ang gym sa app. Magtanong muna sa front desk.</p>
      <p class="text-sm text-soft">2. Ilagay ang halaga at reference number na nasa GCash receipt</p>
      <label><span class="label">Halaga (₱)</span><input v-model="f.amount" class="input" inputmode="decimal" required></label>
      <label><span class="label">Reference number</span><input v-model="f.reference" class="input" maxlength="40" required></label>
      <p v-if="error" class="text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-brand" :disabled="busy">Ipadala sa staff</button>
    </form>
  </Modal>
</template>
