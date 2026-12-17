import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { BLOG_POSTS } from '../src/data/blogPosts.js'
import { SEO_PAGES } from '../src/constants/seoPages.js'
import { SITE_URL } from '../src/constants/site.js'

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url))
const frontendRoot = path.resolve(scriptDirectory, '..')
const distRoot = path.join(frontendRoot, 'dist')
const publicRoot = path.join(frontendRoot, 'public')

const IMAGE_TYPES = {
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
}

const OG_IMAGE_URL = `${SITE_URL}/matchwise-ai-social.png`
const OG_IMAGE_EXT = OG_IMAGE_URL.split('?')[0].split('.').pop().toLowerCase()
const OG_IMAGE_TYPE = IMAGE_TYPES[OG_IMAGE_EXT] || 'image/png'

const publicRouteSettings = new Map([
  ['/', ['1.0', 'weekly']],
  ['/blog', ['0.9', 'weekly']],
  ['/about', ['0.7', 'monthly']],
  ['/faq', ['0.8', 'monthly']],
  ['/contact', ['0.7', 'monthly']],
  ['/privacy', ['0.5', 'yearly']],
  ['/terms', ['0.5', 'yearly']],
  ['/cookie-policy', ['0.5', 'yearly']],
])

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character])

const jsonLdScript = (data) =>
  `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`

const setHeadTag = (html, pattern, tag) => {
  if (pattern.test(html)) return html.replace(pattern, tag)
  return html.replace('</head>', `    ${tag}\n  </head>`)
}

const buildArticleJsonLd = (post, canonicalUrl) => ({
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: post.title,
  description: post.description,
  datePublished: post.date,
  dateModified: post.date,
  mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
  author: { '@type': 'Organization', name: 'MatchWise AI', url: SITE_URL },
  publisher: {
    '@type': 'Organization',
    name: 'MatchWise AI',
    url: SITE_URL,
    logo: {
      '@type': 'ImageObject',
      url: `${SITE_URL}/matchwise-ai-logo.png`,
    },
  },
  keywords: (post.keywords || []).join(', '),
})

const buildOrganizationJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'MatchWise AI',
  url: SITE_URL,
  logo: {
    '@type': 'ImageObject',
    url: `${SITE_URL}/matchwise-ai-logo.png`,
    width: 512,
    height: 512,
  },
  description: SEO_PAGES.home.description,
  sameAs: ['https://instagram.com/ivaibhavora'],
})

