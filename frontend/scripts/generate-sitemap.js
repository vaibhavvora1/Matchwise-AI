import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { BLOG_POSTS } from '../src/data/blogPosts.js'
import { SEO_PAGES } from '../src/constants/seoPages.js'
import {
  SITE_URL,
  OG_IMAGE_URL,
  LOGO_URL,
  SAME_AS,
  buildCanonicalUrl,
} from '../src/constants/site.js'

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

const OG_IMAGE_EXT = OG_IMAGE_URL.split('?')[0].split('.').pop().toLowerCase()
const OG_IMAGE_TYPE = IMAGE_TYPES[OG_IMAGE_EXT] || 'image/png'

const ROBOTS_INDEX = 'index, follow, max-image-preview:large'
const ROBOTS_NOINDEX = 'noindex, nofollow'

/*
 * Tags written below carry data-rh="true". That is the attribute react-helmet-async uses to mark
 * the tags it owns. When the app loads, Helmet REPLACES these tags instead of adding a second copy,
 * so the page never ends up with two canonicals, two descriptions or two robots tags.
 * Do NOT add data-rh to the JSON-LD scripts: page schema comes only from this script.
 */
const RH = 'data-rh="true"'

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
  if (pattern.test(html)) return html.replace(pattern, () => tag)
  return html.replace('</head>', () => `    ${tag}\n  </head>`)
}

/* ---------- Structured data (single source of truth) ---------- */

// The Organization node is defined once and reused. Each page that mentions it
// includes the node itself in its own @graph, because Google does not follow
// an @id that points to a node defined only on another page.
const organizationNode = () => ({
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: 'MatchWise AI',
  url: `${SITE_URL}/`,
  logo: {
    '@type': 'ImageObject',
    url: LOGO_URL,
    width: 512,
    height: 512,
  },
  description: SEO_PAGES.home.description,
  sameAs: SAME_AS,
})

const buildHomeGraphJsonLd = () => ({
  '@context': 'https://schema.org',
  '@graph': [
    organizationNode(),
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: 'MatchWise AI',
      url: `${SITE_URL}/`,
      inLanguage: 'en',
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
    {
      '@type': 'WebApplication',
      '@id': `${SITE_URL}/#webapp`,
      name: 'MatchWise AI',
      url: `${SITE_URL}/`,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      browserRequirements: 'Requires JavaScript',
      inLanguage: 'en',
      description: SEO_PAGES.home.description,
      featureList: [
        'AI resume builder',
        'ATS score check against a job description',
        'Skill gap analysis',
        'Interview practice questions based on your resume',
      ],
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
    {
      '@type': 'WebPage',
      '@id': `${SITE_URL}/#webpage`,
      url: buildCanonicalUrl('/'),
      name: SEO_PAGES.home.title,
      inLanguage: 'en',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${SITE_URL}/#organization` },
    },
  ],
})

const buildBlogJsonLd = (post, canonicalUrl) => ({
  '@context': 'https://schema.org',
  '@graph': [
    organizationNode(),
    {
      '@type': 'BlogPosting',
      '@id': `${canonicalUrl}#article`,
      headline: post.title,
      description: post.description,
      image: OG_IMAGE_URL,
      datePublished: post.date,
      dateModified: post.date,
      inLanguage: 'en',
      mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
      author: { '@id': `${SITE_URL}/#organization` },
      publisher: { '@id': `${SITE_URL}/#organization` },
      keywords: (post.keywords || []).join(', '),
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: buildCanonicalUrl('/') },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: buildCanonicalUrl('/blog') },
        { '@type': 'ListItem', position: 3, name: post.title, item: canonicalUrl },
      ],
    },
  ],
})

/* ---------- Page metadata ---------- */

