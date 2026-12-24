import { useMemo, useState } from 'react'
import { LayoutGroup, motion } from 'motion/react'
import { useAppStore } from '../../../store/useAppStore'
import { CONSTANTES, calcularMetaRenta, calcularPago } from '../../../lib/calculadoraFinanciera'
import { formatCompact, formatExact } from '../../../lib/formatUtils'
import { DIAN_DATES } from '../../../lib/notifications'
import haptic from '../../../lib/haptics'
import AnimatedNumber from '../../ui/AnimatedNumber'
import AnnualIncomeChart from '../../ui/AnnualIncomeChart'
import DistributionBar from '../../ui/DistributionBar'
import TapToLearn from '../../ui/TapToLearn'
import { IconCalendar, IconTrendingUp } from '../../ui/Icons'
import '../../../styles/home-concept.css'

const MotionDiv = motion.div
const MotionSpan = motion.span

const METRIC_OPTIONS = [
  { id: 'gross', label: 'Bruto' },
  { id: 'net', label: 'Disponible' },
  { id: 'obligations', label: 'Obligaciones' },
]

const MONTH_LABELS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

const METRIC_SUBTITLES = {
  gross: 'Ingreso bruto acumulado en el año',
  net: 'Disponible libre después de aportes y reservas',
  obligations: 'PILA, retenciones y reserva de renta del año',
}

