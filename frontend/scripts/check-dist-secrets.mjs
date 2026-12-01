import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'

const distDirectory = path.resolve('dist')
const textExtensions = new Set(['.css', '.html', '.js', '.json', '.map', '.mjs', '.svg', '.txt', '.xml'])
const blockedPatterns = [
  ['Google API key', /AIza[0-9A-Za-z_-]{30,}/],
  ['API secret token', /\bsk-[A-Za-z0-9_-]{20,}\b/],
  ['RapidAPI reference', /rapidapi/i],
  ['MongoDB SRV URI', /mongodb\+srv:\/\//i],
  ['Bearer JWT', /\bBearer\s+(?:eyJ[A-Za-z0-9_-]{10,}\.){2}[A-Za-z0-9_-]{10,}/],
]

const entropy = (value) => {
  const counts = new Map()
  for (const character of value) counts.set(character, (counts.get(character) || 0) + 1)
  return [...counts.values()].reduce((total, count) => {
    const probability = count / value.length
    return total - probability * Math.log2(probability)
  }, 0)
}

const collectFiles = async (directory) => {
  const entries = await readdir(directory, { withFileTypes: true })
  const nested = await Promise.all(entries.map(async (entry) => {
    const entryPath = path.join(directory, entry.name)
    if (entry.isDirectory()) return collectFiles(entryPath)
    return textExtensions.has(path.extname(entry.name).toLowerCase()) ? [entryPath] : []
  }))
  return nested.flat()
}

let violations = 0
for (const file of await collectFiles(distDirectory)) {
  const content = await readFile(file, 'utf8')
  for (const [label, pattern] of blockedPatterns) {
    if (pattern.test(content)) {
      console.error(`${path.relative(distDirectory, file)}: found ${label}`)
      violations += 1
    }
  }

  // PDF.js embeds encoded static tables that otherwise trip the entropy heuristic.
  const isPdfVendorBundle = path.basename(file).startsWith('vendor-pdf-')
  const longTokens = isPdfVendorBundle ? [] : content.match(/\b[A-Za-z0-9_-]{48,}\b/g) || []
  if (longTokens.some((token) => entropy(token) >= 4.4)) {
    console.error(`${path.relative(distDirectory, file)}: found a long high-entropy string`)
    violations += 1
  }
}

if (violations) {
  console.error(`Frontend dist contains ${violations} potential secret pattern(s).`)
  process.exitCode = 1
} else {
  console.log('Frontend dist contains no detected secret patterns.')
}
