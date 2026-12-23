import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
const MotionDiv = motion.div
import './styles/index.css'
import { useAppStore } from './store/useAppStore'
import { supabase } from './lib/supabase'
import { computeNotifications } from './lib/notifications'
import haptic from './lib/haptics'

const MONTH_LABELS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

// ── FAB quick-action definitions ─────────────────────────────────────────────
const QUICK_ACTIONS = [
  {
    id: 'nuevo-pago',
    label: 'Nuevo pago',
    desc: 'Registrar un ingreso',
    color: '#0B0F14',
    bg: '#B8F200',
    border: 'transparent',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">
        <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
      </svg>
    ),
    action: (navigate) => navigate('I2'),
  },
  {
    id: 'pagar-pila',
    label: 'Pagar PILA',
    desc: 'Registrar aporte de salud y pensión',
    color: '#D97706',
    bg: 'rgba(217, 119, 6, 0.12)',
    border: 'transparent',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        <path d="m9 12 2 2 4-4"/>
      </svg>
    ),
    action: (navigate) => navigate('D3'),
  },
]

// Layout
import Header from './components/layout/Header'
import BottomNav from './components/layout/BottomNav'
import ToastContainer from './components/ui/Toast'
import NotificationDrawer from './components/ui/NotificationDrawer'

// Onboarding
import O1Welcome from './components/screens/onboarding/O1Welcome'
import O1CreaCuenta from './components/screens/onboarding/O1CreaCuenta'
import O2Regimen from './components/screens/onboarding/O2Regimen'
import O3Retencion from './components/screens/onboarding/O3Retencion'
import O4PILA from './components/screens/onboarding/O4PILA'
import O5Resultado from './components/screens/onboarding/O5Resultado'
import B1Login from './components/screens/onboarding/B1Login'
import B2RecuperarPassword from './components/screens/onboarding/B2RecuperarPassword'

// Tab 1 — Mi Dinero
import D1Home from './components/screens/tab1/D1Home'
import D2Entender from './components/screens/tab1/D2Entender'
import D3PagarPILA from './components/screens/tab1/D3PagarPILA'
import D4Reserva from './components/screens/tab1/D4Reserva'

// Tab 2 — Mis Ingresos
import I1Pagos from './components/screens/tab2/I1Pagos'
import I2Registro from './components/screens/tab2/I2Registro'
import I2Resultado from './components/screens/tab2/I2Resultado'
import I3Detalle from './components/screens/tab2/I3Detalle'
import I4TotalGanado from './components/screens/tab2/I4TotalGanado'
import I5HistorialPILA from './components/screens/tab2/I5HistorialPILA'

// Tab 3 — Mi Año
import A1Anual from './components/screens/tab3/A1Anual'
import A2Mensual from './components/screens/tab3/A2Mensual'
import A3TotalAnio from './components/screens/tab3/A3TotalAnio'
import A4ReservaSaldo from './components/screens/tab3/A4ReservaSaldo'
import A5ReservaProyeccion from './components/screens/tab3/A5ReservaProyeccion'
import A6Proyectar from './components/screens/tab3/A6Proyectar'
import A7Exportar from './components/screens/tab3/A7Exportar'
import A8Calendario from './components/screens/tab3/A8Calendario'

// Tab 4 — Mi Cuenta
import C1DatosPersonales from './components/screens/tab4/C1DatosPersonales'
import C2Alertas from './components/screens/tab4/C2Alertas'
import C3CuentasConectadas from './components/screens/tab4/C3CuentasConectadas'
import C4AgregarCuenta from './components/screens/tab4/C4AgregarCuenta'
import C4Conectando from './components/screens/tab4/C4Conectando'

// Status bar padding (safe-area spacing only)
function StatusBar() {
  return (
    <div className="q-status" style={{ background: 'transparent' }}>
    </div>
  )
}

// Show/hide header logic
const NO_HEADER = ['O1', 'I2R', 'C4C']
const AUTH_SCREENS = ['O1', 'O1C', 'O2', 'O3', 'O4', 'O5', 'B1', 'B2']
const showHeader = (screen) => !NO_HEADER.includes(screen)

