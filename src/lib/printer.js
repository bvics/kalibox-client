import { ref } from 'vue'
import { api } from './api'
import { printHtml, receiptEscpos, receiptHtml, testEscpos, testHtml, isAndroid, isIOS } from './receipt'

/*
| Printer ng device na ito. Bawat phone, tablet o computer ay may sariling setup (localStorage):
|  rawbt  : Android; ipinapasa sa RawBT app (Bluetooth, o USB gamit ang OTG)
|  system : print window ng browser (USB o Wi-Fi printer na may driver)
|  serial : Chrome/Edge sa computer; diretso sa Bluetooth o COM port na printer
| ready = kinumpirma ng staff na may lumabas sa test print. Walang sagot ang printer, kaya hindi ito malalaman ng app.
*/
const KEY = 'kalibox_printer'
const DEFAULTS = { method: '', width: 58, ready: false, auto: false, baud: 9600, port: '' }
const read = () => { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) } } catch { return { ...DEFAULTS } } }
export const printer = ref(read())
export function setPrinter (patch) { printer.value = { ...printer.value, ...patch }; localStorage.setItem(KEY, JSON.stringify(printer.value)) }
export { isAndroid, isIOS }
export const canSerial = !isAndroid && !isIOS && 'serial' in navigator

/* ---------- RawBT ---------- */
const RAWBT = 'ru.a402d.rawbtprinter'
const STORE = `https://play.google.com/store/apps/details?id=${RAWBT}`
export const RAWBT_INSTALL = `intent://details?id=${RAWBT}#Intent;scheme=market;package=com.android.vending;S.browser_fallback_url=${encodeURIComponent(STORE)};end`
// Kapag wala pa ang RawBT, Play Store ang bubuksan ng Android
function sendRawBT (bytes) {
  if (navigator.userActivation && !navigator.userActivation.isActive) throw new Error('Hinarang ng cellphone ang kusang pag-print dahil mabagal ang internet.')
  const a = document.createElement('a')
  a.href = `intent:base64,${btoa(String.fromCharCode(...bytes))}#Intent;scheme=rawbt;package=${RAWBT};S.browser_fallback_url=${encodeURIComponent(STORE)};end;`
  a.style.display = 'none'; document.body.append(a); a.click(); a.remove()
}

/* ---------- Bluetooth o COM port sa computer ---------- */
let port = null
const infoOf = p => JSON.stringify(p.getInfo())
async function dropPort () {
  const p = port; port = null
  // May hangganan: pwedeng hindi na sumagot ang napatay na printer
  if (p) await Promise.race([p.close().catch(() => {}), new Promise(resolve => setTimeout(resolve, 3000))])
}
// Kailangang galing sa pindot ng user: lalabas ang listahan ng browser
export async function choosePort () {
  let p
  try { p = await navigator.serial.requestPort() } catch (e) { if (e.name === 'NotFoundError') return false; throw e }
  await dropPort(); port = p; setPrinter({ port: infoOf(p) })
  return true
}
export async function setBaud (baud) { setPrinter({ baud: Number(baud) }); await dropPort() }
async function writeSerial (bytes) {
  if (!port) {
    const all = await navigator.serial.getPorts()
    port = all.find(p => infoOf(p) === printer.value.port) || (all.length === 1 ? all[0] : null)
  }
  if (!port) throw new Error('Wala pang napiling printer. Buksan ang Printer sa menu at pindutin ang "Piliin ang printer".')
  if (!port.writable) {
    try { await port.open({ baudRate: printer.value.baud }) } catch { port = null; throw new Error('Hindi makakonekta sa printer. Tiyaking naka-on at malapit ito, at walang ibang gumagamit.') }
  }
  const w = port.writable.getWriter(); let timer
  try {
    await Promise.race([w.write(bytes), new Promise((resolve, reject) => { timer = setTimeout(() => reject(new Error('timeout')), 15000) })])
    w.releaseLock()
  } catch {
    // Huwag ulitin nang kusa: baka may bahagi nang nai-print
    w.abort().catch(() => {}); try { w.releaseLock() } catch { /* tapos na */ }
    await dropPort()
    throw new Error('Naputol ang koneksyon sa printer. Tingnan ang papel, saka i-print ulit kung kulang.')
  } finally { clearTimeout(timer) }
}
// Isa-isa para hindi magkahalo ang dalawang resibo
let queue = Promise.resolve()
const sendSerial = bytes => { const job = queue.then(() => writeSerial(bytes)); queue = job.catch(() => {}); return job }

async function send (html, bytes) {
  const { method } = printer.value
  if (method === 'rawbt') return sendRawBT(bytes())
  if (method === 'serial') return sendSerial(bytes())
  return printHtml(html(), 'Resibo')
}
// r = row ng payment records
export const printOn = (r, gym) => { const w = printer.value.width; return send(() => receiptHtml(r, gym, w), () => receiptEscpos(r, gym, w)) }
export const testPrint = gym => { const w = printer.value.width; return send(() => testHtml(gym, w), () => testEscpos(gym, w)) }
// Pagkatapos ng bayad
export async function printPayment (requestId, gym) {
  const { data } = await api.get('/records', { params: { request: requestId } })
  return printOn(data, gym)
}
