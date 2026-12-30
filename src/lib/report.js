import { fmtDate, fmtTime, TYPE } from './format'
import { writeXlsx, STYLE } from './xlsx'

const save = (blob, name) => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
export const contactLine = g => [g.address, g.contactNumber].filter(Boolean).join(' | ')
const n = c => c / 100
const summary = r => [
  ['Kabuuang kita', n(r.totalRevenue)],
  ['Wallet load na natanggap (hindi kita)', n(r.topUps.total)],
  ['Cash na dapat nasa kaha', n(r.cashOnHand)],
  ['Pumasok sa GCash', n(r.gcashReceived)]
]
const attendance = r => [
  ['Kabuuang nag-gym', r.attendance.total], ['Active members', r.attendance.active],
  ['Expired o walang membership', r.attendance.nonActive], ['Walk-in', r.attendance.walkIn], ['Sumali sa classes', r.attendance.classAttended]
]

export function exportExcel (r, gym) {
  const b = v => ({ v, s: STYLE.bold })
  const h = v => ({ v, s: STYLE.required })
  const p = v => ({ v, s: STYLE.price })
  save(writeXlsx([
    {
      name: 'EOD Summary',
      cols: [{ width: 40 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 14 }],
      rows: [
        [{ v: gym.gymName, s: STYLE.title }], [contactLine(gym)], [`End-of-Day Report: ${fmtDate(r.date)}`], [],
        [h('Kita'), h('Cash'), h('GCash'), h('Wallet'), h('Total')],
        ...r.revenue.map(x => [TYPE[x.type], p(n(x.Cash)), p(n(x.GCash)), p(n(x.Wallet)), p(n(x.total))]), [],
        ...summary(r).map(([k, v]) => [b(k), p(v)]), [],
        [h('Attendance')], ...attendance(r), [],
        [h('Class'), h('Naka-sign up'), h('Dumalo')], ...r.attendance.classes.map(c => [c.title, c.signedUp, c.attended]), [],
        [h('Hindi pa bayad'), h('Para sa'), h('Halaga')], ...r.unpaid.map(u => [u.name || '', u.what || '', p(n(u.amount))])
      ]
    },
    {
      name: 'Mga Bayad',
      freeze: true,
      cols: [{ width: 12 }, { width: 26 }, { width: 22 }, { width: 34 }, { width: 10 }, { width: 14 }, { width: 18 }],
      rows: [['Oras', 'Pangalan', 'Uri', 'Detalye', 'Bayad', 'Halaga', 'Staff'].map(h),
        ...r.payments.map(x => [fmtTime(x.at), x.name, TYPE[x.type], x.description, x.method, p(n(x.amount)), x.staffName])]
    }
  ]), `EOD-${r.date}.xlsx`)
}

export async function exportPdf (r, gym) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  // Walang ₱ sa built-in na font ng PDF, kaya PHP ang gamit
  const m = v => v.toLocaleString('en-PH', { minimumFractionDigits: 2 })
  const doc = new jsPDF()
  doc.setFontSize(18).text(gym.gymName, 14, 18)
  doc.setFontSize(11).text(`End-of-Day Report: ${fmtDate(r.date)} (PHP)`, 14, 25)
  doc.setFontSize(9).text(contactLine(gym), 14, 31)
  const table = (head, body, numeric = []) => autoTable(doc, {
    startY: (doc.lastAutoTable?.finalY || 29) + 7, head: [head], body, theme: 'grid', styles: { fontSize: 9 },
    headStyles: { fillColor: [0, 90, 135] }, didParseCell: c => { if (numeric.includes(c.column.index)) c.cell.styles.halign = 'right' }
  })
  table(['Kita', 'Cash', 'GCash', 'Wallet', 'Total'], r.revenue.map(x => [TYPE[x.type], ...[x.Cash, x.GCash, x.Wallet, x.total].map(v => m(n(v)))]), [1, 2, 3, 4])
  table(['Buod', 'Halaga'], summary(r).map(([k, v]) => [k, m(v)]), [1])
  table(['Attendance', 'Bilang'], attendance(r), [1])
  if (r.attendance.classes.length) table(['Class', 'Naka-sign up', 'Dumalo'], r.attendance.classes.map(c => [c.title, c.signedUp, c.attended]), [1, 2])
  if (r.unpaid.length) table(['Hindi pa bayad', 'Para sa', 'Halaga'], r.unpaid.map(u => [u.name, u.what, m(n(u.amount))]), [2])
  if (r.payments.length) table(['Oras', 'Pangalan', 'Uri', 'Bayad', 'Halaga', 'Staff'], r.payments.map(x => [fmtTime(x.at), x.name, TYPE[x.type], x.method, m(n(x.amount)), x.staffName]), [4])
  doc.save(`EOD-${r.date}.pdf`)
}
