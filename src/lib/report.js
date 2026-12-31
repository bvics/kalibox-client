import { fmtDate, fmtTime, TYPE, FROM, variance, payMethod } from './format'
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
  ['Pumasok sa GCash', n(r.gcashReceived)],
  ...(r.discounts.count ? [['Discount na ibinigay', n(r.discounts.total)]] : [])
]
// Hiwalay ang pera ng may-ari sa ibang cash in, cash out, at opening; pareho pa rin ang kabuuan
export const cashLines = ({ cash: c }, all) => [
  ['Opening cash', c.opening - (c.openingOwner || 0)], ['Opening cash mula sa may-ari', c.openingOwner], ['Cash na bayad', c.sales], ['Cash na load', c.loads],
  ['Inilagay ng may-ari', c.ownerIn], ['Cash in', c.cashIn - (c.ownerIn || 0)], ['Ibinalik (void)', -c.refunds], ['Gastos mula sa kaha', -c.expenses],
  ['Kinuha ng may-ari', -(c.ownerOut || 0)], ['Cash out', -(c.cashOut - (c.ownerOut || 0))]
].filter(([k, v]) => v || k === 'Opening cash' || (all && !k.includes('may-ari'))).map(([k, v]) => [k, v || 0])
const cashRows = r => [
  ...cashLines(r), ['Dapat nasa kaha', r.cash.expected],
  ...(r.cash.closing ? [['Aktuwal na nabilang', r.cash.closing.counted], [variance(r.cash.closing.counted - r.cash.expected)[0].split(' ')[0], r.cash.closing.counted - r.cash.expected]] : [])
].map(([k, v]) => [k, n(v)])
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
        [h('Bilang ng kaha'), h('Halaga')], ...cashRows(r).map(([k, v]) => [k, p(v)]), ...(r.cash.closing?.remarks ? [[`Paliwanag: ${r.cash.closing.remarks}`]] : []), [],
        [h('Gastos'), h('Halaga'), h('Galing sa'), h('Category')], ...r.expenses.rows.map(e => [e.description, p(n(e.amount)), FROM[e.paidFrom], e.category]), [b('Kabuuang gastos'), p(n(r.expenses.total))], [],
        [h('Attendance')], ...attendance(r), [],
        [h('Class'), h('Naka-sign up'), h('Dumalo')], ...r.attendance.classes.map(c => [c.title, c.signedUp, c.attended]), [],
        [h('Hindi pa bayad'), h('Para sa'), h('Halaga')], ...r.unpaid.map(u => [u.name || '', u.what || '', p(n(u.amount))])
      ]
    },
    {
      name: 'Mga Bayad',
      freeze: true,
      cols: [{ width: 12 }, { width: 26 }, { width: 22 }, { width: 34 }, { width: 10 }, { width: 14 }, { width: 18 }, { width: 12 }, { width: 24 }],
      rows: [['Oras', 'Pangalan', 'Uri', 'Detalye', 'Bayad', 'Halaga', 'Staff', 'Discount', 'Dahilan ng discount'].map(h),
        ...r.payments.map(x => [fmtTime(x.at), x.name, TYPE[x.type], x.description, payMethod(x), p(n(x.amount)), x.staffName, ...(x.discount ? [p(n(x.discount)), x.discountReason] : [])])]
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
  table(['Bilang ng kaha', 'Halaga'], [...cashRows(r).map(([k, v]) => [k, m(v)]), ...(r.cash.closing?.remarks ? [[`Paliwanag: ${r.cash.closing.remarks}`, '']] : [])], [1])
  if (r.expenses.rows.length) table(['Gastos', 'Category', 'Galing sa', 'Halaga'], [...r.expenses.rows.map(e => [e.description, e.category, FROM[e.paidFrom], m(n(e.amount))]), ['Kabuuan', '', '', m(n(r.expenses.total))]], [3])
  table(['Attendance', 'Bilang'], attendance(r), [1])
  if (r.attendance.classes.length) table(['Class', 'Naka-sign up', 'Dumalo'], r.attendance.classes.map(c => [c.title, c.signedUp, c.attended]), [1, 2])
  if (r.unpaid.length) table(['Hindi pa bayad', 'Para sa', 'Halaga'], r.unpaid.map(u => [u.name, u.what, m(n(u.amount))]), [2])
  if (r.payments.length) table(['Oras', 'Pangalan', 'Uri', 'Bayad', 'Halaga', 'Staff'], r.payments.map(x => [fmtTime(x.at), x.name, `${TYPE[x.type]}${x.discount ? `\nDiscount ${m(n(x.discount))}: ${x.discountReason}` : ''}`, payMethod(x, c => m(n(c))), m(n(x.amount)), x.staffName]), [4])
  doc.save(`EOD-${r.date}.pdf`)
}

