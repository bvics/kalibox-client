<script setup>
defineProps({ gym: { type: Object, default: null } })
</script>
<template>
  <address v-if="gym?.address || gym?.contactNumber" class="text-center text-sm text-soft not-italic">
    <span v-if="gym.address" class="block">{{ gym.address }}</span>
    <a v-if="gym.contactNumber" :href="`tel:${gym.contactNumber.replace(/[^+\d]/g, '')}`" class="num inline-block py-1 font-semibold text-brand">{{ gym.contactNumber }}</a>
  </address>
</template>
