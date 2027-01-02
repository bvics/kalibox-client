import { peso, fmtDate, fmtTime } from './format'
import { contactLine } from './report'

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
export const SIZES = { 58: 'Thermal 58mm', 80: 'Thermal 80mm', A4: 'Full page (A4) or PDF' }
export const receiptNo = p => `${p.date.replace(/-/g, '')}-${p._id.slice(-6).toUpperCase()}`

/*
| Laman ng resibo: iisang listahan para sa HTML (print window) at ESC/POS (thermal), kaya laging pareho.
| r = row ng payment records na may bayad. [kaliwa, kanan, makapal?]; null = guhit
*/
const receiptRows = r => {
  const p = r.payment
  return [
    ['Date', `${fmtDate(p.date)} ${fmtTime(p.createdAt)}`], ['Receipt no.', receiptNo(p)], ['Name', r.name], r.memberNo && ['Member no.', r.memberNo], null,
    [r.what, peso(p.amount + (p.discount || 0))], p.discount && [`Discount (${p.discountReason})`, `−${peso(p.discount)}`], ['Amount paid', peso(p.amount), true],
    ...(p.method === 'Split' ? [['Cash', peso(p.cashPart)], [p.splitWith || 'GCash', peso(p.amount - p.cashPart)]] : [['Payment method', p.method]]), p.reference && ['Reference', p.reference], null,
    r.member && r.validUntil && ['Membership until', fmtDate(r.validUntil)], r.monthlyUntil && ['Monthly plan until', fmtDate(r.monthlyUntil)], ['Received by', p.staffName]
  ].filter(x => x === null || x).filter((x, i, a) => x || a[i - 1]) // walang magkasunod na guhit
}
const heading = p => (p.voidedAt ? 'VOIDED' : 'ACKNOWLEDGEMENT RECEIPT')
const FOOTER = ['Thank you!', 'This is not an official receipt (OR).']

