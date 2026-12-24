import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { useAppStore } from '../../store/useAppStore'
import haptic from '../../lib/haptics'

const MotionDiv = motion.div
const MotionSpan = motion.span
const MotionButton = motion.button

const RADIAL_ACTIONS = [
  { id: 'A6', label: 'Proyectar', x: -136, y: -48 },
  { id: 'D3', label: 'Pagar PILA', x: -92, y: -102 },
  { id: 'I2', label: 'Registrar pago', x: -16, y: -148 },
]

const TABS = [
  {
    id: 'D1',
    label: 'Inicio',
    icon: (active) => (
      <svg width="21" height="21" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={active ? '1.8' : '1.9'} strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5z" />
      </svg>
    ),
  },
  {
    id: 'I1',
    label: 'Ingresos',
    icon: () => (
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="2" x2="12" y2="22" />
        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </svg>
    ),
  },
  {
    id: 'A1',
    label: 'Mi Año',
    icon: () => (
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="6" y1="20" x2="6" y2="14" />
        <line x1="12" y1="20" x2="12" y2="8" />
        <line x1="18" y1="20" x2="18" y2="4" />
      </svg>
    ),
  },
  {
    id: 'C1',
    label: 'Cuenta',
    icon: (active) => (
      <svg width="21" height="21" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="8" r="4" />
        <path d="M4 20c0-3.8 3.6-6.5 8-6.5s8 2.7 8 6.5" />
      </svg>
    ),
  },
]

const HIDDEN_ON = ['O1','O1C','O2','O3','O4','O5','B1','B2','I2','I2R','C4C']

