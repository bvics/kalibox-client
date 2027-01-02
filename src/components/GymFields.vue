<script setup>
const f = defineModel({ type: Object, required: true })
</script>
<template>
  <label><span class="label">Gym name</span><input v-model="f.gymName" class="input" maxlength="80" required></label>
  <div class="grid gap-4 sm:grid-cols-[2fr_1fr]">
    <label><span class="label">Address</span><input v-model="f.address" class="input" maxlength="160"></label>
    <label><span class="label">Contact number</span><input v-model="f.contactNumber" class="input" inputmode="tel" maxlength="30"></label>
  </div>
</template>
