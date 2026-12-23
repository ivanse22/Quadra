import { useAppStore } from '../../../store/useAppStore'
import { toSafeDate } from '../../../lib/dateUtils'
import { formatCompact, formatExact } from '../../../lib/formatUtils'
import DistributionBar from '../../ui/DistributionBar'
import StatusCard from '../../ui/StatusCard'

const MONTH_LABELS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
const MONTH_LABELS_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

export default function A2Mensual() {
  const { navigate, switchTab, payments, selectedAnnualMonth } = useAppStore()
  const currentYear = new Date().getFullYear()
  const monthIndex = selectedAnnualMonth ?? new Date().getMonth()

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
              <button type="button" className="btn btn-primary btn-full" onClick={() => navigate('I2')}>
                + Registrar un pago
              </button>
              <button type="button" className="btn btn-secondary btn-full" onClick={() => switchTab(1)}>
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
      <div className="hero-card">
        <div className="hero-eye">Disponible real · {MONTH_LABELS[monthIndex]}</div>
        <div className="hero-amount">{formatExact(disponible)}</div>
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
            const isPeak = idx === peakWeekIdx && val > 0
            return (
              <div
                key={idx}
                className={`bar-col ${isPeak ? 'is-selected' : 'is-dimmed'}`}
                style={{ cursor: 'default', minWidth: 0 }}
              >
                <div className="ych-bar-val">
                  {isPeak ? formatCompact(val) : ''}
                </div>
                <div className="bar-track" style={{ height: 96, maxWidth: 28, margin: '0 auto' }}>
                  <div className="bar-fill ych-bar-fill" style={{ height: `${hPct}%` }} />
                </div>
                <div className="bar-lbl">Sem {idx + 1}</div>
              </div>
            )
          })}
        </div>
        <div
          style={{
            marginTop: 12,
            paddingTop: 10,
            borderTop: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 12.5,
            fontWeight: 600,
          }}
        >
          <span style={{ color: 'var(--txt-m)' }}>Total bruto del mes</span>
          <span style={{ color: 'var(--txt)', fontVariantNumeric: 'tabular-nums' }}>{formatExact(gross)}</span>
        </div>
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

      <button type="button" className="btn btn-secondary btn-full" onClick={() => switchTab(1)}>
        Ver pagos de este mes
      </button>
    </div>
  )
}
