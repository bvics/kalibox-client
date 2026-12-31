<script setup>
defineProps({ parts: { type: Array, required: true } })
</script>
<template><template v-for="([t, bold], i) in parts" :key="i"><strong v-if="bold">{{ t }}</strong><template v-else>{{ t }}</template></template></template>
