<script setup>
import { computed } from 'vue'
import { peso, toCents } from '../lib/format'
// Hating bayad: cash ang inilalagay, GCash ang natira. v-model = halaga ng cash na nakasulat.
const props = defineProps({ amount: { type: Number, required: true } })
const cash = defineModel({ type: String, required: true })
const cents = computed(() => toCents(cash.value))
const valid = computed(() => cents.value > 0 && cents.value < props.amount)
defineExpose({ parts: computed(() => (valid.value ? { cash: cents.value, gcash: props.amount - cents.value } : null)) })
</script>
<template>
  <div class="mt-4 rounded-lg border border-line p-3">
    <label class="block"><span class="label">How much is cash? (₱)</span><input v-model="cash" class="input num !text-xl font-bold" inputmode="decimal" autocomplete="off" required></label>
    <p v-if="cash && !valid" class="mt-2 text-sm text-rose" role="alert">Cash must be more than 0 and less than {{ peso(amount) }}.</p>
    <p v-else class="mt-2 flex items-baseline justify-between gap-3" aria-live="polite"><span>GCash, remaining amount</span><span class="num text-xl font-bold">{{ peso(valid ? amount - cents : amount) }}</span></p>
  </div>
</template>
