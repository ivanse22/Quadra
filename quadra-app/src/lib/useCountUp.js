import { useEffect, useRef, useState } from 'react'

/**
 * Smoothly animates a numeric value over `durationMs`, respecting prefers-reduced-motion.
 */
export function useCountUp(target, durationMs = 320) {
  const safeTarget = Number.isFinite(target) ? target : 0
  const [display, setDisplay] = useState(safeTarget)
  const prevRef = useRef(safeTarget)

  useEffect(() => {
    const startVal = prevRef.current
    if (startVal === safeTarget) return

    const reducedMotion = typeof window !== 'undefined'
      && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (reducedMotion || durationMs <= 0) {
      prevRef.current = safeTarget
      const id = requestAnimationFrame(() => setDisplay(safeTarget))
      return () => cancelAnimationFrame(id)
    }

    let rafId = null
    const startTime = performance.now()

    const tick = (now) => {
      const elapsed = now - startTime
      const t = Math.min(1, elapsed / durationMs)
      const eased = 1 - Math.pow(1 - t, 3)
      const next = Math.round(startVal + (safeTarget - startVal) * eased)
      setDisplay(next)
      if (t < 1) {
        rafId = requestAnimationFrame(tick)
      } else {
        prevRef.current = safeTarget
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      prevRef.current = safeTarget
    }
  }, [safeTarget, durationMs])

  return display
}
