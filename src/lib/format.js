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
export const fmtDay = key => (key === todayKey() ? 'Today' : fmtDate(key, { weekday: 'long', month: 'short', day: 'numeric' }))
export const fmtTime = iso => new Date(iso).toLocaleTimeString('en-PH', { timeZone: TZ, hour: 'numeric', minute: '2-digit' })
export const fmtStamp = iso => new Date(iso).toLocaleString('en-PH', { timeZone: TZ, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
export function fmtHour (hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}
export const variance = v => (!v ? ['Balanced', 'text-mint'] : v < 0 ? [`Short by ${peso(-v)}`, 'text-rose'] : [`Over by ${peso(v)}`, 'text-sun'])
// Tawag sa mga account: ang Owner ay Admin, at ang SuperAdmin ay ang developer
export const ROLE = { SuperAdmin: 'Superadmin', Owner: 'Admin', Staff: 'Staff', Member: 'Member' }
export const FROM = { Kaha: 'Cash drawer', GCash: 'Gym GCash', AUB: 'Gym AUB', Owner: 'Owner\'s money' }
export const TYPE = { Membership: 'Membership fees', Monthly: 'Monthly plans', Class: 'Class fees', DayRate: 'Walk-in / daily rate' }
// Paraan ng bayad; sa hating bayad, magkano ang cash at ang natira (GCash o AUB)
export const payMethod = (p, money = peso) => (p.method === 'Split' ? `Cash ${money(p.cashPart)} + ${p.splitWith || 'GCash'} ${money(p.amount - p.cashPart)}` : p.method)

// Ang presyong nasingil sa check-in: batay sa monthly plan, student, at annual membership
export const rateName = c => (c.plan === 'Monthly' ? 'covered by monthly plan' : `${c.plan === 'Student' ? 'student ' : ''}${['Active', 'Expiring'].includes(c.status) ? 'member rate' : c.plan === 'Student' ? 'rate' : 'regular rate'}`)

// Mga linggo: Lunes ang simula. Ang day ay gaya ng getUTCDay (0 = Linggo)
export const shiftDay = (key, n) => { const d = new Date(`${key}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
export const weekOf = key => shiftDay(key, -((new Date(`${key}T00:00:00Z`).getUTCDay() + 6) % 7))
export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0].map(day => ({ day, name: fmtDate(shiftDay('2024-01-07', day), { weekday: 'long' }), short: fmtDate(shiftDay('2024-01-07', day), { weekday: 'short' }) }))
