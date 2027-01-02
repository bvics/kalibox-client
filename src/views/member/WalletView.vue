<script setup>
import { onMounted, ref } from 'vue'
import { api, errMsg } from '../../lib/api'
import { peso, fmtStamp, toCents } from '../../lib/format'
import { useToast } from '../../stores/toast'
import Modal from '../../components/Modal.vue'
import GcashInfo from '../../components/GcashInfo.vue'
const toast = useToast()
const d = ref(null); const f = ref(null); const error = ref(''); const busy = ref(false)
async function load () { try { d.value = (await api.get('/wallet/mine')).data } catch (e) { toast.error(errMsg(e)) } }
onMounted(load)
async function send () {
  const amount = toCents(f.value.amount)
  if (!amount) { error.value = 'Enter a valid amount.'; return }
  busy.value = true; error.value = ''
  try { await api.post('/wallet/requests', { amount, reference: f.value.reference }); f.value = null; toast.success('Sent. The load will be added once staff confirms it.'); load() } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
const ST = { Pending: ['Waiting for staff', 'text-sun'], Approved: ['Added', 'text-mint'], Rejected: ['Rejected', 'text-rose'] }
</script>
<template>
  <div v-if="d" class="mx-auto max-w-xl">
    <h1 class="text-soft">Wallet balance</h1>
    <p class="num font-display text-3xl min-[340px]:text-5xl leading-none font-bold">{{ peso(d.balance) }}</p>
    <button class="btn btn-brand mt-5" @click="error = ''; f = { amount: '', reference: '' }">Load using GCash</button>
    <p class="mt-3 text-sm text-soft">You can also load cash at the front desk. Load is for gym use only and cannot be exchanged for cash.</p>
    <section v-if="d.requests.length" class="mt-8"><h2 class="h2">Load requests</h2><ul class="card mt-3 divide-y divide-line"><li v-for="r in d.requests" :key="r._id" class="flex justify-between gap-3 px-4 py-3 text-sm"><div class="min-w-0"><p class="num font-semibold">{{ peso(r.amount) }}</p><p class="wrap-anywhere text-soft">Ref {{ r.reference }}</p></div><p :class="['text-right font-semibold', ST[r.status][1]]">{{ ST[r.status][0] }}<span v-if="r.reason" class="block font-normal">{{ r.reason }}</span></p></li></ul></section>
    <section class="mt-8"><h2 class="h2">History</h2><p v-if="!d.transactions.length" class="mt-2 text-soft">Your wallet has no transactions yet.</p><ul v-else class="card mt-3 divide-y divide-line"><li v-for="t in d.transactions" :key="t._id" class="flex justify-between gap-3 px-4 py-3 text-sm"><div class="min-w-0"><p class="font-medium">{{ t.description }}</p><p class="text-soft">{{ fmtStamp(t.createdAt) }}</p></div><div class="num shrink-0 text-right"><p :class="['font-semibold', t.amount > 0 && 'text-mint']">{{ t.amount > 0 ? '+' : '−' }}{{ peso(Math.abs(t.amount)) }}</p><p class="text-soft">{{ peso(t.balanceAfter) }}</p></div></li></ul></section>
  </div>
  <Modal v-if="f" title="Load wallet" @close="f = null">
    <form class="grid gap-4" @submit.prevent="send">
      <p class="text-sm text-soft">1. Pay to the gym's GCash. In the GCash app, tap QR and upload the saved QR, or send to the number.</p>
      <GcashInfo save />
      <p class="text-sm text-soft">2. Enter the amount and reference number from your GCash receipt</p>
      <label><span class="label">Amount (₱)</span><input v-model="f.amount" class="input" inputmode="decimal" required></label>
      <label><span class="label">Reference number</span><input v-model="f.reference" class="input" maxlength="40" required></label>
      <p v-if="error" class="text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-brand" :disabled="busy">Send to staff</button>
    </form>
  </Modal>
</template>
