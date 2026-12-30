<script setup>
defineProps({ status: { type: String, required: true } })
const T = {
  Active: ['Active', 'text-mint'], Expiring: ['Malapit mag-expire', 'text-sun'], Expired: ['Expired', 'text-rose'],
  None: ['Walang membership', 'text-soft'], WalkIn: ['Walk-in', 'text-soft']
}
</script>
<template><span :class="['whitespace-nowrap text-sm font-semibold', T[status][1]]">{{ T[status][0] }}</span></template>
