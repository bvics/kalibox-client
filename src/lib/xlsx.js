/*
| Maliit na tagasulat at tagabasa ng .xlsx (walang library).
| Ang .xlsx ay zip na may mga XML sa loob. Sapat ito para sa mga template:
| text, numero, kulay ng header, lapad ng column, at dropdown.
*/
const enc = new TextEncoder()

/* ------------------------------ SULAT ------------------------------ */
const esc = s => String(s)
  // eslint-disable-next-line no-control-regex
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function colName (i) {
  let s = ''
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s
  return s
}

// Index sa cellXfs sa ibaba
export const STYLE = { required: 1, optional: 2, title: 3, wrap: 4, price: 5, bold: 6 }

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00"/></numFmts>
<fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="16"/><name val="Calibri"/></font></fonts>
<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE03A1C"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE7E5E4"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="top"/></xf></cellXfs>
</styleSheet>`

function sheetXml ({ rows, cols = [], freeze, rules = [] }, active) {
  const cell = (c, r, i) => {
    if (c === null || c === undefined || c === '') return ''
    const { v, s } = typeof c === 'object' ? c : { v: c, s: cols[i]?.style }
    const at = `r="${colName(i)}${r + 1}"${s ? ` s="${s}"` : ''}`
    return typeof v === 'number'
      ? `<c ${at}><v>${v}</v></c>`
      : `<c ${at} t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`
  }
  const pane = freeze ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/>' : ''
  const rule = r => {
    const [kind, formula] = r.list
      ? ['type="list"', `"${esc(r.list.join(','))}"`]
      : r.min !== undefined ? ['type="decimal" operator="greaterThanOrEqual"', r.min] : ['', null]
    const col = colName(r.col)
    return `<dataValidation ${kind} allowBlank="1" showInputMessage="1" showErrorMessage="1" errorTitle="Suriin" error="${esc(r.error || '')}" promptTitle="${esc(r.title)}" prompt="${esc(r.prompt)}" sqref="${col}2:${col}${r.last}">${formula === null ? '' : `<formula1>${formula}</formula1>`}</dataValidation>`
  }
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView${active ? ' tabSelected="1"' : ''} workbookViewId="0">${pane}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>` +
    (cols.length ? `<cols>${cols.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.width}" customWidth="1"${c.style ? ` style="${c.style}"` : ''}/>`).join('')}</cols>` : '') +
    `<sheetData>${rows.map((r, n) => `<row r="${n + 1}"${freeze && !n ? ' ht="32" customHeight="1"' : ''}>${r.map((c, i) => cell(c, n, i)).join('')}</row>`).join('')}</sheetData>` +
    (rules.length ? `<dataValidations count="${rules.length}">${rules.map(rule).join('')}</dataValidations>` : '') +
    '</worksheet>'
}

const CRC = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1
  return n >>> 0
})
function crc32 (bytes) {
  let c = 0xffffffff
  for (const b of bytes) c = CRC[(c ^ b) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function zip (files) {
  const parts = []
  const central = []
  let offset = 0
  const block = (size, fill) => { const d = new DataView(new ArrayBuffer(size)); fill(d); return new Uint8Array(d.buffer) }
  for (const [path, content] of files) {
    const name = enc.encode(path)
    const data = enc.encode(content)
    // Magkapareho ang field na ito sa local at central header (version … haba ng pangalan)
    const common = (d, o) => {
      d.setUint16(o, 20, true); d.setUint16(o + 2, 0x0800, true)
      d.setUint16(o + 8, 0x21, true) // petsa: 1980-01-01
      d.setUint32(o + 10, crc32(data), true)
      d.setUint32(o + 14, data.length, true); d.setUint32(o + 18, data.length, true)
      d.setUint16(o + 22, name.length, true)
    }
    parts.push(block(30, d => { d.setUint32(0, 0x04034b50, true); common(d, 4) }), name, data)
    central.push(block(46, d => { d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); common(d, 6); d.setUint32(42, offset, true) }), name)
    offset += 30 + name.length + data.length
  }
  const size = central.reduce((s, b) => s + b.length, 0)
  const end = block(22, d => {
    d.setUint32(0, 0x06054b50, true)
    d.setUint16(8, files.length, true); d.setUint16(10, files.length, true)
    d.setUint32(12, size, true); d.setUint32(16, offset, true)
  })
  return [...parts, ...central, end]
}

// sheets: [{ name, rows, cols: [{ width, style }], freeze, rules }]
export function writeXlsx (sheets) {
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
  const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const ct = 'application/vnd.openxmlformats-officedocument.spreadsheetml'
  const files = [
    ['[Content_Types].xml', `${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${ct}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${ct}.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${ct}.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${head}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${rel}"><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${rel}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${rel}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', STYLES],
    ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s, !i)])
  ]
  return new Blob(zip(files), { type: `${ct}.sheet` })
}

