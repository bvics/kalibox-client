import axios from 'axios'

const root = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '').replace(/\/api$/, '')
// 70s: hanggang 1 minuto bago magising ang libreng Render
export const api = axios.create({ baseURL: `${root}/api`, timeout: 70000 })

const KEY = 'kalibox_token'
export const getToken = () => localStorage.getItem(KEY)
export const setToken = t => (t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY))

let onUnauthorized = null
export const setUnauthorizedHandler = fn => { onUnauthorized = fn }

api.interceptors.request.use(c => {
  const t = getToken()
  if (t) c.headers.Authorization = `Bearer ${t}`
  return c
})
api.interceptors.response.use(r => {
  if (/text\/html/.test(String(r.headers?.['content-type']))) throw new Error('Hindi API ang sumagot. I-check ang VITE_API_URL.')
  return r
}, err => {
  if (err.response?.status === 401 && !err.config.url.includes('/auth/login')) onUnauthorized?.(err.response.data?.message)
  return Promise.reject(err)
})

export const errMsg = e => e?.response?.data?.message || (e?.response && ![502, 503, 504].includes(e.response.status) ? 'May nangyaring error. Subukan ulit.' : 'Hindi maka-connect sa server. I-check ang internet.')
// Isang id kada pagbukas ng bayad: hindi madodoble kahit mapindot nang dalawang beses
export const newRequestId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`)
