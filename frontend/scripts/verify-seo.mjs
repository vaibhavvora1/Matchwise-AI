import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { BLOG_POSTS } from '../src/data/blogPosts.js'
import { SEO_PAGES } from '../src/constants/seoPages.js'
import { SITE_URL, buildCanonicalUrl } from '../src/constants/site.js'

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url))
const frontendRoot = path.resolve(scriptDirectory, '..')
const distRoot = path.join(frontendRoot, 'dist')
const publicRoot = path.join(frontendRoot, 'public')

const publicRoutes = [
  ...Object.values(SEO_PAGES)
    .filter((meta) => !meta.noindex)
    .map((meta) => meta.path),
  ...BLOG_POSTS.map((post) => `/blog/${post.slug}`),
]

const noindexPaths = new Set(
  Object.values(SEO_PAGES)
    .filter((meta) => meta.noindex)
    .map((meta) => meta.path),
)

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

// Validate sitemap.xml (dist & public consistency + strict XML/security checks)
const distSitemapPath = path.join(distRoot, 'sitemap.xml')
const publicSitemapPath = path.join(publicRoot, 'sitemap.xml')
if (!fs.existsSync(distSitemapPath) || !fs.existsSync(publicSitemapPath)) {
  throw new Error('Missing sitemap.xml in dist/ or public/.')
}

const distSitemap = fs.readFileSync(distSitemapPath, 'utf8')
const publicSitemap = fs.readFileSync(publicSitemapPath, 'utf8')
if (distSitemap !== publicSitemap) {
  throw new Error('dist/sitemap.xml and public/sitemap.xml are out of sync.')
}

if (/<script|chrome-extension:|moz-extension:|<html|<body|<div|<iframe/i.test(distSitemap)) {
  throw new Error('sitemap.xml contains forbidden HTML, script, or browser-extension markup.')
}

const rootMatch = distSitemap.match(/<urlset\s+xmlns=["']([^"']+)["']\s*>/i)
if (!rootMatch || rootMatch[1] !== 'http://www.sitemaps.org/schemas/sitemap/0.9') {
  throw new Error('sitemap.xml must have <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">.')
}
if (!/<\/urlset>\s*$/i.test(distSitemap)) {
  throw new Error('sitemap.xml is missing closing </urlset> tag.')
}

const urlBlocks = [...distSitemap.matchAll(/<url>([\s\S]*?)<\/url>/gi)]
if (urlBlocks.length === 0) {
  throw new Error('sitemap.xml contains zero <url> entries.')
}

const seenUrls = new Set()
for (const [, block] of urlBlocks) {
  const locMatch = block.match(/<loc>([^<]+)<\/loc>/i)
  if (!locMatch) {
    throw new Error('Found <url> block without a valid <loc> element.')
  }
  const loc = locMatch[1].trim()
  const parsed = new URL(loc)
  if (parsed.protocol !== 'https:' || parsed.origin !== SITE_URL) {
    throw new Error(`Invalid sitemap URL origin/protocol: ${loc}`)
  }
  if (seenUrls.has(loc)) {
    throw new Error(`Duplicate sitemap URL: ${loc}`)
  }
  if (noindexPaths.has(parsed.pathname)) {
    throw new Error(`Private/noindex route found in sitemap: ${loc}`)
  }
  seenUrls.add(loc)
}

// Validate robots.txt
const distRobotsPath = path.join(distRoot, 'robots.txt')
const publicRobotsPath = path.join(publicRoot, 'robots.txt')
if (!fs.existsSync(distRobotsPath) || !fs.existsSync(publicRobotsPath)) {
  throw new Error('Missing robots.txt in dist/ or public/.')
}
const distRobots = fs.readFileSync(distRobotsPath, 'utf8')
const expectedSitemapLine = `Sitemap: ${SITE_URL}/sitemap.xml`
if (!distRobots.includes('User-agent: *') || !distRobots.includes(expectedSitemapLine)) {
  throw new Error(`robots.txt is missing required directives or "${expectedSitemapLine}".`)
}

console.log(
  `SEO verification passed: ${publicRoutes.length} routes, ${seenUrls.size} sitemap URLs, and robots.txt validated.`,
)
