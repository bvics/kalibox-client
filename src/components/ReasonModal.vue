<script setup>
import { ref } from 'vue'
import Modal from './Modal.vue'
import { api, errMsg } from '../lib/api'
const props = defineProps({ title: String, note: String, url: String, action: String, body: Object })
const emit = defineEmits(['close', 'done'])
const reason = ref(''); const busy = ref(false); const error = ref('')
async function go () {
  busy.value = true; error.value = ''
  try { await api.post(props.url, { ...props.body, reason: reason.value }); emit('done') } catch (e) { error.value = errMsg(e) } finally { busy.value = false }
}
</script>
<template>
  <Modal :title="title" @close="emit('close')">
    <form @submit.prevent="go">
      <p class="mb-4 text-sm text-soft">{{ note }}</p>
      <label><span class="label">Dahilan</span><input v-model="reason" class="input" required maxlength="200"></label>
      <p v-if="error" class="mt-3 text-sm text-rose" role="alert">{{ error }}</p>
      <button class="btn mt-5 w-full bg-rose text-ink hover:bg-rose/85" :disabled="busy">{{ action }}</button>
    </form>
  </Modal>
</template>
