import { ref } from 'vue'

/*
| Pag-register ng service worker (production build lang).
| Hindi agad nag-a-update: lalabas ang "May bagong bersyon" banner.
*/
export const updateReady = ref(false)
let waiting = null

export function registerServiceWorker () {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('/sw.js')
      const track = worker => {
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            waiting = worker
            updateReady.value = true
          }
        })
      }
      if (reg.waiting && navigator.serviceWorker.controller) {
        waiting = reg.waiting
        updateReady.value = true
      }
      reg.addEventListener('updatefound', () => reg.installing && track(reg.installing))
      // Silipin kung may bagong bersyon kada oras
      setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000)
    } catch (e) {
      console.warn('Service worker registration failed', e)
    }
  })
  // Sa unang bisita, kumokontrol din ang bagong service worker (clients.claim).
  // Huwag mag-reload noon: mabubura ang tina-type sa login o setup. Sa update lang.
  let hadController = !!navigator.serviceWorker.controller
  let reloading = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) { hadController = true; return }
    if (reloading) return
    reloading = true
    window.location.reload()
  })
}

export function applyUpdate () {
  if (waiting) waiting.postMessage('SKIP_WAITING')
  else window.location.reload()
}
