import { useCallback, useEffect, useState, useRef } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { useAppStore } from '../../store/useAppStore'
import haptic from '../../lib/haptics'

const MotionDiv = motion.div

const NOTIF_META = {
  pila: {
    bg: 'var(--fin-reserve-dim, rgba(217, 119, 6, 0.12))',
    fg: 'var(--fin-reserve)',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        <path d="m9 12 2 2 4-4"/>
      </svg>
    ),
  },
  renta: {
    bg: 'var(--surf-2, rgba(148, 163, 184, 0.14))',
    fg: 'var(--txt-2)',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3"/>
      </svg>
    ),
  },
  resumen: {
    bg: 'var(--surf-2, rgba(148, 163, 184, 0.14))',
    fg: 'var(--txt-2)',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>
      </svg>
    ),
  },
  venc: {
    bg: 'var(--fin-deduct-dim, rgba(239, 68, 68, 0.10))',
    fg: 'var(--fin-deduct)',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14 2 14 8 20 8"/><line x1="12" y1="12" x2="12" y2="16"/><line x1="12" y1="18" x2="12.01" y2="18"/>
      </svg>
    ),
  },
}

export default function NotificationDrawer() {
  const { notifications, markAllRead, navigate, setNotifDrawerOpen } = useAppStore()
  const [closing, setClosing] = useState(false)
  const [archivedIds, setArchivedIds] = useState([])
  const closeTimerRef = useRef(null)

  const visibleNotifications = notifications.filter((n) => !archivedIds.includes(n.id))
  const unreadCount = visibleNotifications.filter((n) => !n.read).length
  const isActionable = (n) => n.type === 'pila' || n.type === 'renta' || Boolean(n.urgent)
  const actionRequired = visibleNotifications.filter(isActionable)
  const informational = visibleNotifications.filter((n) => !isActionable(n))

  const closeWithAnim = useCallback((cb) => {
    if (closing) return
    setClosing(true)
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    closeTimerRef.current = setTimeout(() => {
      setNotifDrawerOpen(false)
      if (cb) cb()
    }, 200)
  }, [closing, setNotifDrawerOpen])

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeWithAnim()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [closeWithAnim])

  useEffect(() => () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
  }, [])

  const handleAction = (screen) => {
    haptic.tap()
    markAllRead()
    closeWithAnim(() => navigate(screen))
  }

  const handleMarkAll = () => {
    haptic.tap()
    markAllRead()
    closeWithAnim()
  }

  const handleDragEnd = (_event, info) => {
    if (info.offset.y > 90 || info.velocity.y > 420) {
      haptic.tap()
      closeWithAnim()
    }
  }

  return (
    <>
      <div
        className={`q-notif-overlay ${closing ? 'is-closing' : ''}`}
        onClick={() => closeWithAnim()}
        aria-hidden="true"
      />
      <MotionDiv
        className={`q-notif-panel ${closing ? 'is-closing' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Notificaciones"
        drag="y"
        dragConstraints={{ top: 0 }}
        dragElastic={{ top: 0.06, bottom: 0.55 }}
        dragSnapToOrigin
        onDragEnd={handleDragEnd}
      >
        <div className="q-notif-head">
          <div className="q-notif-title-wrap">
            <h2 className="q-notif-title">Notificaciones</h2>
            {unreadCount > 0 && (
              <span className="q-notif-count">{unreadCount}</span>
            )}
          </div>
          {visibleNotifications.length > 0 && (
            <button type="button" className="q-notif-read-btn" onClick={handleMarkAll}>
              Leer todo
            </button>
          )}
        </div>

        {visibleNotifications.length === 0 ? (
          <div className="q-notif-empty">
            <span className="q-notif-empty-icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </span>
            <p className="q-notif-empty-title">Sin notificaciones pendientes</p>
          </div>
        ) : (
          <div className="q-notif-list">
            {[
              { key: 'action', label: 'Requiere acción', items: actionRequired },
              { key: 'info', label: 'Informativas', items: informational },
            ]
              .filter((group) => group.items.length > 0)
              .map((group) => (
                <div key={group.key}>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                      color: 'var(--txt-2)',
                      padding: '10px 16px 4px',
                    }}
                  >
                    {group.label}
                  </div>
                  <AnimatePresence initial={false}>
                    {group.items.map((n, idx) => {
                      const meta = NOTIF_META[n.type] || NOTIF_META.resumen
                      return (
                        <MotionDiv
                          layout
                          key={n.id}
                          className="q-notif-item"
                          drag="x"
                          dragConstraints={{ left: -140, right: 0 }}
                          dragElastic={{ left: 0.25, right: 0.05 }}
                          dragSnapToOrigin
                          onDragEnd={(_e, info) => {
                            if (info.offset.x < -75 || info.velocity.x < -380) {
                              haptic.tap()
                              setArchivedIds((prev) => (prev.includes(n.id) ? prev : [...prev, n.id]))
                            }
                          }}
                          exit={{ opacity: 0, x: -160, height: 0, overflow: 'hidden' }}
                          transition={{ duration: 0.2 }}
                          style={{ animationDelay: `${idx * 35}ms`, touchAction: 'pan-y' }}
                        >
                          <span className="q-notif-icon" style={{ background: meta.bg, color: meta.fg }}>
                            {meta.icon}
                          </span>
                          <div className="q-notif-body">
                            <div className="q-notif-item-head">
                              <span className="q-notif-item-title">{n.title}</span>
                              {!n.read && <span className="q-notif-unread-dot" />}
                            </div>
                            <p className="q-notif-item-msg">{n.msg}</p>
                            <button
                              type="button"
                              className="q-notif-cta"
                              onClick={() => handleAction(n.action)}
                            >
                              {n.actionLabel}
                            </button>
                          </div>
                        </MotionDiv>
                      )
                    })}
                  </AnimatePresence>
                </div>
              ))}
          </div>
        )}

        <button
          type="button"
          className="q-notif-footer"
          onClick={() => {
            haptic.tap()
            closeWithAnim(() => navigate('C2'))
          }}
        >
          <span className="q-notif-footer-left">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3"/>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
            </svg>
            Configurar alertas
          </span>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 18l6-6-6-6"/>
          </svg>
        </button>
      </MotionDiv>
    </>
  )
}
