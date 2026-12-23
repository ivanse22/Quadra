import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { useAppStore } from '../../../store/useAppStore'
import { formatExact } from '../../../lib/formatUtils'
import haptic from '../../../lib/haptics'
import { IconCalendar } from '../../ui/Icons'
import DistributionBar from '../../ui/DistributionBar'
import DatePickerSheet from '../../ui/DatePickerSheet'
import SlideToConfirm from '../../ui/SlideToConfirm'
import StatusCard from '../../ui/StatusCard'
import TapToLearn from '../../ui/TapToLearn'

const MotionDiv = motion.div
const MotionPath = motion.path

const MONTHS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
const PLATFORM_OPTIONS = [
  { label: 'Mi Planilla', url: 'https://www.miplanilla.com/' },
  { label: 'PILA Digital', url: 'https://www.piladigital.com/' },
  { label: 'Aportes en Línea', url: 'https://www.aportesenlinea.com/' },
]

const toMonthInputValue = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

const formatContributionPeriod = (value) => {
  const [year, month] = value.split('-').map(Number)
  if (!year || !month) return 'Mes en curso'
  return `${MONTHS[month - 1]} ${year}`
}

export default function D3PagarPILA() {
  const { navigate, switchTab, showToast, payPila, kpis, setMazePilaPaid } = useAppStore()
  const [paid, setPaid] = useState(false)
  const [periodValue, setPeriodValue] = useState(() => toMonthInputValue(new Date()))
  const [selectedPlatform, setSelectedPlatform] = useState(PLATFORM_OPTIONS[0].label)
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const [dialogClosing, setDialogClosing] = useState(false)
  const [showMonthPicker, setShowMonthPicker] = useState(false)
  const [copiedKey, setCopiedKey] = useState(null)
  const prefersReduced = useReducedMotion()

  const dialogRef = useRef(null)
  const dialogCloseTimerRef = useRef(null)
  const copyTimerRef = useRef(null)
  const isAllClear = (kpis?.reservadoPila || 0) <= 0

  const selectedPlatformData = PLATFORM_OPTIONS.find((platform) => platform.label === selectedPlatform) || PLATFORM_OPTIONS[0]

  const openPaymentPlatform = () => {
    window.open(selectedPlatformData.url, '_blank', 'noopener,noreferrer')
  }

  const closeConfirmDialog = useCallback((cb) => {
    if (!showConfirmDialog || dialogClosing) {
      if (cb) cb()
      return
    }
    const reducedMotion = typeof window !== 'undefined'
      && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (reducedMotion) {
      setShowConfirmDialog(false)
      setDialogClosing(false)
      if (cb) cb()
      return
    }

    setDialogClosing(true)
    const dialogEl = dialogRef.current
    if (dialogEl && typeof dialogEl.animate === 'function') {
      dialogEl.style.animation = 'none'
      dialogEl.animate(
        [
          { opacity: 1, transform: 'translateY(0) scale(1)' },
          { opacity: 0, transform: 'translateY(8px) scale(0.95)' },
        ],
        { duration: 180, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' }
      )
    }
    if (dialogCloseTimerRef.current) clearTimeout(dialogCloseTimerRef.current)
    dialogCloseTimerRef.current = setTimeout(() => {
      setShowConfirmDialog(false)
      setDialogClosing(false)
      if (cb) cb()
    }, 180)
  }, [showConfirmDialog, dialogClosing])

  useEffect(() => {
    if (!showConfirmDialog) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeConfirmDialog()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showConfirmDialog, closeConfirmDialog])

  useEffect(() => () => {
    if (dialogCloseTimerRef.current) clearTimeout(dialogCloseTimerRef.current)
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
  }, [])

  useEffect(() => {
    if (paid || isAllClear) {
      const body = document.querySelector('.q-body')
      if (body) body.scrollTop = 0
    }
  }, [paid, isAllClear])

  const handleMarkPaid = useCallback(() => {
    const periodLabel = formatContributionPeriod(periodValue)
    closeConfirmDialog(() => {
      if ((kpis?.reservadoPila || 0) > 0) {
        payPila(kpis.reservadoPila, periodLabel)
      }
      haptic.success()
      setPaid(true)
      showToast({ type: 'success', message: 'Registro manual de PILA guardado' })
      const isMaze = window.location.pathname.includes('/maze/') || window.location.search.includes('mazeTask=')
      if (isMaze) setMazePilaPaid(true)
    })
  }, [periodValue, closeConfirmDialog, kpis, payPila, showToast, setMazePilaPaid])

  const handleCopy = useCallback((key, value) => {
    haptic.tap()
    navigator.clipboard?.writeText(String(value)).catch(() => {})
    setCopiedKey(key)
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    copyTimerRef.current = setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev))
    }, 1800)
  }, [])

  const openMonthPicker = () => {
    setShowMonthPicker(true)
  }

  if (paid || isAllClear) {
    const periodLabel = formatContributionPeriod(periodValue)
    return (
      <div className="q-body-inner d3-success-wrap">
        <div className="d3-success-glow" aria-hidden="true" />
        <StatusCard
          variant="success"
          eyebrow="Seguridad social"
          title="Estás al día"
          description="No tienes saldos pendientes por pagar de PILA en este momento."
          meta={paid ? `Registro guardado · ${periodLabel}` : 'Sin pagos pendientes'}
          icon={
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <MotionPath
                d="M20 6L9 17l-5-5"
                initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1], delay: 0.08 }}
              />
            </svg>
          }
          actions={
            <>
              <button type="button" className="btn btn-primary btn-full" onClick={() => navigate('I5')}>
                Ver historial PILA →
              </button>
              <button type="button" className="btn btn-ghost btn-full" onClick={() => switchTab(0)}>
                Volver al inicio
              </button>
            </>
          }
        />
      </div>
    )
  }

  // Desglose PILA: salud 12.5% + pensión 16% + ARL N1 0.522% = 29.022% del IBC
  const TOTAL_PILA_RATE = 12.5 + 16 + 0.522
  const deuda = kpis.reservadoPila
  const ibc = deuda > 0 ? Math.round(deuda / (TOTAL_PILA_RATE / 100)) : 0
  const salud = Math.round(deuda * (12.5 / TOTAL_PILA_RATE))
  const pension = Math.round(deuda * (16 / TOTAL_PILA_RATE))
  const arl = deuda - salud - pension
  const pct = (v) => (deuda > 0 ? Math.round((v / deuda) * 100) : 0)

  const pilaSegments = [
    { key: 'salud', label: 'Salud', pct: pct(salud), value: `${pct(salud)}%`, color: '#B8F200' },
    { key: 'pension', label: 'Pensión', pct: pct(pension), value: `${pct(pension)}%`, color: '#FBBF24' },
    { key: 'arl', label: 'ARL', pct: pct(arl), value: `${pct(arl)}%`, color: 'rgba(255,255,255,0.55)' },
  ]

  return (
    <div className="q-body-inner">
      {showConfirmDialog && (
        <div
          className="dialog-overlay"
          style={dialogClosing ? { animation: 'fabFadeOut 180ms ease both', pointerEvents: 'none' } : undefined}
          onClick={() => closeConfirmDialog()}
        >
          <div
            ref={dialogRef}
            className="dialog"
            role="dialog"
            aria-modal="true"
            aria-label={`Confirmar pago en ${selectedPlatform}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="dialog-icon-wrap dialog-icon"
              style={{ background: 'rgba(217, 119, 6, 0.12)', color: 'var(--fin-reserve)' }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </div>
            <div className="dialog-title">¿Ya pagaste en {selectedPlatform}?</div>
            <div className="dialog-desc">
              Quadra solo guardará el registro manual de {formatExact(deuda)} para {formatContributionPeriod(periodValue)}. No hará transferencias ni procesará el pago por ti.
            </div>
            <div className="dialog-btns">
              <button type="button" className="dbtn dbtn-primary" onClick={handleMarkPaid}>
                Sí, registrar en Quadra
              </button>
              <button type="button" className="dbtn dbtn-ghost" onClick={() => closeConfirmDialog()}>
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="hero-card">
        <div className="hero-eye">Total a pagar PILA</div>
        <div className="hero-amount">{formatExact(deuda)}</div>
        <div className="hero-sub">
          Quadra ya reservó este valor por ti · {formatContributionPeriod(periodValue)}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12, marginBottom: 14 }}>
          <button
            type="button"
            onClick={() => handleCopy('ibc', ibc)}
            aria-label={`Copiar IBC ${formatExact(ibc)}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 11px',
              borderRadius: 9999,
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              border: copiedKey === 'ibc' ? '1px solid rgba(184,242,0,0.7)' : '1px solid rgba(255,255,255,0.16)',
              background: copiedKey === 'ibc' ? 'rgba(184,242,0,0.18)' : 'rgba(255,255,255,0.08)',
              color: copiedKey === 'ibc' ? '#B8F200' : 'rgba(255,255,255,0.9)',
              transition: 'all 180ms ease',
            }}
          >
            {copiedKey === 'ibc' ? '✓ Copiado' : `Copiar IBC · ${formatExact(ibc)}`}
          </button>
          <button
            type="button"
            onClick={() => handleCopy('total', deuda)}
            aria-label={`Copiar total a pagar ${formatExact(deuda)}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 11px',
              borderRadius: 9999,
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              border: copiedKey === 'total' ? '1px solid rgba(184,242,0,0.7)' : '1px solid rgba(255,255,255,0.16)',
              background: copiedKey === 'total' ? 'rgba(184,242,0,0.18)' : 'rgba(255,255,255,0.08)',
              color: copiedKey === 'total' ? '#B8F200' : 'rgba(255,255,255,0.9)',
              transition: 'all 180ms ease',
            }}
          >
            {copiedKey === 'total' ? '✓ Copiado' : `Copiar total · ${formatExact(deuda)}`}
          </button>
        </div>
        <DistributionBar tone="dark" segments={pilaSegments} />
      </div>

      <div className="desglose">
        <div className="tx-drow">
          <div className="tx-drow-l">
            <TapToLearn
              term="IBC 40%"
              title="Ingreso Base de Cotización"
              explanation="En Colombia los independientes cotizan seguridad social sobre el 40% de sus ingresos brutos del mes (mínimo 1 SMMLV). Sobre este IBC se aplican Salud, Pensión y ARL."
              example={`Tu IBC estimado para este pago: ${formatExact(ibc)}`}
            />
          </div>
          <div className="tx-drow-v">{formatExact(ibc)}</div>
        </div>
        <div className="tx-drow">
          <div className="tx-drow-l"><span className="drow-dot" style={{ background: 'var(--fin-income)' }} />Salud (12.5% IBC)</div>
          <div className="tx-drow-v">{formatExact(salud)}</div>
        </div>
        <div className="tx-drow">
          <div className="tx-drow-l"><span className="drow-dot" style={{ background: 'var(--fin-reserve)' }} />Pensión (16% IBC)</div>
          <div className="tx-drow-v">{formatExact(pension)}</div>
        </div>
        <div className="tx-drow">
          <div className="tx-drow-l"><span className="drow-dot" style={{ background: 'var(--txt-m)' }} />ARL Nivel I (0.522% IBC)</div>
          <div className="tx-drow-v">{formatExact(arl)}</div>
        </div>
        <div className="dtotal">
          <div className="dtotal-l">Total a pagar PILA</div>
          <div className="dtotal-v">{formatExact(deuda)}</div>
        </div>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="pila-platform-group">Plataforma de pago</label>
        <div
          id="pila-platform-group"
          className="seg"
          style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.28fr', gap: 4, marginTop: 4 }}
          role="radiogroup"
          aria-label="Plataforma de pago"
        >
          {PLATFORM_OPTIONS.map((platform) => {
            const active = selectedPlatform === platform.label
            return (
              <button
                key={platform.label}
                type="button"
                role="radio"
                aria-checked={active}
                className={`seg-btn ${active ? 'active' : ''}`}
                style={{
                  borderBottom: 'none',
                  height: 36,
                  padding: '0 4px',
                  fontSize: 11.5,
                  whiteSpace: 'nowrap',
                  minWidth: 0,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
                onClick={() => setSelectedPlatform(platform.label)}
              >
                {platform.label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="pila-period-btn">Período de cotización</label>
        <div
          id="pila-period-btn"
          className={`date-btn${showMonthPicker ? ' open' : ''}`}
          onClick={openMonthPicker}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              openMonthPicker()
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Seleccionar período de cotización"
        >
          <span className="sel">{formatContributionPeriod(periodValue)}</span>
          <IconCalendar />
        </div>
        <DatePickerSheet
          open={showMonthPicker}
          onClose={() => setShowMonthPicker(false)}
          value={periodValue}
          onChange={setPeriodValue}
          mode="month"
          title="Período de cotización"
        />
      </div>

      <div className="banner banner-warn">
        <div className="banner-icon" style={{ background: 'rgba(217, 119, 6, 0.12)', color: 'var(--fin-reserve)' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </div>
        <div className="banner-content">
          <div className="banner-title">Primero paga fuera de Quadra</div>
          <div className="banner-desc">Quadra no procesa pagos ni mueve dinero. Después de pagar en {selectedPlatform}, vuelve y registra el pago manualmente.</div>
        </div>
      </div>

      <div className="q-status-actions">
        <button type="button" className="btn btn-primary btn-full" onClick={openPaymentPlatform}>
          Ir a {selectedPlatform}
        </button>

        <SlideToConfirm
          label="Desliza para confirmar pago"
          completedLabel="PILA registrada"
          completed={paid}
          onConfirm={handleMarkPaid}
          variant="obsidian"
        />

        <button
          type="button"
          className="btn btn-secondary btn-full"
          onClick={() => {
            setDialogClosing(false)
            setShowConfirmDialog(true)
          }}
        >
          Ya pagué, registrar en Quadra
        </button>
        <button type="button" className="btn btn-ghost btn-full" onClick={() => navigate('I5')}>
          Ver historial PILA →
        </button>
      </div>
    </div>
  )
}
