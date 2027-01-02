<script setup>
import { computed, ref } from 'vue'
import Modal from './Modal.vue'
import PayQr from './PayQr.vue'
import SplitFields from './SplitFields.vue'
import { peso } from '../lib/format'
import { api, errMsg, newRequestId } from '../lib/api'
import { printer, printPayment, setPrinter } from '../lib/printer'
import { useToast } from '../stores/toast'
import { toCents } from '../lib/format'
import { useSession } from '../stores/session'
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
const requestId = newRequestId(); const toast = useToast()
/* Discount: walang limit ang admin; ang staff ay hanggang sa % na nasa Settings. Server ang nagpapatupad. */
const session = useSession()
const max = computed(() => (session.isOwner ? 100 : session.settings.staffDiscountMax || 0))
const disc = ref(null) // { unit: '%' | '₱', value, reason }
const off = computed(() => {
  if (!disc.value || disc.value.value === '') return 0
  if (disc.value.unit === '₱') return toCents(disc.value.value) ?? NaN
  const p = Number(disc.value.value)
  return p >= 0 ? Math.floor(props.amount * p / 100 + 1e-6) : NaN
})
const offError = computed(() => (Number.isNaN(off.value) ? 'Enter a valid discount.' : off.value > props.amount ? 'The discount is larger than the price.' : off.value * 100 > props.amount * max.value ? `You can only give a discount of up to ${max.value}%.` : ''))
const net = computed(() => (offError.value ? props.amount : props.amount - off.value))
const methods = computed(() => (['Cash', 'GCash', 'AUB', ...(props.amount > 1 ? ['Split'] : []), ...(props.balance === null ? [] : ['Wallet'])]))
const cash = ref(''); const parts = ref(null); const other = ref('GCash')
// Kung saan papasok ang hindi cash; '' kapag cash o wallet lang
const via = computed(() => (method.value === 'Split' ? other.value : ['GCash', 'AUB'].includes(method.value) ? method.value : ''))
const splitError = computed(() => method.value === 'Split' && !parts.value?.parts)
const short = computed(() => method.value === 'Wallet' && props.balance < net.value)
async function pay () {
  if (busy.value || short.value || offError.value || splitError.value) return
  busy.value = true; error.value = ''
  try {
    const { data } = await api.post(props.url, { ...props.body, method: method.value, ...(method.value === 'Split' && parts.value.parts), reference: reference.value, requestId, ...(off.value && { discount: off.value, discountReason: disc.value.reason }) })
    emit('paid', data)
    // Naitala na ang bayad kahit hindi makapag-print
    if (printer.value.ready && printer.value.auto) printPayment(requestId, session.settings).catch(e => toast.error(`${e.response ? errMsg(e) : e.message} The payment is already recorded; print the receipt from Payment records.`))
  } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
</script>
<template>
  <Modal :title="title" @close="emit('close')">
    <form @submit.prevent="pay">
      <p class="num font-display text-4xl font-bold">{{ peso(net) }}</p>
      <p v-if="net !== amount" class="num mt-1 text-sm text-soft"><s>{{ peso(amount) }}</s>, less {{ peso(off) }}</p>
      <p v-if="note" class="mt-1 text-sm text-soft">{{ note }}</p>
      <button v-if="max && amount && !disc" type="button" class="mt-2 cursor-pointer py-1 text-sm text-brand hover:underline" @click="disc = { unit: '%', value: '', reason: '' }">Give a discount</button>
      <div v-if="disc" class="mt-4 rounded-lg border border-line p-3">
        <div class="flex items-end gap-2">
          <label class="min-w-0 flex-1"><span class="label">Discount</span><input v-model="disc.value" class="input" inputmode="decimal" autocomplete="off" required></label>
          <button v-for="u in ['%', '₱']" :key="u" type="button" :class="['btn', disc.unit === u && 'btn-brand']" :aria-pressed="disc.unit === u" :aria-label="u === '%' ? 'Percent' : 'Peso'" @click="disc.unit = u">{{ u }}</button>
        </div>
        <label class="mt-3 block"><span class="label">Reason for discount</span><input v-model="disc.reason" class="input" list="discount-reasons" maxlength="100" required></label>
        <datalist id="discount-reasons"><option v-for="x in ['Student', 'Senior', 'PWD', 'Promo']" :key="x" :value="x" /></datalist>
        <p v-if="offError" class="mt-2 text-sm text-rose" role="alert">{{ offError }}</p>
        <p v-else-if="max < 100" class="mt-2 text-sm text-soft">Up to {{ max }}% ({{ peso(Math.floor(amount * max / 100)) }}).</p>
        <button type="button" class="mt-1 cursor-pointer py-1 text-sm text-brand hover:underline" @click="disc = null">Remove discount</button>
      </div>
      <fieldset class="mt-5 grid gap-2" :class="{ 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-2', 5: 'grid-cols-3' }[methods.length]">
        <legend class="label">Payment method</legend>
        <label v-for="m in methods" :key="m" :class="['btn has-focus-visible:outline-2 has-focus-visible:outline-fg', method === m && 'border-brand bg-brand text-white hover:bg-brand']">
          <input v-model="method" type="radio" name="method" :value="m" class="sr-only">{{ m }}
        </label>
      </fieldset>
      <SplitFields v-if="method === 'Split'" ref="parts" v-model="cash" v-model:other="other" :amount="net" />
      <PayQr v-if="via" :via="via" class="mt-4" />
      <label v-if="via" class="mt-4 block"><span class="label">{{ via }} reference (optional)</span><input v-model="reference" class="input" inputmode="numeric" maxlength="40"></label>
      <p v-if="method === 'Wallet'" :class="['mt-4 text-sm', short ? 'text-rose' : 'text-soft']">Wallet balance: {{ peso(balance) }}{{ short ? '. Not enough.' : '' }}</p>
      <label v-if="printer.ready" class="mt-4 flex min-h-9 cursor-pointer items-center gap-2.5 text-sm"><input type="checkbox" class="size-5 accent-brand" :checked="printer.auto" @change="setPrinter({ auto: $event.target.checked })">Print receipt after payment</label>
      <p v-if="error" class="mt-4 text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-mint mt-5 w-full" :disabled="busy || short || !!offError || splitError">{{ busy ? 'Recording…' : 'Accept payment' }}</button>
    </form>
  </Modal>
</template>