const SCREENS = {
  O1: O1Welcome, O1C: O1CreaCuenta, O2: O2Regimen, O3: O3Retencion, O4: O4PILA, O5: O5Resultado,
  B1: B1Login, B2: B2RecuperarPassword,
  D1: D1Home, D2: D2Entender, D3: D3PagarPILA, D4: D4Reserva,
  I1: I1Pagos, I2: I2Registro, I2R: I2Resultado, I3: I3Detalle, I4: I4TotalGanado, I5: I5HistorialPILA,
  A1: A1Anual, A2: A2Mensual, A3: A3TotalAnio, A4: A4ReservaSaldo, A5: A5ReservaProyeccion, A6: A6Proyectar, A7: A7Exportar, A8: A8Calendario,
  C1: C1DatosPersonales, C2: C2Alertas, C3: C3CuentasConectadas, C4: C4AgregarCuenta, C4C: C4Conectando,
}

const MAZE_TASK_ALIASES = {
  ingreso: 'ingreso',
  'registro-pago': 'ingreso',
  pila: 'pila',
  'pagar-pila': 'pila',
  renta: 'renta',
  'reserva-renta': 'renta',
  home: 'home',
}

const getMazeTaskFromUrl = () => {
  if (typeof window === 'undefined') return null
  try {
    const params = new URLSearchParams(window.location.search)
    const taskParam = params.get('mazeTask') || params.get('maze')
    const pathMatch = window.location.pathname.match(/^\/maze\/([^/]+)/)
    const pathTask = pathMatch ? pathMatch[1] : null
    const homePath = window.location.pathname === '/home' ? 'home' : null
    const rawTask = taskParam || pathTask || homePath
    return MAZE_TASK_ALIASES[rawTask] || null
  } catch {
    return null
  }
}

const buildMazeScreenUrl = (task, screen) => `/maze/${task}/${screen}`

