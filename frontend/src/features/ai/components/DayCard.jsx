import React, { useRef, useEffect } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const DAY_COLORS = [
  { bg: '#EEF2FF', accent: '#6366F1' },
  { bg: '#F0FDF4', accent: '#22C55E' },
  { bg: '#FFFBEB', accent: '#F59E0B' },
  { bg: '#FFF1F2', accent: '#F43F5E' },
  { bg: '#F0F9FF', accent: '#0EA5E9' },
  { bg: '#FAF5FF', accent: '#A855F7' },
  { bg: '#FFF7ED', accent: '#F97316' },
]

const DayCard = React.memo(({ day, focus, tasks, index }) => {
  const cardRef = useRef(null)
  const color = DAY_COLORS[(day - 1) % DAY_COLORS.length]

  useEffect(() => {
    const el = cardRef.current
    if (!el) return

    // Respect "reduce motion"; the card stays fully visible without animating
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const ctx = gsap.context(() => {
      // On phones slide up instead of sideways, so the page never gets a horizontal overflow flash
      const isMobile = window.matchMedia('(max-width: 639px)').matches
      gsap.from(el, {
        ...(isMobile ? { y: 24 } : { x: -50 }),
        opacity: 0,
        duration: 0.7,
        ease: 'power3.out',
        clearProps: 'transform',
        scrollTrigger: {
          trigger: el,
          start: 'top 88%',
          once: true,
        },
      })
    })

    return () => ctx.revert()
  }, [])

  return (
    <div
      ref={cardRef}
      className="flex items-start gap-3 sm:gap-6"
      style={{ opacity: 1 }}
    >
      {/* Day indicator + connecting line (line now spans the card height) */}
      <div className="flex shrink-0 flex-col items-center self-stretch">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[0.8rem] font-extrabold text-white sm:h-12 sm:w-12 sm:text-sm"
          style={{
            background: color.accent,
            boxShadow: `0 4px 14px ${color.accent}40`,
          }}
        >
          D{day}
        </div>
        {index < 6 && (
          <div
            className="mt-1 min-h-8 w-0.5 flex-1"
            style={{ background: 'var(--color-border)' }}
          />
        )}
      </div>

      {/* Card: min-w-0 lets it shrink inside the flex row so long text wraps instead of overflowing */}
      <div
        className="min-w-0 flex-1 rounded-xl p-4 sm:p-5"
        style={{
          background: color.bg,
          border: `1px solid ${color.accent}30`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: color.accent, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Day {day}
          </span>
          <div style={{ flex: 1, height: '1px', background: `${color.accent}30` }} />
        </div>
        <h4
          style={{
            fontWeight: 700,
            fontSize: '1rem',
            color: 'var(--color-text-primary)',
            marginBottom: '12px',
            overflowWrap: 'anywhere',
          }}
        >
          {focus}
        </h4>
        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', padding: 0, margin: 0 }}>
          {tasks.map((task, i) => (
            <li
              key={i}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
                fontSize: '0.875rem',
                color: 'var(--color-text-secondary)',
                overflowWrap: 'anywhere',
              }}
            >
              <div style={{
                width: '6px', height: '6px',
                borderRadius: '50%',
                background: color.accent,
                flexShrink: 0,
                marginTop: '7px',
              }} />
              {task}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
})

DayCard.displayName = 'DayCard'

export default DayCard