import { fmtDate, fmtTime, TYPE, FROM, variance, payMethod } from './format'
import { writeXlsx, STYLE } from './xlsx'

export const save = (blob, name) => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
export const contactLine = g => [g.address, g.contactNumber].filter(Boolean).join(' | ')
const n = c => c / 100
const summary = r => [
  ['Total income', n(r.totalRevenue)],
  ['Wallet load received (not income)', n(r.topUps.total)],
  ['Received in GCash', n(r.gcashReceived)], ['Received in AUB', n(r.aubReceived)],
  ...(r.discounts.count ? [['Discounts given', n(r.discounts.total)]] : [])
]
// Hiwalay ang pera ng may-ari sa ibang cash in, cash out, at opening; pareho pa rin ang kabuuan
export const cashLines = ({ cash: c }, all) => [
  ['Opening cash', c.opening - (c.openingOwner || 0)], ['Opening cash from owner', c.openingOwner], ['Cash payments', c.sales], ['Cash load', c.loads],
  ['Added by owner', c.ownerIn], ['Cash in', c.cashIn - (c.ownerIn || 0)], ['Returned (void)', -c.refunds], ['Expenses from cash drawer', -c.expenses],
  ['Taken by owner', -(c.ownerOut || 0)], ['Cash out', -(c.cashOut - (c.ownerOut || 0))]
].filter(([k, v]) => v || k === 'Opening cash' || (all && !k.includes('owner'))).map(([k, v]) => [k, v || 0])
const cashRows = r => [
  ...cashLines(r), ['Expected in drawer', r.cash.expected],
  ...(r.cash.closing ? [['Actual count', r.cash.closing.counted], [variance(r.cash.closing.counted - r.cash.expected)[0].split(' ')[0], r.cash.closing.counted - r.cash.expected]] : [])
].map(([k, v]) => [k, n(v)])
const attendance = r => [
  ['Total gym visits', r.attendance.total], ['Active members', r.attendance.active],
  ['Expired or no membership', r.attendance.nonActive], ['Walk-in', r.attendance.walkIn], ['On a monthly plan', r.attendance.monthly], ['Joined classes', r.attendance.classAttended]
]