export default function App() {
  const { currentScreen, theme, wireframeMode, session, setSession, navigate, navigateRoot, goBack, switchTab, payments, loadUserData, clearUserData, selectedAnnualMonth, kpis, profile, alerts, syncNotifications, notifDrawerOpen, applyMazeScenario, mazePilaPaid } = useAppStore()
  const [direction, setDirection] = useState(0)
  const [fabOriginI2, setFabOriginI2] = useState(false)
  const edgeSwipeRef = useRef({ active: false, startX: 0, startY: 0 })

  useEffect(() => {
    return useAppStore.subscribe((state, prevState) => {
      if (state.currentScreen === prevState.currentScreen) return
      const nextLen = state.screenHistory.length
      const prevLen = prevState.screenHistory.length
      setDirection(nextLen > prevLen ? 1 : nextLen < prevLen ? -1 : 0)
      if (state.currentScreen !== 'I2') {
        setFabOriginI2(false)
      }
    })
  }, [])
  const mazeTaskRef = useRef(getMazeTaskFromUrl())
  const [showQuickMenu, setShowQuickMenu] = useState(false)
  const [sheetClosing, setSheetClosing] = useState(false)
  /** Evita tratar `session: null` inicial como cierre de sesión antes de getSession() */
  const [authReady, setAuthReady] = useState(false)
  const bodyRef = useRef(null)
  const sheetRef = useRef(null)
  const overlayRef = useRef(null)
  const sheetCloseTimerRef = useRef(null)
  const sheetDragRef = useRef({ startY: null, startTime: null })

  const closeQuickMenu = useCallback((cb) => {
    if (!showQuickMenu || sheetClosing) {
      if (cb) cb()
      return
    }
    setSheetClosing(true)
    if (sheetCloseTimerRef.current) clearTimeout(sheetCloseTimerRef.current)
    sheetCloseTimerRef.current = setTimeout(() => {
      setShowQuickMenu(false)
      setSheetClosing(false)
      if (cb) cb()
    }, 200)
  }, [showQuickMenu, sheetClosing])

  const toggleQuickMenu = () => {
    if (showQuickMenu) closeQuickMenu()
    else {
      setSheetClosing(false)
      setShowQuickMenu(true)
    }
  }

  useEffect(() => {
    if (!showQuickMenu) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeQuickMenu()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showQuickMenu, closeQuickMenu])

  useEffect(() => () => {
    if (sheetCloseTimerRef.current) clearTimeout(sheetCloseTimerRef.current)
  }, [])

  useEffect(() => {
    const mazeTask = mazeTaskRef.current
    if (!mazeTask) return
    try {
      localStorage.setItem('pwa-install-dismissed', '1')
    } catch {
      // Storage can be unavailable in private/in-app mobile browsers.
    }
    applyMazeScenario(mazeTask)
    setSession({ mock: true, user: { id: `maze-${mazeTask}`, email: 'maze@quadra.local' } })
    setAuthReady(true)
  }, [applyMazeScenario, setSession])

  // In Maze mode, expose each internal React screen as a URL so Maze can build
  // expected paths step by step even though Quadra is a single-page app.
  useEffect(() => {
    const mazeTask = mazeTaskRef.current
    if (!mazeTask || mazeTask === 'home') return
    const nextUrl = buildMazeScreenUrl(mazeTask, currentScreen)
    if (window.location.pathname !== nextUrl) {
      window.history.replaceState(null, '', nextUrl)
    }
  }, [currentScreen])

  // Maze success redirect: when the user reaches the completion screen for their task,
  // navigate to the static success page so Maze can detect it as the Success URL.
  useEffect(() => {
    const mazeTask = mazeTaskRef.current
    if (!mazeTask) return
    const successMap = {
      ingreso: () => currentScreen === 'I2R',
      pila:    () => mazePilaPaid === true,
      renta:   () => currentScreen === 'D4',
    }
    const isSuccess = successMap[mazeTask]?.()
    if (isSuccess) {
      window.location.replace(`/maze-ok-${mazeTask}.html`)
    }
  }, [currentScreen, mazePilaPaid])

  const onSheetPointerDown = (e) => {
    sheetDragRef.current = { startY: e.clientY, startTime: Date.now() }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onSheetPointerMove = (e) => {
    const { startY } = sheetDragRef.current
    if (startY === null || !sheetRef.current) return
    const rawDy = e.clientY - startY
    const dy = rawDy >= 0 ? rawDy : -Math.pow(Math.abs(rawDy), 0.72) * 1.4
    sheetRef.current.style.transition = 'none'
    sheetRef.current.style.transform = `translateY(${dy}px)`
    if (overlayRef.current) {
      const fade = Math.max(0.15, 1 - Math.max(0, rawDy) / 220)
      overlayRef.current.style.transition = 'none'
      overlayRef.current.style.opacity = String(fade)
    }
  }
  const onSheetPointerUp = (e) => {
    const { startY, startTime } = sheetDragRef.current
    if (startY === null || !sheetRef.current) return
    sheetDragRef.current = { startY: null, startTime: null }
    const dy = Math.max(0, e.clientY - startY)
    const dt = Date.now() - startTime
    const velocity = dt > 0 ? dy / dt : 0
    if (dy > 64 || velocity > 0.45) {
      if (overlayRef.current) {
        overlayRef.current.style.transition = ''
        overlayRef.current.style.opacity = ''
      }
      sheetRef.current.style.transition = ''
      sheetRef.current.style.transform = ''
      closeQuickMenu()
    } else {
      sheetRef.current.style.transition = 'transform 340ms cubic-bezier(0.34, 1.4, 0.64, 1)'
      sheetRef.current.style.transform = 'translateY(0)'
      if (overlayRef.current) {
        overlayRef.current.style.transition = 'opacity 220ms ease'
        overlayRef.current.style.opacity = '1'
      }
    }
  }

  // M3.3 — Sync in-app notifications whenever payments or kpis change
  useEffect(() => {
    const newNotifs = computeNotifications(payments, kpis, profile, alerts)
    syncNotifications(newNotifs)
  }, [payments, kpis]) // eslint-disable-line react-hooks/exhaustive-deps

  // Reset scroll position and close quick menu on every screen change
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0
    const frameId = requestAnimationFrame(() => {
      if (currentScreen !== 'D1') setShowQuickMenu(false)
      bodyRef.current?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frameId)
  }, [currentScreen])

  useEffect(() => {
    const titles = {
      D1: 'Quadra',
      I1: 'Mis Ingresos',
      I2: 'Nuevo pago',
      I2R: 'Resultado del pago',
      I3: 'Detalle del pago',
      I4: 'Indicadores',
      I5: 'Historial PILA',
      A1: 'Mi Año',
      A2: `${MONTH_LABELS[selectedAnnualMonth ?? new Date().getMonth()]} ${new Date().getFullYear()}`,
      A3: 'Resumen anual',
      A4: 'Reserva declaración',
      A5: 'Proyección reserva',
      A6: 'Proyectar ingresos',
      A7: 'Exportar resumen',
      A8: 'Calendario',
      C1: 'Mis datos',
      C2: 'Alertas',
      C3: 'Cuentas',
      C4: 'Agregar cuenta',
      C4C: 'Conectando cuenta',
    }
    document.title = titles[currentScreen] ? `${titles[currentScreen]} · Quadra` : 'Quadra'
  }, [currentScreen, selectedAnnualMonth])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  useEffect(() => {
    if (wireframeMode) {
      document.documentElement.setAttribute('data-wireframe', 'true')
    } else {
      document.documentElement.removeAttribute('data-wireframe')
    }
  }, [wireframeMode])

  // Cargar / limpiar datos según sesión (solo tras el primer getSession, para no vaciar el store antes)
  useEffect(() => {
    if (mazeTaskRef.current) return
    if (!authReady) return
    if (session && !session.mock && session.user?.id) {
      loadUserData(session.user.id)
    } else if (!session) {
      clearUserData()
    }
  }, [authReady, session, loadUserData, clearUserData])

  useEffect(() => {
    if (mazeTaskRef.current) return
    if (!authReady || session) return
    if (!AUTH_SCREENS.includes(currentScreen)) {
      navigateRoot('B1')
    }
  }, [authReady, session, currentScreen, navigateRoot])

  useEffect(() => {
    if (mazeTaskRef.current) return
    // Demo / screenshot mode: if a mock session was rehydrated from localStorage,
    // skip Supabase auth entirely so the app stays on the injected screen.
    if (session?.mock) {
      queueMicrotask(() => setAuthReady(true))
      return
    }

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        setSession(session)
      })
      .finally(() => {
        setAuthReady(true)
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [setSession]) // eslint-disable-line react-hooks/exhaustive-deps

  const Screen = SCREENS[currentScreen] || D1Home

  // Center-nav CTA — visible on all screens where the bottom nav is shown
  const NAV_HIDDEN_ON = ['O1','O1C','O2','O3','O4','O5','B1','B2','I2','I2R','C4C']
  const showFab = !NAV_HIDDEN_ON.includes(currentScreen)

  const ROOT_AND_ENTRY_SCREENS = ['D1', 'I1', 'A1', 'C1', 'O1', 'B1', 'B2']
  const canEdgeSwipeBack = !ROOT_AND_ENTRY_SCREENS.includes(currentScreen)

  const handleBodyTouchStart = (e) => {
    if (!canEdgeSwipeBack) {
      edgeSwipeRef.current.active = false
      return
    }
    const touch = e.touches?.[0]
    if (!touch) return
    const rect = e.currentTarget.getBoundingClientRect()
    const localX = touch.clientX - rect.left
    if (localX >= 0 && localX <= 28) {
      edgeSwipeRef.current = { active: true, startX: touch.clientX, startY: touch.clientY }
    } else {
      edgeSwipeRef.current.active = false
    }
  }

  const handleBodyTouchEnd = (e) => {
    if (!edgeSwipeRef.current.active) return
    const { startX, startY } = edgeSwipeRef.current
    edgeSwipeRef.current.active = false
    const touch = e.changedTouches?.[0]
    if (!touch) return
    const deltaX = touch.clientX - startX
    const deltaY = touch.clientY - startY
    if (deltaX > 72 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
      haptic.tap()
      goBack()
    }
  }

  const handleBodyTouchCancel = () => {
    edgeSwipeRef.current.active = false
  }

  const screenCustom = {
    dir: direction,
    isFabI2: currentScreen === 'I2' && fabOriginI2,
  }

  const screenTransition = { duration: 0.14, ease: [0.22, 1, 0.36, 1] }
  const screenVariants = {
    initial: ({ dir, isFabI2 }) => {
      if (isFabI2) return { opacity: 0, scale: 0.92, y: 24, x: 0, transformOrigin: '85% 95%' }
      if (dir > 0) return { opacity: 0, x: 18, y: 0, scale: 1 }
      if (dir < 0) return { opacity: 0, x: -18, y: 0, scale: 1 }
      return { opacity: 0, x: 0, y: 0, scale: 0.985 }
    },
    animate: {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
      transition: screenTransition,
    },
    exit: ({ dir, isFabI2 }) => {
      if (isFabI2) return { opacity: 0, scale: 0.94, y: 16, x: 0, transition: screenTransition }
      if (dir > 0) return { opacity: 0, x: -12, y: 0, scale: 1, transition: screenTransition }
      if (dir < 0) return { opacity: 0, x: 12, y: 0, scale: 1, transition: screenTransition }
      return { opacity: 0, x: 0, y: 0, scale: 0.985, transition: screenTransition }
    },
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className={`q-phone ${(showQuickMenu && !sheetClosing) || notifDrawerOpen ? 'is-menu-open' : ''}`} data-theme={theme}>
        {currentScreen !== 'O1' && <StatusBar />}
        {showHeader(currentScreen) && <Header />}
        <div
          className="q-body"
          ref={bodyRef}
          tabIndex={-1}
          style={currentScreen === 'O1' ? { paddingTop: 0 } : {}}
          onTouchStart={handleBodyTouchStart}
          onTouchEnd={handleBodyTouchEnd}
          onTouchCancel={handleBodyTouchCancel}
        >
          <AnimatePresence mode="popLayout" initial={false} custom={screenCustom}>
            <MotionDiv
              key={currentScreen}
              custom={screenCustom}
              variants={screenVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              style={{ minHeight: '100%' }}
            >
              <Screen />
            </MotionDiv>
          </AnimatePresence>
        </div>
        <BottomNav onFabPress={toggleQuickMenu} fabOpen={showQuickMenu && !sheetClosing} />

      {/* ── Quick-action sheet ── */}
      {showFab && showQuickMenu && (
        <>
          <div
            ref={overlayRef}
            className={`fab-sheet-overlay ${sheetClosing ? 'is-closing' : ''}`}
            onClick={() => closeQuickMenu()}
            aria-hidden="true"
          />
          <div
            ref={sheetRef}
            className={`fab-sheet ${sheetClosing ? 'is-closing' : ''}`}
            role="dialog"
            aria-label="Acciones rápidas"
          >
            <div
              className="fab-sheet-drag-zone"
              onPointerDown={onSheetPointerDown}
              onPointerMove={onSheetPointerMove}
              onPointerUp={onSheetPointerUp}
            >
              <div className="fab-sheet-handle" />
              <p className="fab-sheet-title">Acciones rápidas</p>
              <p className="fab-sheet-subtitle">Selecciona lo que quieres hacer</p>
            </div>
            <div className="fab-sheet-list">
              {QUICK_ACTIONS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  className="fab-sheet-option"
                  style={{
                    '--item-color': item.color,
                    '--item-bg': item.bg,
                    '--item-border': item.border,
                    animationDelay: `${idx * 35}ms`,
                  }}
                  onClick={() => {
                    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(8)
                    if (item.id === 'nuevo-pago') setFabOriginI2(true)
                    closeQuickMenu(() => item.action(navigate, switchTab))
                  }}
                >
                  <span className="fab-sheet-icon">{item.icon}</span>
                  <span className="fab-sheet-text">
                    <span className="fab-sheet-label">{item.label}</span>
                    <span className="fab-sheet-desc">{item.desc}</span>
                  </span>
                  <svg className="fab-sheet-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 18l6-6-6-6"/>
                  </svg>
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {notifDrawerOpen && <NotificationDrawer />}
      <ToastContainer />
      </div>
    </MotionConfig>
  )
}
