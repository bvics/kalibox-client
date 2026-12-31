// Sentimo → ₱1,234.50
export const peso = c => `₱${(Number(c || 0) / 100).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
export const signed = v => `${v < 0 ? '−' : ''}${peso(Math.abs(v))}`
// "150.50" → 15050; null kapag hindi tama
export function toCents (v) {
  const s = String(v ?? '').replace(/,/g, '').trim()
  return /^\d+(\.\d{1,2})?$/.test(s) ? Math.round(Number(s) * 100) : null
}
export const fromCents = c => (c === undefined || c === null ? '' : String(c / 100))

const TZ = 'Asia/Manila'
export const todayKey = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
export const fmtDate = (key, o = { month: 'short', day: 'numeric', year: 'numeric' }) => (key ? new Date(`${key}T00:00:00Z`).toLocaleDateString('en-PH', { timeZone: 'UTC', ...o }) : '')
export const fmtDay = key => (key === todayKey() ? 'Ngayon' : fmtDate(key, { weekday: 'long', month: 'short', day: 'numeric' }))
export const fmtTime = iso => new Date(iso).toLocaleTimeString('en-PH', { timeZone: TZ, hour: 'numeric', minute: '2-digit' })
export const fmtStamp = iso => new Date(iso).toLocaleString('en-PH', { timeZone: TZ, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
export function fmtHour (hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}
export const variance = v => (!v ? ['Tugma', 'text-mint'] : v < 0 ? [`Kulang ng ${peso(-v)}`, 'text-rose'] : [`Sobra ng ${peso(v)}`, 'text-sun'])
// Tawag sa mga account: ang Owner ay Admin, at ang SuperAdmin ay ang developer
export const ROLE = { SuperAdmin: 'Superadmin', Owner: 'Admin', Staff: 'Staff', Member: 'Member' }
export const FROM = { Kaha: 'Cash sa kaha', GCash: 'GCash ng gym', Owner: 'Pera ng may-ari' }
export const TYPE = { Membership: 'Membership fees', Class: 'Night class', DayRate: 'Walk-in / daily rate' }
// Paraan ng bayad; sa hating bayad, magkano ang cash at GCash
export const payMethod = (p, money = peso) => (p.method === 'Split' ? `Cash ${money(p.cashPart)} + GCash ${money(p.amount - p.cashPart)}` : p.method)
