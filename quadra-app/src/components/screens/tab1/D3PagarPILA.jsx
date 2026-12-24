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

const getPilaDueDateBadge = (document, periodValue) => {
  const digits = String(document || '').replace(/\D/g, '')
  if (digits.length < 2) return null
  const lastTwoDigits = Number(digits.slice(-2))
  const businessDay = 2 + Math.floor(lastTwoDigits / 7)
  const [year, month] = String(periodValue || '').split('-').map(Number)
  if (!year || !month) {
    return `Vence: día hábil ${businessDay} (cédula ••${digits.slice(-2)})`
  }
  let count = 0
  const cursor = new Date(year, month - 1, 1)
  while (cursor.getMonth() === month - 1) {
    const dow = cursor.getDay()
    if (dow !== 0 && dow !== 6) {
      count += 1
      if (count === businessDay) {
        return `Vence: ${cursor.getDate()} ${MONTHS[month - 1].slice(0, 3)} (día hábil ${businessDay})`
      }
    }
    cursor.setDate(cursor.getDate() + 1)
  }
  return `Vence: día hábil ${businessDay}`
}

function CopyPill({ copied, label, ariaLabel, onClick }) {
  const textRef = useRef(null)
  const timerRef = useRef(null)
  const rafRef = useRef(null)
  const prevCopiedRef = useRef(copied)
  const targetText = copied ? 'Copiado' : label

  useEffect(() => {
    const el = textRef.current
    if (!el) return
    if (prevCopiedRef.current === copied) {
      el.textContent = targetText
      return
    }
    prevCopiedRef.current = copied

    if (timerRef.current) clearTimeout(timerRef.current)
    if (rafRef.current) cancelAnimationFrame(rafRef.current)

    const reducedMotion = typeof window !== 'undefined'
      && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (reducedMotion) {
      el.classList.remove('is-exit', 'is-enter-start')
      el.textContent = targetText
      return
    }

    el.classList.remove('is-enter-start')
    el.classList.add('is-exit')
    timerRef.current = setTimeout(() => {
      el.textContent = targetText
      el.classList.remove('is-exit')
      el.classList.add('is-enter-start')
      void el.offsetHeight
      rafRef.current = requestAnimationFrame(() => {
        el.classList.remove('is-enter-start')
      })
    }, 150)

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [copied, targetText])

  return (
    <button
      type="button"
      className="t-btn-press"
      onClick={onClick}
      aria-label={ariaLabel}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '6px 11px',
        borderRadius: 9999,
        fontSize: 12,
        fontWeight: 600,
        cursor: 'pointer',
        border: copied ? '1px solid rgba(184,242,0,0.7)' : '1px solid rgba(255,255,255,0.16)',
        background: copied ? 'rgba(184,242,0,0.18)' : 'rgba(255,255,255,0.08)',
        color: copied ? '#B8F200' : 'rgba(255,255,255,0.9)',
        transition: 'background-color 150ms var(--ease-smooth-out, ease), border-color 150ms var(--ease-smooth-out, ease), color 150ms var(--ease-smooth-out, ease), scale 120ms var(--ease-smooth-out, ease)',
      }}
    >
      <span className="t-icon-swap" data-state={copied ? 'b' : 'a'} aria-hidden="true">
        <span className="t-icon" data-icon="a" style={{ display: 'inline-flex', alignItems: 'center' }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
        </span>
        <span className="t-icon" data-icon="b" style={{ display: 'inline-flex', alignItems: 'center' }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </span>
      </span>
      <span ref={textRef} className="t-text-swap">{label}</span>
    </button>
  )
}

export default function D3PagarPILA() {
  const { navigate, switchTab, showToast, payPila, removePayment, kpis, profile, setMazePilaPaid } = useAppStore()
  const [paid, setPaid] = useState(false)
  const [periodValue, setPeriodValue] = useState(() => toMonthInputValue(new Date()))
  const [planillaRef, setPlanillaRef] = useState('')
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
      const body = document.querySelector('.q-body[data-active="true"]') || document.querySelector('.q-body')
      if (body) body.scrollTop = 0
    }
  }, [paid, isAllClear])

  const handleMarkPaid = useCallback(() => {
    const periodLabel = formatContributionPeriod(periodValue)
    const refTrimmed = planillaRef.trim()
    closeConfirmDialog(() => {
      let createdId = null
      if ((kpis?.reservadoPila || 0) > 0) {
        payPila(kpis.reservadoPila, periodLabel, refTrimmed)
        createdId = useAppStore.getState().payments[0]?.id ?? null
      }
      haptic.success()
      setPaid(true)
      showToast({
        type: 'success',
        message: 'Registro manual de PILA guardado',
        action: createdId
          ? {
              label: 'Deshacer',
              fn: () => {
                removePayment(createdId)
                setPaid(false)
              },
            }
          : undefined,
      })
      const isMaze = window.location.pathname.includes('/maze/') || window.location.search.includes('mazeTask=')
      if (isMaze) setMazePilaPaid(true)
    })
  }, [periodValue, planillaRef, closeConfirmDialog, kpis, payPila, removePayment, showToast, setMazePilaPaid])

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

  const dueBadge = getPilaDueDateBadge(profile?.document, periodValue)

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
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <div className="hero-eye">Total a pagar PILA</div>
          {dueBadge && (
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '3px 9px',
                borderRadius: 9999,
                background: 'rgba(251, 191, 36, 0.16)',
                color: '#FCD34D',
                border: '1px solid rgba(251, 191, 36, 0.32)',
              }}
            >
              {dueBadge}
            </span>
          )}
        </div>
        <div className="hero-amount">{formatExact(deuda)}</div>
        <div className="hero-sub">
          Quadra ya reservó este valor por ti · {formatContributionPeriod(periodValue)}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12, marginBottom: 6 }}>
          <CopyPill
            copied={copiedKey === 'ibc'}
            label={`Copiar IBC · ${formatExact(ibc)}`}
            ariaLabel={`Copiar IBC ${formatExact(ibc)}`}
            onClick={() => handleCopy('ibc', ibc)}
          />
          <CopyPill
            copied={copiedKey === 'total'}
            label={`Copiar total · ${formatExact(deuda)}`}
            ariaLabel={`Copiar total a pagar ${formatExact(deuda)}`}
            onClick={() => handleCopy('total', deuda)}
          />
        </div>
        <div style={{ fontSize: 11.5, color: 'rgba(255, 255, 255, 0.62)', marginBottom: 14 }}>
          Copia tu IBC para pegarlo en tu operador PILA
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
          <div className="tx-drow-l">
            <span className="drow-dot" style={{ background: 'var(--txt-m)' }} />
            <TapToLearn
              term="ARL Nivel I"
              title="Riesgos Laborales (Nivel I)"
              explanation="Cubre accidentes de trabajo y enfermedades laborales. Para actividades administrativas o de oficina (Nivel I) la tarifa legal es 0,522% del IBC."
              example={`0,522% sobre IBC de ${formatExact(ibc)}: ${formatExact(arl)}`}
            />
            <span>&nbsp;(0.522% IBC)</span>
          </div>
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

      <div className="field">
        <label className="field-label" htmlFor="pila-planilla-ref">N° de planilla / Referencia (opcional)</label>
        <input
          id="pila-planilla-ref"
          type="text"
          className="q-input"
          value={planillaRef}
          onChange={(e) => setPlanillaRef(e.target.value)}
          placeholder="Ej. 94820144"
          autoComplete="off"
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

        <button type="button" className="btn btn-ghost btn-full" onClick={() => navigate('I5')}>
          Ver historial PILA →
        </button>
      </div>
    </div>
  )
}
