import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import haptic from '../../lib/haptics'

const MotionDiv = motion.div
const EASE_SMOOTH_OUT = [0.22, 1, 0.36, 1]

/**
 * Interactive underlined fiscal term ("Tap-to-Learn") that opens
 * a contextual popover explaining the term with user-specific numbers.
 */
export default function TapToLearn({ term, title, explanation, example, className = '' }) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const prefersReduced = useReducedMotion()

  useEffect(() => {
    if (!open) return undefined
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', handleOutside)
    window.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('pointerdown', handleOutside)
      window.removeEventListener('keydown', handleEsc)
    }
  }, [open])

  return (
    <span ref={wrapRef} className={`q-ttl-wrap ${className}`}>
      <button
        type="button"
        className="q-ttl-trigger t-btn-press"
        onClick={(e) => {
          e.stopPropagation()
          haptic.tap()
          setOpen((v) => !v)
        }}
        aria-expanded={open}
      >
        {term}
      </button>

      <AnimatePresence>
        {open && (
          <MotionDiv
            role="dialog"
            aria-label={title || term}
            className="q-ttl-popover"
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.97, filter: 'blur(2px)' }}
            animate={
              prefersReduced
                ? { opacity: 1, transition: { duration: 0 } }
                : {
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    filter: 'blur(0px)',
                    transition: { duration: 0.25, ease: EASE_SMOOTH_OUT },
                  }
            }
            exit={
              prefersReduced
                ? { opacity: 0, transition: { duration: 0 } }
                : {
                    opacity: 0,
                    y: 4,
                    scale: 0.99,
                    filter: 'blur(2px)',
                    transition: { duration: 0.15, ease: EASE_SMOOTH_OUT },
                  }
            }
            onClick={(e) => e.stopPropagation()}
          >
            <div className="q-ttl-head">
              <span className="q-ttl-badge">{title || term}</span>
              <button
                type="button"
                className="q-ttl-close t-btn-press t-btn-press--icon"
                onClick={() => setOpen(false)}
                aria-label="Cerrar explicación"
              >
                ×
              </button>
            </div>
            <p className="q-ttl-body">{explanation}</p>
            {example && <div className="q-ttl-example">{example}</div>}
          </MotionDiv>
        )}
      </AnimatePresence>
    </span>
  )
}
