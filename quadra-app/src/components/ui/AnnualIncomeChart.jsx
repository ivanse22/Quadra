import { useCallback, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { formatCompact, formatExact } from '../../lib/formatUtils'
import { useCountUp } from '../../lib/useCountUp'
import haptic from '../../lib/haptics'

const MotionDiv = motion.div

const MONTHS_LONG = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

/**
 * Generates a smooth cubic Bézier SVG path (Catmull-Rom spline) through points.
 */
const buildSmoothPath = (pts) => {
  if (!pts.length) return ''
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`
  let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[Math.min(pts.length - 1, i + 2)]
    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = p1.y + (p2.y - p0.y) / 6
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = p2.y - (p3.y - p1.y) / 6
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`
  }
  return d
}

/**
 * Interactive annual income chart with Bar & Trend (SVG) modes,
 * Gross/Net metric switch, average benchmark line, and touch scrubbing.
 */
export default function AnnualIncomeChart({
  monthlyData,
  payments = [],
  currentYear,
  onOpenMonth,
  metric: controlledMetric,
  onMetricChange,
  selectedIdx: controlledIdx,
  onSelectIdx,
}) {
  const currentMonth = new Date().getMonth()
  const [chartMode, setChartMode] = useState('bars') // 'bars' | 'trend'
  const [internalMetric, setInternalMetric] = useState('gross')
  const [internalIdx, setInternalIdx] = useState(() => {
    const active = monthlyData.findIndex((m) => m.current)
    return active >= 0 ? active : currentMonth
  })
  const [isScrubbing, setIsScrubbing] = useState(false)

  const metric = controlledMetric ?? internalMetric
  const setMetric = useCallback((next) => {
    if (onMetricChange) onMetricChange(next)
    else setInternalMetric(next)
  }, [onMetricChange])

  const selectedIdx = controlledIdx ?? internalIdx
  const setSelectedIdx = useCallback((updater) => {
    const next = typeof updater === 'function' ? updater(selectedIdx) : updater
    if (onSelectIdx) onSelectIdx(next)
    else setInternalIdx(next)
  }, [onSelectIdx, selectedIdx])

  const plotRef = useRef(null)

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

  const series = useMemo(() => {
    return monthlyData.map((m, i) => ({
      ...m,
      index: i,
      value: metric === 'gross' ? m.amount : (m.projected ? 0 : netByMonth[i]),
    }))
  }, [monthlyData, metric, netByMonth])

  const maxVal = useMemo(() => Math.max(...series.map((s) => s.value), 1), [series])

  const activeSeries = useMemo(() => series.filter((s) => !s.projected && s.value > 0), [series])
  const avgVal = useMemo(() => {
    if (!activeSeries.length) return 0
    return activeSeries.reduce((acc, s) => acc + s.value, 0) / activeSeries.length
  }, [activeSeries])

  const avgPct = maxVal > 0 && avgVal > 0 ? Math.min(92, Math.max(8, Math.round((avgVal / maxVal) * 100))) : 0

  const selected = series[selectedIdx] || series[currentMonth]
  const animatedSelectedVal = useCountUp(selected?.value || 0, 260)
  const hasProjectedMonths = useMemo(() => series.some((s) => s.projected), [series])
  const prevMonth = selectedIdx > 0 ? series[selectedIdx - 1] : null
  const deltaPct = useMemo(() => {
    if (!selected || !prevMonth || prevMonth.value <= 0 || selected.value <= 0) return null
    return Math.round(((selected.value - prevMonth.value) / prevMonth.value) * 100)
  }, [selected, prevMonth])

  // SVG Trend coordinates (viewBox 320 x 116)
  const SVG_W = 320
  const SVG_H = 116
  const PAD_X = 13
  const PAD_TOP = 14
  const PAD_BOTTOM = 8
  const usableH = SVG_H - PAD_TOP - PAD_BOTTOM

  const trendPoints = useMemo(() => {
    const visibleEnd = Math.max(currentMonth, series.reduce((last, s, idx) => (s.value > 0 ? idx : last), 0))
    return series.slice(0, visibleEnd + 1).map((s, i) => {
      const x = PAD_X + (i / 11) * (SVG_W - PAD_X * 2)
      const ratio = maxVal > 0 ? s.value / maxVal : 0
      const y = PAD_TOP + usableH * (1 - ratio)
      return { x, y, ...s }
    })
  }, [series, currentMonth, maxVal, usableH])

  const linePath = useMemo(() => buildSmoothPath(trendPoints), [trendPoints])
  const areaPath = useMemo(() => {
    if (!trendPoints.length) return ''
    const first = trendPoints[0]
    const last = trendPoints[trendPoints.length - 1]
    return `${linePath} L ${last.x.toFixed(2)} ${(SVG_H - PAD_BOTTOM).toFixed(2)} L ${first.x.toFixed(2)} ${(SVG_H - PAD_BOTTOM).toFixed(2)} Z`
  }, [linePath, trendPoints])

  const updateIndexFromClientX = useCallback((clientX) => {
    const el = plotRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const rel = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)))
    const idx = Math.min(11, Math.max(0, Math.round(rel * 11)))
    if (idx !== selectedIdx) {
      haptic.selection()
      setSelectedIdx(idx)
    }
  }, [selectedIdx, setSelectedIdx])

  const handlePointerDown = (e) => {
    setIsScrubbing(true)
    updateIndexFromClientX(e.clientX)
  }

  const handlePointerMove = (e) => {
    if (!isScrubbing) return
    updateIndexFromClientX(e.clientX)
  }

  const handlePointerUp = () => {
    if (isScrubbing) setIsScrubbing(false)
  }

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      setSelectedIdx((i) => Math.min(11, i + 1))
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      setSelectedIdx((i) => Math.max(0, i - 1))
    }
  }

  const selectedPoint = trendPoints[selectedIdx] || trendPoints[trendPoints.length - 1]
  const leftPeak = Math.max(...series.slice(0, 4).map((s) => s.value), 0)
  const rightPeak = Math.max(...series.slice(8, 12).map((s) => s.value), 0)
  const avgTagOnLeft = rightPeak >= leftPeak

  return (
    <div className="card mb5 year-chart-card ych-card" style={{ overflowAnchor: 'none' }}>
      {/* Top row: Title + View Switcher */}
      <div className="ych-top">
        <div>
          <div className="card-title">
            {metric === 'gross' ? 'Ingresos brutos por mes' : 'Disponible neto por mes'}
          </div>
          <div className="year-chart-sub">Comparativo {currentYear}</div>
        </div>
        <div className="ych-mode-group" role="group" aria-label="Tipo de gráfico">
          <button
            type="button"
            className={`ych-mode-btn${chartMode === 'bars' ? ' is-active' : ''}`}
            onClick={() => setChartMode('bars')}
            aria-pressed={chartMode === 'bars'}
            aria-label="Vista de barras"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <line x1="6" y1="20" x2="6" y2="12" />
              <line x1="12" y1="20" x2="12" y2="5" />
              <line x1="18" y1="20" x2="18" y2="9" />
            </svg>
          </button>
          <button
            type="button"
            className={`ych-mode-btn${chartMode === 'trend' ? ' is-active' : ''}`}
            onClick={() => setChartMode('trend')}
            aria-pressed={chartMode === 'trend'}
            aria-label="Vista de tendencia"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="3 17 9 11 13 15 21 7" />
            </svg>
          </button>
        </div>
      </div>

      {/* Metric switch: Bruto / Disponible */}
      <div className="seg-ctrl ych-metric-seg" role="tablist" aria-label="Métrica del gráfico">
        <button
          type="button"
          role="tab"
          aria-selected={metric === 'gross'}
          className={`seg-btn${metric === 'gross' ? ' active' : ''}`}
          onClick={() => setMetric('gross')}
        >
          Bruto
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={metric === 'net'}
          className={`seg-btn${metric === 'net' ? ' active' : ''}`}
          onClick={() => setMetric('net')}
        >
          Disponible
        </button>
      </div>

      {/* Live Obsidian Inspector Banner */}
      <div className="ych-inspector" aria-live="polite">
        <div className="ych-inspector-left">
          <div className="ych-inspector-month">
            <span>{MONTHS_LONG[selected.index]} {currentYear}</span>
            {selected.current && <span className="ych-badge ych-badge--volt">Actual</span>}
            {selected.projected && <span className="ych-badge ych-badge--muted">Proyectado</span>}
            {deltaPct !== null && (
              <span className={`ych-badge ${deltaPct >= 0 ? 'ych-badge--up' : 'ych-badge--down'}`}>
                {deltaPct >= 0 ? `+${deltaPct}%` : `${deltaPct}%`} vs {MONTHS_LONG[selected.index - 1].slice(0, 3)}
              </span>
            )}
          </div>
          <div className="ych-inspector-val">
            {selected.value > 0 ? formatExact(animatedSelectedVal) : 'Sin ingresos'}
          </div>
        </div>
        {!selected.projected && (
          <button
            type="button"
            className="ych-detail-btn"
            onClick={() => onOpenMonth(selected.index)}
          >
            Ver mes →
          </button>
        )}
      </div>

      {/* Interactive Plot Area */}
      <div
        ref={plotRef}
        className="ych-plot"
        style={{ minHeight: 190, overflowAnchor: 'none', position: 'relative', touchAction: 'pan-y' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onKeyDown={handleKeyDown}
      >
        <AnimatePresence>
          {isScrubbing && selected && (
            <MotionDiv
              key="scrub-pill"
              initial={{ opacity: 0, scale: 0.9, y: 4 }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
                left: `${Math.min(82, Math.max(18, (selectedIdx / 11) * 100))}%`,
              }}
              exit={{ opacity: 0, scale: 0.9, y: 4 }}
              transition={{ type: 'spring', stiffness: 440, damping: 32 }}
              style={{
                position: 'absolute',
                top: -6,
                transform: 'translateX(-50%)',
                zIndex: 12,
                pointerEvents: 'none',
                background: 'var(--obsidian, #0B0F14)',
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
                {MONTHS_LONG[selected.index]}
              </span>
              {selected.value > 0 ? formatExact(selected.value) : 'Sin ingresos'}
            </MotionDiv>
          )}
        </AnimatePresence>
        {/* Dashed Average Line */}
        {avgPct > 0 && (
          <div
            className="ych-avg-line"
            style={{
              bottom: chartMode === 'bars'
                ? `${24 + (avgPct / 100) * 128}px`
                : `${24 + (avgPct / 100) * usableH}px`,
            }}
            aria-hidden="true"
          >
            <span
              className="ych-avg-tag"
              style={avgTagOnLeft ? { left: 0, right: 'auto' } : undefined}
            >
              Prom. {formatCompact(avgVal)}
            </span>
          </div>
        )}

        {chartMode === 'bars' ? (
          <div className="bar-chart ych-bars">
            {series.map((m, i) => {
              const percent = m.value > 0 ? Math.max(Math.round((m.value / maxVal) * 100), 10) : 0
              const isSelected = i === selectedIdx
              const isCurrent = m.current
              const isProjEmpty = m.projected && m.value === 0
              return (
                <button
                  key={`${metric}-${i}`}
                  type="button"
                  className={[
                    'bar-col',
                    isCurrent ? 'is-active' : '',
                    isSelected ? 'is-selected' : '',
                    !isSelected ? 'is-dimmed' : '',
                  ].filter(Boolean).join(' ')}
                  style={{
                    '--bar-delay': `${i * 26}ms`,
                    ...(isProjEmpty ? { opacity: 0.48 } : {}),
                  }}
                  onClick={() => setSelectedIdx(i)}
                  aria-label={`${MONTHS_LONG[i]}: ${m.value > 0 ? formatCompact(m.value) : 'Sin ingresos'}`}
                  aria-pressed={isSelected}
                >
                  <div className="ych-bar-val">
                    {isSelected && m.value > 0 ? formatCompact(m.value) : ''}
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill ych-bar-fill"
                      style={{
                        height: `${percent}%`,
                        ...(m.value > 0 && !isSelected
                          ? { opacity: 1, boxShadow: 'inset 0 0 0 1px rgba(128, 138, 152, 0.28)' }
                          : {}),
                      }}
                    />
                  </div>
                  <div className="bar-lbl">{m.month}</div>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="ych-trend-wrap">
            <svg
              className="ych-svg"
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              preserveAspectRatio="none"
              role="img"
              aria-label={`Tendencia de ingresos ${currentYear}`}
            >
              <defs>
                <linearGradient id="quadraTrendArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#B8F200" stopOpacity="0.42" />
                  <stop offset="100%" stopColor="#B8F200" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Vertical guide for selected month */}
              {selectedPoint && (
                <line
                  x1={selectedPoint.x}
                  y1={PAD_TOP - 4}
                  x2={selectedPoint.x}
                  y2={SVG_H - PAD_BOTTOM}
                  className="ych-guide-line"
                />
              )}

              {areaPath && (
                <path d={areaPath} fill="url(#quadraTrendArea)" className="ych-area-path" />
              )}

              {linePath && (
                <path d={linePath} fill="none" className="ych-line-path" pathLength="100" />
              )}

              {trendPoints.map((pt) => {
                const isSel = pt.index === selectedIdx
                return (
                  <g key={pt.index}>
                    {isSel && (
                      <circle cx={pt.x} cy={pt.y} r="8" className="ych-dot-halo" />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSel ? 4.5 : 2.6}
                      className={`ych-dot${isSel ? ' is-selected' : ''}`}
                    />
                  </g>
                )
              })}
            </svg>
            <div className="ych-trend-labels">
              {series.map((m, i) => (
                <button
                  key={i}
                  type="button"
                  className={`ych-trend-lbl${i === selectedIdx ? ' is-selected' : ''}`}
                  onClick={() => setSelectedIdx(i)}
                >
                  {m.month}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="year-chart-legend" style={{ marginTop: 16 }}>
        <span className="year-chart-chip">
          {chartMode === 'bars' ? (
            <span
              aria-hidden="true"
              style={{
                width: 8,
                height: 8,
                borderRadius: 9999,
                background: 'repeating-linear-gradient(-45deg, rgba(11, 15, 20, 0.55) 0 2px, rgba(11, 15, 20, 0.14) 2px 4px)',
                border: '1px solid rgba(128, 138, 152, 0.45)',
              }}
            />
          ) : (
            <span className="year-chart-dot real" style={{ width: 6, height: 6, borderRadius: 9999 }} />
          )}
          Real
        </span>
        <span className="year-chart-chip">
          <span className="year-chart-dot active" style={{ width: 6, height: 6, borderRadius: 9999 }} />
          Mes actual
        </span>
        {hasProjectedMonths && (
          <span className="year-chart-chip">
            <span className="year-chart-dot projected" style={{ width: 6, height: 6, borderRadius: 9999 }} />
            Proyectado
          </span>
        )}
      </div>
    </div>
  )
}
