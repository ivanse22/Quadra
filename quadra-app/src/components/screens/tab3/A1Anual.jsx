import { useAppStore } from '../../../store/useAppStore'
import { formatCompact, formatExact } from '../../../lib/formatUtils'
const MONTH_LABELS_SHORT = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']

export default function A1Anual() {
  const { monthlyData, kpis, navigate, setSelectedAnnualMonth } = useAppStore()
  const max = Math.max(...monthlyData.map(m => m.amount), 1)

  const ytd = kpis?.ytd || 0
  const currentYear = new Date().getFullYear()
  const currentMonth = new Date().getMonth() // 0-11

  const realMonths = monthlyData.filter(m => !m.projected && m.amount > 0)
  const mesesConIngresos = realMonths.length || 1

  const bestMonthIdx = monthlyData.reduce((bestIdx, m, i) => m.amount > (monthlyData[bestIdx]?.amount || 0) ? i : bestIdx, -1)

  const promedio = ytd / mesesConIngresos
  const proyeccion = promedio * 12

  const firstMonthIdx = monthlyData.findIndex(m => m.amount > 0)
  const rangoLabel = firstMonthIdx >= 0
    ? `${MONTH_LABELS_SHORT[firstMonthIdx]} – ${MONTH_LABELS_SHORT[currentMonth]} ${currentYear} · ${mesesConIngresos} ${mesesConIngresos === 1 ? 'mes' : 'meses'}`
    : `${currentYear}`

  // Year progress (Zone C)
  const yearPct   = Math.round(((currentMonth + 1) / 12) * 100)
  const realPct   = Math.round((mesesConIngresos / 12) * 100)

  return (
    <div className="q-body-inner">
      {/* Annual KPI Hero Card */}
      <div className="hero-card hero-card--viewport mb5">

        {/* Zone A — Eyebrow */}
        <div className="hero-card-header">
          <div className="hero-eye" style={{ marginBottom: 0 }}>Ingresos {currentYear}</div>
          <span className="hero-year-tag">{currentYear}</span>
        </div>

        {/* Zone B — KPI principal (grows to fill vertical space) */}
        <div className="hero-card-kpi">
          <div className="hero-amount">
            {ytd > 0 ? formatExact(ytd) : '$0'}
          </div>
          <div className="hero-kpi-sublabel">Ingreso bruto acumulado</div>
          <div className="hero-sub" style={{ marginBottom: 0 }}>{rangoLabel}</div>
        </div>

        {/* Zone C — Year progress bar */}
        <div className="hero-year-progress">
          <div className="hero-year-progress-head">
            <span className="hero-year-progress-lbl">Avance del año</span>
            <span className="hero-year-progress-meta">
              {MONTH_LABELS_SHORT[currentMonth]} · {currentMonth + 1}/12 meses
            </span>
          </div>
          <div className="hero-year-bar-wrap">
            <div className="hero-year-bar-track" style={{ height: 6 }}>
              <div className="hero-year-bar-calendar" style={{ width: `${yearPct}%` }} />
              <div className="hero-year-bar-fill" style={{ width: `${realPct}%` }} />
              <div className="hero-year-bar-dot" style={{ left: `${yearPct}%`, width: 12, height: 12, border: 'none' }} />
            </div>
          </div>
          <div className="hero-month-dots">
            {monthlyData.map((m, i) => {
              const hasFunds  = !m.projected && m.amount > 0
              const isCurrent = i === currentMonth
              const isFuture  = i > currentMonth
              return (
                <div
                  key={i}
                  className={[
                    'hero-month-dot',
                    hasFunds  ? 'hero-month-dot--filled'  : '',
                    isCurrent ? 'hero-month-dot--current' : '',
                  ].filter(Boolean).join(' ')}
                  style={{ border: 'none', ...(isFuture ? { opacity: 0.45 } : {}) }}
                  title={`${MONTH_LABELS_SHORT[i]}${hasFunds ? ': ' + formatCompact(m.amount) : ''}`}
                />
              )
            })}
          </div>
          <div className="hero-year-bar-labels">
            <span>Ene</span>
            <span>{yearPct}% del año</span>
            <span>Dic</span>
          </div>
        </div>

        {/* Zone D — Stats grid 3 columns */}
        {ytd > 0 ? (
          <div className="hero-stats-grid">
            <div className="hero-stat">
              <div className="hero-stat-lbl">Mejor mes</div>
              <div className="hero-stat-val hero-stat-val--income">
                {bestMonthIdx >= 0 ? MONTH_LABELS_SHORT[bestMonthIdx] : '—'}
              </div>
              {bestMonthIdx >= 0 && (
                <div className="hero-stat-sub hero-stat-sub--income">
                  {formatCompact(monthlyData[bestMonthIdx].amount)}
                </div>
              )}
            </div>
            <div className="hero-stat">
              <div className="hero-stat-lbl">Promedio</div>
              <div className="hero-stat-val">{formatCompact(promedio)}</div>
            </div>
            <div className="hero-stat hero-stat--highlight">
              <div className="hero-stat-lbl">Proyección</div>
              <div className="hero-stat-val hero-stat-val--projection">{formatCompact(proyeccion)}</div>
            </div>
          </div>
        ) : (
          <div
            className="hero-empty-hint"
            style={{ color: 'rgba(255, 255, 255, 0.72)', borderTopColor: 'rgba(255, 255, 255, 0.12)' }}
          >
            Registra tu primer ingreso para ver estadísticas
          </div>
        )}
      </div>

      <div className="cta-group mb5">
        <div className="cta-group-label">Herramientas</div>
        <button type="button" className="year-projection-cta year-projection-cta--compact" onClick={() => navigate('A6')}>
          <span className="year-projection-cta-title">Proyectar mi ingreso</span>
        </button>
        <button type="button" className="year-projection-cta year-projection-cta--compact" onClick={() => navigate('D4')}>
          <span className="year-projection-cta-title">Ver reserva para renta</span>
        </button>
        <button type="button" className="year-projection-cta year-projection-cta--compact" onClick={() => navigate('A8')}>
          <span className="year-projection-cta-title">Ver calendario</span>
        </button>
      </div>

      {/* Bar chart — redesigned card */}
      <div className="card mb5 year-chart-card">
        <div className="year-chart-head">
          <div className="card-title">Ingresos brutos por mes</div>
          <div className="year-chart-sub">Comparativo {currentYear}</div>
        </div>
        <div className="year-chart-scroll">
          <div className="bar-chart">
            {monthlyData.map((m, i) => {
              const percent = m.amount > 0 ? Math.max(Math.round((m.amount / max) * 100), 8) : 0
              const isActive = m.current
              const isProjEmpty = m.projected && m.amount === 0
              return (
                <button
                  key={i}
                  type="button"
                  className={`bar-col${isActive ? ' is-active' : ''}`}
                  style={isProjEmpty ? { opacity: 0.58 } : undefined}
                  onClick={() => {
                    if (m.projected) return
                    setSelectedAnnualMonth(i)
                    navigate('A2')
                  }}
                  disabled={m.projected}
                  aria-label={`${m.month}: ${m.amount > 0 ? formatCompact(m.amount) : 'Proyectado'}`}
                >
                  <div className="bar-value">{m.amount > 0 ? formatCompact(m.amount) : ''}</div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ height: `${percent}%` }} />
                  </div>
                  <div className="bar-lbl">{m.month}</div>
                </button>
              )
            })}
          </div>
        </div>
        <div className="year-chart-legend">
          <span className="year-chart-chip"><span className="year-chart-dot real" style={{ width: 6, height: 6, borderRadius: 9999 }} />Real</span>
          <span className="year-chart-chip"><span className="year-chart-dot active" style={{ width: 6, height: 6, borderRadius: 9999 }} />Mes actual</span>
          <span className="year-chart-chip"><span className="year-chart-dot projected" style={{ width: 6, height: 6, borderRadius: 9999 }} />Proyectado</span>
        </div>
      </div>

      <button type="button" className="btn btn-secondary btn-full" onClick={() => navigate('A3')}>Ver resumen anual</button>
    </div>
  )
}