// Payslip ng isang bayad na sahod
export async function payslipPdf (x, gym) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const m = c => n(c).toLocaleString('en-PH', { minimumFractionDigits: 2 })
  const doc = new jsPDF({ format: 'a5' })
  doc.setFontSize(16).text(gym.gymName, 14, 16)
  doc.setFontSize(9).text(contactLine(gym), 14, 22)
  doc.setFontSize(12).text('PAYSLIP (PHP)', 14, 31)
  doc.setFontSize(10).text([`${x.name}${x.position ? `, ${x.position}` : ''}`, `${fmtDate(x.from)} hanggang ${fmtDate(x.to)}`, `Binayaran: ${fmtDate(x.paidDate)}`], 14, 38)
  autoTable(doc, {
    startY: 54, theme: 'grid', styles: { fontSize: 10 }, headStyles: { fillColor: [0, 90, 135] }, head: [['Detalye', 'Halaga']],
    body: [
      [`${x.days} araw x ${m(x.dailyRate)}`, m(x.basicPay)],
      ...(x.otHours ? [[`Overtime, ${x.otHours} oras`, m(x.otPay)]] : []),
      ...(x.additions ? [['Dagdag', m(x.additions)]] : []), ...(x.deductions ? [['Kaltas', `-${m(x.deductions)}`]] : []),
      ...(x.note ? [[`Note: ${x.note}`, '']] : []), ['NATANGGAP', m(x.net)]
    ],
    didParseCell: c => { if (c.column.index === 1) c.cell.styles.halign = 'right' }
  })
  const y = doc.lastAutoTable.finalY + 22
  doc.line(14, y, 70, y); doc.text('Pirma ng empleyado', 14, y + 5)
  doc.save(`Payslip-${x.name.replace(/[^\w-]+/g, '-')}-${x.to}.pdf`)
}
export function payrollExcel (rows, from, to, gym) {
  const h = v => ({ v, s: STYLE.required }); const p = c => ({ v: n(c), s: STYLE.price })
  save(writeXlsx([{
    name: 'Payroll', cols: [{ width: 13 }, { width: 26 }, { width: 24 }, { width: 8 }, { width: 8 }, ...Array(6).fill({ width: 13 }), { width: 24 }, { width: 28 }],
    rows: [[{ v: gym.gymName, s: STYLE.title }], [`Payroll: ${fmtDate(from)} hanggang ${fmtDate(to)}`], [],
      ['Binayaran', 'Pangalan', 'Saklaw', 'Araw', 'OT oras', 'Daily rate', 'Sahod', 'OT', 'Dagdag', 'Kaltas', 'Natanggap', 'Galing sa', 'Note'].map(h),
      ...rows.map(x => [x.paidDate, x.name, `${x.from} - ${x.to}`, x.days, x.otHours, p(x.dailyRate), p(x.basicPay), p(x.otPay), p(x.additions), p(x.deductions), p(x.net), FROM[x.paidFrom], x.note]),
      [], ['', { v: 'Kabuuan', s: STYLE.bold }, '', '', '', '', '', '', '', '', p(rows.reduce((t, x) => t + x.net, 0))]]
  }]), `Payroll-${from}-${to}.xlsx`)
}