export function exportExcel (r, gym) {
  const b = v => ({ v, s: STYLE.bold })
  const h = v => ({ v, s: STYLE.required })
  const p = v => ({ v, s: STYLE.price })
  save(writeXlsx([
    {
      name: 'EOD Summary',
      cols: [{ width: 40 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 14 }],
      rows: [
        [{ v: gym.gymName, s: STYLE.title }], [contactLine(gym)], [`End-of-Day Report: ${fmtDate(r.date)}`], [],
        [h('Income'), h('Cash'), h('GCash'), h('AUB'), h('Wallet'), h('Total')],
        ...r.revenue.map(x => [TYPE[x.type], p(n(x.Cash)), p(n(x.GCash)), p(n(x.AUB)), p(n(x.Wallet)), p(n(x.total))]), [],
        ...summary(r).map(([k, v]) => [b(k), p(v)]), [],
        [h('Cash count'), h('Amount')], ...cashRows(r).map(([k, v]) => [k, p(v)]), ...(r.cash.closing?.remarks ? [[`Explanation: ${r.cash.closing.remarks}`]] : []), [],
        [h('Expenses'), h('Amount'), h('Paid from'), h('Category')], ...r.expenses.rows.map(e => [e.description, p(n(e.amount)), FROM[e.paidFrom], e.category]), [b('Total expenses'), p(n(r.expenses.total))], [],
        [h('Attendance')], ...attendance(r), [],
        [h('Class'), h('Signed up'), h('Attended')], ...r.attendance.classes.map(c => [c.title, c.signedUp, c.attended]), [],
        [h('Unpaid'), h('For'), h('Amount')], ...r.unpaid.map(u => [u.name || '', u.what || '', p(n(u.amount))])
      ]
    },
    {
      name: 'Payments',
      freeze: true,
      cols: [{ width: 12 }, { width: 26 }, { width: 22 }, { width: 34 }, { width: 10 }, { width: 14 }, { width: 18 }, { width: 12 }, { width: 24 }],
      rows: [['Time', 'Name', 'Type', 'Details', 'Payment', 'Amount', 'Staff', 'Discount', 'Reason for discount'].map(h),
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
  table(['Income', 'Cash', 'GCash', 'AUB', 'Wallet', 'Total'], r.revenue.map(x => [TYPE[x.type], ...[x.Cash, x.GCash, x.AUB, x.Wallet, x.total].map(v => m(n(v)))]), [1, 2, 3, 4, 5])
  table(['Summary', 'Amount'], summary(r).map(([k, v]) => [k, m(v)]), [1])
  table(['Cash count', 'Amount'], [...cashRows(r).map(([k, v]) => [k, m(v)]), ...(r.cash.closing?.remarks ? [[`Explanation: ${r.cash.closing.remarks}`, '']] : [])], [1])
  if (r.expenses.rows.length) table(['Expenses', 'Category', 'Paid from', 'Amount'], [...r.expenses.rows.map(e => [e.description, e.category, FROM[e.paidFrom], m(n(e.amount))]), ['Total', '', '', m(n(r.expenses.total))]], [3])
  table(['Attendance', 'Count'], attendance(r), [1])
  if (r.attendance.classes.length) table(['Class', 'Signed up', 'Attended'], r.attendance.classes.map(c => [c.title, c.signedUp, c.attended]), [1, 2])
  if (r.unpaid.length) table(['Unpaid', 'For', 'Amount'], r.unpaid.map(u => [u.name, u.what, m(n(u.amount))]), [2])
  if (r.payments.length) table(['Time', 'Name', 'Type', 'Payment', 'Amount', 'Staff'], r.payments.map(x => [fmtTime(x.at), x.name, `${TYPE[x.type]}${x.discount ? `\nDiscount ${m(n(x.discount))}: ${x.discountReason}` : ''}`, payMethod(x, c => m(n(c))), m(n(x.amount)), x.staffName]), [4])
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
  doc.setFontSize(10).text([`${x.name}${x.position ? `, ${x.position}` : ''}`, `${fmtDate(x.from)} to ${fmtDate(x.to)}`, `Paid: ${fmtDate(x.paidDate)}`], 14, 38)
  autoTable(doc, {
    startY: 54, theme: 'grid', styles: { fontSize: 10 }, headStyles: { fillColor: [0, 90, 135] }, head: [['Details', 'Amount']],
    body: [
      [`${x.days} days x ${m(x.dailyRate)}`, m(x.basicPay)],
      ...(x.otHours ? [[`Overtime, ${x.otHours} hours`, m(x.otPay)]] : []),
      ...(x.commission ? [[`Commission, ${x.clients} ${x.clients === 1 ? 'client' : 'clients'}`, m(x.commission)]] : []),
      ...(x.additions ? [['Additions', m(x.additions)]] : []), ...(x.deductions ? [['Deductions', `-${m(x.deductions)}`]] : []),
      ...(x.note ? [[`Note: ${x.note}`, '']] : []), ['NET PAY', m(x.net)]
    ],
    didParseCell: c => { if (c.column.index === 1) c.cell.styles.halign = 'right' }
  })
  const y = doc.lastAutoTable.finalY + 22
  doc.line(14, y, 70, y); doc.text('Employee signature', 14, y + 5)
  doc.save(`Payslip-${x.name.replace(/[^\w-]+/g, '-')}-${x.to}.pdf`)
}
export function payrollExcel (rows, from, to, gym) {
  const h = v => ({ v, s: STYLE.required }); const p = c => ({ v: n(c), s: STYLE.price })
  save(writeXlsx([{
    name: 'Payroll', cols: [{ width: 13 }, { width: 26 }, { width: 24 }, { width: 8 }, { width: 8 }, ...Array(7).fill({ width: 13 }), { width: 24 }, { width: 28 }],
    rows: [[{ v: gym.gymName, s: STYLE.title }], [`Payroll: ${fmtDate(from)} to ${fmtDate(to)}`], [],
      ['Amount paid', 'Name', 'Period', 'Days', 'OT hours', 'Daily rate', 'Basic pay', 'OT', 'Commission', 'Additions', 'Deductions', 'Net pay', 'Paid from', 'Note'].map(h),
      ...rows.map(x => [x.paidDate, x.name, `${x.from} - ${x.to}`, x.days, x.otHours, p(x.dailyRate), p(x.basicPay), p(x.otPay), p(x.commission || 0), p(x.additions), p(x.deductions), p(x.net), FROM[x.paidFrom], x.note]),
      [], ['', { v: 'Total', s: STYLE.bold }, '', '', '', '', '', '', '', '', '', p(rows.reduce((t, x) => t + x.net, 0))]]
  }]), `Payroll-${from}-${to}.xlsx`)
}

/* ---------- MTD at YTD ---------- */
export const PERIOD_COLS = [['revenue', 'Income'], ['expenses', 'Expenses'], ['net', 'Net'], ['labor', 'Salaries'], ['operations', 'Operations'], ['maintenance', 'Maintenance'], ['bills', 'Bills'], ['visits', 'Gym visits']]
// Hinahati sa araw na bukas; hindi binibilog ang bilang ng nag-gym
export const average = x => ({ ...x, ...Object.fromEntries(PERIOD_COLS.map(([f]) => [f, x.openDays ? (f === 'visits' ? x[f] / x.openDays : Math.round(x[f] / x.openDays)) : 0])) })
export const OWNER_KIND = { ownerIn: 'Added to cash drawer', ownerPaid: 'Expenses paid by owner', ownerOut: 'Taken from cash drawer' }
// Positive = mas malaki ang inilabas niya kaysa nakuha
export const ownerNet = t => t.ownerIn + t.ownerPaid - t.ownerOut
const ownerLines = t => (t.ownerIn || t.ownerPaid || t.ownerOut ? [...Object.entries(OWNER_KIND).map(([k, l]) => [`Owner: ${l.charAt(0).toLowerCase()}${l.slice(1)}`, t[k]]), ['Owner: put in minus taken out', ownerNet(t)]] : [])
const breakdown = t => [
  ['Cash', t.Cash], ['GCash', t.GCash], ['AUB', t.AUB], ['Wallet', t.Wallet], [TYPE.Membership, t.Membership], [TYPE.Monthly, t.Monthly], [TYPE.Class, t.Class], [TYPE.DayRate, t.DayRate],
  ['Wallet load (not income yet)', t.loads], ['Discounts given', t.discounts], ['Cash shortage', t.short], ['Cash overage', t.over], ...ownerLines(t)
]
const counts = t => [['Number of payments', t.payments], ['Memberships paid', t.memberships], ['Monthly plans paid', t.monthlies], ['Gym visits', t.visits], ['Walk-in', t.walkIns], ['Days open', t.openDays]]
const rowName = (r, k) => (r.by === 'month' ? fmtDate(`${k}-01`, { month: 'long', year: 'numeric' }) : fmtDate(k, { weekday: 'short', month: 'short', day: 'numeric' }))
const fileName = (r, title) => `${title.replace(/ /g, '-')}-${r.from}-${r.to}`
// Sa YTD lang may saysay ang bilang ng araw na bukas kada row
const heads = r => (r.by === 'month' ? ['Month', 'Days open'] : ['Date'])
const open = (r, x) => (r.by === 'month' ? [x.openDays] : [])
const lines = r => [...r.rows.map(x => [rowName(r, x.key), x]), ['Total', r.totals], ['Average per day', average(r.totals)]]

export function periodExcel (r, title, gym) {
  const h = v => ({ v, s: STYLE.required }); const b = v => ({ v, s: STYLE.bold })
  const cell = (f, v) => (f === 'visits' ? Math.round(v * 10) / 10 : { v: n(v), s: STYLE.price })
  const all = lines(r)
  save(writeXlsx([{
    name: r.by === 'month' ? 'YTD' : 'MTD', cols: [{ width: 28 }, { width: 14 }, ...PERIOD_COLS.map(() => ({ width: 15 }))],
    rows: [[{ v: gym.gymName, s: STYLE.title }], [contactLine(gym)], [`${title}: ${fmtDate(r.from)} to ${fmtDate(r.to)}`], [],
      [...heads(r), ...PERIOD_COLS.map(c => c[1])].map(h),
      ...all.map(([k, x], i) => [i >= all.length - 2 ? b(k) : k, ...open(r, x), ...PERIOD_COLS.map(([f]) => cell(f, x[f]))]), [],
      [h('Breakdown'), h('Amount')], ...breakdown(r.totals).map(([k, v]) => [k, { v: n(v), s: STYLE.price }]), [],
      [h('Count'), h('')], ...counts(r.totals)]
  }, ...(r.owner?.rows.length ? [{
    name: 'Owner\'s money', freeze: true, cols: [14, 28, 44, 14, 22].map(width => ({ width })),
    rows: [['Date', 'Type', 'Details', 'Amount', 'Recorded by'].map(h), ...r.owner.rows.map(o => [fmtDate(o.date), OWNER_KIND[o.kind], o.label, { v: n(o.amount), s: STYLE.price }, o.by || ''])]
  }] : [])]), `${fileName(r, title)}.xlsx`)
}

export async function periodPdf (r, title, gym) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const m = c => n(c).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const show = (f, v) => (f === 'visits' ? v.toLocaleString('en-PH', { maximumFractionDigits: 1 }) : m(v))
  const doc = new jsPDF({ orientation: 'landscape' })
  doc.setFontSize(18).text(gym.gymName, 14, 16)
  doc.setFontSize(11).text(`${title}: ${fmtDate(r.from)} to ${fmtDate(r.to)} (PHP)`, 14, 23)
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
  const status = r => (r.payment?.voidedAt ? `Voided: ${r.payment.voidReason}` : r.unpaid ? 'Unpaid' : r.paidOn ? `Paid on ${fmtDate(r.paidOn)}` : r.payment ? 'Payment' : 'Free')
  const live = r => r.payment && !r.payment.voidedAt
  save(writeXlsx([{
    name: 'Payment Records', cols: [14, 11, 26, 12, 30, 16, 28, 10, 18, 13, 13, 13, 18].map(width => ({ width })),
    rows: [[{ v: gym.gymName, s: STYLE.title }], [contactLine(gym)], [`Payment records: ${fmtDate(d.from)}${d.to !== d.from ? ` to ${fmtDate(d.to)}` : ''}`], [],
      ['Date', 'Time', 'Name', 'Member no.', 'Description', 'Valid until', 'Status', 'Payment method', 'Reference', 'Discount', 'Payment', 'Unpaid', 'Staff'].map(h),
      ...rows.map(r => [fmtDate(r.date), fmtTime(r.at), r.name, r.memberNo || '', r.what, r.validUntil ? fmtDate(r.validUntil) : '', status(r), r.payment ? payMethod(r.payment) : '', r.payment?.reference || '', p(r.payment?.discount || 0), p(live(r) ? r.payment.amount : 0), p(r.unpaid), r.payment?.staffName || '']),
      [b('Total'), '', '', '', '', '', '', '', '', '', p(rows.filter(live).reduce((t, r) => t + r.payment.amount, 0)), p(rows.reduce((t, r) => t + r.unpaid, 0))]]
  }]), `Payment-Records-${d.from}${d.to !== d.from ? `-${d.to}` : ''}.xlsx`)
}
