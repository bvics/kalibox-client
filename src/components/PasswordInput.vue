<script setup>
import { onBeforeUnmount, onMounted, ref, useId } from 'vue'
import BIcon from './BIcon.vue'
defineOptions({ inheritAttrs: false })
// Password na may eye icon. Ang ibang attribute (autocomplete, minlength) ay napupunta sa input.
defineProps({ label: { type: String, required: true } })
const value = defineModel({ type: String, required: true })
const id = useId(); const input = ref(null); const shown = ref(false)
// Itinatago ulit pag-submit: para hindi maiwang nakalantad, at para makilala ng password manager
const hide = () => { shown.value = false }
let form
onMounted(() => { form = input.value.form; form?.addEventListener('submit', hide) })
onBeforeUnmount(() => form?.removeEventListener('submit', hide))
</script>
<template>
  <div :class="$attrs.class">
    <label :for="id" class="label">{{ label }}</label>
    <div class="relative">
      <input :id="id" ref="input" v-model="value" v-bind="{ ...$attrs, class: undefined }" :type="shown ? 'text' : 'password'" class="input !pr-12" autocapitalize="none" autocorrect="off" spellcheck="false" required>
      <button type="button" class="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-lg text-lg text-soft hover:text-fg" :aria-label="shown ? 'Itago ang tinype' : 'Ipakita ang tinype'" :title="shown ? 'Itago' : 'Ipakita'" :aria-controls="id" @mousedown.prevent @click="shown = !shown"><BIcon :name="shown ? 'eyeOff' : 'eye'" /></button>
    </div>
  </div>
</template>
