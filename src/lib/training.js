// My Training: kuwenta ng best at PR. Sa phone ito ginagawa; ang server ay tagatago lang ng mga tala.
import { shiftDay, fmtDate } from './format'

export const KINDS = { Weight: 'Weight and reps', Reps: 'Most reps', Time: 'Fastest time', Hold: 'Longest hold' }
export const EXERCISES = [
  ...['Back Squat', 'Front Squat', 'Overhead Squat', 'Deadlift', 'Sumo Deadlift', 'Romanian Deadlift', 'Bench Press', 'Incline Bench Press', 'Shoulder Press', 'Push Press', 'Push Jerk', 'Clean', 'Power Clean', 'Clean and Jerk', 'Snatch', 'Power Snatch', 'Thruster', 'Barbell Row', 'Hip Thrust', 'Lunges', 'Leg Press', 'Lat Pulldown', 'Kettlebell Swing', 'Wall Ball'].map(n => [n, 'Weight']),
  ...['Pull-ups', 'Chest-to-Bar Pull-ups', 'Push-ups', 'Handstand Push-ups', 'Muscle-ups', 'Toes-to-Bar', 'Dips', 'Burpees', 'Sit-ups', 'Air Squats', 'Box Jumps', 'Double Unders'].map(n => [n, 'Reps']),
  ...['400 m Run', '1 km Run', '5 km Run', '500 m Row', '2 km Row'].map(n => [n, 'Time']),
  ...['Plank', 'Dead Hang', 'Wall Sit', 'Handstand Hold'].map(n => [n, 'Hold'])
]
const same = s => s.trim().replace(/\s+/g, ' ').toLowerCase()
const kg = r => (r.unit === 'lb' ? r.value * 0.45359237 : r.value)
const order = (a, b) => a.date.localeCompare(b.date) || String(a.createdAt).localeCompare(String(b.createdAt))

export function fmtSecs (s) {
  const h = Math.floor(s / 3600); const m = Math.floor(s % 3600 / 60); const x = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`
}
const num = v => String(Math.round(v * 100) / 100)
const repsText = n => `${n} ${n === 1 ? 'rep' : 'reps'}`
export const fmtResult = r => (r.kind === 'Weight' ? `${num(r.value)} ${r.unit} × ${r.reps}` : r.kind === 'Reps' ? repsText(r.value) : fmtSecs(r.value))

// Mas mabuti ang a kaysa b. Sa bigat: mas mabigat muna, saka mas maraming reps
const TOL = 0.01 // kg; dahil sa pagpapalit ng lb at kg
function better (a, b) {
  if (a.kind === 'Time') return a.value < b.value
  if (a.kind !== 'Weight') return a.value > b.value
  const d = kg(a) - kg(b)
  return Math.abs(d) > TOL ? d > 0 : a.reps > b.reps
}
// Nagawa na ito dati: kasing-bigat o mas mabigat, sa ganoon ding dami ng reps o higit pa
const covers = (old, r) => (r.kind === 'Weight' ? kg(old) >= kg(r) - TOL && old.reps >= r.reps : !better(r, old))
export const bestOf = list => list.reduce((a, r) => (!a || better(r, a) ? r : a), null)

// Ang iniangat mula sa unang tala na pareho ang reps
export function gain (list) {
  const b = bestOf(list); const first = list.filter(r => r.reps === b.reps).sort(order)[0]
  if (!better(b, first)) return ''
  if (b.kind === 'Weight') return `+${num((kg(b) - kg(first)) / (b.unit === 'lb' ? 0.45359237 : 1))} ${b.unit}`
  return b.kind === 'Reps' ? `+${repsText(b.value - first.value)}` : `${fmtSecs(Math.abs(b.value - first.value))} ${b.kind === 'Time' ? 'faster' : 'longer'}`
}
export const keyOf = r => `${same(r.exercise)}|${r.kind}`
// Mga tala kada exercise; ang pinakahuling ginawa ang una
export function groupRecords (records) {
  const m = new Map()
  for (const r of records) m.set(keyOf(r), [...(m.get(keyOf(r)) || []), r])
  return [...m].map(([key, l]) => {
    const asc = l.slice().sort(order)
    const prs = new Set(asc.filter((r, i) => i && !asc.slice(0, i).some(o => covers(o, r))).map(r => r._id))
    return { key, name: EXERCISES.find(([n]) => same(n) === same(asc[0].exercise))?.[0] || asc.at(-1).exercise, kind: asc[0].kind, list: asc.toReversed(), best: bestOf(asc), gain: gain(asc), prs }
  }).sort((a, b) => order(b.list[0], a.list[0]))
}
// Best sa bawat bilang ng reps: 1 rep, 3 reps, 5 reps…
export const bestByReps = g => (g.kind !== 'Weight' ? [] : [...new Set(g.list.map(r => r.reps))].sort((a, b) => a - b).map(reps => ({ reps, label: repsText(reps), best: bestOf(g.list.filter(r => r.reps === reps)) })))
// Isang tuldok kada araw, nasa unit ng pinakahuling tala
export function trend (g, reps) {
  const list = g.list.filter(r => g.kind !== 'Weight' || r.reps === reps); const unit = list[0]?.unit; const days = new Map()
  for (const r of list) days.set(r.date, bestOf([days.get(r.date), r].filter(Boolean)))
  const val = r => (g.kind !== 'Weight' || r.unit === unit ? r.value : kg(r) / (unit === 'lb' ? 0.45359237 : 1))
  return { points: [...days.values()].sort(order).map(r => ({ date: r.date, value: val(r) })), format: v => (g.kind === 'Weight' ? `${num(v)} ${unit}` : g.kind === 'Reps' ? String(Math.round(v)) : fmtSecs(Math.round(v))) }
}
// Anong uri ang exercise: sa sariling tala muna, saka sa listahan
export const kindOf = (name, records) => records.find(r => same(r.exercise) === same(name))?.kind || EXERCISES.find(([n]) => same(n) === same(name))?.[1]
export const names = records => [...new Map([...EXERCISES.map(e => e[0]), ...records.map(r => r.exercise)].map(n => [same(n), n])).values()].sort((a, b) => a.localeCompare(b))
export const sameName = (a, b) => same(a) === same(b)

export const fmtItem = i => [`${i.sets} ${i.sets === 1 ? 'set' : 'sets'}`, i.reps && ` × ${i.reps}`, i.weight && ` at ${num(i.weight)} ${i.unit}`].filter(Boolean).join('')
export const dayOf = key => new Date(`${key}T00:00:00Z`).getUTCDay()
export const dayNames = days => (days.length === 7 ? 'Every day' : [1, 2, 3, 4, 5, 6, 0].filter(d => days.includes(d)).map(d => fmtDate(shiftDay('2024-01-07', d), { weekday: 'short' })).join(', '))

// Mga na-check sa workout ngayong araw: sa phone lang, at nabubura kinabukasan
const KEY = id => `kalibox_workout_${id}`
export function loadTicks (user, date) {
  try { const t = JSON.parse(localStorage.getItem(KEY(user))); return t?.date === date ? t.done || {} : {} } catch { return {} }
}
export const saveTicks = (user, date, done) => localStorage.setItem(KEY(user), JSON.stringify({ date, done }))