export default function A1Anual() {
  const {
    monthlyData,
    payments,
    kpis,
    profile,
    navigate,
    setSelectedAnnualMonth,
    hideBalances,
    toggleHideBalances,
    addPayment,
    showToast,
  } = useAppStore()

  const currentYear = new Date().getFullYear()
  const currentMonth = new Date().getMonth()
  const [selectedYear, setSelectedYear] = useState(currentYear)
  const yearOptions = [currentYear, currentYear - 1]
  const [metric, setMetric] = useState('gross') // 'gross' | 'net' | 'obligations'
  const [selectedIdx, setSelectedIdx] = useState(() => {
    const active = monthlyData.findIndex((m) => m.current)
    return active >= 0 ? active : currentMonth
  })

  const yearIncomePayments = useMemo(
    () =>
      payments.filter((p) => {
        if (p.type === 'pila' || p.type === 'renta' || p.status === 'pending' || !p.date) return false
        const d = new Date(`${p.date}T12:00:00`)
        return d.getFullYear() === selectedYear
      }),
    [payments, selectedYear]
  )

  const priorYearGross = useMemo(
    () =>
      payments
        .filter((p) => {
          if (p.type === 'pila' || p.type === 'renta' || p.status === 'pending' || !p.date) return false
          const d = new Date(`${p.date}T12:00:00`)
          return d.getFullYear() === selectedYear - 1
        })
        .reduce((s, p) => s + (p.gross || 0), 0),
    [payments, selectedYear]
  )

  const selectedMonthlyData = useMemo(() => {
    if (selectedYear === currentYear) return monthlyData
    return MONTH_LABELS.map((month, i) => {
      const amount = yearIncomePayments
        .filter((p) => new Date(`${p.date}T12:00:00`).getMonth() === i)
        .reduce((sum, p) => sum + (p.gross || 0), 0)
      return { month, amount }
    })
  }, [selectedYear, currentYear, monthlyData, yearIncomePayments])

  const yearTotals = useMemo(() => {
    return yearIncomePayments.reduce(
      (acc, p) => {
        const net = p.disponible ?? p.gross ?? 0
        const pila = p.pila || 0
        const renta = (p.reserva || 0) + (p.retencion || 0)
        acc.gross += p.gross || 0
        acc.net += net
        acc.pila += pila
        acc.renta += renta
        acc.obligations += pila + renta
        acc.retenciones += p.retencion || 0
        return acc
      },
      { gross: 0, net: 0, pila: 0, renta: 0, obligations: 0, retenciones: 0 }
    )
  }, [yearIncomePayments])

  const ytdGross = selectedYear === currentYear ? (kpis?.ytd || 0) : yearTotals.gross
  const ytdNet = yearTotals.net
  const ytdObligations = yearTotals.obligations
  const yoyDeltaPct = priorYearGross > 0
    ? Math.round(((ytdGross - priorYearGross) / priorYearGross) * 100)
    : null

  const heroTotal =
    metric === 'gross' ? ytdGross : metric === 'net' ? ytdNet : ytdObligations

  const realMonths = selectedMonthlyData.filter((m) => !m.projected && m.amount > 0)
  const mesesActivosCount = realMonths.length
  const promedio = mesesActivosCount > 0 ? heroTotal / mesesActivosCount : 0

  const allocTotal = ytdNet + yearTotals.pila + yearTotals.renta
  const pctOfAlloc = (val) => (allocTotal > 0 ? (val / allocTotal) * 100 : 0)
  const pctLibre = ytdGross > 0 ? Math.min(100, Math.max(0, (ytdNet / ytdGross) * 100)) : 0

  // Termómetro Fiscal DIAN (1.400 UVT)
  const topeDian = CONSTANTES.UVT * CONSTANTES.UMBRAL_DECLARANTE_UVT
  const dianPct = topeDian > 0 ? Math.min(100, Math.round((ytdGross / topeDian) * 100)) : 0
  const dianTone =
    dianPct >= 100 ? 'danger' : dianPct >= 75 ? 'amber' : 'volt'
  const dianBarColor =
    dianPct >= 100 ? '#EF4444' : dianPct >= 75 ? '#F59E0B' : '#B8F200'

  const reservaRentaVal = kpis?.reservadoRenta || 0
  const { metaRenta } = useMemo(
    () => calcularMetaRenta(ytdGross, profile, kpis?.retencionesYTD || 0),
    [ytdGross, profile, kpis?.retencionesYTD]
  )
  const reservaCoveragePct =
    metaRenta > 0
      ? Math.min(100, Math.round((reservaRentaVal / metaRenta) * 100))
      : reservaRentaVal > 0
        ? 100
        : 0

  const nextDianCountdown = useMemo(() => {
    const now = new Date()
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const todayKey = now.toISOString().slice(0, 10)
    const next = DIAN_DATES.find((d) => d.date >= todayKey)
    if (!next) return 'Sin vencimientos próximos'
    const targetDate = new Date(`${next.date}T00:00:00`)
    const daysLeft = Math.max(0, Math.round((targetDate - todayStart) / 86400000))
    if (daysLeft === 0) return `Hoy · ${next.title}`
    if (daysLeft === 1) return `Mañana · ${next.title}`
    return `En ${daysLeft} días · ${next.title}`
  }, [])

  const yearPaymentCount = yearIncomePayments.length

  const clientBreakdown = useMemo(() => {
    if (yearIncomePayments.length === 0) return null
    const totalsByClient = new Map()
    let total = 0
    yearIncomePayments.forEach((p) => {
      const name = (p.client || 'Sin cliente').trim() || 'Sin cliente'
      const amount = p.gross || 0
      if (amount <= 0) return
      total += amount
      totalsByClient.set(name, (totalsByClient.get(name) || 0) + amount)
    })
    if (total <= 0 || totalsByClient.size === 0) return null

    const sorted = Array.from(totalsByClient.entries())
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount)

    const top2 = sorted.slice(0, 2)
    const otrosAmount = sorted.slice(2).reduce((s, item) => s + item.amount, 0)
    const palette = ['var(--txt)', '#0284C7']
    const segments = top2.map((item, idx) => ({
      key: `client-${idx}`,
      label: item.name,
      amount: item.amount,
      pct: (item.amount / total) * 100,
      color: palette[idx],
    }))
    if (otrosAmount > 0) {
      segments.push({
        key: 'otros',
        label: 'Otros',
        amount: otrosAmount,
        pct: (otrosAmount / total) * 100,
        color: '#CBD5E1',
      })
    }
    const maxPct = segments[0]?.pct || 0
    return {
      segments,
      maxPct,
      hasConcentrationRisk: maxPct > 70,
    }
  }, [yearIncomePayments])

  const handleMetricSelect = (nextMetric) => {
    if (nextMetric === metric) return
    haptic.selection()
    setMetric(nextMetric)
  }

  const handleToolNavigate = (screen) => {
    haptic.tap()
    navigate(screen)
  }

  const handleSimulateSamplePayment = () => {
    const amount = 3000000
    const res = calcularPago(amount, 'COP', 1, profile, kpis)
    const todayIso = new Date().toISOString().slice(0, 10)
    addPayment({
      id: Date.now(),
      client: 'Cliente ejemplo',
      method: 'Transferencia',
      currency: 'COP',
      gross: amount,
      retencion: res.retencion,
      pila: res.pila,
      reserva: res.reserva,
      disponible: res.disponible,
      date: todayIso,
      type: 'income',
    })
    haptic.success()
    showToast({ type: 'success', message: 'Pago de ejemplo ($3M) agregado' })
  }

  return (
    <div className="q-body-inner a1v2-page">
      {/* Top Year Selector + Quick-jump Calendario DIAN */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
        <div role="tablist" aria-label="Año fiscal" style={{ display: 'inline-flex', gap: 6 }}>
          {yearOptions.map((yr) => {
            const active = selectedYear === yr
            return (
              <button
                key={yr}
                type="button"
                role="tab"
                aria-selected={active}
                className="t-btn-press"
                onClick={() => {
                  haptic.selection()
                  setSelectedYear(yr)
                }}
                style={{
                  padding: '6px 14px',
                  borderRadius: 9999,
                  border: active ? '1px solid var(--txt)' : '1px solid var(--border)',
                  background: active ? 'var(--txt)' : 'var(--surf-1)',
                  color: active ? 'var(--txt-inv)' : 'var(--txt-2)',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {yr}
              </button>
            )
          })}
        </div>
        <button
          type="button"
          className="t-btn-press"
          onClick={() => handleToolNavigate('A8')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 12px',
            borderRadius: 9999,
            border: '1px solid var(--border)',
            background: 'var(--surf-1)',
            color: 'var(--txt)',
            fontSize: 12,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <IconCalendar />
          <span>Calendario DIAN</span>
        </button>
      </div>

      {/* 1. Clean Obsidian Hero Card */}
      <section className="a1v2-hero mb5" aria-label={`Resumen anual ${selectedYear}`}>
        <div className="a1v2-hero-top">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className="a1v2-eyebrow">MI AÑO {selectedYear}</span>
            {yoyDeltaPct !== null && (
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: 9999,
                  fontSize: 11,
                  fontWeight: 700,
                  background: yoyDeltaPct >= 0 ? 'rgba(184, 242, 0, 0.16)' : 'rgba(248, 113, 113, 0.18)',
                  color: yoyDeltaPct >= 0 ? '#B8F200' : '#F87171',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {yoyDeltaPct >= 0 ? `+${yoyDeltaPct}%` : `${yoyDeltaPct}%`} vs {selectedYear - 1}
              </span>
            )}
          </div>

          <LayoutGroup id="a1-metric-pill">
            <div className="a1v2-seg" role="tablist" aria-label="Métrica anual">
              {METRIC_OPTIONS.map((opt) => {
                const active = metric === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`a1v2-seg-btn${active ? ' is-active' : ''}`}
                    onClick={() => handleMetricSelect(opt.id)}
                  >
                    {active && (
                      <MotionSpan
                        layoutId="a1-metric-pill"
                        className="a1v2-seg-pill"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      />
                    )}
                    <span className="a1v2-seg-label">{opt.label}</span>
                  </button>
                )
              })}
            </div>
          </LayoutGroup>
        </div>

        <div className="a1v2-hero-kpi">
          <div
            className={`a1v2-hero-amount a1v2-amount d1c-blur-val ${hideBalances ? 'is-blurred' : ''}`}
            onDoubleClick={() => {
              haptic.tap()
              toggleHideBalances()
            }}
            title="Doble toque para ocultar o mostrar saldos"
          >
            {heroTotal > 0 ? (
              <AnimatedNumber value={heroTotal} format={formatExact} />
            ) : (
              '$0'
            )}
          </div>
          <div className="a1v2-hero-sub">{METRIC_SUBTITLES[metric]}</div>
        </div>

        {allocTotal > 0 && (
          <div className="a1v2-hero-dist">
            <DistributionBar
              tone="dark"
              ariaLabel="Distribución anual de ingresos"
              segments={[
                {
                  key: 'libre',
                  label: 'Libre',
                  pct: pctOfAlloc(ytdNet),
                  value: `${Math.round(pctOfAlloc(ytdNet))}%`,
                  color: '#B8F200',
                },
                {
                  key: 'pila',
                  label: 'PILA',
                  pct: pctOfAlloc(yearTotals.pila),
                  value: `${Math.round(pctOfAlloc(yearTotals.pila))}%`,
                  color: '#FBBF24',
                },
                {
                  key: 'renta',
                  label: 'Renta',
                  pct: pctOfAlloc(yearTotals.renta),
                  value: `${Math.round(pctOfAlloc(yearTotals.renta))}%`,
                  color: 'rgba(255, 255, 255, 0.45)',
                },
              ]}
            />
          </div>
        )}

        <div className="a1v2-hero-stats">
          <div className="a1v2-stat">
            <div className="a1v2-stat-lbl">Promedio real</div>
            <div className={`a1v2-stat-val d1c-blur-val ${hideBalances ? 'is-blurred' : ''}`}>
              {promedio > 0 ? (
                <AnimatedNumber value={promedio} format={formatCompact} />
              ) : (
                '$0'
              )}
            </div>
          </div>

          <div className="a1v2-stat">
            <div className="a1v2-stat-lbl">Meses activos</div>
            <div className="a1v2-stat-val">{mesesActivosCount}/12</div>
          </div>

          <div className="a1v2-stat">
            <div className="a1v2-stat-lbl">Te queda libre</div>
            <div className="a1v2-stat-val is-volt">{Math.round(pctLibre)}%</div>
          </div>
        </div>
      </section>

      {/* Quick-start sample payment when no payments exist */}
      {payments.length === 0 && (
        <div className="mb5">
          <button
            type="button"
            className="btn btn-primary btn-full"
            onClick={handleSimulateSamplePayment}
          >
            Simular pago de ejemplo ($3M)
          </button>
        </div>
      )}

      {/* 2. Above-the-fold AnnualIncomeChart */}
      <AnnualIncomeChart
        monthlyData={selectedMonthlyData}
        payments={payments}
        currentYear={selectedYear}
        metric={metric}
        onMetricChange={setMetric}
        selectedIdx={selectedIdx}
        onSelectIdx={setSelectedIdx}
        onOpenMonth={(monthIndex) => {
          setSelectedAnnualMonth(monthIndex)
          navigate('A2')
        }}
      />

      {/* 3. Termómetro Fiscal DIAN (1.400 UVT) */}
      <div
        role="button"
        tabIndex={0}
        className="a1v2-dian-card mb5"
        onClick={() => handleToolNavigate('D4')}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            handleToolNavigate('D4')
          }
        }}
        aria-label="Termómetro Fiscal DIAN, ir a reserva de renta"
      >
        <div className="a1v2-dian-head">
          <div>
            <div className="a1v2-dian-eyebrow">TERMÓMETRO FISCAL DIAN</div>
            <div className="a1v2-dian-title">
              Tope{' '}
              <TapToLearn
                term="1.400 UVT"
                title="Umbral de declaración de renta"
                explanation="Si tus ingresos brutos acumulados en el año alcanzan 1.400 UVT, debes presentar declaración de renta ante la DIAN."
                example={`En ${selectedYear}, 1.400 UVT equivalen a ${formatExact(topeDian)}.`}
              />{' '}
              ({formatCompact(topeDian)})
            </div>
          </div>
          <span className={`a1v2-dian-pct is-${dianTone}`}>{dianPct}%</span>
        </div>

        <div className="a1v2-dian-track" role="progressbar" aria-valuenow={dianPct} aria-valuemin={0} aria-valuemax={100}>
          <MotionDiv
            className="a1v2-dian-fill"
            initial={{ width: '0%' }}
            animate={{ width: `${dianPct}%` }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            style={{ backgroundColor: dianBarColor }}
          />
        </div>

        <div className="a1v2-dian-foot">
          <p className="a1v2-dian-copy">
            {ytdGross < topeDian
              ? `Estás a ${formatCompact(topeDian - ytdGross)} del tope de 1.400 UVT para declarar renta.`
              : `Superaste el tope de 1.400 UVT · Tu reserva cubre ${reservaCoveragePct}% de tu renta estimada.`}
          </p>
          <span className="a1v2-dian-arrow" aria-hidden="true">›</span>
        </div>
      </div>

      {/* 3b. Top Clientes & Concentration Risk Bar */}
      {clientBreakdown && (
        <div
          className="card a1v2-clients-card mb5"
          style={{ padding: 16 }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              marginBottom: 12,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div className="a1v2-dian-eyebrow">TOP CLIENTES {selectedYear}</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--txt)', marginTop: 2 }}>
                Concentración de ingresos
              </div>
            </div>
            {clientBreakdown.hasConcentrationRisk && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '4px 10px',
                  borderRadius: 9999,
                  fontSize: 11.5,
                  fontWeight: 700,
                  background: 'rgba(217, 119, 6, 0.12)',
                  color: 'var(--fin-reserve)',
                }}
              >
                <span aria-hidden="true">⚠</span>
                {Math.round(clientBreakdown.maxPct)}% en 1 cliente
              </span>
            )}
          </div>

          <div
            role="img"
            aria-label="Distribución de ingresos por cliente"
            style={{
              display: 'flex',
              gap: 2,
              height: 10,
              borderRadius: 9999,
              overflow: 'hidden',
              background: 'var(--surf-2)',
              marginBottom: 12,
            }}
          >
            {clientBreakdown.segments.map((seg) => (
              <div
                key={seg.key}
                style={{
                  width: `${Math.max(seg.pct, 2)}%`,
                  background: seg.color,
                  height: '100%',
                  transition: 'width 350ms ease',
                }}
              />
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {clientBreakdown.segments.map((seg) => (
              <div
                key={seg.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  fontSize: 12.5,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <span
                    aria-hidden="true"
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 9999,
                      background: seg.color,
                      flexShrink: 0,
                    }}
                  />
                  <span
                    style={{
                      color: 'var(--txt)',
                      fontWeight: 600,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {seg.label}
                  </span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    flexShrink: 0,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  <span
                    className={`d1c-blur-val ${hideBalances ? 'is-blurred' : ''}`}
                    style={{ color: 'var(--txt-m)', fontSize: 12 }}
                  >
                    {formatCompact(seg.amount)}
                  </span>
                  <span style={{ color: 'var(--txt)', fontWeight: 700, minWidth: 34, textAlign: 'right' }}>
                    {Math.round(seg.pct)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Live Bento 2x2 Tools Grid */}
      <div className="cta-group mb5">
        <div className="cta-group-label">Herramientas</div>

        <div className="a1v2-bento-grid">
          <button
            type="button"
            className="a1v2-bento-tile is-lime"
            onClick={() => handleToolNavigate('A6')}
          >
            <div className="a1v2-bento-top">
              <span className="a1-tool-icon a1-tool-icon--volt" aria-hidden="true">
                <IconTrendingUp />
              </span>
              <span className="d1c-bento-arrow" aria-hidden="true">›</span>
            </div>
            <div>
              <div className="a1v2-bento-title">Proyectar ingreso</div>
              <div className="a1v2-bento-meta">¿Y si sumas un contrato?</div>
            </div>
          </button>

          <button
            type="button"
            className="a1v2-bento-tile"
            onClick={() => handleToolNavigate('D4')}
          >
            <div className="a1v2-bento-top">
              <span className="a1-tool-icon a1-tool-icon--amber" aria-hidden="true">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11" />
                </svg>
              </span>
              <span className="d1c-bento-arrow" aria-hidden="true">›</span>
            </div>
            <div>
              <div className="a1v2-bento-title">Reserva renta</div>
              <div className="a1v2-bento-val">{formatCompact(reservaRentaVal)}</div>
              <div className="a1v2-mini-track" aria-hidden="true">
                <div
                  className="a1v2-mini-fill"
                  style={{ width: `${reservaCoveragePct}%` }}
                />
              </div>
              <div className="a1v2-bento-meta">{reservaCoveragePct}% de meta</div>
            </div>
          </button>

          <button
            type="button"
            className="a1v2-bento-tile"
            onClick={() => handleToolNavigate('A8')}
          >
            <div className="a1v2-bento-top">
              <span className="a1-tool-icon a1-tool-icon--slate" aria-hidden="true">
                <IconCalendar />
              </span>
              <span className="d1c-bento-arrow" aria-hidden="true">›</span>
            </div>
            <div>
              <div className="a1v2-bento-title">Calendario DIAN</div>
              <div className="a1v2-bento-meta a1v2-bento-meta--clamp">{nextDianCountdown}</div>
            </div>
          </button>

          <button
            type="button"
            className="a1v2-bento-tile"
            onClick={() => handleToolNavigate('A3')}
          >
            <div className="a1v2-bento-top">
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
              <div className="a1v2-bento-title">Desglose anual</div>
              <div className="a1v2-bento-meta">
                {yearPaymentCount} {yearPaymentCount === 1 ? 'pago' : 'pagos'} · Exportar
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  )
}