const addMetadata = (template, metadata, canonicalUrl, jsonLd) => {
  const title = escapeHtml(metadata.title)
  const description = escapeHtml(metadata.description)
  const socialDescription = escapeHtml(metadata.ogDescription || metadata.description)
  const keywords = Array.isArray(metadata.keywords)
    ? metadata.keywords.filter(Boolean).join(', ')
    : metadata.keywords || ''
  const image = OG_IMAGE_URL
  const imageAlt = 'MatchWise AI resume analysis and job matching tools'
  const ogType = metadata.ogType || 'website'
  const robots = metadata.noindex ? 'noindex, nofollow' : 'index, follow'

  let html = template.replace(/<title>[\s\S]*?<\/title>/i, `<title>${title}</title>`)
  const tags = [
    [/<meta\s+name=["']description["'][^>]*>/i, `<meta name="description" content="${description}" />`],
    [/<meta\s+name=["']keywords["'][^>]*>/i, `<meta name="keywords" content="${escapeHtml(keywords)}" />`],
    [/<meta\s+name=["']robots["'][^>]*>/i, `<meta name="robots" content="${robots}" />`],
    [/<link\s+rel=["']canonical["'][^>]*>/i, `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`],
    [/<meta\s+property=["']og:title["'][^>]*>/i, `<meta property="og:title" content="${title}" />`],
    [/<meta\s+property=["']og:description["'][^>]*>/i, `<meta property="og:description" content="${socialDescription}" />`],
    [/<meta\s+property=["']og:type["'][^>]*>/i, `<meta property="og:type" content="${ogType}" />`],
    [/<meta\s+property=["']og:url["'][^>]*>/i, `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`],
    [/<meta\s+property=["']og:image["'][^>]*>/i, `<meta property="og:image" content="${image}" />`],
    [/<meta\s+property=["']og:image:secure_url["'][^>]*>/i, `<meta property="og:image:secure_url" content="${image}" />`],
    [/<meta\s+property=["']og:image:type["'][^>]*>/i, `<meta property="og:image:type" content="${OG_IMAGE_TYPE}" />`],
    [/<meta\s+property=["']og:image:width["'][^>]*>/i, '<meta property="og:image:width" content="1200" />'],
    [/<meta\s+property=["']og:image:height["'][^>]*>/i, '<meta property="og:image:height" content="630" />'],
    [/<meta\s+property=["']og:image:alt["'][^>]*>/i, `<meta property="og:image:alt" content="${imageAlt}" />`],
    [/<meta\s+property=["']og:site_name["'][^>]*>/i, '<meta property="og:site_name" content="MatchWise AI" />'],
    [/<meta\s+name=["']twitter:card["'][^>]*>/i, '<meta name="twitter:card" content="summary_large_image" />'],
    [/<meta\s+name=["']twitter:title["'][^>]*>/i, `<meta name="twitter:title" content="${title}" />`],
    [/<meta\s+name=["']twitter:description["'][^>]*>/i, `<meta name="twitter:description" content="${socialDescription}" />`],
    [/<meta\s+name=["']twitter:image["'][^>]*>/i, `<meta name="twitter:image" content="${image}" />`],
    [/<meta\s+name=["']twitter:image:alt["'][^>]*>/i, `<meta name="twitter:image:alt" content="${imageAlt}" />`],
  ]

  for (const [pattern, tag] of tags) html = setHeadTag(html, pattern, tag)
  if (jsonLd) html = html.replace('</head>', `    ${jsonLdScript(jsonLd)}\n  </head>`)
  return html
}

const writeRouteHtml = (template, metadata, route, jsonLd) => {
  const canonicalUrl = `${SITE_URL}${route === '/' ? '/' : route}`
  const output = addMetadata(template, metadata, canonicalUrl, jsonLd)
  const outputPath = path.join(distRoot, route.replace(/^\/|\/$/g, ''), 'index.html')
  const parentDirectory = path.dirname(outputPath)
  fs.mkdirSync(parentDirectory, { recursive: true })
  fs.writeFileSync(outputPath, output, 'utf8')
}

const indexPath = path.join(distRoot, 'index.html')
if (!fs.existsSync(indexPath)) {
  throw new Error('Production index.html is missing; run the Vite build before generating SEO pages.')
}

const indexTemplate = fs.readFileSync(indexPath, 'utf8')

for (const [key, metadata] of Object.entries(SEO_PAGES)) {
  const jsonLd = key === 'home' ? buildOrganizationJsonLd() : null
  writeRouteHtml(indexTemplate, metadata, metadata.path, jsonLd)
}

for (const post of BLOG_POSTS) {
  const route = `/blog/${post.slug}`
  writeRouteHtml(
    indexTemplate,
    { ...post, path: route, ogType: 'article' },
    route,
    buildArticleJsonLd(post, `${SITE_URL}${route}`),
  )
}

const sitemapRoutes = [
  ...Array.from(publicRouteSettings, ([route, settings]) => ({
    route,
    priority: settings[0],
    changefreq: settings[1],
  })),
  ...BLOG_POSTS.map((post) => ({
    route: `/blog/${post.slug}`,
    priority: '0.8',
    changefreq: 'monthly',
    lastmod: post.date,
  })),
]

const sitemapUrls = sitemapRoutes.map(({ route }) =>
  `${SITE_URL}${route === '/' ? '/' : route}`
)
if (new Set(sitemapUrls).size !== sitemapUrls.length) {
  throw new Error('Sitemap contains duplicate canonical URLs.')
}
if (sitemapUrls.some((url) => new URL(url).origin !== SITE_URL)) {
  throw new Error('Sitemap URLs must use the production canonical origin.')
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapRoutes.map(({ priority, changefreq, lastmod }, index) => `  <url>
    <loc>${escapeHtml(sitemapUrls[index])}</loc>
${lastmod ? `    <lastmod>${escapeHtml(lastmod)}</lastmod>\n` : ''}    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`).join('\n')}
</urlset>
`

fs.writeFileSync(path.join(publicRoot, 'sitemap.xml'), sitemap, 'utf8')
fs.writeFileSync(path.join(distRoot, 'sitemap.xml'), sitemap, 'utf8')
