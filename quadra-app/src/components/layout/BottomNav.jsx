import { motion } from 'motion/react'
const MotionSpan = motion.span
const MotionButton = motion.button
import { useAppStore } from '../../store/useAppStore'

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
  const { currentScreen, activeTab, switchTab, payments } = useAppStore()

  const today = new Date().toISOString().slice(0, 10)
  const newPaymentsToday = payments.filter((p) => p.type !== 'pila' && p.date === today).length

  if (HIDDEN_ON.includes(currentScreen)) return null

  return (
    <div className="q-dock-wrap" role="navigation" aria-label="Navegación principal">
      <div className="q-dock">
        {TABS.map((tab, i) => {
          const isActive = activeTab === i
          return (
            <button
              key={tab.id}
              type="button"
              className={`q-dock-btn ${isActive ? 'is-active' : ''}`}
              onClick={() => {
                if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(8)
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

      <MotionButton
        type="button"
        whileTap={{ scale: 0.9 }}
        transition={{ type: 'spring', stiffness: 520, damping: 28 }}
        className={`q-dock-fab ${fabOpen ? 'is-open' : ''}`}
        onClick={() => {
          if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(10)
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
  )
}
