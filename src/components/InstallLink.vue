<script setup>
// Sa login at registration
import { canInstall, install } from '../lib/install'
import BIcon from './BIcon.vue'
</script>
<template><button v-if="canInstall" type="button" class="btn mt-3 w-full" @click="install"><BIcon name="download" />Install app</button></template>
