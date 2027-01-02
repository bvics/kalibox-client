import { api } from './api'

/*
| Push sa device ng staff. Kailangan ng production build (service worker).
| Sa iPhone: gumagana lang kapag naka-"Add to Home Screen".
*/
const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
const reg = async () => (supported() ? (await navigator.serviceWorker.getRegistration()) || null : null)
const bytes = b64 => Uint8Array.from(atob((b64 + '='.repeat((4 - b64.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))

export async function pushState () {
  if (!supported()) return 'unsupported'
  const r = await reg()
  if (!r) return 'no-sw'
  if (Notification.permission === 'denied') return 'denied'
  return (await r.pushManager.getSubscription()) ? 'on' : 'off'
}
export async function enablePush () {
  if (await Notification.requestPermission() !== 'granted') throw new Error('Notifications were not allowed in the browser.')
  const r = await reg()
  const { data } = await api.get('/push/key')
  const sub = await r.pushManager.getSubscription() || await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(data.publicKey) })
  await api.post('/push/subscribe', { subscription: sub.toJSON() })
}
export async function disablePush () {
  const sub = await (await reg())?.pushManager.getSubscription()
  if (!sub) return
  await api.post('/push/unsubscribe', { endpoint: sub.endpoint }).catch(() => {})
  await sub.unsubscribe()
}
