// I5 — Historial PILA (destino de CL-02)
import { useMemo, useState } from 'react'
import { useAppStore } from '../../../store/useAppStore'
import { toSafeDate } from '../../../lib/dateUtils'
import { formatExact } from '../../../lib/formatUtils'
import haptic from '../../../lib/haptics'
import AnimatedNumber from '../../ui/AnimatedNumber'
import StatusCard from '../../ui/StatusCard'

const MONTH_LABELS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
const MONTH_LABELS_FULL = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

export default function I5HistorialPILA() {
  const { navigate, payments, kpis, setSelectedPayment, showToast } = useAppStore()
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth()
  const [selectedYear, setSelectedYear] = useState(currentYear)
  const yearOptions = [currentYear, currentYear - 1]

  const pilaPayments = useMemo(() =>
    payments
      .filter((p) => p.type === 'pila' && p.date)
      .map((p) => {
        const date = toSafeDate(p.date)
        return date ? { payment: p, date } : null
      })
      .filter(Boolean)
      .sort((a, b) => b.date - a.date),
    [payments]
  )

  const currentPending = selectedYear === currentYear ? Math.max(0, kpis?.reservadoPila || 0) : 0
  const yearPilaPayments = useMemo(
    () => pilaPayments.filter(({ date }) => date.getFullYear() === selectedYear),
    [pilaPayments, selectedYear]
  )
  const paidThisYear = yearPilaPayments
    .reduce((sum, { payment }) => sum + (payment.pila || 0), 0)
  const monthsPaidThisYear = yearPilaPayments.length
  const averagePaid = monthsPaidThisYear > 0
    ? Math.round(paidThisYear / monthsPaidThisYear) : 0

  const paidMonthPaymentMap = useMemo(() => {
    const map = new Map()
    yearPilaPayments.forEach(({ payment, date }) => {
      const mo = date.getMonth()
      if (!map.has(mo)) map.set(mo, payment.id)
    })
    return map
  }, [yearPilaPayments])

  const pilaHistory = useMemo(() => [
    ...(currentPending > 0 ? [{
      id: `pending-${selectedYear}-${currentMonth}`,
      dateLabel: `${MONTH_LABELS_FULL[currentMonth]} ${selectedYear}`,
      amount: currentPending,
      status: 'pending',
      statusLabel: 'Pendiente',
      pilaDetalle: null,
      planillaRef: null,
    }] : []),
    ...yearPilaPayments.map(({ payment, date }) => ({
      id: payment.id,
      dateLabel: payment.periodLabel || `${MONTH_LABELS_FULL[date.getMonth()]} ${date.getFullYear()}`,
      amount: payment.pila || 0,
      status: 'ok',
      statusLabel: 'Pagado',
      pilaDetalle: payment.pilaDetalle || null,
      planillaRef: payment.planillaRef || null,
    })),
  ], [yearPilaPayments, currentPending, selectedYear, currentMonth])

  const ctaLabel = currentPending > 0
    ? `Pagar PILA · ${MONTH_LABELS[currentMonth]} ${currentYear}`
    : 'Revisar pago PILA actual'

  const monthStatus = (mo) => {
    if (selectedYear === currentYear && mo > currentMonth) return 'future'
    if (paidMonthPaymentMap.has(mo)) return 'paid'
    if (selectedYear === currentYear && mo === currentMonth && currentPending > 0) return 'pending'
    return 'future'
  }

  const handleCopyAccountantSummary = async () => {
    const lines = [
      `Resumen anual PILA ${selectedYear} — Quadra`,
      `Total pagado: ${formatExact(paidThisYear)}`,
      `Meses pagados: ${monthsPaidThisYear}/12`,
      ...(averagePaid > 0 ? [`Promedio mensual: ${formatExact(averagePaid)}`] : []),
      ...(currentPending > 0 ? [`Pendiente mes actual: ${formatExact(currentPending)}`] : []),
      '',
      'Detalle:',
      ...yearPilaPayments.map(({ payment, date }) => {
        const ref = payment.planillaRef ? ` · Planilla #${payment.planillaRef}` : ''
        return `- ${payment.periodLabel || `${MONTH_LABELS_FULL[date.getMonth()]} ${date.getFullYear()}`}: ${formatExact(payment.pila || 0)}${ref}`
      }),
    ]
    const text = lines.join('\n')
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
      }
      haptic.success()
      showToast({ type: 'success', message: `Resumen PILA ${selectedYear} copiado para tu contador` })
    } catch {
      showToast({ type: 'info', message: 'No se pudo copiar al portapapeles' })
    }
  }

  return (
    <div className="q-body-inner">
      {/* ── Year selector ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div role="tablist" aria-label="Año" style={{ display: 'inline-flex', gap: 6 }}>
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
      </div>

      {/* ── Obsidian Hero Card ── */}
      <div className="hero-card">
        <div className="hero-eye">Seguridad social {selectedYear}</div>
        <div className="hero-amount">
          <AnimatedNumber value={paidThisYear + currentPending} format={formatExact} />
        </div>
        <div style={{ display: 'flex', gap: 16, marginTop: 8, flexWrap: 'wrap' }}>
          <div style={{ fontSize: 12, color: 'rgba(255, 255, 255, 0.68)' }}>
            <span style={{ fontWeight: 700, color: '#FFFFFF' }}>{monthsPaidThisYear}</span>
            {' '}
            {monthsPaidThisYear === 1 ? 'mes pagado' : 'meses pagados'}
          </div>
          {averagePaid > 0 && (
            <div style={{ fontSize: 12, color: 'rgba(255, 255, 255, 0.68)', fontVariantNumeric: 'tabular-nums' }}>
              Promedio <span style={{ fontWeight: 700, color: '#FFFFFF' }}>{formatExact(averagePaid)}</span>/mes
            </div>
          )}
          {currentPending > 0 && (
            <div style={{ fontSize: 12, color: '#FBBF24', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
              {formatExact(currentPending)} pendiente
            </div>
          )}
        </div>

        {/* Grid de 12 meses */}
        <div className="pila-month-grid" style={{ marginBottom: 4 }}>
          {MONTH_LABELS.map((label, mo) => {
            const st = monthStatus(mo)
            const dotStyle = st === 'paid'
              ? { background: '#B8F200', border: 'none', borderRadius: 12, color: '#0B0F14' }
              : st === 'pending'
                ? { background: 'rgba(251, 191, 36, 0.18)', border: 'none', borderRadius: 12, color: '#FBBF24' }
                : { border: 'none', borderRadius: 12 }
            const cellInner = (
              <>
                <div className={`pila-month-dot pila-month-dot--${st}`} style={dotStyle}>
                  {st === 'paid' && (
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                  {st === 'pending' && (
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
                      <circle cx="7" cy="12" r="1" fill="currentColor" stroke="none" />
                      <circle cx="17" cy="12" r="1" fill="currentColor" stroke="none" />
                    </svg>
                  )}
                </div>
                <div className={`pila-month-label${st !== 'future' ? ` pila-month-label--${st}` : ''}`}>
                  {label}
                </div>
              </>
            )

            if (st === 'paid' || st === 'pending') {
              return (
                <button
                  key={mo}
                  type="button"
                  className="pila-month-cell"
                  onClick={() => {
                    haptic.tap()
                    if (st === 'paid') {
                      const paymentId = paidMonthPaymentMap.get(mo)
                      if (paymentId != null) {
                        setSelectedPayment(paymentId)
                        navigate('I3')
                      }
                    } else {
                      navigate('D3')
                    }
                  }}
                  aria-label={
                    st === 'paid'
                      ? `Ver pago PILA de ${MONTH_LABELS_FULL[mo]} ${selectedYear}`
                      : `Pagar PILA pendiente de ${MONTH_LABELS_FULL[mo]} ${selectedYear}`
                  }
                  style={{
                    background: 'transparent',
                    border: 'none',
                    padding: 0,
                    cursor: 'pointer',
                  }}
                >
                  {cellInner}
                </button>
              )
            }

            return (
              <div key={mo} className="pila-month-cell">
                {cellInner}
              </div>
            )
          })}
        </div>
      </div>

      {/* ── Lista de cotizaciones ── */}
      {pilaHistory.length === 0 ? (
        <StatusCard
          variant="empty"
          title="Sin historial PILA"
          description="Cuando registres tu primer pago de seguridad social, verás aquí el historial mensual."
          icon={(
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          )}
        />
      ) : (
        <div className="tx-list">
          <div style={{ padding: '16px 16px 6px', fontSize: 12, fontWeight: 600, color: 'var(--txt-m)' }}>
            Historial de cotizaciones
          </div>

          {pilaHistory.map((row, idx) => {
            const isPending = row.status === 'pending'
            const isLast = idx === pilaHistory.length - 1
            const hasSub = row.pilaDetalle
              ? `Salud ${formatExact(row.pilaDetalle.salud)} · Pensión ${formatExact(row.pilaDetalle.pension)} · ARL ${formatExact(row.pilaDetalle.arl)}`
              : 'Salud, Pensión y ARL'

            const rowContent = (
              <>
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 13,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    background: isPending ? 'rgba(217, 119, 6, 0.12)' : 'rgba(22, 163, 74, 0.12)',
                    color: isPending ? 'var(--fin-reserve)' : 'var(--fin-income)',
                  }}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {isPending ? (
                      <>
                        <circle cx="12" cy="12" r="9" />
                        <polyline points="12 7 12 12 15 14" />
                      </>
                    ) : (
                      <polyline points="20 6 9 17 4 12" />
                    )}
                  </svg>
                </div>

                <div className="tx-info compact-row-info">
                  <div className="tx-name compact-row-name" style={{ color: 'var(--txt)', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span>{row.dateLabel}</span>
                    {row.planillaRef && (
                      <span
                        style={{
                          fontSize: 10.5,
                          fontWeight: 700,
                          padding: '2px 7px',
                          borderRadius: 9999,
                          background: 'var(--surf-2)',
                          color: 'var(--txt-2)',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        Planilla #{row.planillaRef}
                      </span>
                    )}
                  </div>
                  <div className="tx-sub compact-row-sub">{hasSub}</div>
                </div>

                <div className="compact-row-side">
                  {row.amount > 0 && (
                    <div
                      className="compact-row-amount-main"
                      style={{
                        color: isPending ? 'var(--fin-reserve)' : 'var(--txt)',
                        fontSize: 'var(--type-body-strong, 14.5px)',
                        fontWeight: 600,
                      }}
                    >
                      {formatExact(row.amount)}
                    </div>
                  )}
                  <span className={`badge compact-row-status badge-${row.status === 'ok' ? 'ok' : 'warn'}`}>
                    {row.statusLabel}
                  </span>
                </div>

                {!isPending && (
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="var(--txt-f)"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    style={{ flexShrink: 0 }}
                  >
                    <path d="M9 18l6-6-6-6" />
                  </svg>
                )}

                {!isLast && (
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: 66,
                      right: 16,
                      bottom: 0,
                      height: 1,
                      background: 'var(--c-divider, var(--border))',
                      pointerEvents: 'none',
                    }}
                  />
                )}
              </>
            )

            return isPending ? (
              <div
                key={row.id}
                className="tx-row compact-row pila-row-pending"
                style={{ position: 'relative', borderBottom: 'none', cursor: 'default' }}
              >
                {rowContent}
              </div>
            ) : (
              <button
                key={row.id}
                type="button"
                className="tx-row compact-row"
                onClick={() => {
                  setSelectedPayment(row.id)
                  navigate('I3')
                }}
                style={{
                  position: 'relative',
                  width: '100%',
                  background: 'transparent',
                  border: 'none',
                  textAlign: 'left',
                }}
              >
                {rowContent}
              </button>
            )
          })}
        </div>
      )}

      <button type="button" className="btn btn-secondary btn-full" onClick={handleCopyAccountantSummary}>
        Copiar resumen anual para contador
      </button>

      <button type="button" className="btn btn-primary btn-full" onClick={() => navigate('D3')}>
        {ctaLabel}
      </button>
    </div>
  )
}
