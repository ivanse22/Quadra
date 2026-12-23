import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import haptic from '../../lib/haptics'

const MotionDiv = motion.div

/**
 * Interactive underlined fiscal term ("Tap-to-Learn") that opens
 * a contextual spring popover explaining the term with user-specific numbers.
 */
export default function TapToLearn({ term, title, explanation, example, className = '' }) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)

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
        className="q-ttl-trigger"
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
            initial={{ opacity: 0, y: 6, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 460, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="q-ttl-head">
              <span className="q-ttl-badge">{title || term}</span>
              <button
                type="button"
                className="q-ttl-close"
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