const addMetadata = (template, metadata, canonicalUrl, jsonLd) => {
  const title = escapeHtml(metadata.title)
  const description = escapeHtml(metadata.description)
  const socialDescription = escapeHtml(metadata.ogDescription || metadata.description)
  const image = OG_IMAGE_URL
  const imageAlt = 'MatchWise AI resume analysis and job matching tools'
  const ogType = metadata.ogType || 'website'
  const robots = metadata.noindex ? ROBOTS_NOINDEX : ROBOTS_INDEX
  const heading = escapeHtml(String(metadata.title).split('|')[0].trim())

  let html = template
    .replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${title}</title>`)
    .replace(/<meta\s+name=["']keywords["'][^>]*>\s*/gi, '')
    // Remove any schema already in the template, so every page ends with exactly one generated copy
    .replace(/<script\s+type=["']application\/ld\+json["']>[\s\S]*?<\/script>\s*/gi, '')
    // Give each page its own plain-HTML fallback text for crawlers that do not run JavaScript
    .replace(
      /<noscript>\s*<main>[\s\S]*?<\/main>\s*<\/noscript>/i,
      () => `<noscript><main><h1>${heading}</h1><p>${description}</p></main></noscript>`,
    )

  // Pages without a canonical URL (the 404 page) must not inherit the home page canonical
  if (!canonicalUrl) {
    html = html
      .replace(/<link\s+rel=["']canonical["'][^>]*>\s*/i, '')
      .replace(/<meta\s+property=["']og:url["'][^>]*>\s*/i, '')
  }

  const tags = [
    [/<meta\s+name=["']description["'][^>]*>/i, `<meta name="description" content="${description}" ${RH} />`],
    [/<meta\s+name=["']robots["'][^>]*>/i, `<meta name="robots" content="${robots}" ${RH} />`],
    ...(canonicalUrl
      ? [[/<link\s+rel=["']canonical["'][^>]*>/i, `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" ${RH} />`]]
      : []),
    [/<meta\s+property=["']og:title["'][^>]*>/i, `<meta property="og:title" content="${title}" ${RH} />`],
    [/<meta\s+property=["']og:description["'][^>]*>/i, `<meta property="og:description" content="${socialDescription}" ${RH} />`],
    [/<meta\s+property=["']og:type["'][^>]*>/i, `<meta property="og:type" content="${ogType}" ${RH} />`],
    ...(canonicalUrl
      ? [[/<meta\s+property=["']og:url["'][^>]*>/i, `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" ${RH} />`]]
      : []),
    [/<meta\s+property=["']og:image["'][^>]*>/i, `<meta property="og:image" content="${image}" ${RH} />`],
    [/<meta\s+property=["']og:image:secure_url["'][^>]*>/i, `<meta property="og:image:secure_url" content="${image}" ${RH} />`],
    [/<meta\s+property=["']og:image:type["'][^>]*>/i, `<meta property="og:image:type" content="${OG_IMAGE_TYPE}" ${RH} />`],
    [/<meta\s+property=["']og:image:width["'][^>]*>/i, `<meta property="og:image:width" content="1200" ${RH} />`],
    [/<meta\s+property=["']og:image:height["'][^>]*>/i, `<meta property="og:image:height" content="630" ${RH} />`],
    [/<meta\s+property=["']og:image:alt["'][^>]*>/i, `<meta property="og:image:alt" content="${imageAlt}" ${RH} />`],
    [/<meta\s+property=["']og:site_name["'][^>]*>/i, `<meta property="og:site_name" content="MatchWise AI" ${RH} />`],
    [/<meta\s+name=["']twitter:card["'][^>]*>/i, `<meta name="twitter:card" content="summary_large_image" ${RH} />`],
    [/<meta\s+name=["']twitter:title["'][^>]*>/i, `<meta name="twitter:title" content="${title}" ${RH} />`],
    [/<meta\s+name=["']twitter:description["'][^>]*>/i, `<meta name="twitter:description" content="${socialDescription}" ${RH} />`],
    [/<meta\s+name=["']twitter:image["'][^>]*>/i, `<meta name="twitter:image" content="${image}" ${RH} />`],
    [/<meta\s+name=["']twitter:image:alt["'][^>]*>/i, `<meta name="twitter:image:alt" content="${imageAlt}" ${RH} />`],
  ]

  for (const [pattern, tag] of tags) html = setHeadTag(html, pattern, tag)
  if (jsonLd) html = html.replace('</head>', () => `    ${jsonLdScript(jsonLd)}\n  </head>`)
  return html
}

const writeRouteHtml = (template, metadata, route, jsonLd) => {
  const canonicalUrl = buildCanonicalUrl(route)
  const output = addMetadata(template, metadata, canonicalUrl, jsonLd)
  const outputPath = path.join(distRoot, route.replace(/^\/|\/$/g, ''), 'index.html')
  fs.mkdirSync(path.dirname(outputPath), { recursive: true })
  fs.writeFileSync(outputPath, output, 'utf8')
}

const indexPath = path.join(distRoot, 'index.html')
if (!fs.existsSync(indexPath)) {
  throw new Error('Production index.html is missing; run the Vite build before generating SEO pages.')
}

const indexTemplate = fs.readFileSync(indexPath, 'utf8')

// Prerender only public indexable pages (keep login, dashboard, and report pages client-side)
const publicPages = Object.entries(SEO_PAGES).filter(([, metadata]) => !metadata.noindex)
for (const [key, metadata] of publicPages) {
  const jsonLd = key === 'home' ? buildHomeGraphJsonLd() : null
  writeRouteHtml(indexTemplate, metadata, metadata.path, jsonLd)
}

for (const post of BLOG_POSTS) {
  const route = `/blog/${post.slug}`
  writeRouteHtml(
    indexTemplate,
    { ...post, path: route, ogType: 'article' },
    route,
    buildBlogJsonLd(post, buildCanonicalUrl(route)),
  )
}

// Generate real 404.html for unknown routes
const notFoundHtml = addMetadata(
  indexTemplate,
  {
    title: 'Page not found | MatchWise AI',
    description: "This page doesn't exist.",
    noindex: true,
  },
  null,
  null,
)
fs.writeFileSync(path.join(distRoot, '404.html'), notFoundHtml, 'utf8')

const sitemapRoutes = [
  ...publicPages.map(([, metadata]) => ({
    route: metadata.path,
  })),
  ...BLOG_POSTS.map((post) => ({
    route: `/blog/${post.slug}`,
    lastmod: post.date,
  })),
]

const sitemapUrls = sitemapRoutes.map(({ route }) => buildCanonicalUrl(route))
if (new Set(sitemapUrls).size !== sitemapUrls.length) {
  throw new Error('Sitemap contains duplicate canonical URLs.')
}
if (sitemapUrls.some((url) => new URL(url).origin !== SITE_URL)) {
  throw new Error('Sitemap URLs must use the production canonical origin.')
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapRoutes
  .map(
    ({ lastmod }, index) => `  <url>
    <loc>${escapeHtml(sitemapUrls[index])}</loc>${lastmod ? `\n    <lastmod>${escapeHtml(lastmod)}</lastmod>` : ''}
  </url>`,
  )
  .join('\n')}
</urlset>
`

const robotsTxt = `User-agent: *
Allow: /
Disallow: /api/

Sitemap: ${SITE_URL}/sitemap.xml
`

fs.writeFileSync(path.join(publicRoot, 'sitemap.xml'), sitemap, 'utf8')
fs.writeFileSync(path.join(distRoot, 'sitemap.xml'), sitemap, 'utf8')
fs.writeFileSync(path.join(publicRoot, 'robots.txt'), robotsTxt, 'utf8')
fs.writeFileSync(path.join(distRoot, 'robots.txt'), robotsTxt, 'utf8')