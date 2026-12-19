import { useMemo } from 'react'
import { useParams, Link, Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import Navbar from '../../../components/layout/Navbar'
import Footer from '../../../components/layout/Footer'
import SEO from '../../../components/ui/SEO'
import PageTransition from '../../../components/ui/PageTransition'
import { getBlogPostBySlug, BLOG_POSTS } from '../../../data/blogPosts'
import { SITE_URL, OG_IMAGE_URL, buildCanonicalUrl } from '../../../constants/site'

/**
 * Lightweight, safe parser for blog markdown content.
 */
const renderMarkdownContent = (content) => {
  const lines = content.trim().split('\n')
  const elements = []
  let currentList = []
  let keyCounter = 0

  const flushList = () => {
    if (currentList.length > 0) {
      elements.push(
        <ul
          key={`list-${keyCounter++}`}
          style={{
            paddingLeft: '24px',
            marginBottom: '20px',
            color: '#334155',
            lineHeight: 1.75,
            fontSize: '1.025rem',
          }}
        >
          {currentList.map((item, idx) => (
            <li key={idx} style={{ marginBottom: '8px' }}>
              {renderInline(item)}
            </li>
          ))}
        </ul>
      )

      currentList = []
    }
  }

  const renderInline = (text) => {
    // Process links [text](url)
    const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g
    const parts = []
    let lastIndex = 0
    let match

    while ((match = linkRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push(renderBoldItalic(text.substring(lastIndex, match.index)))
      }

      const label = match[1]
      const url = match[2]
      const isInternal = url.startsWith('/')

      if (isInternal) {
        parts.push(
          <Link
            key={`link-${match.index}`}
            to={url}
            style={{
              color: '#d97706',
              fontWeight: 600,
              textDecoration: 'underline',
            }}
          >
            {label}
          </Link>
        )
      } else {
        parts.push(
          <a
            key={`link-${match.index}`}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              color: '#d97706',
              fontWeight: 600,
              textDecoration: 'underline',
            }}
          >
            {label}
          </a>
        )
      }

      lastIndex = linkRegex.lastIndex
    }

    if (lastIndex < text.length) {
      parts.push(renderBoldItalic(text.substring(lastIndex)))
    }

    return parts.length > 0 ? parts : text
  }

  const renderBoldItalic = (text) => {
    // Basic bold **text** and italic *text* handling
    const boldParts = text.split(/\*\*([^*]+)\*\*/g)

    return boldParts.map((part, i) => {
      if (i % 2 === 1) {
        return (
          <strong
            key={i}
            style={{ color: '#18181b', fontWeight: 700 }}
          >
            {part}
          </strong>
        )
      }

      // Check italics *text*
      const italicParts = part.split(/\*([^*]+)\*/g)

      return italicParts.map((sub, j) => {
        if (j % 2 === 1) {
          return (
            <em
              key={j}
              style={{ fontStyle: 'italic', color: '#1e293b' }}
            >
              {sub}
            </em>
          )
        }

        return sub
      })
    })
  }

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i]
    const line = rawLine.trim()

    if (!line) {
      flushList()
      continue
    }

    if (line === '---') {
      flushList()

      elements.push(
        <hr
          key={`hr-${keyCounter++}`}
          style={{
            border: 'none',
            borderTop: '1px solid rgba(245, 158, 11, 0.2)',
            margin: '36px 0',
          }}
        />
      )

      continue
    }

    if (line.startsWith('### ')) {
      flushList()

      elements.push(
        <h3
          key={`h3-${keyCounter++}`}
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: '1.35rem',
            fontWeight: 700,
            color: '#18181b',
            marginTop: '28px',
            marginBottom: '12px',
            lineHeight: 1.3,
          }}
        >
          {renderInline(line.replace('### ', ''))}
        </h3>
      )

      continue
    }

    if (line.startsWith('## ')) {
      flushList()

      elements.push(
        <h2
          key={`h2-${keyCounter++}`}
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: '1.75rem',
            fontWeight: 700,
            color: '#18181b',
            marginTop: '36px',
            marginBottom: '14px',
            lineHeight: 1.25,
            borderBottom: '1px solid rgba(0,0,0,0.06)',
            paddingBottom: '8px',
          }}
        >
          {renderInline(line.replace('## ', ''))}
        </h2>
      )

      continue
    }

    if (line.startsWith('- ') || line.startsWith('* ')) {
      currentList.push(line.substring(2))
      continue
    }

    if (/^\d+\.\s/.test(line)) {
      currentList.push(line.replace(/^\d+\.\s/, ''))
      continue
    }

    flushList()

    elements.push(
      <p
        key={`p-${keyCounter++}`}
        style={{
          color: '#334155',
          fontSize: '1.05rem',
          lineHeight: 1.8,
          marginBottom: '20px',
        }}
      >
        {renderInline(line)}
      </p>
    )
  }

  flushList()

  return elements
}