export const receiptHtml = (r, gym, size) => page(`Receipt ${receiptNo(r.payment)}`, gym, size, heading(r.payment), receiptRows(r), FOOTER)
function page (title, gym, size, head, rows, footer) {
  const small = String(size) !== 'A4'
  const lines = rows.map(x => (x ? `<tr${x[2] ? ' class="b"' : ''}><td>${esc(x[0])}</td><td>${esc(x[1])}</td></tr>` : '<tr><td colspan="2"><hr></td></tr>')).join('')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
@page{size:${small ? `${size}mm auto` : 'A4'};margin:${small ? '0' : '18mm'}}
*{box-sizing:border-box}body{margin:0;font:${small ? (String(size) === '58' ? '11px' : '13px') : '15px'}/1.4 Arial,sans-serif;color:#000;background:#fff;${small ? `width:${size}mm;padding:3mm 4mm 8mm` : 'max-width:120mm;margin:auto'}}
h1{font-size:1.35em;margin:0}header,footer{text-align:center}header p,footer p{margin:2px 0}table{width:100%;border-collapse:collapse;margin:8px 0}td{padding:1px 0;vertical-align:top;overflow-wrap:anywhere}td+td{text-align:right;padding-left:6px}.b td{font-weight:700;font-size:1.15em}hr{border:0;border-top:1px dashed #000;margin:5px 0}
</style></head><body><header><h1>${esc(gym.gymName)}</h1><p>${esc(contactLine(gym))}</p><p><b>${esc(head)}</b></p></header><table>${lines}</table><footer>${footer.map(t => `<p>${esc(t)}</p>`).join('')}</footer></body></html>`
}

/* ---------- Test print ---------- */
const TEST = ['If the line is complete and "Right" is at the far edge, the printer is ready.']
const testRows = width => [null, ['Paper width', `${width}mm`], ['Left', 'Right'], ['Amount', peso(123456), true], null]
export const testHtml = (gym, width) => page('Test print', gym, width, 'TEST PRINT', testRows(width), TEST)
export const testEscpos = (gym, width) => escpos(gym, width, 'TEST PRINT', testRows(width), TEST)

/* ---------- ESC/POS: utos ng thermal printer ---------- */
// ASCII lang ang ligtas sa karamihan ng murang printer: ₱ → P, ñ → n
export const ascii = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—−·]/g, '-').replace(/×/g, 'x').replace(/₱/g, 'P').replace(/\s/g, ' ').replace(/[^\x20-\x7e]/gu, '?')
export function wrap (text, cols) {
  const out = []; let cur = ''
  for (let word of ascii(text).split(' ').filter(Boolean)) {
    if (cur && cur.length + 1 + word.length > cols) { out.push(cur); cur = '' }
    while (word.length > cols) { out.push(word.slice(0, cols)); word = word.slice(cols) }
    cur = cur ? `${cur} ${word}` : word
  }
  if (cur) out.push(cur)
  return out
}
// Kapag hindi kasya sa isang linya, sa sariling linya ang kanan
export function leftRight (left, right, cols) {
  const lines = wrap(left, cols); const r = wrap(right, cols); const last = lines.at(-1) || ''
  if (r.length === 1 && last.length + 1 + r[0].length <= cols) return [...lines.slice(0, -1), last + r[0].padStart(cols - last.length)]
  return [...lines, ...r.map(x => x.padStart(cols))]
}
function escpos (gym, width, head, rows, footer) {
  const cols = Number(width) === 80 ? 48 : 32
  const out = [0x1b, 0x40]
  const put = (lines, { center = 0, bold = 0, tall = 0 } = {}) => {
    out.push(0x1b, 0x61, center, 0x1b, 0x45, bold, 0x1d, 0x21, tall)
    for (const l of lines) { for (const ch of l) out.push(ch.charCodeAt(0)); out.push(10) }
  }
  put(wrap(gym.gymName, cols), { center: 1, bold: 1, tall: 1 })
  put(wrap(contactLine(gym), cols), { center: 1 })
  put(wrap(head, cols), { center: 1, bold: 1 })
  for (const x of rows) put(x ? leftRight(x[0], x[1], cols) : ['-'.repeat(cols)], x?.[2] ? { bold: 1, tall: 1 } : {})
  put(['']); for (const t of footer) put(wrap(t, cols), { center: 1 })
  out.push(0x1b, 0x61, 0, 0x1b, 0x64, 4, 0x1d, 0x56, 0x42, 0) // 4 na linya, saka putol kung may cutter
  return new Uint8Array(out)
}
export const receiptEscpos = (r, gym, width) => escpos(gym, width, heading(r.payment), receiptRows(r), FOOTER)

// Ipapaskil sa front desk
export const deskQrHtml = (img, gym) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Front desk QR</title><style>
@page{size:A4;margin:15mm}body{margin:0;font:20px/1.5 Arial,sans-serif;color:#000;background:#fff;text-align:center}h1{font-size:44px;margin:0}h2{font-size:32px;margin:8px 0 24px}img{width:130mm;height:130mm}ol{display:inline-block;text-align:left;margin:20px 0 0}
</style></head><body><h1>${esc(gym.gymName)}</h1><h2>Check in here</h2><img src="${esc(img)}" alt="Front desk QR"><br><ol><li>Open the app and log in.</li><li>Press <b>Scan to check in</b>.</li><li>Point the camera at this QR.</li></ol></body></html>`

const ua = navigator.userAgent
export const isAndroid = /Android/i.test(ua)
export const isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
// Hiwalay na iframe para hindi madamay ang page
export const printReceipt = (r, gym, size) => printHtml(receiptHtml(r, gym, size), 'Receipt')
export function printHtml (html, title) {
  // Sa phone, ang buong page ang nai-print kapag iframe, kaya hiwalay na window
  if (isAndroid || isIOS) {
    const w = window.open('', '_blank')
    if (!w) throw new Error('Allow pop-ups in your browser to print.')
    w.document.write(html.replace('</body>', '<script>onload=()=>{print();setTimeout(()=>close(),500)}<\/script></body>')); w.document.close()
    return
  }
  document.getElementById('receipt-frame')?.remove()
  const f = document.createElement('iframe')
  f.id = 'receipt-frame'; f.title = title; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true')
  f.style.cssText = 'position:fixed;left:-9999px;top:0;width:820px;height:1160px;border:0'
  f.onload = () => { f.contentWindow.focus(); f.contentWindow.print() }
  f.srcdoc = html
  document.body.append(f)
}
