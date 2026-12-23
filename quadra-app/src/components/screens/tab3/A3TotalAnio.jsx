import { useMemo } from 'react'
import { useAppStore } from '../../../store/useAppStore'
import { getPaymentDateLabel, toSafeDate } from '../../../lib/dateUtils'
import { formatCompact as fmtCompact, formatExact as fmtCurrency } from '../../../lib/formatUtils'
import ContextualHelp from '../../ui/ContextualHelp'
import DistributionBar from '../../ui/DistributionBar'
import DualBentoCard from '../../ui/DualBentoCard'
import StatusCard from '../../ui/StatusCard'

const MONTH_LABELS_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

export default function A3TotalAnio() {
  const { navigate, switchTab, payments, monthlyData } = useAppStore()
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth()

  const summary = useMemo(() => {
    const currentYearPayments = payments.filter((payment) => {
      const date = toSafeDate(payment.date)
      return date && date.getFullYear() === currentYear
    })

    const incomePayments = currentYearPayments.filter((payment) => payment.type !== 'pila' && payment.type !== 'renta')
    const latestPayment = incomePayments[0] || null
    const grossTotal = incomePayments.reduce((sum, payment) => sum + (payment.gross || 0), 0)
    const retencionTotal = incomePayments.reduce((sum, payment) => sum + (payment.retencion || 0), 0)
    const pilaTotal = incomePayments.reduce((sum, payment) => sum + (payment.pila || 0), 0)
    const reservaTotal = incomePayments.reduce((sum, payment) => sum + (payment.reserva || 0), 0)
    const disponibleTotal = incomePayments.reduce((sum, payment) => sum + (payment.disponible || 0), 0)

    const realMonths = monthlyData.filter((month) => !month.projected && month.amount > 0)
    const monthsWithIncome = realMonths.length
    const firstMonthIdx = monthlyData.findIndex((month) => month.amount > 0)
    const rangeLabel = firstMonthIdx >= 0
      ? `YTD · ${MONTH_LABELS_SHORT[firstMonthIdx]} - ${MONTH_LABELS_SHORT[currentMonth]} ${currentYear}`
      : `YTD · ${currentYear}`

    const bestMonth = monthlyData.reduce((best, month) => (
      month.amount > (best?.amount || 0) ? month : best
    ), null)

    return {
      grossTotal,
      retencionTotal,
      pilaTotal,
      reservaTotal,
      disponibleTotal,
      paymentCount: incomePayments.length,
      rangeLabel,
      averageMonth: monthsWithIncome > 0 ? grossTotal / monthsWithIncome : 0,
      bestMonthLabel: bestMonth?.amount
        ? `${bestMonth.month} · ${fmtCompact(bestMonth.amount)}`
        : 'Sin ingresos aún',
      latestPaymentClient: latestPayment?.client?.trim() || 'Pago registrado',
      latestPaymentDate: latestPayment ? getPaymentDateLabel(latestPayment) : '',
    }
  }, [payments, monthlyData, currentMonth, currentYear])

  if (summary.paymentCount === 0) {
    return (
      <div className="q-body-inner">
        <StatusCard
          variant="empty"
          eyebrow={summary.rangeLabel}
          title="Sin ingresos registrados"
          description="Este resumen se llenará automáticamente cuando registres tus primeros pagos del año."
          icon={(
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="12" width="4" height="9" rx="1" />
              <rect x="10" y="7" width="4" height="14" rx="1" />
              <rect x="17" y="3" width="4" height="18" rx="1" />
            </svg>
          )}
          actions={(
            <>
              <button type="button" className="btn btn-primary btn-full" onClick={() => navigate('I2')}>
                Registrar primer pago
              </button>
              <button type="button" className="btn btn-secondary btn-full" onClick={() => switchTab(2)}>
                Volver a Mi Año
              </button>
            </>
          )}
        />
      </div>
    )
  }

  const pct = (value) => (summary.grossTotal > 0 ? Math.round((value / summary.grossTotal) * 100) : 0)
  const barSegments = [
    { key: 'disp', label: 'Disp.', pct: pct(summary.disponibleTotal), value: `${pct(summary.disponibleTotal)}%`, color: '#B8F200' },
    ...(summary.retencionTotal > 0 ? [{ key: 'ret', label: 'Ret.', pct: pct(summary.retencionTotal), value: `${pct(summary.retencionTotal)}%`, color: '#F87171' }] : []),
    ...(summary.pilaTotal > 0 ? [{ key: 'pila', label: 'PILA', pct: pct(summary.pilaTotal), value: `${pct(summary.pilaTotal)}%`, color: '#FBBF24' }] : []),
    ...(summary.reservaTotal > 0 ? [{ key: 'res', label: 'Renta', pct: pct(summary.reservaTotal), value: `${pct(summary.reservaTotal)}%`, color: 'rgba(255,255,255,0.55)' }] : []),
  ]

  const breakdownRows = [
    { label: 'Ingresado bruto', value: fmtCurrency(summary.grossTotal), color: 'var(--fin-income)' },
    { label: 'Retención total', value: `−${fmtCurrency(summary.retencionTotal)}`, color: 'var(--fin-deduct)' },
    { label: 'PILA total', value: `−${fmtCurrency(summary.pilaTotal)}`, color: '#D97706' },
    { label: 'Reserva renta', value: `−${fmtCurrency(summary.reservaTotal)}`, color: 'var(--txt-2)', target: 'D4' },
  ]

  return (
    <div className="q-body-inner">
      <DualBentoCard
        topEyebrow={`Ingreso Bruto · ${summary.rangeLabel}`}
        topValue={fmtCurrency(summary.grossTotal)}
        topSub={`${summary.paymentCount} ${summary.paymentCount === 1 ? 'pago registrado' : 'pagos registrados'}`}
        bottomEyebrow="Disponible Real"
        bottomValue={fmtCurrency(summary.disponibleTotal)}
        bottomSub={`Libre después de retención, PILA y reserva · ${pct(summary.disponibleTotal)}% neto`}
        onBridgeClick={() => navigate('D2')}
      >
        {summary.grossTotal > 0 && (
          <div style={{ marginTop: 14 }}>
            <DistributionBar tone="dark" segments={barSegments} />
          </div>
        )}
      </DualBentoCard>

      <div className="desglose">
        <div className="card-title">Desglose del total anual</div>
        <div className="card-sub" style={{ marginTop: 4 }}>
          Lo que ingresó, lo que separaste y lo que realmente puedes contar como disponible acumulado.
        </div>
        <div style={{ marginTop: 14 }}>
          {breakdownRows.map((row, idx) => {
            const isLast = idx === breakdownRows.length - 1
            if (row.target) {
              return (
                <button
                  key={row.label}
                  type="button"
                  className="tx-drow"
                  onClick={() => navigate(row.target)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    cursor: 'pointer',
                    background: 'none',
                    borderTop: 'none',
                    borderLeft: 'none',
                    borderRight: 'none',
                    borderBottom: isLast ? 'none' : undefined,
                  }}
                >
                  <div className="tx-drow-l" style={{ color: 'var(--txt-2)' }}>
                    {row.label}
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--txt-f)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </div>
                  <div className="tx-drow-v" style={{ color: row.color }}>{row.value}</div>
                </button>
              )
            }
            return (
              <div key={row.label} className="tx-drow">
                <div className="tx-drow-l" style={{ color: 'var(--txt-2)' }}>{row.label}</div>
                <div className="tx-drow-v" style={{ color: row.color }}>{row.value}</div>
              </div>
            )
          })}
        </div>
        <ContextualHelp
          term="Retención en la fuente"
          explanation="Es un anticipo del impuesto de renta que tu cliente te descuenta al pagarte. No es un gasto tuyo — es un pago adelantado que el gobierno te reconoce al declarar. Quadra la calcula automáticamente según tu tarifa configurada en perfil."
        />
        <div className="card-sub" style={{ marginTop: 14 }}>
          Disponible acumulado = ingreso bruto menos retención, PILA y reserva que ya separaste este año.
        </div>
        <div className="dtotal">
          <div className="dtotal-l">Disponible real acumulado</div>
          <div className="dtotal-v" style={{ color: 'var(--txt)' }}>{fmtCurrency(summary.disponibleTotal)}</div>
        </div>
      </div>

      <div className="card annual-insights-card">
        <div className="annual-insights-head" style={{ marginBottom: 14 }}>
          <div
            className="card-title"
            style={{
              fontFamily: 'var(--q-font)',
              fontSize: 17,
              fontWeight: 700,
              letterSpacing: '-0.02em',
              color: 'var(--txt)',
            }}
          >
            Lectura rápida del año
          </div>
        </div>
        <div className="annual-insights-list">
          <div className="annual-insight-row">
            <div className="annual-insight-copy">
              <div
                className="annual-insight-label"
                style={{ fontFamily: 'var(--q-font)', fontSize: 14.5, fontWeight: 700, letterSpacing: '-0.015em', color: 'var(--txt)' }}
              >
                Mejor mes
              </div>
              <div
                className="annual-insight-note"
                style={{ fontFamily: 'var(--q-font)', fontSize: 12.5, lineHeight: 1.4, color: 'var(--txt-2)', marginTop: 2 }}
              >
                El mes con mayor ingreso bruto registrado.
              </div>
            </div>
            <div
              className="annual-insight-metric"
              style={{ fontFamily: 'var(--q-font)', fontSize: 15, fontWeight: 700, letterSpacing: '-0.015em', fontVariantNumeric: 'tabular-nums', color: 'var(--txt)', whiteSpace: 'nowrap' }}
            >
              {summary.bestMonthLabel}
            </div>
          </div>

          <div className="annual-insight-row">
            <div className="annual-insight-copy">
              <div
                className="annual-insight-label"
                style={{ fontFamily: 'var(--q-font)', fontSize: 14.5, fontWeight: 700, letterSpacing: '-0.015em', color: 'var(--txt)' }}
              >
                Promedio mensual
              </div>
              <div
                className="annual-insight-note"
                style={{ fontFamily: 'var(--q-font)', fontSize: 12.5, lineHeight: 1.4, color: 'var(--txt-2)', marginTop: 2 }}
              >
                Tu ritmo promedio de ingreso en el año.
              </div>
            </div>
            <div
              className="annual-insight-metric"
              style={{ fontFamily: 'var(--q-font)', fontSize: 15, fontWeight: 700, letterSpacing: '-0.015em', fontVariantNumeric: 'tabular-nums', color: 'var(--txt)', whiteSpace: 'nowrap' }}
            >
              {fmtCompact(summary.averageMonth)}
            </div>
          </div>

          <div className="annual-insight-row">
            <div className="annual-insight-copy">
              <div
                className="annual-insight-label"
                style={{ fontFamily: 'var(--q-font)', fontSize: 14.5, fontWeight: 700, letterSpacing: '-0.015em', color: 'var(--txt)' }}
              >
                Último pago registrado
              </div>
              <div
                className="annual-insight-note"
                style={{ fontFamily: 'var(--q-font)', fontSize: 12.5, lineHeight: 1.4, color: 'var(--txt-2)', marginTop: 2 }}
              >
                {summary.latestPaymentClient}
              </div>
            </div>
            <div
              className="annual-insight-metric"
              style={{ fontFamily: 'var(--q-font)', fontSize: 15, fontWeight: 700, letterSpacing: '-0.015em', fontVariantNumeric: 'tabular-nums', color: 'var(--txt)', whiteSpace: 'nowrap' }}
            >
              {summary.latestPaymentDate}
            </div>
          </div>
        </div>
      </div>

      <div className="annual-actions">
        <button type="button" className="btn btn-primary btn-full" onClick={() => switchTab(1)}>
          Ver movimientos del año
        </button>
        <button type="button" className="btn btn-secondary btn-full" onClick={() => navigate('A7')}>
          Exportar resumen
        </button>
        <button type="button" className="btn btn-ghost btn-full" onClick={() => navigate('I4')}>
          Ver indicadores del total
        </button>
      </div>
    </div>
  )
}
