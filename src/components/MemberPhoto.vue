<script>
import { api } from '../lib/api'
// Naka-login lang ang makakakuha ng picture, kaya hindi pwedeng direktang <img src>
const cache = new Map()
function get (path, v) {
  const key = `${path}?v=${v}`
  if (!cache.has(key)) {
    if (cache.size >= 60) { const [old, p] = cache.entries().next().value; cache.delete(old); p.then(URL.revokeObjectURL, () => {}) }
    cache.set(key, api.get(path, { params: { v }, responseType: 'blob' }).then(r => URL.createObjectURL(r.data)).catch(e => { cache.delete(key); throw e }))
  }
  return cache.get(key)
}
</script>
<script setup>
import { ref, watch } from 'vue'
import BIcon from './BIcon.vue'
// v = photoAt; 0 kapag wala pang picture
const props = defineProps({ path: { type: String, required: true }, v: { type: Number, default: 0 }, name: { type: String, required: true } })
const src = ref('')
watch(() => [props.path, props.v], async ([path, v]) => {
  src.value = ''
  if (!v) return
  try { const u = await get(path, v); if (path === props.path && v === props.v) src.value = u } catch { /* mananatili ang icon */ }
}, { immediate: true })
</script>
<template>
  <img v-if="src" :src="src" :alt="`Picture ni ${name}`" class="shrink-0 bg-raised object-cover">
  <span v-else class="grid shrink-0 place-items-center bg-raised text-soft" role="img" :aria-label="v ? `Picture ni ${name}` : `Walang picture si ${name}`"><BIcon name="person" class="!size-1/2" /></span>
</template>
