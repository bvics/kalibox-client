// Pinuputol na parisukat at pinaliliit bago ipadala: mga 30 KB na lang, at walang kasamang lokasyon ng litrato
const SIDE = 480; const MAX = 45000
export async function toPhoto (file) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image(); img.src = url
    await img.decode().catch(() => { throw new Error('Hindi mabasa ang picture. Subukan ang iba.') })
    const side = Math.min(img.naturalWidth, img.naturalHeight)
    if (side < 200) throw new Error('Masyadong maliit ang picture. Subukan ang iba.')
    const c = document.createElement('canvas'); c.width = c.height = SIDE
    c.getContext('2d').drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, SIDE, SIDE)
    for (let q = 0.82; ; q -= 0.1) {
      const b = c.toDataURL('image/jpeg', q).split(',')[1]
      if (b.length * 0.75 <= MAX || q < 0.3) return b
    }
  } finally { URL.revokeObjectURL(url) }
}
