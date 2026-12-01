import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import Navbar from '../../../components/layout/Navbar'
import Footer from '../../../components/layout/Footer'
import SEO from '../../../components/ui/SEO'
import PageTransition from '../../../components/ui/PageTransition'
import { BLOG_POSTS } from '../../../data/blogPosts'
import { MAIN_KEYWORDS, SECONDARY_KEYWORDS } from '../../../constants/seoKeywords'

const BlogList = () => {
  const [searchQuery, setSearchQuery] = useState('')

  const filteredPosts = BLOG_POSTS.filter((post) => {
    const query = searchQuery.toLowerCase()
    return (
      post.title.toLowerCase().includes(query) ||
      post.excerpt.toLowerCase().includes(query) ||
      post.keywords.some((k) => k.toLowerCase().includes(query))
    )
  })

  return (
    <PageTransition>
      <SEO
        title="Career Blog | AI Resume Builder & ATS Checker Tips"
        description="Explore actionable guides on creating ATS friendly resumes, passing ATS resume checkers, and acing job interviews with AI interview preparation."
        keywords={[...MAIN_KEYWORDS, ...SECONDARY_KEYWORDS]}
        path="/blog"
      />
      <Navbar />

      <main
        style={{
          minHeight: '100vh',
          paddingTop: '120px',
          paddingBottom: '80px',
          background: 'var(--color-bg, #fdfbf7)',
        }}
      >
        <div className="container" style={{ maxWidth: '1100px', margin: '0 auto', padding: '0 24px' }}>
          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: '48px' }}>
            <span
              style={{
                fontSize: '0.8125rem',
                fontWeight: 700,
                color: '#d97706',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                background: 'rgba(245, 158, 11, 0.12)',
                padding: '6px 14px',
                borderRadius: '999px',
                display: 'inline-block',
                marginBottom: '16px',
              }}
            >
              Career Advice & Guides
            </span>
            <h1
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: 'clamp(2.2rem, 5vw, 3.4rem)',
                fontWeight: 700,
                color: '#18181b',
                lineHeight: 1.15,
                marginBottom: '16px',
              }}
            >
              AI Resume Builder & Interview Preparation Blog
            </h1>
            <p
              style={{
                color: '#64748b',
                fontSize: '1.05rem',
                maxWidth: '680px',
                margin: '0 auto',
                lineHeight: 1.65,
              }}
            >
              Practical, tested strategies to craft an ATS friendly resume, pass automated resume checkers, and ace technical and behavioral interviews using AI tools.
            </p>
          </div>

          {/* Search Box */}
          <div style={{ maxWidth: '560px', margin: '0 auto 40px', position: 'relative' }}>
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#94a3b8"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)' }}
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search guides by keyword (e.g. ATS friendly, freshers, interview)..."
              aria-label="Search blog articles"
              style={{
                width: '100%',
                padding: '14px 16px 14px 48px',
                borderRadius: '14px',
                border: '1px solid rgba(245, 158, 11, 0.3)',
                background: '#ffffff',
                fontSize: '0.95rem',
                color: '#18181b',
                outline: 'none',
                boxShadow: '0 4px 16px rgba(0,0,0,0.03)',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Articles Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
              gap: '28px',
              marginBottom: '64px',
            }}
          >
            {filteredPosts.map((post) => (
              <motion.article
                key={post.slug}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                style={{
                  background: '#ffffff',
                  borderRadius: '18px',
                  border: '1px solid rgba(245, 158, 11, 0.2)',
                  padding: '28px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 6px 20px rgba(0,0,0,0.04)',
                  transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
                }}
              >
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '14px',
                      fontSize: '0.8rem',
                      color: '#64748b',
                    }}
                  >
                    <span>{post.date}</span>
                    <span>•</span>
                    <span style={{ fontWeight: 600, color: '#d97706' }}>{post.readTime}</span>
                  </div>

                  <h2
                    style={{
                      fontFamily: 'var(--font-serif)',
                      fontSize: '1.4rem',
                      fontWeight: 700,
                      color: '#18181b',
                      lineHeight: 1.3,
                      marginBottom: '12px',
                    }}
                  >
                    <Link
                      to={`/blog/${post.slug}`}
                      style={{ color: 'inherit', textDecoration: 'none' }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = '#d97706')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = '#18181b')}
                    >
                      {post.title}
                    </Link>
                  </h2>

                  <p
                    style={{
                      color: '#475569',
                      fontSize: '0.925rem',
                      lineHeight: 1.6,
                      marginBottom: '20px',
                    }}
                  >
                    {post.excerpt}
                  </p>
                </div>

                <div>
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '6px',
                      marginBottom: '20px',
                    }}
                  >
                    {post.keywords.slice(0, 2).map((kw) => (
                      <span
                        key={kw}
                        style={{
                          fontSize: '0.72rem',
                          padding: '4px 8px',
                          borderRadius: '6px',
                          background: 'rgba(245, 158, 11, 0.08)',
                          color: '#b45309',
                          fontWeight: 600,
                        }}
                      >
                        {kw}
                      </span>
                    ))}
                  </div>

                  <Link
                    to={`/blog/${post.slug}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      color: '#d97706',
                      fontWeight: 700,
                      fontSize: '0.9rem',
                      textDecoration: 'none',
                    }}
                  >
                    Read Full Guide
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M5 12h14M12 5l7 7-7 7"
                        stroke="#d97706"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </Link>
                </div>
              </motion.article>
            ))}
          </div>

          {/* CTA Banner */}
          <div
            style={{
              background: 'linear-gradient(135deg, rgba(254, 243, 199, 0.6) 0%, rgba(254, 215, 170, 0.4) 100%)',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              borderRadius: '24px',
              padding: '48px 32px',
              textAlign: 'center',
              boxShadow: '0 8px 30px rgba(245, 158, 11, 0.08)',
            }}
          >
            <h2
              style={{
                fontFamily: 'var(--font-serif)',
                fontSize: 'clamp(1.8rem, 3.5vw, 2.4rem)',
                fontWeight: 700,
                color: '#78350f',
                marginBottom: '14px',
              }}
            >
              Test Your Resume Against Modern ATS Systems
            </h2>
            <p
              style={{
                color: '#92400e',
                fontSize: '1rem',
                maxWidth: '600px',
                margin: '0 auto 28px',
                lineHeight: 1.6,
              }}
            >
              Upload your resume and get a free instant ATS score, missing keyword detection, and customized mock interview questions tailored directly to your target job.
            </p>
            <Link to="/analyze" style={{ textDecoration: 'none' }}>
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.98 }}
                style={{
                  background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '1rem',
                  padding: '14px 32px',
                  borderRadius: '999px',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 4px 16px rgba(245, 158, 11, 0.35)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                Launch Free Resume Analyzer
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M5 12h14M12 5l7 7-7 7"
                    stroke="#ffffff"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </motion.button>
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </PageTransition>
  )
}

export default BlogList
