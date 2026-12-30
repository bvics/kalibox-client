<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import jsQR from 'jsqr'
const emit = defineEmits(['code'])
const props = defineProps({ paused: Boolean })
const video = ref(null)
const error = ref('')
let stream = null; let timer = null; let dead = false; let last = ''; let lastAt = 0
const canvas = document.createElement('canvas')
const ctx = canvas.getContext('2d', { willReadFrequently: true })

function look () {
  const v = video.value
  if (!v || props.paused || v.readyState < 2) return
  // Pinaliit para mabilis kahit sa lumang tablet
  const k = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight))
  canvas.width = v.videoWidth * k; canvas.height = v.videoHeight * k
  ctx.drawImage(v, 0, 0, canvas.width, canvas.height)
  const hit = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height, { inversionAttempts: 'dontInvert' })
  if (!hit?.data) return
  // Huwag ulitin ang parehong QR na nakatapat pa rin
  if (hit.data === last && Date.now() - lastAt < 4000) { lastAt = Date.now(); return }
  last = hit.data; lastAt = Date.now()
  emit('code', hit.data)
}
onMounted(async () => {
  if (!navigator.mediaDevices?.getUserMedia) { error.value = 'Kailangan ng HTTPS para magamit ang camera.'; return }
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false })
    if (dead) return s.getTracks().forEach(t => t.stop())
    stream = s
    video.value.srcObject = s
    await video.value.play()
    timer = setInterval(look, 180)
  } catch (e) {
    error.value = e.name === 'NotAllowedError' ? 'Hindi pinayagan ang camera. Payagan ito sa settings ng browser.' : 'Hindi mabuksan ang camera sa device na ito.'
  }
})
onBeforeUnmount(() => { dead = true; clearInterval(timer); stream?.getTracks().forEach(t => t.stop()) })
</script>
<template>
  <p v-if="error" class="rounded-lg bg-raised p-4 text-sm text-sun" role="alert">{{ error }}</p>
  <video v-else ref="video" class="aspect-square w-full rounded-lg bg-black object-cover" muted playsinline aria-label="Camera para sa QR" />
</template>
