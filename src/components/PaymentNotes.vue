<script setup>
import { peso, payMethod } from '../lib/format'
defineProps({ p: { type: Object, required: true } })
</script>
<template>
  <span v-if="p.discount" class="block text-sm text-soft wrap-anywhere">Discount {{ peso(p.discount) }} from {{ peso(p.amount + p.discount) }}: {{ p.discountReason }} ({{ p.staffName }})</span>
  <span v-for="(c, i) in p.corrections || []" :key="i" class="block text-sm text-soft wrap-anywhere">Corrected by {{ c.byName }}, previously {{ c.name ? `${c.name}, ` : '' }}{{ payMethod({ ...c, amount: p.amount }) }}{{ c.reference ? ` ${c.reference}` : '' }}: {{ c.reason }}</span>
</template>
