import { useMemo, useState } from 'react'
import { useAppStore } from '../../../store/useAppStore'
import { toSafeDate } from '../../../lib/dateUtils'
import { formatCompact, formatExact } from '../../../lib/formatUtils'
import haptic from '../../../lib/haptics'
import AnimatedNumber from '../../ui/AnimatedNumber'
import DistributionBar from '../../ui/DistributionBar'
import DualBentoCard from '../../ui/DualBentoCard'
import StatusCard from '../../ui/StatusCard'

const MONTH_LABELS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

function KpiTile({ label, amount, valueColor, iconBg, iconColor, icon }) {
  return (
    <div
      className="kpi-mini-card"
      style={{ borderRadius: 18 }}
      title={formatExact(amount)}
    >
      <div className="kpi-mini-icon" style={{ background: iconBg, color: iconColor }}>
        {icon}
      </div>
      <div className="kpi-mini-label">{label}</div>
      <div className="kpi-mini-value" style={{ color: valueColor }}>
        <AnimatedNumber value={amount} format={formatCompact} />
      </div>
      <div
        style={{
          fontSize: 11,
          color: 'var(--txt-m)',
          marginTop: 3,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        <AnimatedNumber value={amount} format={formatExact} />
      </div>
    </div>
  )
}

export default function I4TotalGanado() {
  const { navigate, payments } = useAppStore()
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth()

  const yearPayments = useMemo(() => payments.filter((p) => {
    const d = toSafeDate(p.date)
    return d && d.getFullYear() === currentYear && p.type !== 'renta' && p.type !== 'pila'
  }), [payments, currentYear])

  const disponible = yearPayments.reduce((s, p) => s + (p.disponible || 0), 0)
  const bruto = yearPayments.reduce((s, p) => s + (p.gross || 0), 0)
  const totalRet = yearPayments.reduce((s, p) => s + (p.retencion || 0), 0)
  const totalPila = yearPayments.reduce((s, p) => s + (p.pila || 0), 0)
  const totalReserva = yearPayments.reduce((s, p) => s + (p.reserva || 0), 0)

  const pctDisp = bruto > 0 ? Math.round((disponible / bruto) * 100) : 0
  const pctRet = bruto > 0 ? Math.round((totalRet / bruto) * 100) : 0
  const pctPila = bruto > 0 ? Math.round((totalPila / bruto) * 100) : 0
  const pctRes = bruto > 0 ? Math.round((totalReserva / bruto) * 100) : 0

  const last6 = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => {
      const offset = 5 - i
      const d = new Date(currentYear, currentMonth - offset, 1)
      const mo = d.getMonth()
      const yr = d.getFullYear()
      const monthPayments = payments.filter((p) => {
        const pd = toSafeDate(p.date)
        return pd && pd.getMonth() === mo && pd.getFullYear() === yr
          && p.type !== 'pila' && p.type !== 'renta'
      })
      return {
        label: MONTH_LABELS[mo],
        bruto: monthPayments.reduce((s, p) => s + (p.gross || 0), 0),
        disponible: monthPayments.reduce((s, p) => s + (p.disponible || 0), 0),
        isCurrent: offset === 0,
      }
    })
  }, [payments, currentYear, currentMonth])

  const [chartMode, setChartMode] = useState('disponible') // 'bruto' | 'disponible'
  const maxVal = Math.max(...last6.map((m) => (chartMode === 'bruto' ? m.bruto : m.disponible)), 1)
  const [selectedBarIdx, setSelectedBarIdx] = useState(5)
  const selectedBar = selectedBarIdx !== null ? last6[selectedBarIdx] : null
  const hasData = yearPayments.length > 0

  if (!hasData) {
    return (
      <div className="q-body-inner">
        <StatusCard
          variant="empty"
          title="Sin ingresos este año"
          description="Registra tu primer pago para ver aquí el resumen de tus KPIs anuales."
          icon={(
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
            </svg>
          )}
          actions={(
            <button type="button" className="btn btn-primary btn-full" onClick={() => navigate('I2')}>
              Registrar un pago
            </button>
          )}
        />
      </div>
    )
  }

  return (
    <div className="q-body-inner">
      {/* ── Dual Stacked Bento Block ── */}
      <DualBentoCard
        topEyebrow={`Ingreso Bruto · ${currentYear}`}
        topValue={<AnimatedNumber value={bruto} format={formatExact} />}
        topSub={`${yearPayments.length} ${yearPayments.length === 1 ? 'pago registrado' : 'pagos registrados'} este año`}
        bottomEyebrow="Disponible Real"
        bottomValue={<AnimatedNumber value={disponible} format={formatExact} />}
        bottomSub={`De ${formatExact(bruto)} en ingresos brutos · ${pctDisp}% neto`}
        onBridgeClick={() => navigate('D2')}
      >
        {bruto > 0 && (
          <DistributionBar
            tone="dark"
            segments={[
              { key: 'disp', label: 'Disp.', pct: pctDisp, value: `${pctDisp}%`, color: 'var(--volt)' },
              ...(totalRet > 0 ? [{ key: 'ret', label: 'Ret.', pct: pctRet, value: `${pctRet}%`, color: '#F87171' }] : []),
              ...(totalPila > 0 ? [{ key: 'pila', label: 'PILA', pct: pctPila, value: `${pctPila}%`, color: '#FBBF24' }] : []),
              ...(totalReserva > 0 ? [{ key: 'res', label: 'Renta', pct: pctRes, value: `${pctRes}%`, color: 'rgba(255,255,255,0.55)' }] : []),
            ]}
          />
        )}
      </DualBentoCard>

      {/* ── Grid 2×2 de KPIs ── */}
      <div className="kpi-grid" style={{ gap: 8 }}>
        <KpiTile
          label={`Bruto ${currentYear}`}
          amount={bruto}
          valueColor="var(--txt)"
          iconBg="rgba(22, 163, 74, 0.10)"
          iconColor="var(--fin-income)"
          icon={(
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
            </svg>
          )}
        />

        <KpiTile
          label="Retenciones"
          amount={totalRet}
          valueColor={totalRet > 0 ? 'var(--fin-deduct)' : 'var(--txt-m)'}
          iconBg="rgba(220, 38, 38, 0.10)"
          iconColor="var(--fin-deduct)"
          icon={(
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M9 14l-4-4 4-4m7 8l4-4-4-4" />
            </svg>
          )}
        />

        <KpiTile
          label="PILA reservada"
          amount={totalPila}
          valueColor={totalPila > 0 ? 'var(--fin-reserve)' : 'var(--txt-m)'}
          iconBg="rgba(217, 119, 6, 0.12)"
          iconColor="var(--fin-reserve)"
          icon={(
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          )}
        />

        <KpiTile
          label="Reserva renta"
          amount={totalReserva}
          valueColor="var(--txt)"
          iconBg="rgba(51, 65, 85, 0.10)"
          iconColor="var(--txt-2)"
          icon={(
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11" />
            </svg>
          )}
        />
      </div>

      {/* ── Mini chart — bruto / disponible mensual (últimos 6 meses) ── */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
          <div>
            <div className="card-title" style={{ color: 'var(--txt)' }}>
              {chartMode === 'bruto' ? 'Bruto mensual' : 'Disponible mensual'}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12, color: 'var(--txt-m)' }}>Últimos 6 meses</span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 9999,
                  background: 'var(--fin-income-dim, rgba(22, 163, 74, 0.12))',
                  color: 'var(--fin-income)',
                }}
              >
                Te queda libre el {pctDisp}%
              </span>
            </div>
          </div>
          <div
            role="tablist"
            aria-label="Métrica del gráfico"
            style={{
              display: 'inline-flex',
              padding: 3,
              borderRadius: 9999,
              background: 'var(--surf-1)',
              border: '1px solid var(--border)',
              gap: 2,
            }}
          >
            {[
              { id: 'bruto', label: 'Bruto' },
              { id: 'disponible', label: 'Disponible' },
            ].map((opt) => {
              const active = chartMode === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    haptic.selection()
                    setChartMode(opt.id)
                  }}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 9999,
                    border: 'none',
                    background: active ? 'var(--txt)' : 'transparent',
                    color: active ? 'var(--txt-inv)' : 'var(--txt-m)',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="i4-bar-chart" style={{ gridTemplateColumns: 'repeat(6, 1fr)' }}>
          {last6.map((m, i) => {
            const isSelected = selectedBarIdx === i
            const barVal = chartMode === 'bruto' ? m.bruto : m.disponible
            return (
              <button
                key={i}
                type="button"
                className={`i4-bar-col${m.isCurrent ? ' i4-bar-col--current' : ''}`}
                aria-pressed={isSelected}
                aria-label={`${m.label}: ${formatExact(barVal)}`}
                onClick={() => {
                  haptic.selection()
                  setSelectedBarIdx(isSelected ? null : i)
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  opacity: selectedBarIdx !== null && !isSelected ? 0.55 : 1,
                  transition: 'opacity 160ms ease',
                }}
              >
                <div className="i4-bar-value">
                  {barVal > 0 ? formatCompact(barVal).replace('$', '') : ''}
                </div>
                <div className="i4-bar-track" style={{ height: 72 }}>
                  <div
                    className="i4-bar-fill"
                    style={{ height: `${Math.max(barVal > 0 ? 4 : 0, (barVal / maxVal) * 100)}%` }}
                  />
                </div>
                <div className="i4-bar-lbl">{m.label}</div>
              </button>
            )
          })}
        </div>

        {selectedBar && (
          <div
            style={{
              marginTop: 12,
              padding: '8px 12px',
              borderRadius: 12,
              background: 'var(--surf-1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 12.5,
            }}
          >
            <span style={{ color: 'var(--txt-m)', fontWeight: 600 }}>
              {chartMode === 'bruto' ? 'Bruto' : 'Disponible'} · {selectedBar.label}
            </span>
            <span style={{ color: 'var(--txt)', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
              {formatExact(chartMode === 'bruto' ? selectedBar.bruto : selectedBar.disponible)}
            </span>
          </div>
        )}
      </div>

      {/* ── Movimientos del año ── */}
      <div className="card">
        <div className="tx-drow" style={{ borderBottom: 'none', padding: 0, alignItems: 'center' }}>
          <span className="tx-drow-l" style={{ color: 'var(--txt-m)' }}>
            Pagos registrados {currentYear}
          </span>
          <span className="tx-drow-v" style={{ fontWeight: 700, color: 'var(--txt)' }}>
            {yearPayments.length}
          </span>
        </div>
      </div>

      <button type="button" className="btn btn-ghost btn-full" onClick={() => navigate('A3')}>
        Ver resumen anual →
      </button>
    </div>
  )
}
