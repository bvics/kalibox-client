<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
defineProps({ title: { type: String, required: true } })
const emit = defineEmits(['close'])
const dlg = ref(null)
// Native dialog: kusang may focus trap at Esc
onMounted(() => {
  dlg.value.showModal()
  // Unang field, o ang dialog mismo. Hindi kailanman ang button ng bayad: may Enter sa dulo ang USB scanner
  ;(dlg.value.querySelector('input:not([type=radio]), select') || dlg.value).focus()
})
onBeforeUnmount(() => dlg.value?.close())
</script>
<template>
  <dialog ref="dlg" tabindex="-1" :aria-label="title" class="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-xl bg-panel p-5 text-fg outline-none backdrop:bg-ink/50" @cancel.prevent="emit('close')" @mousedown.self="emit('close')">
    <div class="mb-4 flex items-start justify-between gap-3">
      <h2 class="h2 min-w-0 wrap-anywhere">{{ title }}</h2>
      <button type="button" class="-m-2 grid size-10 shrink-0 place-items-center rounded-lg text-soft hover:text-fg" aria-label="Close" @click="emit('close')"><BIcon name="x" /></button>
    </div>
    <slot />
  </dialog>
</template>
<script>
import BIcon from './BIcon.vue'
export default { components: { BIcon } }
</script>
