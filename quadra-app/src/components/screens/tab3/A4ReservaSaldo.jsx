import { useAppStore } from '../../../store/useAppStore'
import { toSafeDate } from '../../../lib/dateUtils'
import { formatExact } from '../../../lib/formatUtils'
import { calcularMetaRenta } from '../../../lib/calculadoraFinanciera'

export default function A4ReservaSaldo() {
  const { navigate, payments, kpis, profile } = useAppStore()
  const currentYear = new Date().getFullYear()
  const incomePayments = payments.filter((payment) => {
    if (payment.type === 'pila' || payment.type === 'renta' || !payment.date) return false
    const date = toSafeDate(payment.date)
    return date && date.getFullYear() === currentYear
  })

  const reserveTotal = Math.max(0, kpis?.reservadoRenta || 0)
  const monthsWithReserve = new Set(
    incomePayments.filter((p) => (p.reserva || 0) > 0).map((p) => toSafeDate(p.date)?.getMonth())
  ).size
  const { metaRenta: target } = calcularMetaRenta(kpis?.ytd || 0, profile, kpis?.retencionesYTD || 0)
  const roundedTarget = Math.max(0, Math.round(target))
  const progress = roundedTarget > 0
    ? Math.min(100, Math.round((reserveTotal / roundedTarget) * 100))
    : (reserveTotal > 0 ? 100 : 0)
  const remaining = Math.max(0, roundedTarget - reserveTotal)
  const dueLabel = `Ago ${currentYear}`

  return (
    <div className="q-body-inner">
      <div className="hero-card">
        <div className="hero-eye">Saldo reserva declaración</div>
        <div className="hero-amount">{formatExact(reserveTotal)}</div>
        <div className="hero-sub">
          {monthsWithReserve > 0
            ? `${monthsWithReserve} ${monthsWithReserve === 1 ? 'mes con ahorro' : 'meses con ahorro'} · actualización al día`
            : 'Empieza a separar renta para ver tu progreso aquí'}
        </div>

        <div style={{ marginTop: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 500, color: 'rgba(255,255,255,0.68)' }}>
              Progreso de la meta anual
            </span>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#B8F200', fontVariantNumeric: 'tabular-nums' }}>
              {progress}%
            </span>
          </div>
          <div style={{ height: 6, background: 'rgba(255,255,255,0.14)', borderRadius: 9999, overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                width: `${progress}%`,
                background: '#B8F200',
                borderRadius: 9999,
                transition: 'width 0.7s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          </div>
        </div>

        <div className="hero-breakdown">
          <div>
            <div className="hero-bk-lbl">Meta sugerida</div>
            <div className="hero-bk-val">{formatExact(roundedTarget)}</div>
          </div>
          <div>
            <div className="hero-bk-lbl">Progreso</div>
            <div className="hero-bk-val">{progress}%</div>
          </div>
          <div>
            <div className="hero-bk-lbl">Vence</div>
            <div className="hero-bk-val">{dueLabel}</div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-title" style={{ marginBottom: 8 }}>Detalle de tu reserva</div>
        <div>
          <div className="tx-drow">
            <span className="tx-drow-l">Meses con ahorro</span>
            <span className="tx-drow-v">{monthsWithReserve}</span>
          </div>
          <div className="tx-drow">
            <span className="tx-drow-l">Meta anual estimada</span>
            <span className="tx-drow-v">{formatExact(roundedTarget)}</span>
          </div>
          <div className="tx-drow">
            <span className="tx-drow-l">Pendiente por reservar</span>
            <span className="tx-drow-v" style={{ color: 'var(--txt-2)' }}>{formatExact(remaining)}</span>
          </div>
          <div className="tx-drow">
            <span className="tx-drow-l">Fecha estimada declaración</span>
            <span className="tx-drow-v">{dueLabel}</span>
          </div>
        </div>
      </div>

      <button type="button" className="btn btn-primary btn-full" onClick={() => navigate('A5')}>
        Ver proyección
      </button>
      <button type="button" className="btn btn-secondary btn-full" onClick={() => navigate('D4')}>
        Cómo optimizar mi renta
      </button>
    </div>
  )
}
