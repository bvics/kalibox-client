<script setup>
const f = defineModel({ type: Object, required: true })
</script>
<template>
  <div class="grid gap-4 sm:grid-cols-3">
    <label><span class="label">Annual membership, first year (₱)</span><input v-model="f.membershipFee" class="input" inputmode="decimal" required></label>
    <label><span class="label">Regular daily rate (₱)</span><input v-model="f.regularDayRate" class="input" inputmode="decimal" required></label>
    <label><span class="label">Member daily rate (₱)</span><input v-model="f.memberDayRate" class="input" inputmode="decimal" required></label>
  </div>
</template>