const BlogPost = () => {
  const { slug } = useParams()
  const post = useMemo(() => getBlogPostBySlug(slug), [slug])

  if (!post) {
    return <Navigate to="/blog" replace />
  }

  const relatedPosts = BLOG_POSTS
    .filter((p) => p.slug !== post.slug)
    .slice(0, 2)

  const canonicalUrl = buildCanonicalUrl(`/blog/${post.slug}`)

  // Normalize keywords to an array.
  const keywords = Array.isArray(post.keywords)
    ? post.keywords
    : []

  /**
   * BlogPosting + BreadcrumbList structured data.
   *
   * Organization is referenced through its existing @id
   * defined in the site's static Organization schema.
   */
  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        '@id': `${canonicalUrl}#article`,
        headline: post.title,
        description: post.description,
        image: OG_IMAGE_URL,
        datePublished: post.date,
        dateModified: post.date,
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': canonicalUrl,
        },
        author: {
          '@id': `${SITE_URL}/#organization`,
        },
        publisher: {
          '@id': `${SITE_URL}/#organization`,
        },
        keywords,
        inLanguage: 'en-IN',
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: buildCanonicalUrl('/'),
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Blog',
            item: buildCanonicalUrl('/blog'),
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: post.title,
            item: canonicalUrl,
          },
        ],
      },
    ],
  }

  return (
    <PageTransition>
      <SEO
        title={post.title}
        description={post.description}
        keywords={keywords}
        path={`/blog/${post.slug}`}
        ogType="article"
        jsonLd={articleJsonLd}
      />

      <Navbar />

      <main
        style={{
          minHeight: '100vh',
          paddingTop: '110px',
          paddingBottom: '80px',
          background: 'var(--color-bg, #fdfbf7)',
        }}
      >
        <div
          className="container"
          style={{
            maxWidth: '820px',
            margin: '0 auto',
            padding: '0 24px',
          }}
        >
          {/* Breadcrumbs */}
          <nav
            aria-label="Breadcrumb"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '0.85rem',
              color: '#64748b',
              marginBottom: '24px',
            }}
          >
            <Link
              to="/"
              style={{ color: '#64748b', textDecoration: 'none' }}
            >
              Home
            </Link>

            <span>/</span>

            <Link
              to="/blog"
              style={{ color: '#64748b', textDecoration: 'none' }}
            >
              Blog
            </Link>

            <span>/</span>

            <span style={{ color: '#d97706', fontWeight: 600 }}>
              Article
            </span>
          </nav>

          {/* Article Header */}
          <header style={{ marginBottom: '36px' }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '12px',
                marginBottom: '16px',
                fontSize: '0.85rem',
                color: '#64748b',
              }}
            >
              <span
                style={{
                  background: 'rgba(245, 158, 11, 0.12)',
                  color: '#b45309',
                  fontWeight: 700,
                  padding: '4px 10px',
                  borderRadius: '999px',
                }}
              >
                MatchWise AI Career Guide
              </span>

              <span>Published {post.date}</span>

              <span>•</span>

              <span style={{ fontWeight: 600, color: '#d97706' }}>
                {post.readTime}
              </span>
            </div>

            <h1
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: 'clamp(2rem, 4.5vw, 2.9rem)',
                fontWeight: 700,
                color: '#18181b',
                lineHeight: 1.2,
                marginBottom: '20px',
              }}
            >
              {post.title}
            </h1>

            <p
              style={{
                fontSize: '1.15rem',
                color: '#475569',
                lineHeight: 1.65,
                borderLeft: '4px solid #f59e0b',
                paddingLeft: '16px',
                fontStyle: 'italic',
              }}
            >
              {post.excerpt}
            </p>
          </header>

          {/* Article Body */}
          <article
            style={{
              background: '#ffffff',
              borderRadius: '20px',
              padding: '36px 32px',
              border: '1px solid rgba(245, 158, 11, 0.2)',
              boxShadow: '0 4px 20px rgba(0, 0, 0, 0.03)',
              marginBottom: '48px',
            }}
          >
            {renderMarkdownContent(post.content)}
          </article>

          {/* Call to Action Box */}
          <div
            style={{
              background:
                'linear-gradient(135deg, rgba(254, 243, 199, 0.7) 0%, rgba(254, 215, 170, 0.45) 100%)',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              borderRadius: '20px',
              padding: '36px 28px',
              textAlign: 'center',
              marginBottom: '48px',
            }}
          >
            <h2
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: '1.6rem',
                fontWeight: 700,
                color: '#78350f',
                marginBottom: '10px',
              }}
            >
              Ready to Upgrade Your Resume and Ace Your Interviews?
            </h2>

            <p
              style={{
                color: '#92400e',
                fontSize: '0.95rem',
                maxWidth: '560px',
                margin: '0 auto 20px',
                lineHeight: 1.55,
              }}
            >
              Use MatchWise AI to check your ATS score, rewrite bullets with
              high-impact action verbs, and practice role-tailored mock
              interview questions for free.
            </p>

            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <Link to="/analyze" style={{ textDecoration: 'none' }}>
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.98 }}
                  style={{
                    background:
                      'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.95rem',
                    padding: '12px 26px',
                    borderRadius: '999px',
                    border: 'none',
                    cursor: 'pointer',
                    boxShadow: '0 4px 14px rgba(245, 158, 11, 0.3)',
                  }}
                >
                  Analyze Resume Now
                </motion.button>
              </Link>

              <Link to="/blog" style={{ textDecoration: 'none' }}>
                <motion.button
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.98 }}
                  style={{
                    background: '#ffffff',
                    color: '#78350f',
                    fontWeight: 600,
                    fontSize: '0.95rem',
                    padding: '12px 24px',
                    borderRadius: '999px',
                    border: '1px solid rgba(245, 158, 11, 0.35)',
                    cursor: 'pointer',
                  }}
                >
                  Browse More Guides
                </motion.button>
              </Link>
            </div>
          </div>

          {/* Related Articles */}
          {relatedPosts.length > 0 && (
            <div>
              <h2
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: '1.4rem',
                  fontWeight: 700,
                  color: '#18181b',
                  marginBottom: '20px',
                }}
              >
                Recommended Reading
              </h2>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '20px',
                }}
              >
                {relatedPosts.map((related) => (
                  <Link
                    key={related.slug}
                    to={`/blog/${related.slug}`}
                    style={{
                      textDecoration: 'none',
                      background: '#ffffff',
                      borderRadius: '14px',
                      border: '1px solid rgba(245, 158, 11, 0.2)',
                      padding: '20px',
                      display: 'block',
                      transition: 'border-color 0.2s',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.75rem',
                        color: '#d97706',
                        fontWeight: 600,
                      }}
                    >
                      {related.readTime}
                    </span>

                    <h3
                      style={{
                        fontFamily: 'var(--font-serif)',
                        fontSize: '1.1rem',
                        fontWeight: 700,
                        color: '#18181b',
                        margin: '6px 0 8px',
                        lineHeight: 1.3,
                      }}
                    >
                      {related.title}
                    </h3>

                    <span
                      style={{
                        fontSize: '0.85rem',
                        color: '#d97706',
                        fontWeight: 600,
                      }}
                    >
                      Read Article →
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </PageTransition>
  )
}

export default BlogPost