import { useCallback, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useAppStore } from '../../../store/useAppStore'
import { toSafeDate } from '../../../lib/dateUtils'
import { formatCompact, formatExact } from '../../../lib/formatUtils'
import haptic from '../../../lib/haptics'
import AnimatedNumber from '../../ui/AnimatedNumber'
import DistributionBar from '../../ui/DistributionBar'
import StatusCard from '../../ui/StatusCard'

const MotionDiv = motion.div

const MONTH_LABELS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
const MONTH_LABELS_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

export default function A2Mensual() {
  const { navigate, switchTab, payments, selectedAnnualMonth, setSelectedAnnualMonth } = useAppStore()
  const currentYear = new Date().getFullYear()
  const monthIndex = selectedAnnualMonth ?? new Date().getMonth()
  const stepMonth = (delta) => {
    haptic.selection()
    setSelectedAnnualMonth((monthIndex + delta + 12) % 12)
  }
  const monthStepper = (
    <div
      role="group"
      aria-label="Cambiar mes"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        padding: '6px 8px',
        borderRadius: 9999,
        background: 'var(--surf-1)',
        border: '1px solid var(--border)',
      }}
    >
      <button
        type="button"
        className="t-btn-press"
        onClick={() => stepMonth(-1)}
        aria-label="Mes anterior"
        style={{
          padding: '5px 12px',
          borderRadius: 9999,
          border: 'none',
          background: 'var(--bg)',
          color: 'var(--txt)',
          fontSize: 12.5,
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        ‹ {MONTH_LABELS_SHORT[(monthIndex + 11) % 12]}
      </button>
      <span style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--txt)' }}>
        {MONTH_LABELS[monthIndex]} {currentYear}
      </span>
      <button
        type="button"
        className="t-btn-press"
        onClick={() => stepMonth(1)}
        aria-label="Mes siguiente"
        style={{
          padding: '5px 12px',
          borderRadius: 9999,
          border: 'none',
          background: 'var(--bg)',
          color: 'var(--txt)',
          fontSize: 12.5,
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        {MONTH_LABELS_SHORT[(monthIndex + 1) % 12]} ›
      </button>
    </div>
  )

  const monthIncomePayments = payments.filter((payment) => {
    if (payment.type === 'pila' || payment.type === 'renta' || !payment.date) return false
    const date = toSafeDate(payment.date)
    return date && date.getFullYear() === currentYear && date.getMonth() === monthIndex
  })

  const gross = monthIncomePayments.reduce((sum, payment) => sum + (payment.gross || 0), 0)
  const retencion = monthIncomePayments.reduce((sum, payment) => sum + (payment.retencion || 0), 0)
  const pila = monthIncomePayments.reduce((sum, payment) => sum + (payment.pila || 0), 0)
  const reserva = monthIncomePayments.reduce((sum, payment) => sum + (payment.reserva || 0), 0)
  const disponible = monthIncomePayments.reduce((sum, payment) => sum + (payment.disponible || 0), 0)

  const weeks = [0, 0, 0, 0]
  monthIncomePayments.forEach((payment) => {
    const d = toSafeDate(payment.date)
    if (!d) return
    const w = Math.min(3, Math.floor((d.getDate() - 1) / 7))
    weeks[w] += payment.gross || 0
  })
  const maxWeek = Math.max(...weeks, 1)
  const peakWeekIdx = weeks.reduce((best, val, idx) => (val > weeks[best] ? idx : best), 0)

  const [activeWeekIdx, setActiveWeekIdx] = useState(null)
  const [isScrubbing, setIsScrubbing] = useState(false)
  const weekPlotRef = useRef(null)
  const displayWeekIdx = activeWeekIdx ?? peakWeekIdx

  const updateWeekFromClientX = useCallback((clientX) => {
    const el = weekPlotRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const rel = Math.max(0, Math.min(0.9999, (clientX - rect.left) / Math.max(1, rect.width)))
    const idx = Math.min(3, Math.max(0, Math.floor(rel * 4)))
    if (idx !== activeWeekIdx) {
      haptic.selection()
      setActiveWeekIdx(idx)
    }
  }, [activeWeekIdx])

  const handleWeekPointerDown = (e) => {
    setIsScrubbing(true)
    updateWeekFromClientX(e.clientX)
  }

  const handleWeekPointerMove = (e) => {
    if (!isScrubbing) return
    updateWeekFromClientX(e.clientX)
  }

  const handleWeekPointerEnd = () => {
    if (isScrubbing) setIsScrubbing(false)
  }

  const pct = (value) => (gross > 0 ? Math.round((value / gross) * 100) : 0)
  const barSegments = [
    { key: 'disp', label: 'Disp.', pct: pct(disponible), value: `${pct(disponible)}%`, color: '#B8F200' },
    ...(retencion > 0 ? [{ key: 'ret', label: 'Ret.', pct: pct(retencion), value: `${pct(retencion)}%`, color: '#F87171' }] : []),
    ...(pila > 0 ? [{ key: 'pila', label: 'PILA', pct: pct(pila), value: `${pct(pila)}%`, color: '#FBBF24' }] : []),
    ...(reserva > 0 ? [{ key: 'res', label: 'Renta', pct: pct(reserva), value: `${pct(reserva)}%`, color: 'rgba(255,255,255,0.55)' }] : []),
  ]

  if (monthIncomePayments.length === 0) {
    return (
      <div className="q-body-inner">
        {monthStepper}
        <StatusCard
          variant="empty"
          eyebrow={`${MONTH_LABELS_SHORT[monthIndex]} ${currentYear}`}
          title={`Sin ingresos en ${MONTH_LABELS_SHORT[monthIndex]}`}
          description="Cuando registres pagos en este mes, aquí verás el bruto, las obligaciones y tu disponible real."
          icon={(
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <path d="M16 2v4M8 2v4M3 10h18" />
            </svg>
          )}
          actions={(
            <>
              <button type="button" className="btn btn-primary btn-full" onClick={() => { haptic.tap(); navigate('I2') }}>
                + Registrar un pago
              </button>
              <button type="button" className="btn btn-secondary btn-full" onClick={() => { haptic.tap(); switchTab(1) }}>
                Ver todos los pagos
              </button>
            </>
          )}
        />
      </div>
    )
  }

  return (
    <div className="q-body-inner">
      {monthStepper}
      <div className="hero-card">
        <div className="hero-eye">Disponible real · {MONTH_LABELS[monthIndex]}</div>
        <div className="hero-amount">
          <AnimatedNumber value={disponible} format={formatExact} />
        </div>
        <div className="hero-sub">
          De {formatExact(gross)} brutos · {monthIncomePayments.length} {monthIncomePayments.length === 1 ? 'pago' : 'pagos'}
        </div>
        {gross > 0 && (
          <div style={{ marginTop: 14 }}>
            <DistributionBar tone="dark" segments={barSegments} />
          </div>
        )}
      </div>

      {/* Weekly hatched bar chart (Expenses reference style) */}
      <div className="card" style={{ padding: '18px 18px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <span className="card-title" style={{ margin: 0 }}>Ritmo semanal</span>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--txt-m)', fontVariantNumeric: 'tabular-nums' }}>
            {MONTH_LABELS_SHORT[monthIndex]} {currentYear}
          </span>
        </div>
        <div
          ref={weekPlotRef}
          style={{ position: 'relative', touchAction: 'pan-y' }}
          onPointerDown={handleWeekPointerDown}
          onPointerMove={handleWeekPointerMove}
          onPointerUp={handleWeekPointerEnd}
          onPointerCancel={handleWeekPointerEnd}
          onPointerLeave={handleWeekPointerEnd}
        >
          <AnimatePresence>
            {isScrubbing && (
              <MotionDiv
                key="week-scrub-pill"
                initial={{ opacity: 0, scale: 0.9, y: 4 }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  y: 0,
                  left: `${Math.min(82, Math.max(18, ((displayWeekIdx + 0.5) / 4) * 100))}%`,
                }}
                exit={{ opacity: 0, scale: 0.9, y: 4 }}
                transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                style={{
                  position: 'absolute',
                  top: -10,
                  transform: 'translateX(-50%)',
                  zIndex: 12,
                  pointerEvents: 'none',
                  background: 'var(--hero-bg-bottom, #0B0F14)',
                  color: '#FFFFFF',
                  border: '1px solid rgba(184, 242, 0, 0.5)',
                  borderRadius: 9999,
                  padding: '4px 10px',
                  fontSize: 11.5,
                  fontWeight: 700,
                  fontVariantNumeric: 'tabular-nums',
                  whiteSpace: 'nowrap',
                  boxShadow: '0 6px 16px rgba(0, 0, 0, 0.24)',
                }}
              >
                <span style={{ color: '#B8F200', marginRight: 5 }}>
                  Sem {displayWeekIdx + 1}
                </span>
                {weeks[displayWeekIdx] > 0 ? formatExact(weeks[displayWeekIdx]) : 'Sin ingresos'}
              </MotionDiv>
            )}
          </AnimatePresence>
          <div
            className="bar-chart ych-bars"
            style={{
              gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
              minWidth: 0,
              width: '100%',
              height: 'auto',
              paddingTop: 4,
            }}
          >
            {weeks.map((val, idx) => {
              const hPct = val > 0 ? Math.max(16, Math.round((val / maxWeek) * 100)) : 8
              const isSelected = idx === displayWeekIdx && (val > 0 || activeWeekIdx !== null)
              return (
                <button
                  key={idx}
                  type="button"
                  className={`bar-col ${isSelected ? 'is-selected' : 'is-dimmed'}`}
                  style={{ cursor: 'pointer', minWidth: 0 }}
                  onClick={() => {
                    if (activeWeekIdx !== idx) haptic.selection()
                    setActiveWeekIdx(idx)
                  }}
                  aria-label={`Semana ${idx + 1}: ${val > 0 ? formatExact(val) : 'Sin ingresos'}`}
                  aria-pressed={isSelected}
                >
                  <div className="ych-bar-val">
                    {isSelected && val > 0 ? formatCompact(val) : ''}
                  </div>
                  <div className="bar-track" style={{ height: 96, maxWidth: 28, margin: '0 auto' }}>
                    <div className="bar-fill ych-bar-fill" style={{ height: `${hPct}%` }} />
                  </div>
                  <div className="bar-lbl">Sem {idx + 1}</div>
                </button>
              )
            })}
          </div>
        </div>
        <AnimatePresence mode="wait">
          <MotionDiv
            key={`week-breakdown-${monthIndex}-${displayWeekIdx}`}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            style={{
              marginTop: 12,
              paddingTop: 10,
              borderTop: '1px solid var(--border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 12.5,
              fontWeight: 600,
              gap: 10,
            }}
          >
            <span style={{ color: 'var(--txt-m)' }}>
              Semana {displayWeekIdx + 1} · {weeks[displayWeekIdx] > 0 ? `${Math.round((weeks[displayWeekIdx] / Math.max(gross, 1)) * 100)}% del mes` : 'Sin ingresos'}
            </span>
            <span style={{ color: 'var(--txt)', fontVariantNumeric: 'tabular-nums' }}>
              {weeks[displayWeekIdx] > 0 ? formatExact(weeks[displayWeekIdx]) : formatExact(0)}
            </span>
          </MotionDiv>
        </AnimatePresence>
      </div>

      <div className="desglose">
        <div className="tx-drow">
          <div className="tx-drow-l">
            <div className="drow-dot" style={{ background: 'var(--fin-income)' }} />
            Ingresos brutos
          </div>
          <div className="tx-drow-v" style={{ color: 'var(--fin-income)' }}>{formatExact(gross)}</div>
        </div>
        <div className="tx-drow">
          <div className="tx-drow-l">
            <div className="drow-dot" style={{ background: 'var(--fin-deduct)' }} />
            Retención en la fuente
          </div>
          <div className="tx-drow-v" style={{ color: 'var(--fin-deduct)' }}>−{formatExact(retencion)}</div>
        </div>
        <div className="tx-drow">
          <div className="tx-drow-l">
            <div className="drow-dot" style={{ background: 'var(--fin-reserve)' }} />
            PILA separada
          </div>
          <div className="tx-drow-v" style={{ color: 'var(--fin-reserve)' }}>−{formatExact(pila)}</div>
        </div>
        <div className="tx-drow" style={{ borderBottom: 'none' }}>
          <div className="tx-drow-l">
            <div className="drow-dot" style={{ background: 'var(--txt-2)' }} />
            Reserva declaración
          </div>
          <div className="tx-drow-v" style={{ color: 'var(--txt-2)' }}>−{formatExact(reserva)}</div>
        </div>
        <div className="dtotal">
          <div className="dtotal-l">Disponible real</div>
          <div className="dtotal-v" style={{ color: 'var(--txt)' }}>{formatExact(disponible)}</div>
        </div>
      </div>

      <button type="button" className="btn btn-secondary btn-full" onClick={() => { haptic.tap(); switchTab(1) }}>
        Ver pagos de este mes
      </button>
    </div>
  )
}
