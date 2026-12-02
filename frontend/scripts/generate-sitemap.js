import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { BLOG_POSTS } from '../src/data/blogPosts.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const frontendRoot = path.resolve(__dirname, '..')
const siteUrl = (
  process.env.VITE_SITE_URL || process.env.SITE_URL || 'https://matchwise-ai.vrvora11.workers.dev'
).replace(/\/+$/, '')

const staticRoutes = [
  ['/', '1.0', 'weekly'],
  ['/blog', '0.9', 'daily'],
  ['/about', '0.7', 'monthly'],
  ['/faq', '0.8', 'monthly'],
  ['/contact', '0.7', 'monthly'],
  ['/privacy', '0.5', 'yearly'],
  ['/terms', '0.5', 'yearly'],
  ['/cookie-policy', '0.5', 'yearly'],
]

const blogRoutes = BLOG_POSTS.map((post) => [
  `/blog/${post.slug}`,
  '0.8',
  'monthly',
  post.date,
])

const routes = [...staticRoutes, ...blogRoutes]
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map(([route, priority, changefreq, lastmod]) => `  <url>
    <loc>${siteUrl}${route}</loc>
${lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : ''}    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`).join('\n')}
</urlset>
`

const publicSitemap = path.join(frontendRoot, 'public', 'sitemap.xml')
fs.writeFileSync(publicSitemap, sitemap, 'utf8')

const distSitemap = path.join(frontendRoot, 'dist', 'sitemap.xml')
if (fs.existsSync(path.dirname(distSitemap))) {
  fs.writeFileSync(distSitemap, sitemap, 'utf8')
}
