// Reads the text a visitor gets from the public CV, line by line.
//
//   node scripts/public-cv-text.mjs                  public/cv.pdf as plain text
//   node scripts/public-cv-text.mjs some/cv.html     a rendered CV page, tags stripped
//   node scripts/public-cv-text.mjs --json [file]    { file, pageCount, lines, info } as JSON
//
// src/lib/public-cv.test.ts runs this script and checks the result. Read the
// HTML text before rendering a new public/cv.pdf, and the PDF text after.
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const PUBLIC_CV = path.join(ROOT, 'public', 'cv.pdf')

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' }

function tidy(lines) {
  return lines.map((line) => line.replace(/\s+/g, ' ').trim()).filter(Boolean)
}

// Visible text of an HTML page: no head, style or script, one line per text run.
export function htmlText(html) {
  const body = html
    .replace(/<head[\s\S]*?<\/head>/i, '')
    .replace(/<(style|script)[\s\S]*?<\/\1>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
  const text = body
    .replace(/<\/?(div|p|li|ul|h\d|br|section|tr)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, name) => ENTITIES[name])
  return tidy(text.split('\n'))
}

// The document information a PDF viewer shows (Title, Author, Subject,
// Keywords, Creator, Producer and any custom entry) as plain strings. The
// creation and modification dates are left out: they are digits by nature.
function documentInfo(info) {
  const out = {}
  for (const [key, value] of Object.entries(info ?? {})) {
    if (key === 'CreationDate' || key === 'ModDate') continue
    if (typeof value === 'string') out[key] = value
    else if (key === 'Custom' && value && typeof value === 'object') {
      for (const [name, custom] of Object.entries(value)) out[`Custom.${name}`] = String(custom)
    }
  }
  return out
}

// Text of every page of a PDF, and its document information. Items are
// grouped into lines by their baseline and read left to right, with a space
// wherever the PDF leaves a gap.
export async function pdfText(data) {
  const task = getDocument({ data, isEvalSupported: false, verbosity: 0 })
  const pdf = await task.promise
  try {
    const { info } = await pdf.getMetadata()
    const pages = []
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n)
      const { items } = await page.getTextContent()
      const rows = []
      for (const item of items) {
        if (!('str' in item) || item.str === '') continue
        const [, , , , x, y] = item.transform
        let row = rows.find((r) => Math.abs(r.y - y) < 2)
        if (!row) rows.push((row = { y, items: [] }))
        row.items.push({ x, width: item.width, str: item.str })
      }
      rows.sort((a, b) => b.y - a.y)
      const lines = rows.map(({ items: row }) => {
        row.sort((a, b) => a.x - b.x)
        let line = ''
        let end = -Infinity
        for (const { x, width, str } of row) {
          if (line && x - end > 1 && !/\s$/.test(line) && !/^\s/.test(str)) line += ' '
          line += str
          end = x + width
        }
        return line
      })
      pages.push(tidy(lines))
      page.cleanup()
    }
    return { pages, info: documentInfo(info) }
  } finally {
    await task.destroy()
  }
}

// { file, pageCount, lines, info } for a .pdf, or { file, pageCount: null,
// lines, info: {} } for an .html file.
export async function readCvText(file = PUBLIC_CV) {
  const bytes = await readFile(file)
  if (/\.html?$/i.test(file)) return { file, pageCount: null, lines: htmlText(bytes.toString('utf8')), info: {} }
  const { pages, info } = await pdfText(new Uint8Array(bytes))
  return { file, pageCount: pages.length, lines: pages.flat(), info }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const json = args.includes('--json')
  const file = path.resolve(args.find((arg) => arg !== '--json') ?? PUBLIC_CV)
  const result = await readCvText(file)
  if (json) {
    process.stdout.write(JSON.stringify(result))
  } else {
    process.stdout.write(`${result.lines.join('\n')}\n`)
    if (result.pageCount !== null) process.stderr.write(`${result.pageCount} page(s): ${file}\n`)
  }
}
