<script setup>
defineProps({ status: { type: String, required: true } })
const T = {
  Active: ['Active', 'text-mint'], Expiring: ['Expiring soon', 'text-sun'], Expired: ['Expired', 'text-rose'],
  None: ['No membership', 'text-soft'], WalkIn: ['Walk-in', 'text-soft']
}
</script>
<template><span :class="['whitespace-nowrap text-sm font-semibold', T[status][1]]">{{ T[status][0] }}</span></template>
