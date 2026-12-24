import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, MotionConfig, motion, useIsPresent } from 'motion/react'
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
import DraggableSheet from './components/ui/DraggableSheet'

// Entry & primary tabs (eagerly loaded for instant zero-fallback tab switching)
import O1Welcome from './components/screens/onboarding/O1Welcome'
import B1Login from './components/screens/onboarding/B1Login'
import D1Home from './components/screens/tab1/D1Home'
import I1Pagos from './components/screens/tab2/I1Pagos'
import A1Anual from './components/screens/tab3/A1Anual'
import C1DatosPersonales from './components/screens/tab4/C1DatosPersonales'

// Onboarding & auth secondary screens (lazy-loaded)
const O1CreaCuenta = lazy(() => import('./components/screens/onboarding/O1CreaCuenta'))
const O2Regimen = lazy(() => import('./components/screens/onboarding/O2Regimen'))
const O3Retencion = lazy(() => import('./components/screens/onboarding/O3Retencion'))
const O4PILA = lazy(() => import('./components/screens/onboarding/O4PILA'))
const O5Resultado = lazy(() => import('./components/screens/onboarding/O5Resultado'))
const B2RecuperarPassword = lazy(() => import('./components/screens/onboarding/B2RecuperarPassword'))

// Tab 1 — Mi Dinero (secondary)
const D2Entender = lazy(() => import('./components/screens/tab1/D2Entender'))
const D3PagarPILA = lazy(() => import('./components/screens/tab1/D3PagarPILA'))
const D4Reserva = lazy(() => import('./components/screens/tab1/D4Reserva'))

// Tab 2 — Mis Ingresos (secondary)
const I2Registro = lazy(() => import('./components/screens/tab2/I2Registro'))
const I2Resultado = lazy(() => import('./components/screens/tab2/I2Resultado'))
const I3Detalle = lazy(() => import('./components/screens/tab2/I3Detalle'))
const I4TotalGanado = lazy(() => import('./components/screens/tab2/I4TotalGanado'))
const I5HistorialPILA = lazy(() => import('./components/screens/tab2/I5HistorialPILA'))

// Tab 3 — Mi Año (secondary)
const A2Mensual = lazy(() => import('./components/screens/tab3/A2Mensual'))
const A3TotalAnio = lazy(() => import('./components/screens/tab3/A3TotalAnio'))
const A4ReservaSaldo = lazy(() => import('./components/screens/tab3/A4ReservaSaldo'))
const A5ReservaProyeccion = lazy(() => import('./components/screens/tab3/A5ReservaProyeccion'))
const A6Proyectar = lazy(() => import('./components/screens/tab3/A6Proyectar'))
const A7Exportar = lazy(() => import('./components/screens/tab3/A7Exportar'))
const A8Calendario = lazy(() => import('./components/screens/tab3/A8Calendario'))

// Tab 4 — Mi Cuenta (secondary)
const C2Alertas = lazy(() => import('./components/screens/tab4/C2Alertas'))
const C3CuentasConectadas = lazy(() => import('./components/screens/tab4/C3CuentasConectadas'))
const C4AgregarCuenta = lazy(() => import('./components/screens/tab4/C4AgregarCuenta'))
const C4Conectando = lazy(() => import('./components/screens/tab4/C4Conectando'))

function ScreenFallback() {
  return (
    <div style={{ flex: 1, minHeight: '100%', padding: 24, display: 'flex', justifyContent: 'center', alignItems: 'center', background: 'var(--bg)' }}>
      <span className="q-status-spinner" aria-label="Cargando pantalla" />
    </div>
  )
}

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