/* ------------------------------ BASA ------------------------------ */
async function unzip (buffer) {
  const d = new DataView(buffer)
  let end = buffer.byteLength - 22
  while (end >= 0 && d.getUint32(end, true) !== 0x06054b50) end--
  if (end < 0) throw new Error('hindi zip')
  const files = new Map()
  let p = d.getUint32(end + 16, true)
  for (let n = d.getUint16(end + 10, true); n > 0; n--) {
    const len = d.getUint16(p + 28, true)
    const path = new TextDecoder().decode(new Uint8Array(buffer, p + 46, len))
    files.set(path.replace(/^\//, ''), { method: d.getUint16(p + 10, true), size: d.getUint32(p + 20, true), at: d.getUint32(p + 42, true) })
    p += 46 + len + d.getUint16(p + 30, true) + d.getUint16(p + 32, true)
  }
  return async path => {
    const f = files.get(path)
    if (!f) return null
    const start = f.at + 30 + d.getUint16(f.at + 26, true) + d.getUint16(f.at + 28, true)
    const raw = new Blob([new Uint8Array(buffer, start, f.size)])
    const xml = f.method === 0 ? await raw.text() : await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()
    return new DOMParser().parseFromString(xml, 'application/xml')
  }
}

const all = (node, tag) => [...node.getElementsByTagNameNS('*', tag)]
// Text ng cell, kahit hati-hati ang format; hindi kasama ang phonetic (rPh)
const textOf = node => all(node, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('')

function colIndex (ref) {
  let n = 0
  for (const c of ref.match(/^[A-Z]+/i)[0].toUpperCase()) n = n * 26 + c.charCodeAt(0) - 64
  return n - 1
}

// → [{ name, rows: [{ row: numero sa Excel, cells: [] }] }], walang mga blangkong row
export async function readXlsx (buffer) {
  const read = await unzip(buffer)
  const book = await read('xl/workbook.xml')
  if (!book) throw new Error('walang workbook')
  const rels = new Map(all(await read('xl/_rels/workbook.xml.rels'), 'Relationship').map(r => [r.getAttribute('Id'), r.getAttribute('Target')]))
  const strings = await read('xl/sharedStrings.xml')
  const shared = strings ? all(strings, 'si').map(textOf) : []

  const out = []
  for (const s of all(book, 'sheet')) {
    const id = [...s.attributes].find(a => a.localName === 'id' && a.name !== 'id')?.value
    const target = rels.get(id)
    if (!target) continue
    const doc = await read(target.startsWith('/') ? target.slice(1) : `xl/${target}`)
    if (!doc) continue
    const rows = []
    all(doc, 'row').forEach((r, n) => {
      const cells = []
      all(r, 'c').forEach((c, i) => {
        const type = c.getAttribute('t')
        const v = all(c, 'v')[0]?.textContent ?? ''
        const ref = c.getAttribute('r')
        let val = v
        if (type === 's') val = shared[Number(v)] ?? ''
        else if (type === 'inlineStr') val = textOf(c)
        else if (type === 'b') val = v === '1' ? 'Oo' : 'Hindi'
        else if (type !== 'str' && type !== 'e' && v !== '') val = String(Number(v))
        cells[ref ? colIndex(ref) : i] = val.trim()
      })
      const full = Array.from(cells, c => c ?? '')
      if (full.some(Boolean)) rows.push({ row: Number(r.getAttribute('r')) || n + 1, cells: full })
    })
    out.push({ name: s.getAttribute('name') || '', rows })
  }
  return out
}
