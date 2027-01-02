import { computed, ref } from 'vue'
import { useToast } from '../stores/toast'
import { isAndroid, isIOS } from './receipt'

/*
| "Install app" (hinango sa kainan).
| - Android at computer (Chrome, Edge): diretsong install prompt ng browser. Kung wala pa ito, mga hakbang muna.
| - iPhone, iPad, at Safari sa Mac: mga hakbang lang, dahil walang install prompt doon.
| - Messenger, Facebook, atbp.: hindi nakakapag-install doon, kaya ituro ang totoong browser.
*/
const KEY = 'kalibox_installed'
const ua = navigator.userAgent
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
const inApp = (isAndroid || isIOS) && /FBAN|FBAV|FB_IAB|Messenger|Instagram|\bLine\/|TikTok|musical_ly|Viber/i.test(ua)
const mac = !isIOS && /Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome|Chromium|Edg|OPR|Firefox/.test(ua)
export const installMode = inApp ? 'inapp' : isIOS ? 'ios' : isAndroid ? 'android' : mac ? 'mac' : ''

const done = ref(standalone || localStorage.getItem(KEY) === '1')
export const installPrompt = ref(null)
export const installOpen = ref(false)
export const canInstall = computed(() => !standalone && (!!installPrompt.value || (!!installMode && !done.value)))

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault()
  // Lumalabas lang ito kapag hindi (na) naka-install
  localStorage.removeItem(KEY)
  done.value = false
  installPrompt.value = e
})
window.addEventListener('appinstalled', () => {
  localStorage.setItem(KEY, '1')
  done.value = true; installPrompt.value = null; installOpen.value = false
  useToast().success('App installed. Open it from your Home Screen or desktop.')
})

export async function install () {
  const e = installPrompt.value
  if (!e) { installOpen.value = true; return }
  installPrompt.value = null // isang beses lang nagagamit; ibinibigay ulit ng browser kapag pwede na
  try { await e.prompt(); installOpen.value = false } catch { installOpen.value = true }
}
