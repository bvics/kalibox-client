<script setup>
// Iisang picture ng gym: login, at likod ng mga page sa dark theme (kaya isang beses lang dina-download)
import landscape from '../assets/bg-landscape.webp'
import landscapeLg from '../assets/bg-landscape-lg.webp'
import portrait from '../assets/bg-portrait.webp'
defineEmits(['shown'])
</script>
<template>
  <picture>
    <source media="(orientation: landscape)" :srcset="`${landscape} 1920w, ${landscapeLg} 2688w`" sizes="100vw">
    <img :src="portrait" alt="" class="size-full object-cover object-[50%_30%]" @load="$emit('shown')" @error="$emit('shown')">
  </picture>
</template>
