<script setup>
import Modal from './Modal.vue'
defineProps({ name: String, login: String, password: String })
defineEmits(['close'])
</script>
<template>
  <Modal title="Temporary password" @close="$emit('close')">
    <p class="text-sm text-soft">Ibigay ito kay {{ name }}. Isang beses lang itong ipapakita, at papalitan niya sa unang login.</p>
    <dl class="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg border border-line bg-paper p-4">
      <dt class="text-soft">Login</dt><dd class="font-semibold">{{ login }}</dd>
      <dt class="text-soft">Password</dt><dd class="font-mono text-xl font-bold tracking-wider select-all">{{ password }}</dd>
    </dl>
    <button class="btn btn-brand mt-5 w-full" @click="$emit('close')">Naibigay ko na</button>
  </Modal>
</template>
