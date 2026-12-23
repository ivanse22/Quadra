import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useDragControls, useMotionValue, useTransform } from 'motion/react'
import haptic from '../../lib/haptics'

const MotionDiv = motion.div

/**
 * Reusable physics-driven draggable bottom sheet.
 * Supports drag-to-dismiss with rubber-band resistance and live backdrop dimming.
 */
export default function DraggableSheet({
  open,
  onClose,
  children,
  className = '',
  backdropClassName = '',
  ariaLabel = 'Panel deslizable',
  maxHeight = '86vh',
  zIndex = 60,
  showHandle = true,
}) {
  const y = useMotionValue(0)
  const backdropOpacity = useTransform(y, [0, 320], [1, 0], { clamp: true })
  const dragControls = useDragControls()

  useEffect(() => {
    if (open) {
      y.set(0)
    }
  }, [open, y])

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const handleDragEnd = (_event, info) => {
    if (info.offset.y > 90 || info.velocity.y > 420) {
      haptic.tap()
      onClose?.()
    }
  }

  const portalTarget = typeof document !== 'undefined' ? document.querySelector('.q-phone') : null

  const sheetTree = (
    <AnimatePresence>
      {open && (
        <MotionDiv
          className={backdropClassName}
          style={{
            position: portalTarget ? 'absolute' : 'fixed',
            inset: 0,
            zIndex,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
        >
          <MotionDiv
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(11, 15, 20, 0.44)',
              backdropFilter: 'blur(4px)',
              WebkitBackdropFilter: 'blur(4px)',
              opacity: backdropOpacity,
              pointerEvents: 'none',
            }}
          />
          <MotionDiv
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            className={className}
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: portalTarget ? '100%' : '430px',
              maxHeight,
              overflowY: 'auto',
              borderTopLeftRadius: '26px',
              borderTopRightRadius: '26px',
              background: 'var(--bg-surface, #FFFFFF)',
              color: 'var(--txt, #0B0F14)',
              boxShadow: '0 -12px 40px rgba(11, 15, 20, 0.22)',
              y,
              touchAction: 'pan-x',
            }}
            initial={{ y: 600 }}
            animate={{ y: 0 }}
            exit={{ y: 600 }}
            transition={{ type: 'spring', stiffness: 420, damping: 36, mass: 0.9 }}
            drag="y"
            dragControls={dragControls}
            dragConstraints={{ top: 0 }}
            dragElastic={{ top: 0.06, bottom: 0.55 }}
            onDragEnd={handleDragEnd}
            onClick={(e) => e.stopPropagation()}
          >
            {showHandle && (
              <div
                onPointerDown={(e) => dragControls.start(e)}
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  padding: '10px 0 6px',
                  cursor: 'grab',
                }}
              >
                <span
                  style={{
                    width: '38px',
                    height: '4px',
                    borderRadius: '9999px',
                    background: 'var(--border, rgba(15, 23, 42, 0.16))',
                  }}
                />
              </div>
            )}
            {children}
          </MotionDiv>
        </MotionDiv>
      )}
    </AnimatePresence>
  )

  return portalTarget ? createPortal(sheetTree, portalTarget) : sheetTree
}
