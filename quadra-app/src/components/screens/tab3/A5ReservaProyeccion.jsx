import { useState } from 'react'
import { useAppStore } from '../../../store/useAppStore'
import { formatCompact, formatExact } from '../../../lib/formatUtils'
import haptic from '../../../lib/haptics'
import DistributionBar from '../../ui/DistributionBar'
import StatusCard from '../../ui/StatusCard'

const MONTH_LABELS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

export default function A5ReservaProyeccion() {
  const { navigate, payments, kpis } = useAppStore()
  const [extraMonthly, setExtraMonthly] = useState(0)
  const currentYear = new Date().getFullYear()
  const startMonth = new Date().getMonth() + 1
  const reserveBase = Math.max(0, kpis?.reservadoRenta || 0)

  const reservePayments = payments.filter((payment) => (
    payment.type !== 'pila' && payment.type !== 'renta' && Number(payment.reserva || 0) > 0
  ))
  const averageReserve = reservePayments.length > 0
    ? reservePayments.reduce((sum, payment) => sum + (payment.reserva || 0), 0) / reservePayments.length
    : 0
  const monthlyReserve = Math.max(Math.round(averageReserve), 0)
  const effectiveMonthly = monthlyReserve + extraMonthly

  const projectionRows = Array.from({ length: Math.max(0, 8 - startMonth) }, (_, index) => {
    const monthIndex = startMonth + index
    return {
      label: `${MONTH_LABELS[monthIndex]} ${currentYear}`,
      amount: effectiveMonthly,
    }
  }).slice(0, 4)

  const projectedAdded = projectionRows.reduce((sum, row) => sum + row.amount, 0)
  const projectedTotal = reserveBase + projectedAdded

  if (monthlyReserve === 0 && reserveBase === 0) {
    return (
      <div className="q-body-inner">
        <StatusCard
          variant="empty"
          eyebrow={`Proyección ${currentYear}`}
          title="Sin reservas para proyectar"
          description="Cuando registres ingresos con reserva de renta, aquí verás cuánto acumularás mes a mes hasta agosto."
          icon={(
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
              <polyline points="17 6 23 6 23 12" />
            </svg>
          )}
          actions={(
            <>
              <button type="button" className="btn btn-primary btn-full" onClick={() => navigate('I2')}>
                + Registrar un pago
              </button>
              <button type="button" className="btn btn-secondary btn-full" onClick={() => navigate('A4')}>
                Ver saldo actual
              </button>
            </>
          )}
        />
      </div>
    )
  }

  const basePct = projectedTotal > 0 ? Math.round((reserveBase / projectedTotal) * 100) : 0
  const addedPct = projectedTotal > 0 ? Math.max(0, 100 - basePct) : 0

  return (
    <div className="q-body-inner">
      <div className="hero-card">
        <div className="hero-eye">Proyección reserva declaración</div>
        <div className="hero-amount">{formatExact(projectedTotal)}</div>
        <div className="hero-sub">
          {projectionRows.length > 0 && effectiveMonthly > 0
            ? `Estimado para ${projectionRows[projectionRows.length - 1].label} · ritmo de ${formatExact(effectiveMonthly)}/mes`
            : projectionRows.length > 0
              ? `Saldo actual estimado hasta ${projectionRows[projectionRows.length - 1].label}`
              : 'Ya tienes cubierta la proyección principal de este año'}
        </div>
        {projectedTotal > 0 && projectedAdded > 0 && (
          <div style={{ marginTop: 14 }}>
            <DistributionBar
              tone="dark"
              segments={[
                ...(reserveBase > 0 ? [{ key: 'base', label: 'Actual', pct: basePct, value: `${basePct}%`, color: 'rgba(255,255,255,0.50)' }] : []),
                { key: 'added', label: 'Proyectado', pct: addedPct, value: `${addedPct}%`, color: '#B8F200' },
              ]}
            />
          </div>
        )}
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span className="card-title" style={{ margin: 0 }}>Aporte extra mensual</span>
          <strong style={{ fontSize: 14, color: 'var(--txt)', fontVariantNumeric: 'tabular-nums' }}>
            +{formatExact(extraMonthly)}
          </strong>
        </div>
        <input
          type="range"
          className="d2-sim-slider"
          min={0}
          max={2000000}
          step={50000}
          value={extraMonthly}
          onChange={(e) => {
            haptic.selection()
            setExtraMonthly(Number(e.target.value))
          }}
          aria-label="Aporte extra mensual"
          style={{
            background: `linear-gradient(to right, #B8F200 0%, #B8F200 ${(extraMonthly / 2000000) * 100}%, var(--surf-2) ${(extraMonthly / 2000000) * 100}%, var(--surf-2) 100%)`,
          }}
        />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={extraMonthly <= 0}
            onClick={() => {
              haptic.selection()
              setExtraMonthly((v) => Math.max(0, v - 100000))
            }}
          >
            −$100k
          </button>
          <span style={{ fontSize: 11.5, color: 'var(--txt-m)', fontVariantNumeric: 'tabular-nums' }}>
            Base {formatCompact(monthlyReserve)} + extra {formatCompact(extraMonthly)}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={extraMonthly >= 2000000}
            onClick={() => {
              haptic.selection()
              setExtraMonthly((v) => Math.min(2000000, v + 100000))
            }}
          >
            +$100k
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-title" style={{ marginBottom: 8 }}>Aportes estimados</div>
        <div>
          {projectionRows.length > 0 ? projectionRows.map((row) => (
            <div key={row.label} className="tx-drow">
              <span className="tx-drow-l">{row.label}</span>
              <span className="tx-drow-v" style={{ color: 'var(--fin-income)' }}>+{formatExact(row.amount)}</span>
            </div>
          )) : (
            <div className="tx-drow">
              <span className="tx-drow-l">Sin meses restantes por proyectar</span>
              <span className="tx-drow-v">{formatExact(reserveBase)}</span>
            </div>
          )}
        </div>
        <div className="dtotal">
          <span className="dtotal-l">Total proyectado</span>
          <span className="dtotal-v" style={{ color: 'var(--txt)' }}>{formatExact(projectedTotal)}</span>
        </div>
      </div>

      <button type="button" className="btn btn-secondary btn-full" onClick={() => navigate('A4')}>
        Ver saldo actual
      </button>
    </div>
  )
}
