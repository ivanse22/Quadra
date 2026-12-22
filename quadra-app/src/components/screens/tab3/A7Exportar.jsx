import { useMemo } from 'react'
import { useAppStore } from '../../../store/useAppStore'
import { toSafeDate } from '../../../lib/dateUtils'
import { formatExact } from '../../../lib/formatUtils'
import DistributionBar from '../../ui/DistributionBar'
import StatusCard from '../../ui/StatusCard'

function downloadCSV(payments, year) {
  const headers = ['Fecha', 'Cliente', 'Bruto (COP)', 'Retención', 'PILA', 'Reserva Renta', 'Disponible', 'Moneda', 'Tipo']
  const rows = payments.map((p) => [
    p.date || p.dateLabel || '',
    p.client || '',
    p.gross ?? 0,
    p.retencion ?? 0,
    p.pila ?? 0,
    p.reserva ?? 0,
    p.disponible ?? 0,
    p.currency || 'COP',
    p.type || 'ingreso',
  ])
  const csv = [headers, ...rows]
    .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
    .join('\n')
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `quadra-ingresos-${year}.csv`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export default function A7Exportar() {
  const { showToast, payments, navigate } = useAppStore()
  const currentYear = new Date().getFullYear()

  const yearPayments = useMemo(() => (
    payments
      .filter((p) => {
        const d = toSafeDate(p.date)
        return d && d.getFullYear() === currentYear
      })
      .sort((a, b) => toSafeDate(a.date) - toSafeDate(b.date))
  ), [payments, currentYear])

  const totals = useMemo(() => {
    const incomePayments = yearPayments.filter((p) => p.type !== 'pila' && p.type !== 'renta')
    return incomePayments.reduce((acc, p) => ({
      gross: acc.gross + (p.gross || 0),
      disponible: acc.disponible + (p.disponible || 0),
      retencion: acc.retencion + (p.retencion || 0),
      pila: acc.pila + (p.pila || 0),
      reserva: acc.reserva + (p.reserva || 0),
    }), { gross: 0, disponible: 0, retencion: 0, pila: 0, reserva: 0 })
  }, [yearPayments])

  const handleExport = (type) => {
    if (type === 'CSV') {
      if (!yearPayments.length) {
        showToast({ type: 'info', message: `No tienes pagos registrados en ${currentYear} para exportar.` })
        return
      }
      downloadCSV(yearPayments, currentYear)
      showToast({ type: 'success', message: `CSV con ${yearPayments.length} pagos de ${currentYear} descargado.` })
    } else {
      showToast({ type: 'info', message: 'Los reportes PDF estarán disponibles en la versión premium.' })
    }
  }

  if (yearPayments.length === 0) {
    return (
      <div className="q-body-inner">
        <StatusCard
          variant="empty"
          eyebrow={`Exportación ${currentYear}`}
          title={`Sin movimientos en ${currentYear}`}
          description="Cuando registres tus primeros ingresos del año, podrás descargar tu hoja de cálculo y reportes."
          icon={(
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
          )}
          actions={(
            <button type="button" className="btn btn-primary btn-full" onClick={() => navigate('I2')}>
              + Registrar un pago
            </button>
          )}
        />
      </div>
    )
  }

  const pct = (val) => (totals.gross > 0 ? Math.round((val / totals.gross) * 100) : 0)
  const barSegments = [
    { key: 'disp', label: 'Disp.', pct: pct(totals.disponible), value: `${pct(totals.disponible)}%`, color: '#B8F200' },
    ...(totals.retencion > 0 ? [{ key: 'ret', label: 'Ret.', pct: pct(totals.retencion), value: `${pct(totals.retencion)}%`, color: '#F87171' }] : []),
    ...(totals.pila > 0 ? [{ key: 'pila', label: 'PILA', pct: pct(totals.pila), value: `${pct(totals.pila)}%`, color: '#FBBF24' }] : []),
    ...(totals.reserva > 0 ? [{ key: 'res', label: 'Renta', pct: pct(totals.reserva), value: `${pct(totals.reserva)}%`, color: 'rgba(255,255,255,0.55)' }] : []),
  ]

  const exportOptions = [
    {
      title: 'Hoja de cálculo anual',
      desc: `CSV ordenado por fecha (${currentYear})`,
      premium: false,
    },
    {
      title: `Reporte ${currentYear} completo`,
      desc: 'Pagos con desglose de retenciones y PILA',
      premium: true,
    },
    {
      title: 'Resumen para contador',
      desc: 'Formato listo para declaración de renta',
      premium: true,
    },
  ]

  return (
    <div className="q-body-inner">
      <div className="hero-card">
        <div className="hero-eye">Resumen exportable · {currentYear}</div>
        <div className="hero-amount">
          {totals.gross > 0 ? formatExact(totals.gross) : `${yearPayments.length} ${yearPayments.length === 1 ? 'registro' : 'registros'}`}
        </div>
        <div className="hero-sub">
          {yearPayments.length} {yearPayments.length === 1 ? 'movimiento listo' : 'movimientos listos'} para descargar
        </div>
        {totals.gross > 0 && (
          <div style={{ marginTop: 14 }}>
            <DistributionBar tone="dark" segments={barSegments} />
          </div>
        )}
      </div>

      <div className="tx-list" style={{ padding: '4px 0' }}>
        {exportOptions.map((item, i, arr) => {
          const isLast = i === arr.length - 1
          return (
            <button
              key={item.title}
              type="button"
              className="tx-row"
              onClick={() => handleExport(item.premium ? 'PDF' : 'CSV')}
              style={{
                width: '100%',
                border: 'none',
                background: 'transparent',
                textAlign: 'left',
                padding: '14px 16px',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                position: 'relative',
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 13,
                  background: item.premium ? 'var(--surf-2)' : '#B8F200',
                  color: item.premium ? 'var(--txt-2)' : '#0B0F14',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z" />
                  <path d="M14 2v5h5" />
                  {!item.premium && <path d="M12 11v5M9.5 13.5L12 16l2.5-2.5" />}
                </svg>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="tx-name" style={{ marginBottom: 2 }}>{item.title}</div>
                <div className="tx-sub" style={{ whiteSpace: 'normal', lineHeight: 1.38 }}>{item.desc}</div>
              </div>
              <div style={{ flexShrink: 0, textAlign: 'right' }}>
                {item.premium ? (
                  <span style={{ display: 'inline-flex', padding: '5px 10px', borderRadius: 9999, background: 'var(--surf-2)', color: 'var(--txt-m)', fontSize: 11, fontWeight: 600 }}>
                    Próximo
                  </span>
                ) : (
                  <span style={{ display: 'inline-flex', padding: '6px 12px', borderRadius: 9999, background: '#B8F200', color: '#0B0F14', fontSize: 11.5, fontWeight: 700 }}>
                    CSV
                  </span>
                )}
              </div>
              {!isLast && (
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: 68,
                    right: 16,
                    bottom: 0,
                    height: 1,
                    background: 'var(--border)',
                    pointerEvents: 'none',
                  }}
                />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
