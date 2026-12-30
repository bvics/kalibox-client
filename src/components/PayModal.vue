<script setup>
import { computed, ref } from 'vue'
import Modal from './Modal.vue'
import GcashInfo from './GcashInfo.vue'
import { peso } from '../lib/format'
import { api, errMsg, newRequestId } from '../lib/api'
/*
| Iisang bintana ng bayad para sa membership, daily rate, class at walk-in.
| `balance` = laman ng wallet; null kapag walang wallet (walk-in, load).
*/
const props = defineProps({ title: String, amount: Number, url: String, body: { type: Object, default: () => ({}) }, balance: { type: Number, default: null }, note: String })
const emit = defineEmits(['close', 'paid'])
const method = ref('Cash')
const reference = ref('')
const busy = ref(false)
const error = ref('')
const requestId = newRequestId()
const methods = computed(() => (props.balance === null ? ['Cash', 'GCash'] : ['Cash', 'GCash', 'Wallet']))
const short = computed(() => method.value === 'Wallet' && props.balance < props.amount)
async function pay () {
  if (busy.value || short.value) return
  busy.value = true; error.value = ''
  try {
    const { data } = await api.post(props.url, { ...props.body, method: method.value, reference: reference.value, requestId })
    emit('paid', data)
  } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
</script>
<template>
  <Modal :title="title" @close="emit('close')">
    <form @submit.prevent="pay">
      <p class="num font-display text-4xl font-bold">{{ peso(amount) }}</p>
      <p v-if="note" class="mt-1 text-sm text-soft">{{ note }}</p>
      <fieldset class="mt-5 grid gap-2" :class="methods.length === 3 ? 'grid-cols-3' : 'grid-cols-2'">
        <legend class="label">Paraan ng bayad</legend>
        <label v-for="m in methods" :key="m" :class="['btn has-focus-visible:outline-2 has-focus-visible:outline-ink', method === m && 'border-brand bg-brand text-white hover:bg-brand']">
          <input v-model="method" type="radio" name="method" :value="m" class="sr-only">{{ m }}
        </label>
      </fieldset>
      <GcashInfo v-if="method === 'GCash'" class="mt-4" />
      <label v-if="method === 'GCash'" class="mt-4 block"><span class="label">GCash reference (opsyonal)</span><input v-model="reference" class="input" inputmode="numeric" maxlength="40"></label>
      <p v-if="method === 'Wallet'" :class="['mt-4 text-sm', short ? 'text-rose' : 'text-soft']">Laman ng wallet: {{ peso(balance) }}{{ short ? '. Kulang ito.' : '' }}</p>
      <p v-if="error" class="mt-4 text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-mint mt-5 w-full" :disabled="busy || short">{{ busy ? 'Itinatala…' : 'Tanggapin ang bayad' }}</button>
    </form>
  </Modal>
</template>
