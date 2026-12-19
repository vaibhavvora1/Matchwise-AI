import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { BLOG_POSTS } from '../src/data/blogPosts.js'
import { SEO_PAGES } from '../src/constants/seoPages.js'
import { buildCanonicalUrl } from '../src/constants/site.js'

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url))
const distRoot = path.resolve(scriptDirectory, '..', 'dist')

const publicRoutes = [
  ...Object.values(SEO_PAGES)
    .filter((meta) => !meta.noindex)
    .map((meta) => meta.path),
  ...BLOG_POSTS.map((post) => `/blog/${post.slug}`),
]

const titles = new Map()
const descriptions = new Map()

for (const route of publicRoutes) {
  const htmlPath = path.join(distRoot, route.replace(/^\/|\/$/g, ''), 'index.html')
  if (!fs.existsSync(htmlPath)) {
    throw new Error(`Missing prerendered HTML for route ${route}: ${htmlPath}`)
  }

  const html = fs.readFileSync(htmlPath, 'utf8')
  const titleMatches = [...html.matchAll(/<title>([\s\S]*?)<\/title>/gi)]
  const descMatches = [...html.matchAll(/<meta\s+name=["']description["']\s+content=["']([^"']*)["'][^>]*>/gi)]
  const canonMatches = [...html.matchAll(/<link\s+rel=["']canonical["']\s+href=["']([^"']*)["'][^>]*>/gi)]
  const keywordMatches = [...html.matchAll(/<meta\s+name=["']keywords["']/gi)]

  if (titleMatches.length !== 1) {
    throw new Error(`${route}: expected 1 <title>, found ${titleMatches.length}`)
  }
  if (descMatches.length !== 1) {
    throw new Error(`${route}: expected 1 <meta name="description">, found ${descMatches.length}`)
  }
  if (canonMatches.length !== 1) {
    throw new Error(`${route}: expected 1 <link rel="canonical">, found ${canonMatches.length}`)
  }
  if (keywordMatches.length > 0) {
    throw new Error(`${route}: found forbidden <meta name="keywords">`)
  }

  const expectedCanonical = buildCanonicalUrl(route)
  const actualCanonical = canonMatches[0][1]
  if (actualCanonical !== expectedCanonical) {
    throw new Error(`${route}: canonical "${actualCanonical}" !== "${expectedCanonical}"`)
  }

  const title = titleMatches[0][1].trim()
  const desc = descMatches[0][1].trim()
  if (titles.has(title)) {
    throw new Error(`Duplicate <title> "${title}" on ${route} and ${titles.get(title)}`)
  }
  if (descriptions.has(desc)) {
    throw new Error(`Duplicate description "${desc}" on ${route} and ${descriptions.get(desc)}`)
  }
  titles.set(title, route)
  descriptions.set(desc, route)
}

console.log(`SEO verification passed for ${publicRoutes.length} prerendered public routes.`)
