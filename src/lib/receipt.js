import { peso, fmtDate, fmtTime } from './format'
import { contactLine } from './report'

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
export const SIZES = { 58: 'Thermal 58mm', 80: 'Thermal 80mm', A4: 'Buong papel (A4) o PDF' }
export const receiptNo = p => `${p.date.replace(/-/g, '')}-${p._id.slice(-6).toUpperCase()}`

// r = row ng payment records na may bayad
export function receiptHtml (r, gym, size) {
  const p = r.payment; const small = size !== 'A4'
  const line = (k, v, bold) => `<tr${bold ? ' class="b"' : ''}><td>${esc(k)}</td><td>${esc(v)}</td></tr>`
  const lines = [
    line('Petsa', `${fmtDate(p.date)} ${fmtTime(p.createdAt)}`), line('Resibo no.', receiptNo(p)), line('Pangalan', r.name), r.memberNo && line('Member no.', r.memberNo),
    '<tr><td colspan="2"><hr></td></tr>',
    line(r.what, peso(p.amount + (p.discount || 0))), p.discount && line(`Discount (${p.discountReason})`, `−${peso(p.discount)}`), line('Binayaran', peso(p.amount), true),
    ...(p.method === 'Split' ? [line('Cash', peso(p.cashPart)), line('GCash', peso(p.amount - p.cashPart))] : [line('Paraan', p.method)]), p.reference && line('Reference', p.reference),
    '<tr><td colspan="2"><hr></td></tr>',
    r.member && r.validUntil && line('Membership hanggang', fmtDate(r.validUntil)), line('Tumanggap', p.staffName)
  ].filter(Boolean).join('')
  return `<!doctype html><html lang="fil"><head><meta charset="utf-8"><title>Resibo ${esc(receiptNo(p))}</title><style>
@page{size:${small ? `${size}mm auto` : 'A4'};margin:${small ? '0' : '18mm'}}
*{box-sizing:border-box}body{margin:0;font:${small ? (size === '58' ? '11px' : '13px') : '15px'}/1.4 Arial,sans-serif;color:#000;background:#fff;${small ? `width:${size}mm;padding:3mm 4mm 8mm` : 'max-width:120mm;margin:auto'}}
h1{font-size:1.35em;margin:0}header,footer{text-align:center}header p,footer p{margin:2px 0}table{width:100%;border-collapse:collapse;margin:8px 0}td{padding:1px 0;vertical-align:top;overflow-wrap:anywhere}td+td{text-align:right;padding-left:6px}.b td{font-weight:700;font-size:1.15em}hr{border:0;border-top:1px dashed #000;margin:5px 0}
</style></head><body><header><h1>${esc(gym.gymName)}</h1><p>${esc(contactLine(gym))}</p><p><b>${p.voidedAt ? 'NA-VOID' : 'ACKNOWLEDGEMENT RECEIPT'}</b></p></header><table>${lines}</table><footer><p>Salamat po!</p><p>Hindi ito official receipt (OR).</p></footer></body></html>`
}

// Ipapaskil sa front desk
export const deskQrHtml = (img, gym) => `<!doctype html><html lang="fil"><head><meta charset="utf-8"><title>QR ng front desk</title><style>
@page{size:A4;margin:15mm}body{margin:0;font:20px/1.5 Arial,sans-serif;color:#000;background:#fff;text-align:center}h1{font-size:44px;margin:0}h2{font-size:32px;margin:8px 0 24px}img{width:130mm;height:130mm}ol{display:inline-block;text-align:left;margin:20px 0 0}
</style></head><body><h1>${esc(gym.gymName)}</h1><h2>Mag-check in dito</h2><img src="${esc(img)}" alt="QR ng front desk"><br><ol><li>Buksan ang app at mag-login.</li><li>Pindutin ang <b>I-scan para mag-check in</b>.</li><li>Itapat ang camera sa QR na ito.</li></ol></body></html>`

// Hiwalay na iframe para hindi madamay ang page
export const printReceipt = (r, gym, size) => printHtml(receiptHtml(r, gym, size), 'Resibo')
export function printHtml (html, title) {
  document.getElementById('receipt-frame')?.remove()
  const f = document.createElement('iframe')
  f.id = 'receipt-frame'; f.title = title; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true')
  f.style.cssText = 'position:fixed;left:-9999px;top:0;width:820px;height:1160px;border:0'
  f.onload = () => { f.contentWindow.focus(); f.contentWindow.print() }
  f.srcdoc = html
  document.body.append(f)
}