/* ---------- MTD at YTD ---------- */
export const PERIOD_COLS = [['revenue', 'Kita'], ['expenses', 'Gastos'], ['net', 'Neto'], ['labor', 'Sahod'], ['operations', 'Operations'], ['maintenance', 'Maintenance'], ['bills', 'Bills'], ['visits', 'Nag-gym']]
// Hinahati sa araw na bukas; hindi binibilog ang bilang ng nag-gym
export const average = x => ({ ...x, ...Object.fromEntries(PERIOD_COLS.map(([f]) => [f, x.openDays ? (f === 'visits' ? x[f] / x.openDays : Math.round(x[f] / x.openDays)) : 0])) })
export const OWNER_KIND = { ownerIn: 'Inilagay sa kaha', ownerPaid: 'Gastos na binayaran niya', ownerOut: 'Kinuha sa kaha' }
// Positive = mas malaki ang inilabas niya kaysa nakuha
export const ownerNet = t => t.ownerIn + t.ownerPaid - t.ownerOut
const ownerLines = t => (t.ownerIn || t.ownerPaid || t.ownerOut ? [...Object.entries(OWNER_KIND).map(([k, l]) => [`May-ari: ${l.charAt(0).toLowerCase()}${l.slice(1)}`, t[k]]), ['May-ari: inilabas bawas ang kinuha', ownerNet(t)]] : [])
const breakdown = t => [
  ['Cash', t.Cash], ['GCash', t.GCash], ['Wallet', t.Wallet], [TYPE.Membership, t.Membership], [TYPE.Class, t.Class], [TYPE.DayRate, t.DayRate],
  ['Wallet load (hindi pa kita)', t.loads], ['Discount na ibinigay', t.discounts], ['Kulang sa kaha', t.short], ['Sobra sa kaha', t.over], ...ownerLines(t)
]
const counts = t => [['Bilang ng bayad', t.payments], ['Membership na nabayaran', t.memberships], ['Nag-gym', t.visits], ['Walk-in', t.walkIns], ['Araw na bukas', t.openDays]]
const rowName = (r, k) => (r.by === 'month' ? fmtDate(`${k}-01`, { month: 'long', year: 'numeric' }) : fmtDate(k, { weekday: 'short', month: 'short', day: 'numeric' }))
const fileName = (r, title) => `${title.replace(/ /g, '-')}-${r.from}-${r.to}`
// Sa YTD lang may saysay ang bilang ng araw na bukas kada row
const heads = r => (r.by === 'month' ? ['Buwan', 'Araw na bukas'] : ['Petsa'])
const open = (r, x) => (r.by === 'month' ? [x.openDays] : [])
const lines = r => [...r.rows.map(x => [rowName(r, x.key), x]), ['Kabuuan', r.totals], ['Average kada araw', average(r.totals)]]

export function periodExcel (r, title, gym) {
  const h = v => ({ v, s: STYLE.required }); const b = v => ({ v, s: STYLE.bold })
  const cell = (f, v) => (f === 'visits' ? Math.round(v * 10) / 10 : { v: n(v), s: STYLE.price })
  const all = lines(r)
  save(writeXlsx([{
    name: r.by === 'month' ? 'YTD' : 'MTD', cols: [{ width: 28 }, { width: 14 }, ...PERIOD_COLS.map(() => ({ width: 15 }))],
    rows: [[{ v: gym.gymName, s: STYLE.title }], [contactLine(gym)], [`${title}: ${fmtDate(r.from)} hanggang ${fmtDate(r.to)}`], [],
      [...heads(r), ...PERIOD_COLS.map(c => c[1])].map(h),
      ...all.map(([k, x], i) => [i >= all.length - 2 ? b(k) : k, ...open(r, x), ...PERIOD_COLS.map(([f]) => cell(f, x[f]))]), [],
      [h('Breakdown'), h('Halaga')], ...breakdown(r.totals).map(([k, v]) => [k, { v: n(v), s: STYLE.price }]), [],
      [h('Bilang'), h('')], ...counts(r.totals)]
  }, ...(r.owner?.rows.length ? [{
    name: 'Pera ng may-ari', freeze: true, cols: [14, 28, 44, 14, 22].map(width => ({ width })),
    rows: [['Petsa', 'Uri', 'Detalye', 'Halaga', 'Itinala ni'].map(h), ...r.owner.rows.map(o => [fmtDate(o.date), OWNER_KIND[o.kind], o.label, { v: n(o.amount), s: STYLE.price }, o.by || ''])]
  }] : [])]), `${fileName(r, title)}.xlsx`)
}

