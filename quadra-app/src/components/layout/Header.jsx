import { useEffect, useState } from 'react'
import { useAppStore } from '../../store/useAppStore'
import { QuadraLogo, IconArrowLeft, IconBell, IconPlus, IconDownload, IconSearch } from '../ui/Icons'
import haptic from '../../lib/haptics'

const MONTH_LABELS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

export default function Header({ screen }) {
  const { currentScreen, goBack, navigate, screenHistory, selectedAnnualMonth, i1SearchOpen, toggleI1Search } = useAppStore()
  const activeScreen = screen ?? currentScreen
  const [scrolled, setScrolled] = useState(false)
  const [prevScreen, setPrevScreen] = useState(activeScreen)

  if (prevScreen !== activeScreen) {
    setPrevScreen(activeScreen)
    setScrolled(false)
  }

  useEffect(() => {
    const scroller = document.querySelector('.q-body[data-active="true"]') || document.querySelector('.q-body')
    if (!scroller) return undefined

    const onScroll = () => {
      setScrolled(scroller.scrollTop > 8)
    }
    onScroll()
    scroller.addEventListener('scroll', onScroll, { passive: true })
    return () => scroller.removeEventListener('scroll', onScroll)
  }, [activeScreen])

  const headerStyle = {
    transition: 'backdrop-filter 200ms ease, background 200ms ease, border-color 200ms ease, box-shadow 200ms ease',
    ...(scrolled
      ? {
          backdropFilter: 'blur(18px)',
          WebkitBackdropFilter: 'blur(18px)',
          borderBottom: '1px solid var(--border, rgba(15, 23, 42, 0.08))',
          boxShadow: '0 4px 16px rgba(11, 15, 20, 0.06)',
        }
      : {
          borderBottom: '1px solid transparent',
        }),
  }

  const s = activeScreen

  // Header A — Logo (D1) is rendered edge-to-edge inside D1Home hero card
  if (s === 'D1') {
    return null
  }

  // Header — login / recuperar: atrás a bienvenida o login si no hay historial
  if (s === 'B1' || s === 'B2') {
    const titles = { B1: 'Iniciar sesión', B2: 'Recuperar acceso' }
    const onBack = () => {
      haptic.tap()
      if (screenHistory.length > 0) goBack()
      else if (s === 'B1') navigate('O1')
      else navigate('B1')
    }
    return (
      <header className="q-header" style={headerStyle}>
        <button className="q-hdr-back" onClick={onBack} type="button" aria-label="Volver">
          <IconArrowLeft />
        </button>
        <span className="q-hdr-title-center">{titles[s]}</span>
        <div className="q-hdr-right" />
      </header>
    )
  }

  // Header C — Title left (solo raíces de tab: I1, A1, C1 cuando no hay historial)
  if (['I1','A1'].includes(s) || (s === 'C1' && screenHistory.length === 0)) {
    const titles = {
      I1: 'Mis Ingresos',
      A1: 'Mi Año',
      C1: 'Mis datos',
    }
    return (
      <header className="q-header" style={headerStyle}>
        <span className="q-hdr-title-left">{titles[s]}</span>
        <div className="q-hdr-right" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {s === 'I1' && (
            <>
              <button
                className={`q-hdr-btn${i1SearchOpen ? ' is-active' : ''}`}
                onClick={() => {
                  haptic.tap()
                  toggleI1Search()
                }}
                aria-label="Buscar movimientos"
                aria-pressed={i1SearchOpen}
              >
                <IconSearch />
              </button>
              <button
                className="q-hdr-btn"
                onClick={() => {
                  haptic.tap()
                  navigate('I2')
                }}
                aria-label="Nuevo pago"
              >
                <IconPlus />
              </button>
            </>
          )}
          {s === 'A1' && (
            <button
              className="q-hdr-btn"
              onClick={() => {
                haptic.tap()
                navigate('A7')
              }}
              aria-label="Exportar"
            >
              <IconDownload />
            </button>
          )}
        </div>
      </header>
    )
  }

  // Header B — Back + title centered
  const annualMonthTitle = selectedAnnualMonth != null
    ? `${MONTH_LABELS[selectedAnnualMonth]} ${new Date().getFullYear()}`
    : `${MONTH_LABELS[new Date().getMonth()]} ${new Date().getFullYear()}`
  const titles = {
    O1C:'Crea tu cuenta', O2:'¿Cómo tributas?', O3:'Retención', O4:'Salud y pensión', O5:'Resumen',
    D2:'Entender mis descuentos', D3:'Pagar PILA', D4:'Reserva declaración',
    I2:'Nuevo pago', I3:'Detalle del pago', I4:'Total ganado', I5:'Historial PILA',
    A2: annualMonthTitle, A3:'Resumen anual', A4:'Reserva declaración', A5:'Proyección', A6:'Proyectar ingresos', A7:'Exportar resumen', A8:'Calendario',
    C1:'Mis datos', C2:'Alertas', C3:'Cuentas conectadas', C4:'Agregar cuenta',
  }

  return (
    <header className="q-header" style={headerStyle}>
      <button
        className="q-hdr-back"
        onClick={() => {
          haptic.tap()
          goBack()
        }}
        aria-label="Volver"
      >
        <IconArrowLeft />
      </button>
      {titles[s] && <span className="q-hdr-title-center">{titles[s]}</span>}
      <div className="q-hdr-right" />
    </header>
  )
}
