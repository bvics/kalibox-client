<script setup>
// Maliliit na tatak: may monthly plan at student
defineProps({ m: { type: Object, required: true } })
</script>
<template><span v-if="m.monthly || m.student" class="text-sm font-semibold whitespace-nowrap text-brand">{{ [m.monthly && 'Monthly plan', m.student && 'Student'].filter(Boolean).join(', ') }}</span></template>