export default function BottomNav({ onFabPress, fabOpen }) {
  const { currentScreen, activeTab, switchTab, navigate, payments } = useAppStore()
  const [radialOpen, setRadialOpen] = useState(false)
  const [activeRadialIdx, setActiveRadialIdx] = useState(null)
  const [hiddenOnScreen, setHiddenOnScreen] = useState(null)
  const dockHidden = hiddenOnScreen === currentScreen

  const holdTimerRef = useRef(null)
  const radialOpenRef = useRef(false)
  const activeRadialRef = useRef(null)
  const suppressClickRef = useRef(false)
  const openedAtRef = useRef(0)
  const pillRefs = useRef([])
  const lastScrollTopRef = useRef(0)

  const today = new Date().toISOString().slice(0, 10)
  const newPaymentsToday = payments.filter((p) => p.type !== 'pila' && p.date === today).length

  useEffect(() => {
    let active = true
    queueMicrotask(() => {
      if (active) setHiddenOnScreen(null)
    })
    lastScrollTopRef.current = 0
    const scroller = document.querySelector('.q-body[data-active="true"]') || document.querySelector('.q-body')
    if (!scroller) {
      return () => {
        active = false
      }
    }

    const onScroll = () => {
      const st = scroller.scrollTop
      const delta = st - lastScrollTopRef.current
      lastScrollTopRef.current = st

      if (st < 40) {
        setHiddenOnScreen(null)
      } else if (st > 64 && delta > 8) {
        setHiddenOnScreen(currentScreen)
      } else if (delta < -8) {
        setHiddenOnScreen(null)
      }
    }

    scroller.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      active = false
      scroller.removeEventListener('scroll', onScroll)
    }
  }, [currentScreen])

  const closeRadial = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current)
      holdTimerRef.current = null
    }
    radialOpenRef.current = false
    activeRadialRef.current = null
    setRadialOpen(false)
    setActiveRadialIdx(null)
  }, [])

  useEffect(() => {
    if (!radialOpen) return undefined

    const handlePointerMove = (e) => {
      let bestIdx = null
      let bestDist = 96
      pillRefs.current.forEach((el, idx) => {
        if (!el) return
        const rect = el.getBoundingClientRect()
        const cx = rect.left + rect.width / 2
        const cy = rect.top + rect.height / 2
        const dist = Math.hypot(e.clientX - cx, e.clientY - cy)
        if (dist < bestDist) {
          bestDist = dist
          bestIdx = idx
        }
      })

      if (bestIdx !== activeRadialRef.current) {
        activeRadialRef.current = bestIdx
        setActiveRadialIdx(bestIdx)
        if (bestIdx !== null) haptic.selection()
      }
    }

    const handlePointerUp = (e) => {
      const chosenIdx = activeRadialRef.current
      if (chosenIdx !== null && RADIAL_ACTIONS[chosenIdx]) {
        closeRadial()
        haptic.tap()
        navigate(RADIAL_ACTIONS[chosenIdx].id)
        return
      }
      const clickedPill = pillRefs.current.some((el) => el && el.contains(e.target))
      if (!clickedPill && Date.now() - openedAtRef.current > 240) {
        closeRadial()
      }
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    window.addEventListener('pointercancel', handlePointerUp)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
      window.removeEventListener('pointercancel', handlePointerUp)
    }
  }, [radialOpen, closeRadial, navigate])

  useEffect(() => () => {
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current)
  }, [])

  const handleFabPointerDown = (e) => {
    if (e.button && e.button !== 0) return
    suppressClickRef.current = false
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current)
    holdTimerRef.current = setTimeout(() => {
      radialOpenRef.current = true
      suppressClickRef.current = true
      openedAtRef.current = Date.now()
      setRadialOpen(true)
      setHiddenOnScreen(null)
      haptic.heavy()
    }, 260)
  }

  const handleFabPointerUpOrCancel = () => {
    if (holdTimerRef.current && !radialOpenRef.current) {
      clearTimeout(holdTimerRef.current)
      holdTimerRef.current = null
    }
  }

  if (HIDDEN_ON.includes(currentScreen)) return null

  const isHidden = dockHidden && !radialOpen && !fabOpen

  return (
    <MotionDiv
      className="q-dock-wrap"
      role="navigation"
      aria-label="Navegación principal"
      initial={false}
      animate={{ y: isHidden ? 100 : 0, opacity: isHidden ? 0 : 1 }}
      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
      aria-hidden={isHidden}
    >
      <LayoutGroup id="quadra-dock">
        <div className="q-dock" style={isHidden ? { pointerEvents: 'none' } : undefined}>
          {TABS.map((tab, i) => {
            const isActive = activeTab === i
            return (
              <button
                key={tab.id}
                type="button"
                className={`q-dock-btn ${isActive ? 'is-active' : ''}`}
                onClick={() => {
                  haptic.selection()
                  switchTab(i)
                }}
                aria-label={tab.label}
                aria-current={isActive ? 'page' : undefined}
              >
                {isActive && (
                  <MotionSpan
                    layoutId="quadra-dock-pill"
                    className="q-dock-pill-bg"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    aria-hidden="true"
                  />
                )}
                <span className="q-dock-icon">
                  {tab.icon(isActive)}
                  {i === 1 && newPaymentsToday > 0 && (
                    <span className="q-dock-badge">{newPaymentsToday}</span>
                  )}
                </span>
                <span className="q-dock-label">{tab.label}</span>
              </button>
            )
          })}
        </div>
      </LayoutGroup>

      <div style={{ position: 'relative', flexShrink: 0, pointerEvents: isHidden ? 'none' : 'auto' }}>
        <AnimatePresence>
          {radialOpen && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                bottom: 0,
                width: 60,
                height: 60,
                pointerEvents: 'none',
                zIndex: 60,
              }}
              aria-label="Acciones rápidas radiales"
            >
              {RADIAL_ACTIONS.map((action, idx) => {
                const isHovered = activeRadialIdx === idx
                return (
                  <MotionButton
                    key={action.id}
                    type="button"
                    ref={(el) => { pillRefs.current[idx] = el }}
                    initial={{ opacity: 0, x: 0, y: 0, scale: 0.6 }}
                    animate={{
                      opacity: 1,
                      x: action.x,
                      y: action.y,
                      scale: isHovered ? 1.08 : 1,
                    }}
                    exit={{ opacity: 0, x: 0, y: 0, scale: 0.6 }}
                    transition={{ type: 'spring', stiffness: 480, damping: 30, delay: idx * 0.025 }}
                    onClick={() => {
                      closeRadial()
                      haptic.tap()
                      navigate(action.id)
                    }}
                    style={{
                      position: 'absolute',
                      right: 0,
                      bottom: 8,
                      whiteSpace: 'nowrap',
                      padding: '8px 13px',
                      borderRadius: 9999,
                      fontSize: 12.5,
                      fontWeight: 700,
                      background: isHovered ? '#B8F200' : '#0B0F14',
                      color: isHovered ? '#0B0F14' : '#FFFFFF',
                      border: isHovered ? '1px solid rgba(184,242,0,0.9)' : '1px solid rgba(255,255,255,0.16)',
                      boxShadow: isHovered
                        ? '0 10px 26px rgba(184, 242, 0, 0.42)'
                        : '0 8px 22px rgba(11, 15, 20, 0.28)',
                      pointerEvents: 'auto',
                      cursor: 'pointer',
                      userSelect: 'none',
                    }}
                  >
                    {action.label}
                  </MotionButton>
                )
              })}
            </div>
          )}
        </AnimatePresence>

        <MotionButton
          type="button"
          whileTap={{ scale: 0.9 }}
          transition={{ type: 'spring', stiffness: 520, damping: 28 }}
          className={`q-dock-fab ${fabOpen || radialOpen ? 'is-open' : ''}`}
          onPointerDown={handleFabPointerDown}
          onPointerUp={handleFabPointerUpOrCancel}
          onPointerCancel={handleFabPointerUpOrCancel}
          onContextMenu={(e) => e.preventDefault()}
          onClick={() => {
            if (suppressClickRef.current) {
              suppressClickRef.current = false
              return
            }
            if (radialOpenRef.current) {
              closeRadial()
              return
            }
            haptic.tap()
            onFabPress?.()
          }}
          aria-label={fabOpen ? 'Cerrar menú' : 'Acciones rápidas'}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </MotionButton>
      </div>
    </MotionDiv>
  )
}