function ScreenFrame({
  screen,
  screenCustom,
  screenVariants,
  bodyRef,
  onTouchStart,
  onTouchEnd,
  onTouchCancel,
}) {
  const isPresent = useIsPresent()
  const Screen = SCREENS[screen] || D1Home

  return (
    <MotionDiv
      custom={screenCustom}
      variants={screenVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--bg)',
      }}
    >
      {showHeader(screen) && <Header screen={screen} />}
      <div
        className="q-body"
        ref={isPresent ? bodyRef : null}
        data-active={isPresent ? 'true' : 'false'}
        tabIndex={-1}
        style={screen === 'O1' ? { paddingTop: 0 } : undefined}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchCancel}
      >
        <Suspense fallback={<ScreenFallback />}>
          <Screen />
        </Suspense>
      </div>
    </MotionDiv>
  )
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
  const { currentScreen, screenHistory, theme, wireframeMode, session, setSession, navigate, navigateRoot, goBack, switchTab, payments, loadUserData, clearUserData, selectedAnnualMonth, kpis, profile, alerts, syncNotifications, notifDrawerOpen, applyMazeScenario, mazePilaPaid } = useAppStore()
  const [navMeta, setNavMeta] = useState({
    screen: currentScreen,
    historyLen: screenHistory.length,
    direction: 0,
  })
  const [fabOriginI2, setFabOriginI2] = useState(false)
  const edgeSwipeRef = useRef({ active: false, startX: 0, startY: 0 })

  let direction = navMeta.direction
  if (navMeta.screen !== currentScreen) {
    const nextLen = screenHistory.length
    const prevLen = navMeta.historyLen
    direction = nextLen > prevLen ? 1 : nextLen < prevLen ? -1 : 0
    setNavMeta({
      screen: currentScreen,
      historyLen: nextLen,
      direction,
    })
  }
  if (fabOriginI2 && currentScreen !== 'I2') {
    setFabOriginI2(false)
  }
  const mazeTaskRef = useRef(getMazeTaskFromUrl())
  const [showQuickMenu, setShowQuickMenu] = useState(false)
  /** Evita tratar `session: null` inicial como cierre de sesión antes de getSession() */
  const [authReady, setAuthReady] = useState(false)
  const bodyRef = useRef(null)

  const closeQuickMenu = useCallback((cb) => {
    setShowQuickMenu(false)
    if (cb) cb()
  }, [])

  const toggleQuickMenu = () => {
    setShowQuickMenu((prev) => !prev)
  }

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

  // M3.3 — Sync in-app notifications whenever payments or kpis change
  useEffect(() => {
    const newNotifs = computeNotifications(payments, kpis, profile, alerts)
    syncNotifications(newNotifs)
  }, [payments, kpis]) // eslint-disable-line react-hooks/exhaustive-deps

  // Close quick menu and move focus to the active body on screen change
  useEffect(() => {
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

  const isHomeEdge = currentScreen === 'D1'

  const screenEaseOut = [0.22, 1, 0.36, 1]
  const screenEaseIn = [0.4, 0, 1, 1]
  const screenVariants = {
    initial: ({ dir, isFabI2 }) => {
      if (isFabI2) return { opacity: 0, scale: 0.94, y: 20, x: 0, zIndex: 2, transformOrigin: '85% 95%' }
      if (dir > 0) return { opacity: 0.2, x: 24, y: 0, scale: 1, zIndex: 2 }
      if (dir < 0) return { opacity: 0.2, x: -24, y: 0, scale: 1, zIndex: 2 }
      return { opacity: 0, x: 0, y: 0, scale: 1, zIndex: 2 }
    },
    animate: ({ dir, isFabI2 }) => ({
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
      zIndex: 2,
      transition: {
        duration: dir === 0 && !isFabI2 ? 0.16 : 0.2,
        ease: screenEaseOut,
      },
    }),
    exit: ({ dir, isFabI2 }) => {
      if (isFabI2) return { opacity: 0, scale: 0.96, y: 12, x: 0, zIndex: 1, transition: { duration: 0.18, ease: screenEaseIn } }
      if (dir > 0) return { opacity: 0, x: -14, y: 0, scale: 1, zIndex: 1, transition: { duration: 0.18, ease: screenEaseIn } }
      if (dir < 0) return { opacity: 0, x: 14, y: 0, scale: 1, zIndex: 1, transition: { duration: 0.18, ease: screenEaseIn } }
      return { opacity: 0.99, x: 0, y: 0, scale: 1, zIndex: 0, transition: { duration: 0.16, ease: 'linear' } }
    },
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className={`q-phone ${isHomeEdge ? 'is-home-edge ' : ''}${showQuickMenu || notifDrawerOpen ? 'is-menu-open' : ''}`} data-theme={theme}>
        {currentScreen !== 'O1' && <StatusBar />}
        <div
          style={{
            position: 'relative',
            flex: 1,
            minHeight: 0,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <AnimatePresence mode="sync" initial={false} custom={screenCustom}>
            <ScreenFrame
              key={currentScreen}
              screen={currentScreen}
              screenCustom={screenCustom}
              screenVariants={screenVariants}
              bodyRef={bodyRef}
              onTouchStart={handleBodyTouchStart}
              onTouchEnd={handleBodyTouchEnd}
              onTouchCancel={handleBodyTouchCancel}
            />
          </AnimatePresence>
        </div>
        <BottomNav onFabPress={toggleQuickMenu} fabOpen={showQuickMenu} />

      {/* ── Quick-action sheet ── */}
      <DraggableSheet
        open={showFab && showQuickMenu}
        onClose={() => closeQuickMenu()}
        ariaLabel="Acciones rápidas"
        zIndex={60}
      >
        <div style={{ padding: '4px 16px 22px' }}>
          <p className="fab-sheet-title">Acciones rápidas</p>
          <p className="fab-sheet-subtitle">Selecciona lo que quieres hacer</p>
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
      </DraggableSheet>

      {notifDrawerOpen && <NotificationDrawer />}
      <ToastContainer />
      </div>
    </MotionConfig>
  )
}
