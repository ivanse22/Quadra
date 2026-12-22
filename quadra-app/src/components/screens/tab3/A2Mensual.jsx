import { useAppStore } from '../../../store/useAppStore'
import { toSafeDate } from '../../../lib/dateUtils'
import { formatExact } from '../../../lib/formatUtils'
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
            <div className="drow-dot" style={{ background: '#D97706' }} />
            PILA separada
          </div>
          <div className="tx-drow-v" style={{ color: '#D97706' }}>−{formatExact(pila)}</div>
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
