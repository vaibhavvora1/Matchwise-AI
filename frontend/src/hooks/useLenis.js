import { useEffect, useRef } from 'react'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

let lenisInstance = null

export const getLenis = () => lenisInstance

const useLenis = () => {
  const rafId = useRef(null)

  useEffect(() => {
    if (typeof window === 'undefined') return undefined

    const mediaQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (mediaQuery?.matches) {
      return undefined
    }

    lenisInstance = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 2,
    })

    lenisInstance.on('scroll', ScrollTrigger.update)

    const raf = (time) => {
      if (!lenisInstance) return
      lenisInstance.raf(time)
      rafId.current = requestAnimationFrame(raf)
    }

    rafId.current = requestAnimationFrame(raf)

    const handleMotionChange = (event) => {
      if (event.matches && lenisInstance) {
        cancelAnimationFrame(rafId.current)
        lenisInstance.destroy()
        lenisInstance = null
      }
    }

    mediaQuery?.addEventListener?.('change', handleMotionChange)

    return () => {
      mediaQuery?.removeEventListener?.('change', handleMotionChange)
      cancelAnimationFrame(rafId.current)
      lenisInstance?.destroy()
      lenisInstance = null
    }
  }, [])
}

export default useLenis
