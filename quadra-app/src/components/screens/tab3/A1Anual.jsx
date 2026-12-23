import { useMemo, useState } from 'react'
import { useAppStore } from '../../../store/useAppStore'
import { formatCompact, formatExact } from '../../../lib/formatUtils'
import { formatShortMonthDay } from '../../../lib/dateUtils'
import { DIAN_DATES } from '../../../lib/notifications'
import { useCountUp } from '../../../lib/useCountUp'
import AnnualIncomeChart from '../../ui/AnnualIncomeChart'
import { IconCalendar, IconTrendingUp } from '../../ui/Icons'

const MONTH_LABELS_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

export default function A1Anual() {
  const { monthlyData, payments, kpis, navigate, setSelectedAnnualMonth } = useAppStore()

  const currentYear = new Date().getFullYear()
  const currentMonth = new Date().getMonth() // 0-11
  const [metric, setMetric] = useState('gross') // 'gross' | 'net'
  const [selectedIdx, setSelectedIdx] = useState(() => {
    const active = monthlyData.findIndex((m) => m.current)
    return active >= 0 ? active : currentMonth
  })

  const netByMonth = useMemo(() => {
    const totals = Array(12).fill(0)
    payments
      .filter((p) => p.type !== 'pila' && p.type !== 'renta' && p.date)
      .forEach((p) => {
        const d = new Date(`${p.date}T12:00:00`)
        if (d.getFullYear() === currentYear) {
          totals[d.getMonth()] += p.disponible ?? p.gross ?? 0
        }
      })
    return totals
  }, [payments, currentYear])

  const activeSeries = useMemo(
    () => monthlyData.map((m, i) => (metric === 'gross' ? m.amount : (m.projected ? 0 : netByMonth[i]))),
    [monthlyData, metric, netByMonth]
  )

  const ytdGross = kpis?.ytd || 0
  const ytdNet = useMemo(() => netByMonth.reduce((sum, v) => sum + v, 0), [netByMonth])
  const heroTotal = metric === 'gross' ? ytdGross : ytdNet

  const realMonths = monthlyData.filter((m) => !m.projected && m.amount > 0)
  const mesesConIngresos = realMonths.length || 1
  const mesesActivosCount = realMonths.length

  const bestMonthIdx = activeSeries.reduce(
    (bestIdx, val, i) => (val > (activeSeries[bestIdx] || 0) ? i : bestIdx),
    -1
  )

  const promedio = heroTotal / mesesConIngresos
  const proyeccion = promedio * 12

  const animHeroTotal = useCountUp(heroTotal, 320)
  const animPromedio = useCountUp(promedio, 320)
  const animProyeccion = useCountUp(proyeccion, 320)
  const animBestVal = useCountUp(bestMonthIdx >= 0 ? activeSeries[bestMonthIdx] : 0, 320)

  const firstMonthIdx = monthlyData.findIndex((m) => m.amount > 0)
  const rangoLabel = firstMonthIdx >= 0
    ? `${MONTH_LABELS_SHORT[firstMonthIdx]} – ${MONTH_LABELS_SHORT[currentMonth]} ${currentYear} · ${mesesActivosCount} ${mesesActivosCount === 1 ? 'mes' : 'meses'}`
    : `${currentYear}`

  const yearPct = Math.round(((currentMonth + 1) / 12) * 100)
  const realPct = Math.round((mesesActivosCount / 12) * 100)

  const nextDianLabel = useMemo(() => {
    const todayKey = new Date().toISOString().slice(0, 10)
    const next = DIAN_DATES.find((d) => d.date >= todayKey)
    return next ? `Próx: ${formatShortMonthDay(next.date)}` : 'Sin vencimientos'
  }, [])

  const reservaRentaVal = kpis?.reservadoRenta || 0

  return (
    <div className="q-body-inner">
      {/* Annual KPI Hero Card */}
      <div className="hero-card hero-card--viewport mb5">
        <div className="hero-card-header">
          <div className="hero-eye" style={{ marginBottom: 0 }}>
            {metric === 'gross' ? `Ingresos ${currentYear}` : `Disponible ${currentYear}`}
          </div>
          <span className="hero-year-tag">{currentYear}</span>
        </div>

        <div className="hero-card-kpi">
          <div className="hero-amount">
            {heroTotal > 0 ? formatExact(animHeroTotal) : '$0'}
          </div>
          <div className="hero-kpi-sublabel">
            {metric === 'gross' ? 'Ingreso bruto acumulado' : 'Disponible neto acumulado'}
          </div>
          <div className="hero-sub" style={{ marginBottom: 0 }}>{rangoLabel}</div>
        </div>

        {/* Year progress bar — clarified dual metric */}
        <div className="hero-year-progress">
          <div className="hero-year-progress-head">
            <span className="hero-year-progress-lbl">
              Meses activos: {mesesActivosCount}/12
            </span>
            <span className="hero-year-progress-meta" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
              {MONTH_LABELS_SHORT[currentMonth]} · {yearPct}% del año
            </span>
          </div>
          <div className="hero-year-bar-wrap">
            <div className="hero-year-bar-track" style={{ height: 6 }}>
              <div className="hero-year-bar-calendar" style={{ width: `${yearPct}%` }} />
              <div className="hero-year-bar-fill" style={{ width: `${realPct}%` }} />
              <div className="hero-year-bar-dot" style={{ left: `${yearPct}%`, width: 12, height: 12, border: 'none' }} />
            </div>
          </div>
          <div className="hero-month-dots" role="group" aria-label="Selector rápido de meses">
            {monthlyData.map((m, i) => {
              const hasFunds = !m.projected && m.amount > 0
              const isCurrent = i === currentMonth
              const isSelected = i === selectedIdx
              const isFuture = i > currentMonth
              return (
                <button
                  key={i}
                  type="button"
                  className={[
                    'hero-month-dot',
                    'hero-month-dot-btn',
                    hasFunds ? 'hero-month-dot--filled' : '',
                    isCurrent ? 'hero-month-dot--current' : '',
                    isSelected ? 'hero-month-dot--selected' : '',
                  ].filter(Boolean).join(' ')}
                  style={{ ...(isFuture ? { opacity: 0.45 } : {}) }}
                  onClick={() => setSelectedIdx(i)}
                  aria-label={`${MONTH_LABELS_SHORT[i]}${hasFunds ? ': ' + formatCompact(activeSeries[i]) : ''}`}
                  aria-pressed={isSelected}
                />
              )
            })}
          </div>
          <div className="hero-year-bar-labels">
            <span>Ene</span>
            <span>{realPct}% con ingresos</span>
            <span>Dic</span>
          </div>
        </div>

        {/* Stats grid 3 columns */}
        {heroTotal > 0 ? (
          <div className="hero-stats-grid">
            <div className="hero-stat">
              <div className="hero-stat-lbl">Mejor mes</div>
              <div className="hero-stat-val hero-stat-val--income">
                {bestMonthIdx >= 0 ? MONTH_LABELS_SHORT[bestMonthIdx] : '—'}
              </div>
              {bestMonthIdx >= 0 && (
                <div className="hero-stat-sub hero-stat-sub--income">
                  {formatCompact(animBestVal)}
                </div>
              )}
            </div>
            <div className="hero-stat">
              <div className="hero-stat-lbl">Promedio</div>
              <div className="hero-stat-val">{formatCompact(animPromedio)}</div>
            </div>
            <div className="hero-stat hero-stat--highlight">
              <div className="hero-stat-lbl">Proyección</div>
              <div className="hero-stat-val hero-stat-val--projection">{formatCompact(animProyeccion)}</div>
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

      {/* Interactive Dynamic Chart — grouped right below Hero */}
      <AnnualIncomeChart
        monthlyData={monthlyData}
        payments={payments}
        currentYear={currentYear}
        metric={metric}
        onMetricChange={setMetric}
        selectedIdx={selectedIdx}
        onSelectIdx={setSelectedIdx}
        onOpenMonth={(monthIndex) => {
          setSelectedAnnualMonth(monthIndex)
          navigate('A2')
        }}
      />

      {/* Bento 2x2 Tools Grid */}
      <div className="cta-group mb5">
        <div className="cta-group-label">Herramientas</div>

        <div className="a1-bento-grid">
          <button type="button" className="a1-bento-tile is-lime" onClick={() => navigate('A6')}>
            <div className="a1-bento-top">
              <span className="a1-tool-icon a1-tool-icon--volt" aria-hidden="true">
                <IconTrendingUp />
              </span>
              <span className="d1c-bento-arrow" aria-hidden="true">›</span>
            </div>
            <div>
              <div className="a1-bento-title">Proyectar ingreso</div>
              <div className="a1-bento-meta">Simulador</div>
            </div>
          </button>

          <button type="button" className="a1-bento-tile" onClick={() => navigate('D4')}>
            <div className="a1-bento-top">
              <span className="a1-tool-icon a1-tool-icon--amber" aria-hidden="true">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11" /></svg>
              </span>
              <span className="d1c-bento-arrow" aria-hidden="true">›</span>
            </div>
            <div>
              <div className="a1-bento-title">Reserva renta</div>
              <div className="a1-bento-meta">{reservaRentaVal > 0 ? formatCompact(reservaRentaVal) : 'Activa'}</div>
            </div>
          </button>

          <button type="button" className="a1-bento-tile" onClick={() => navigate('A8')}>
            <div className="a1-bento-top">
              <span className="a1-tool-icon a1-tool-icon--slate" aria-hidden="true">
                <IconCalendar />
              </span>
              <span className="d1c-bento-arrow" aria-hidden="true">›</span>
            </div>
            <div>
              <div className="a1-bento-title">Calendario DIAN</div>
              <div className="a1-bento-meta">{nextDianLabel}</div>
            </div>
          </button>

          <button type="button" className="a1-bento-tile" onClick={() => navigate('A3')}>
            <div className="a1-bento-top">
              <span className="a1-tool-icon a1-tool-icon--slate" aria-hidden="true">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="8" y1="13" x2="16" y2="13" />
                  <line x1="8" y1="17" x2="13" y2="17" />
                </svg>
              </span>
              <span className="d1c-bento-arrow" aria-hidden="true">›</span>
            </div>
            <div>
              <div className="a1-bento-title">Desglose anual</div>
              <div className="a1-bento-meta">Resumen fiscal</div>
            </div>
          </button>
        </div>
      </div>
    </div>
  )
}
