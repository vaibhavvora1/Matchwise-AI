import { Helmet } from 'react-helmet-async'
import { useLocation } from 'react-router-dom'
import { SITE_URL, buildCanonicalUrl } from '../../constants/site'
import { SEO_PAGES } from '../../constants/seoPages'

const IMAGE_TYPES = {
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
}

/**
 * Reusable SEO Component
 *
 * Configures document title, meta descriptions, keywords, canonical URLs,
 * Open Graph, Twitter cards, robots indexing directives, and JSON-LD schema.
 * If no path/canonical is given, the canonical falls back to the current route.
 *
 * @param {Object} props
 * @param {string} [props.page] - Key of a page in the shared SEO page map
 * @param {string} props.title - Page title (recommended under 60 chars)
 * @param {string} props.description - Meta description (recommended under 160 chars)
 * @param {string|string[]} [props.keywords] - Comma-separated or array of target keywords
 * @param {string} [props.path] - Relative route path for canonical URL (defaults to current route)
 * @param {string} [props.canonical] - Fully-qualified canonical URL override
 * @param {boolean} [props.noindex=false] - When true, outputs 'noindex, nofollow'
 * @param {string} [props.ogType='website'] - Open Graph type ('website' | 'article')
 * @param {string} [props.ogImage] - Open Graph / Twitter image URL
 * @param {Object} [props.jsonLd] - Optional JSON-LD structured data object
 */
const SEO = ({
  page,
  title = SEO_PAGES.home.title,
  description = SEO_PAGES.home.description,
  keywords = '',
  path,
  canonical,
  noindex = false,
  ogType = 'website',
  ogImage = `${SITE_URL}/matchwise-ai-social.png`,
  jsonLd = null,
}) => {
  const { pathname } = useLocation()
  const pageMetadata = page ? SEO_PAGES[page] : null
  const pageTitle = pageMetadata?.title || title
  const pageDescription = pageMetadata?.description || description
  const socialDescription = pageMetadata?.ogDescription || pageDescription
  const pageKeywords = pageMetadata?.keywords || keywords
  const pagePath = pageMetadata?.path || path || pathname
  const pageNoindex = pageMetadata?.noindex ?? noindex
  const canonicalUrl = canonical || buildCanonicalUrl(pagePath)
  const imageExt = ogImage.split('?')[0].split('.').pop().toLowerCase()
  const ogImageType = IMAGE_TYPES[imageExt] || 'image/png'
  const keywordString = Array.isArray(pageKeywords)
    ? pageKeywords.filter(Boolean).join(', ')
    : pageKeywords

  return (
    <Helmet>
      {/* Primary HTML Meta Tags */}
      <title>{pageTitle}</title>
      <meta name="description" content={pageDescription} />
      {keywordString ? <meta name="keywords" content={keywordString} /> : null}
      <link rel="canonical" href={canonicalUrl} />
      <meta
        name="robots"
        content={pageNoindex ? 'noindex, nofollow' : 'index, follow'}
      />

      {/* Open Graph / Facebook */}
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={socialDescription} />
      <meta property="og:type" content={pageMetadata?.ogType || ogType} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:image:secure_url" content={ogImage} />
      <meta property="og:image:type" content={ogImageType} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content="MatchWise AI resume analysis and job matching tools" />
      <meta property="og:site_name" content="MatchWise AI" />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={socialDescription} />
      <meta name="twitter:image" content={ogImage} />
      <meta name="twitter:image:alt" content="MatchWise AI resume analysis and job matching tools" />

      {/* JSON-LD Structured Data */}
      {jsonLd ? (
        <script type="application/ld+json">
          {JSON.stringify(jsonLd)}
        </script>
      ) : null}
    </Helmet>
  )
}

export default SEO