export async function periodPdf (r, title, gym) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const m = c => n(c).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const show = (f, v) => (f === 'visits' ? v.toLocaleString('en-PH', { maximumFractionDigits: 1 }) : m(v))
  const doc = new jsPDF({ orientation: 'landscape' })
  doc.setFontSize(18).text(gym.gymName, 14, 16)
  doc.setFontSize(11).text(`${title}: ${fmtDate(r.from)} hanggang ${fmtDate(r.to)} (PHP)`, 14, 23)
  doc.setFontSize(9).text(contactLine(gym), 14, 29)
  const all = lines(r)
  autoTable(doc, {
    startY: 33, theme: 'grid', margin: { bottom: 10 }, styles: { fontSize: 7.5, cellPadding: 0.8 }, headStyles: { fillColor: [0, 90, 135] },
    head: [[...heads(r), ...PERIOD_COLS.map(c => c[1])]],
    body: all.map(([k, x]) => [k, ...open(r, x), ...PERIOD_COLS.map(([f]) => show(f, x[f]))]),
    didParseCell: c => { if (c.column.index) c.cell.styles.halign = 'right'; if (c.section === 'body' && c.row.index >= all.length - 2) c.cell.styles.fontStyle = 'bold' }
  })
  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 6, theme: 'grid', tableWidth: 110, pageBreak: 'avoid', styles: { fontSize: 8, cellPadding: 1.2 }, headStyles: { fillColor: [0, 90, 135] },
    head: [['Breakdown', '']], body: [...breakdown(r.totals).map(([k, v]) => [k, m(v)]), ...counts(r.totals).map(([k, v]) => [k, v.toLocaleString()])],
    didParseCell: c => { if (c.column.index) c.cell.styles.halign = 'right' }
  })
  doc.save(`${fileName(r, title)}.pdf`)
}

/* ---------- Payment records ---------- */
export function recordsExcel (rows, d, gym) {
  const h = v => ({ v, s: STYLE.required }); const p = v => ({ v: n(v), s: STYLE.price }); const b = v => ({ v, s: STYLE.bold })
  const status = r => (r.payment?.voidedAt ? `Na-void: ${r.payment.voidReason}` : r.unpaid ? 'Hindi pa bayad' : r.paidOn ? `Binayaran ${fmtDate(r.paidOn)}` : r.payment ? 'Bayad' : 'Libre')
  const live = r => r.payment && !r.payment.voidedAt
  save(writeXlsx([{
    name: 'Payment Records', cols: [14, 11, 26, 12, 30, 16, 28, 10, 18, 13, 13, 13, 18].map(width => ({ width })),
    rows: [[{ v: gym.gymName, s: STYLE.title }], [contactLine(gym)], [`Payment records: ${fmtDate(d.from)}${d.to !== d.from ? ` hanggang ${fmtDate(d.to)}` : ''}`], [],
      ['Petsa', 'Oras', 'Pangalan', 'Member no.', 'Para saan', 'Valid hanggang', 'Status', 'Paraan', 'Reference', 'Discount', 'Bayad', 'Hindi pa bayad', 'Staff'].map(h),
      ...rows.map(r => [fmtDate(r.date), fmtTime(r.at), r.name, r.memberNo || '', r.what, r.validUntil ? fmtDate(r.validUntil) : '', status(r), r.payment ? payMethod(r.payment) : '', r.payment?.reference || '', p(r.payment?.discount || 0), p(live(r) ? r.payment.amount : 0), p(r.unpaid), r.payment?.staffName || '']),
      [b('Kabuuan'), '', '', '', '', '', '', '', '', '', p(rows.filter(live).reduce((t, r) => t + r.payment.amount, 0)), p(rows.reduce((t, r) => t + r.unpaid, 0))]]
  }]), `Payment-Records-${d.from}${d.to !== d.from ? `-${d.to}` : ''}.xlsx`)
}
