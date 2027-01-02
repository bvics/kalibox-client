import axios from 'axios'

const root = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '').replace(/\/api$/, '')
// 70s: hanggang 1 minuto bago magising ang libreng Render
export const api = axios.create({ baseURL: `${root}/api`, timeout: 70000 })

const KEY = 'kalibox_token'
// Pag-view ng superadmin bilang ibang account: sa tab na ito lang, at hindi nagagalaw ang sarili niyang login
const VIEW = 'kalibox_view'
export const getToken = () => sessionStorage.getItem(VIEW) || localStorage.getItem(KEY)
export function setToken (t) {
  const viewing = sessionStorage.getItem(VIEW)
  sessionStorage.removeItem(VIEW)
  if (t) localStorage.setItem(KEY, t)
  else if (!viewing) localStorage.removeItem(KEY)
}
// Buong reload para walang matirang data ng kabilang account
export function startView (t) { sessionStorage.setItem(VIEW, t); location.assign('/') }
export function endView () { sessionStorage.removeItem(VIEW); location.assign('/super/accounts') }

// Pagkakakilanlan ng cellphone na ito. Hindi binubura sa logout: isang cellphone lang ang naka-register kada member
const DEVICE = 'kalibox_device'
export function deviceId () {
  let id = localStorage.getItem(DEVICE)
  if (!/^[a-f0-9]{32}$/.test(id || '')) {
    id = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('')
    localStorage.setItem(DEVICE, id)
  }
  return id
}

let onUnauthorized = null
export const setUnauthorizedHandler = fn => { onUnauthorized = fn }

api.interceptors.request.use(c => {
  const t = getToken()
  if (t) c.headers.Authorization = `Bearer ${t}`
  if (t || c.url === '/registrations') c.headers['X-Device'] = deviceId()
  return c
})
api.interceptors.response.use(r => {
  if (/text\/html/.test(String(r.headers?.['content-type']))) throw new Error('The response did not come from the API. Check VITE_API_URL.')
  return r
}, err => {
  if (err.response?.status === 401 && !err.config.url.includes('/auth/login')) onUnauthorized?.(err.response.data?.message)
  return Promise.reject(err)
})

export const errMsg = e => e?.response?.data?.message || (e?.response && ![502, 503, 504].includes(e.response.status) ? 'Something went wrong. Please try again.' : 'Cannot connect to the server. Check your internet connection.')
// Isang id kada pagbukas ng bayad: hindi madodoble kahit mapindot nang dalawang beses
export const newRequestId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`)
