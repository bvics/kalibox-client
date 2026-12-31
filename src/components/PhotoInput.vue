<script setup>
import { ref } from 'vue'
import { toPhoto } from '../lib/photo'
import BIcon from './BIcon.vue'
// upload: may pagpipilian din mula sa files (staff lang)
defineProps({ upload: Boolean, front: { type: Boolean, default: true } })
const photo = defineModel({ type: String, default: '' })
const error = ref(''); const busy = ref(false)
async function pick (e) {
  const file = e.target.files[0]; e.target.value = ''; error.value = ''
  if (!file) return
  busy.value = true
  try { photo.value = await toPhoto(file) } catch (err) { error.value = err.message } finally { busy.value = false }
}
</script>
<template>
  <div>
    <div class="flex items-center gap-4">
      <img v-if="photo" :src="`data:image/jpeg;base64,${photo}`" alt="Ang kinuhang picture" class="size-24 shrink-0 rounded-xl object-cover">
      <span v-else class="grid size-24 shrink-0 place-items-center rounded-xl bg-raised text-4xl text-soft"><BIcon name="person" /></span>
      <div class="flex min-w-0 flex-1 flex-wrap gap-2">
        <label class="btn has-focus-visible:outline-2 has-focus-visible:outline-brand"><span>{{ busy ? 'Sandali…' : photo ? 'Ulitin' : 'Kumuha ng picture' }}</span><input type="file" accept="image/*" :capture="front ? 'user' : 'environment'" class="sr-only" aria-label="Kumuha ng picture" @change="pick"></label>
        <label v-if="upload" class="btn has-focus-visible:outline-2 has-focus-visible:outline-brand"><span>Pumili ng file</span><input type="file" accept="image/*" class="sr-only" aria-label="Pumili ng file" @change="pick"></label>
      </div>
    </div>
    <p v-if="error" class="mt-2 text-sm text-rose" role="alert">{{ error }}</p>
  </div>
</template>
