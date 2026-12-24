import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useAppStore } from '../../store/useAppStore'

const MotionDiv = motion.div
const EASE_SMOOTH_OUT = [0.22, 1, 0.36, 1]

export default function ToastContainer() {
  const { toasts, dismissToast } = useAppStore()

  return (
    <div className="q-toast-stack" aria-live="polite">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={() => dismissToast(toast.id)} />
        ))}
      </AnimatePresence>
    </div>
  )
}

export function ToastItem({ toast, onDismiss }) {
  const prefersReduced = useReducedMotion()
  const type = toast.type === 'warning' ? 'error' : (toast.type || 'info')

  const icon = type === 'success' ? (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ) : type === 'error' ? (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ) : (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <circle cx="12" cy="12" r="9"/><line x1="12" y1="11" x2="12" y2="16"/><circle cx="12" cy="8" r="0.5" fill="currentColor"/>
    </svg>
  )

  return (
    <MotionDiv
      layout={!prefersReduced}
      className={`q-toast is-${type}`}
      role="alert"
      style={{ animation: 'none' }}
      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97, filter: 'blur(2px)' }}
      animate={
        prefersReduced
          ? { opacity: 1, transition: { duration: 0 } }
          : {
              opacity: 1,
              y: 0,
              scale: 1,
              filter: 'blur(0px)',
              transition: { duration: 0.35, ease: EASE_SMOOTH_OUT },
            }
      }
      exit={
        prefersReduced
          ? { opacity: 0, transition: { duration: 0 } }
          : {
              opacity: 0,
              y: -4,
              scale: 0.99,
              filter: 'blur(2px)',
              transition: { duration: 0.25, ease: EASE_SMOOTH_OUT },
            }
      }
    >
      <span className="q-toast-dot">{icon}</span>
      <span className="q-toast-msg">{toast.message}</span>
      {toast.action && (
        <button type="button" className="q-toast-action t-btn-press" onClick={toast.action.fn}>
          {toast.action.label}
        </button>
      )}
      <button type="button" className="q-toast-close t-btn-press t-btn-press--icon" onClick={onDismiss} aria-label="Cerrar">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </button>
    </MotionDiv>
  )
}
