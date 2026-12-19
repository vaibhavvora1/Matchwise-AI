import { useEffect } from 'react'
import { Helmet } from 'react-helmet-async'
import { useLocation } from 'react-router-dom'
import {
  SITE_URL,
  OG_IMAGE_URL,
  buildCanonicalUrl,
} from '../../constants/site'
import { SEO_PAGES } from '../../constants/seoPages'

const IMAGE_TYPES = {
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
}

let lastTrackedPath = null

/**
 * Reusable SEO Component
 *
 * Configures:
 * - Dynamic page titles and descriptions
 * - Canonical URLs
 * - Robots directives
 * - Open Graph metadata
 * - Twitter cards
 * - Dynamic JSON-LD structured data
 * - Google Tag Manager SPA page-view tracking
 */

const SEO = ({
  page,
  title = SEO_PAGES.home.title,
  description = SEO_PAGES.home.description,
  path,
  canonical,
  noindex = false,
  ogType = 'website',
  ogImage = OG_IMAGE_URL,
  jsonLd = null,
}) => {
  const { pathname, search } = useLocation()

  const pageMetadata = page ? SEO_PAGES[page] : null

  const pageTitle = pageMetadata?.title || title
  const pageDescription = pageMetadata?.description || description
  const socialDescription = pageMetadata?.ogDescription || pageDescription

  const pagePath = pageMetadata?.path || path || pathname
  const pageNoindex = pageMetadata?.noindex ?? noindex

  const canonicalUrl = canonical || buildCanonicalUrl(pagePath)

  // Resolve and validate social preview image.
  const imageCandidate =
    typeof ogImage === 'string' && ogImage.trim()
      ? ogImage.trim()
      : OG_IMAGE_URL

  let resolvedOgImage = OG_IMAGE_URL

  try {
    resolvedOgImage = new URL(imageCandidate, SITE_URL).toString()
  } catch {
    resolvedOgImage = OG_IMAGE_URL
  }

  // Detect image MIME type, ignoring query parameters and hashes.
  const imagePath = resolvedOgImage.split(/[?#]/)[0]
  const imageExt = imagePath.split('.').pop().toLowerCase()
  const ogImageType = IMAGE_TYPES[imageExt] || 'image/png'

  // Google Tag Manager: SPA page-view tracking
  useEffect(() => {
    if (typeof window === 'undefined') return

    const currentPath = `${pathname}${search || ''}`

    if (lastTrackedPath === currentPath) return

    lastTrackedPath = currentPath

    window.dataLayer = window.dataLayer || []

    window.dataLayer.push({
      event: 'page_view',
      page_path: currentPath,
    })
  }, [pathname, search])

  return (
    <Helmet>
      {/* Basic SEO */}
      <title>{pageTitle}</title>

      <meta name="description" content={pageDescription} />

      <link rel="canonical" href={canonicalUrl} />

      <meta
        name="robots"
        content={pageNoindex ? 'noindex, nofollow' : 'index, follow'}
      />

      {/* Open Graph */}
      <meta property="og:locale" content="en_IN" />
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={socialDescription} />
      <meta property="og:type" content={pageMetadata?.ogType || ogType} />
      <meta property="og:url" content={canonicalUrl} />

      <meta property="og:image" content={resolvedOgImage} />
      <meta property="og:image:secure_url" content={resolvedOgImage} />
      <meta property="og:image:type" content={ogImageType} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />

      <meta
        property="og:image:alt"
        content="MatchWise AI resume analysis and job matching tools"
      />

      <meta property="og:site_name" content="MatchWise AI" />

      {/* Twitter Cards */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={socialDescription} />
      <meta name="twitter:image" content={resolvedOgImage} />

      <meta
        name="twitter:image:alt"
        content="MatchWise AI resume analysis and job matching tools"
      />

      {/* Page-specific Structured Data */}
      {jsonLd && (
        <script type="application/ld+json">
          {JSON.stringify(jsonLd)}
        </script>
      )}
    </Helmet>
  )
}

export const Seo = SEO

export default SEO