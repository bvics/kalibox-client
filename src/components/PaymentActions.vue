<script setup>
import { ref } from 'vue'
import BIcon from './BIcon.vue'
import Modal from './Modal.vue'
import ReasonModal from './ReasonModal.vue'
import { api, errMsg } from '../lib/api'
import { peso } from '../lib/format'
import { useToast } from '../stores/toast'
defineOptions({ inheritAttrs: false })
// I-edit at Void ng isang bayad. Staff: para sa bayad ngayong araw lang.
const props = defineProps({ p: { type: Object, required: true }, icons: Boolean })
const emit = defineEmits(['done'])
const toast = useToast()
const voiding = ref(false); const f = ref(null); const busy = ref(false); const error = ref('')
const note = () => [`${props.p.name}: ${props.p.description}, ${peso(props.p.amount)}.`, props.p.method === 'Wallet' ? 'Ibabalik ito sa wallet.' : 'Ibalik ang pera sa nagbayad.', !props.p.member && 'Aalisin din ang walk-in sa attendance.'].filter(Boolean).join(' ')
const open = () => { error.value = ''; f.value = { method: props.p.method, reference: props.p.reference || '', reason: '', ...(!props.p.member && { name: props.p.name }) } }
async function save () {
  busy.value = true; error.value = ''
  try { await api.post(`/payments/${props.p._id}/correct`, f.value); f.value = null; toast.success('Naitama ang bayad.'); emit('done') } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
</script>
<template>
  <span v-if="icons" v-bind="$attrs" class="inline-flex gap-2">
    <button v-if="p.method !== 'Wallet'" type="button" class="btn btn-sm !px-2.5" :aria-label="`I-edit ang bayad ni ${p.name}`" title="I-edit" @click="open"><BIcon name="pencil" /></button>
    <button type="button" class="btn btn-sm !px-2.5 text-rose" :aria-label="`I-void ang bayad ni ${p.name}`" title="I-void" @click="voiding = true"><BIcon name="trash" /></button>
  </span>
  <span v-else v-bind="$attrs" class="inline-flex gap-4 whitespace-nowrap">
    <button v-if="p.method !== 'Wallet'" type="button" class="cursor-pointer py-1 text-brand" @click="open">I-edit</button>
    <button type="button" class="cursor-pointer py-1 text-rose" @click="voiding = true">Void</button>
  </span>
  <ReasonModal v-if="voiding" title="I-void ang bayad" :note="note()" :url="`/payments/${p._id}/void`" action="I-void" @close="voiding = false" @done="voiding = false; toast.success('Na-void.'); emit('done')" />
  <Modal v-if="f" title="I-edit ang bayad" @close="f = null">
    <form class="text-left whitespace-normal" @submit.prevent="save">
      <p class="mb-4 text-sm text-soft">{{ p.name }}: {{ p.description }}, {{ peso(p.amount) }}. Kung mali ang halaga, i-void ito at singilin ulit.</p>
      <label v-if="!p.member" class="mb-4 block"><span class="label">Pangalan</span><input v-model="f.name" class="input" maxlength="80" placeholder="Walk-in"></label>
      <fieldset class="grid grid-cols-2 gap-2"><legend class="label">Tamang paraan ng bayad</legend>
        <label v-for="m in ['Cash', 'GCash']" :key="m" :class="['btn has-focus-visible:outline-2 has-focus-visible:outline-ink', f.method === m && 'border-brand bg-brand text-white hover:bg-brand']"><input v-model="f.method" type="radio" name="correct-method" :value="m" class="sr-only">{{ m }}</label>
      </fieldset>
      <label v-if="f.method === 'GCash'" class="mt-4 block"><span class="label">GCash reference (opsyonal)</span><input v-model="f.reference" class="input" inputmode="numeric" maxlength="40"></label>
      <label class="mt-4 block"><span class="label">Dahilan</span><input v-model="f.reason" class="input" required maxlength="200"></label>
      <p v-if="error" class="mt-3 text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn btn-brand mt-5 w-full" :disabled="busy">I-save</button>
    </form>
  </Modal>
</template>
