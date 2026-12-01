import { Helmet } from 'react-helmet-async'
import { SITE_URL, buildCanonicalUrl } from '../../constants/site'

/**
 * Reusable SEO Component
 *
 * Configures document title, meta descriptions, keywords, canonical URLs,
 * Open Graph, Twitter cards, robots indexing directives, and JSON-LD schema.
 *
 * @param {Object} props
 * @param {string} props.title - Page title (recommended under 60 chars)
 * @param {string} props.description - Meta description (recommended under 160 chars)
 * @param {string|string[]} [props.keywords] - Comma-separated or array of target keywords
 * @param {string} [props.path='/'] - Relative route path for canonical URL
 * @param {string} [props.canonical] - Fully-qualified canonical URL override
 * @param {boolean} [props.noindex=false] - When true, outputs 'noindex, nofollow'
 * @param {string} [props.ogType='website'] - Open Graph type ('website' | 'article')
 * @param {string} [props.ogImage] - Open Graph / Twitter image URL
 * @param {Object} [props.jsonLd] - Optional JSON-LD structured data object
 */
const SEO = ({
  title = 'MatchWise AI | AI Resume Builder & Interview Prep',
  description = 'MatchWise AI helps job seekers create ATS friendly resumes, pass screening filters, and prepare for interviews with realistic AI mock interview questions.',
  keywords = '',
  path = '/',
  canonical,
  noindex = false,
  ogType = 'website',
  ogImage = `${SITE_URL}/Hero.png`,
  jsonLd = null,
}) => {
  const canonicalUrl = canonical || buildCanonicalUrl(path)
  const keywordString = Array.isArray(keywords)
    ? keywords.filter(Boolean).join(', ')
    : keywords

  return (
    <Helmet>
      {/* Primary HTML Meta Tags */}
      <title>{title}</title>
      <meta name="description" content={description} />
      {keywordString ? <meta name="keywords" content={keywordString} /> : null}
      <link rel="canonical" href={canonicalUrl} />
      <meta
        name="robots"
        content={noindex ? 'noindex, nofollow' : 'index, follow'}
      />

      {/* Open Graph / Facebook */}
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={ogType} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:site_name" content="MatchWise AI" />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />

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
