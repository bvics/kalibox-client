<script setup>
import { computed } from 'vue'
import { peso, toCents } from '../lib/format'
// Hating bayad: cash ang inilalagay, GCash o AUB ang natira. v-model = halaga ng cash na nakasulat.
const props = defineProps({ amount: { type: Number, required: true } })
const cash = defineModel({ type: String, required: true })
const other = defineModel('other', { type: String, default: 'GCash' })
const cents = computed(() => toCents(cash.value))
const valid = computed(() => cents.value > 0 && cents.value < props.amount)
defineExpose({ parts: computed(() => (valid.value ? { cash: cents.value, [other.value.toLowerCase()]: props.amount - cents.value } : null)) })
</script>
<template>
  <div class="mt-4 rounded-lg border border-line p-3">
    <label class="block"><span class="label">How much is cash? (₱)</span><input v-model="cash" class="input num !text-xl font-bold" inputmode="decimal" autocomplete="off" required></label>
    <fieldset class="mt-3 flex flex-wrap items-center gap-2"><legend class="label">Pay the rest with</legend>
      <label v-for="m in ['GCash', 'AUB']" :key="m" class="btn btn-sm has-checked:border-brand has-checked:bg-brand has-checked:text-white has-focus-visible:outline-2"><input v-model="other" type="radio" name="split-with" :value="m" class="sr-only" :aria-label="`Rest in ${m}`">{{ m }}</label>
    </fieldset>
    <p v-if="cash && !valid" class="mt-2 text-sm text-rose" role="alert">Cash must be more than 0 and less than {{ peso(amount) }}.</p>
    <p v-else class="mt-2 flex items-baseline justify-between gap-3" aria-live="polite"><span>{{ other }}, remaining amount</span><span class="num text-xl font-bold">{{ peso(valid ? amount - cents : amount) }}</span></p>
  </div>
</template>
