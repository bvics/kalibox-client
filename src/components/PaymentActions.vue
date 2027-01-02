<script setup>
import { computed, ref } from 'vue'
import BIcon from './BIcon.vue'
import Modal from './Modal.vue'
import ReasonModal from './ReasonModal.vue'
import SplitFields from './SplitFields.vue'
import { api, errMsg } from '../lib/api'
import { peso, fromCents, payMethod } from '../lib/format'
import { useToast } from '../stores/toast'
defineOptions({ inheritAttrs: false })
// I-edit at Void ng isang bayad. Staff: para sa bayad ngayong araw lang.
const props = defineProps({ p: { type: Object, required: true }, icons: Boolean })
const emit = defineEmits(['done'])
const toast = useToast()
const voiding = ref(false); const f = ref(null); const busy = ref(false); const error = ref('')
const note = () => [`${props.p.name}: ${props.p.description}, ${peso(props.p.amount)}.`, props.p.method === 'Wallet' ? 'This will be returned to the wallet.' : props.p.method === 'Split' ? `Return to the payer: ${payMethod(props.p)}.` : 'Return the money to the payer.', !props.p.member && props.p.type !== 'Class' && 'The walk-in will also be removed from attendance.'].filter(Boolean).join(' ')
const methods = computed(() => ['Cash', 'GCash', 'AUB', ...(props.p.amount > 1 ? ['Split'] : [])])
const cash = ref(''); const other = ref('GCash'); const parts = ref(null)
const splitError = computed(() => f.value?.method === 'Split' && !parts.value?.parts)
const open = () => { error.value = ''; other.value = props.p.splitWith || 'GCash'; cash.value = props.p.cashPart ? String(fromCents(props.p.cashPart)) : ''; f.value = { method: props.p.method, reference: props.p.reference || '', reason: '', ...(!props.p.member && { name: props.p.name }) } }
async function save () {
  if (splitError.value) return
  busy.value = true; error.value = ''
  try { await api.post(`/payments/${props.p._id}/correct`, { ...f.value, ...(f.value.method === 'Split' && parts.value.parts) }); f.value = null; toast.success('Payment corrected.'); emit('done') } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
</script>
<template>
  <span v-if="icons" v-bind="$attrs" class="inline-flex gap-2">
    <button v-if="p.method !== 'Wallet'" type="button" class="btn btn-sm !px-2.5" :aria-label="`Edit payment of ${p.name}`" title="Edit" @click="open"><BIcon name="pencil" /></button>
    <button type="button" class="btn btn-sm !px-2.5 text-rose" :aria-label="`Void payment of ${p.name}`" title="Void" @click="voiding = true"><BIcon name="trash" /></button>
  </span>
  <span v-else v-bind="$attrs" class="inline-flex gap-4 whitespace-nowrap">
    <button v-if="p.method !== 'Wallet'" type="button" class="min-w-8 cursor-pointer py-1 text-brand" @click="open">Edit</button>
    <button type="button" class="cursor-pointer py-1 text-rose" @click="voiding = true">Void</button>
  </span>
  <ReasonModal v-if="voiding" title="Void payment" :note="note()" :url="`/payments/${p._id}/void`" action="Void" @close="voiding = false" @done="voiding = false; toast.success('Voided.'); emit('done')" />
  <Modal v-if="f" title="Edit payment" @close="f = null">
    <form class="text-left whitespace-normal" @submit.prevent="save">
      <p class="mb-4 text-sm text-soft">{{ p.name }}: {{ p.description }}, {{ peso(p.amount) }}. If the amount is wrong, void it and charge again.</p>
      <label v-if="!p.member" class="mb-4 block"><span class="label">Name</span><input v-model="f.name" class="input" maxlength="80" placeholder="Walk-in"></label>
      <fieldset :class="['grid gap-2', methods.length === 3 ? 'grid-cols-3' : 'grid-cols-2']"><legend class="label">Correct payment method</legend>
        <label v-for="m in methods" :key="m" :class="['btn has-focus-visible:outline-2 has-focus-visible:outline-fg', f.method === m && 'border-brand bg-brand text-white hover:bg-brand']"><input v-model="f.method" type="radio" name="correct-method" :value="m" class="sr-only">{{ m }}</label>
      </fieldset>
      <SplitFields v-if="f.method === 'Split'" ref="parts" v-model="cash" v-model:other="other" :amount="p.amount" />
      <label v-if="f.method !== 'Cash'" class="mt-4 block"><span class="label">{{ f.method === 'Split' ? other : f.method }} reference (optional)</span><input v-model="f.reference" class="input" inputmode="numeric" maxlength="40"></label>
      <label class="mt-4 block"><span class="label">Reason</span><input v-model="f.reason" class="input" required maxlength="200"></label>
      <p v-if="error" class="mt-3 text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-brand mt-5 w-full" :disabled="busy || splitError">Save</button>
    </form>
  </Modal>
</template>
