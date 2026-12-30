/*
| QR Ph (GCash at mga bangko): sunod-sunod na [2 digit na tag][2 digit na haba][laman].
| Laman lang ng QR ang itinatabi, hindi ang picture: laging malinaw at magaan sa database.
*/
export function readQrPh (text) {
  if (!/^000201/.test(text || '')) return null
  const tags = {}
  for (let i = 0; i < text.length;) {
    const len = Number(text.slice(i + 2, i + 4))
    if (!/^\d{4}$/.test(text.slice(i, i + 4)) || i + 4 + len > text.length) return null
    tags[text.slice(i, i + 2)] = text.slice(i + 4, i + 4 + len)
    i += 4 + len
  }
  return { name: (tags[59] || '').trim(), amount: tags[54] || '' }
}

// Screenshot o picture → laman ng QR
export async function qrFromFile (file) {
  let img
  try { img = await createImageBitmap(file) } catch { throw new Error('Hindi mabuksan ang file. Gumamit ng JPG o PNG na picture.') }
  const { default: jsQR } = await import('jsqr')
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  // Iba-ibang laki: may QR na mas nababasa kapag pinaliit
  for (const max of [1000, 600, 1600]) {
    const k = Math.min(1, max / Math.max(img.width, img.height))
    canvas.width = Math.round(img.width * k); canvas.height = Math.round(img.height * k)
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const hit = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)
    if (!hit?.data) continue
    const info = readQrPh(hit.data)
    if (!info) throw new Error('Hindi ito QR na pangbayad. I-upload ang "My QR" mula sa GCash app.')
    if (info.amount) throw new Error('May nakatakdang halaga ang QR na ito. Gumamit ng QR na walang halaga.')
    return hit.data
  }
  throw new Error('Walang mabasang QR sa picture. Subukan ang mas malinaw na screenshot.')
}

export async function qrImage (text) {
  const { default: QRCode } = await import('qrcode')
  return QRCode.toDataURL(text, { width: 640, margin: 4, errorCorrectionLevel: 'M' })
}
