import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { useAppStore } from '../../../store/useAppStore'
import { toSafeDate } from '../../../lib/dateUtils'
import { formatExact } from '../../../lib/formatUtils'
import haptic from '../../../lib/haptics'
import DistributionBar from '../../ui/DistributionBar'
import StatusCard from '../../ui/StatusCard'

const MotionDiv = motion.div
const MotionSpan = motion.span
const MotionPath = motion.path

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
  const [selectedYear, setSelectedYear] = useState(currentYear)
  const yearOptions = [currentYear, currentYear - 1]
  const [csvState, setCsvState] = useState('idle')
  const timersRef = useRef([])

  useEffect(() => () => {
    timersRef.current.forEach(clearTimeout)
    timersRef.current = []
  }, [])

  const yearPayments = useMemo(() => (
    payments
      .filter((p) => {
        const d = toSafeDate(p.date)
        return d && d.getFullYear() === selectedYear
      })
      .sort((a, b) => toSafeDate(a.date) - toSafeDate(b.date))
  ), [payments, selectedYear])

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

  const handleCopyAccountantSummary = async () => {
    const lines = [
      `Resumen fiscal ${selectedYear} — Quadra`,
      `Movimientos: ${yearPayments.length}`,
      `Ingresos brutos: ${formatExact(totals.gross)}`,
      `Retenciones en la fuente: ${formatExact(totals.retencion)}`,
      `PILA reservada: ${formatExact(totals.pila)}`,
      `Reserva de renta: ${formatExact(totals.reserva)}`,
      `Disponible real: ${formatExact(totals.disponible)}`,
    ]
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(lines.join('\n'))
      }
      haptic.success()
      showToast({ type: 'success', message: `Resumen ${selectedYear} copiado para tu contador` })
    } catch {
      showToast({ type: 'info', message: 'No se pudo copiar al portapapeles' })
    }
  }

  const handleExport = (type) => {
    if (type === 'CSV') {
      if (csvState !== 'idle') return
      if (!yearPayments.length) {
        showToast({ type: 'info', message: `No tienes pagos registrados en ${selectedYear} para exportar.` })
        return
      }
      setCsvState('loading')
      const loadTimer = setTimeout(() => {
        downloadCSV(yearPayments, selectedYear)
        haptic.success()
        setCsvState('done')
        showToast({ type: 'success', message: `CSV con ${yearPayments.length} pagos de ${selectedYear} descargado.` })
        const resetTimer = setTimeout(() => {
          setCsvState('idle')
        }, 2200)
        timersRef.current.push(resetTimer)
      }, 280)
      timersRef.current.push(loadTimer)
    } else {
      showToast({ type: 'info', message: 'Los reportes PDF estarán disponibles en la versión premium.' })
    }
  }

  const yearSelector = (
    <div role="tablist" aria-label="Año a exportar" style={{ display: 'inline-flex', gap: 6 }}>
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
  )

  if (yearPayments.length === 0) {
    return (
      <div className="q-body-inner">
        {yearSelector}
        <StatusCard
          variant="empty"
          eyebrow={`Exportación ${selectedYear}`}
          title={`Sin movimientos en ${selectedYear}`}
          description="Cuando registres tus primeros ingresos del año, podrás descargar tu hoja de cálculo y reportes."
          icon={(
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
          )}
          actions={(
            <button type="button" className="btn btn-primary btn-full t-btn-press" onClick={() => navigate('I2')}>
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
      desc: `CSV ordenado por fecha (${selectedYear})`,
      premium: false,
    },
    {
      title: `Reporte ${selectedYear} completo`,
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
      {yearSelector}
      <div className="hero-card">
        <div className="hero-eye">Resumen exportable · {selectedYear}</div>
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

      {totals.gross > 0 && (
        <div className="card">
          <div className="card-title" style={{ marginBottom: 8 }}>Totales {selectedYear}</div>
          <div className="tx-drow">
            <span className="tx-drow-l">Ingresos brutos</span>
            <span className="tx-drow-v" style={{ color: 'var(--fin-income)' }}>{formatExact(totals.gross)}</span>
          </div>
          <div className="tx-drow">
            <span className="tx-drow-l">Retenciones</span>
            <span className="tx-drow-v" style={{ color: 'var(--fin-deduct)' }}>−{formatExact(totals.retencion)}</span>
          </div>
          <div className="tx-drow">
            <span className="tx-drow-l">PILA reservada</span>
            <span className="tx-drow-v" style={{ color: 'var(--fin-reserve)' }}>−{formatExact(totals.pila)}</span>
          </div>
          <div className="tx-drow" style={{ borderBottom: 'none' }}>
            <span className="tx-drow-l">Disponible real</span>
            <span className="tx-drow-v" style={{ fontWeight: 700 }}>{formatExact(totals.disponible)}</span>
          </div>
        </div>
      )}

      <button type="button" className="btn btn-secondary btn-full" onClick={handleCopyAccountantSummary}>
        Copiar resumen para tu contador
      </button>

      <div className="tx-list" style={{ padding: '4px 0' }}>
        {exportOptions.map((item, i, arr) => {
          const isLast = i === arr.length - 1
          const isCsv = !item.premium
          return (
            <button
              key={item.title}
              type="button"
              className="tx-row t-btn-press"
              data-state={isCsv ? csvState : undefined}
              aria-busy={isCsv && csvState === 'loading' ? 'true' : undefined}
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
                  <span
                    className="t-loading-btn"
                    data-state={csvState}
                    style={{
                      position: 'relative',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '6px 12px',
                      borderRadius: 9999,
                      background: '#B8F200',
                      color: '#0B0F14',
                      fontSize: 11.5,
                      fontWeight: 700,
                    }}
                  >
                    <span
                      className="t-loading-btn-label"
                      style={{
                        opacity: csvState === 'idle' ? 1 : 0,
                        transform: csvState === 'idle' ? 'scale(1)' : 'scale(0.6)',
                        filter: csvState === 'idle' ? 'blur(0px)' : 'blur(2px)',
                        transition: 'opacity 200ms ease-in-out, transform 200ms ease-in-out, filter 200ms ease-in-out',
                      }}
                    >
                      CSV
                    </span>
                    <span
                      className="t-loading-btn-icon t-loading-btn-spin"
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'grid',
                        placeItems: 'center',
                        pointerEvents: 'none',
                        opacity: csvState === 'loading' ? 1 : 0,
                        transform: csvState === 'loading' ? 'scale(1)' : 'scale(0.6)',
                        filter: csvState === 'loading' ? 'blur(0px)' : 'blur(2px)',
                        transition: 'opacity 200ms ease-in-out, transform 200ms ease-in-out, filter 200ms ease-in-out',
                      }}
                    >
                      <MotionDiv
                        animate={csvState === 'loading' ? { rotate: 360 } : { rotate: 0 }}
                        transition={csvState === 'loading' ? { repeat: Infinity, duration: 0.7, ease: 'linear' } : { duration: 0 }}
                        style={{ display: 'inline-flex' }}
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round">
                          <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                        </svg>
                      </MotionDiv>
                    </span>
                    <span
                      className="t-loading-btn-icon t-loading-btn-done"
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        display: 'grid',
                        placeItems: 'center',
                        pointerEvents: 'none',
                        opacity: csvState === 'done' ? 1 : 0,
                        transform: csvState === 'done' ? 'scale(1)' : 'scale(0.6)',
                        filter: csvState === 'done' ? 'blur(0px)' : 'blur(2px)',
                        transition: 'opacity 200ms ease-in-out, transform 200ms ease-in-out, filter 200ms ease-in-out',
                      }}
                    >
                      {csvState === 'done' && (
                        <MotionSpan
                          className="t-success-check"
                          data-state="in"
                          initial={{ opacity: 0, rotate: 24, y: 4, filter: 'blur(2px)' }}
                          animate={{ opacity: 1, rotate: 0, y: 0, filter: 'blur(0px)' }}
                          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                          style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                            <MotionPath
                              d="M20 6L9 17L4 12"
                              initial={{ pathLength: 0 }}
                              animate={{ pathLength: 1 }}
                              transition={{ duration: 0.4, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
                            />
                          </svg>
                        </MotionSpan>
                      )}
                    </span>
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
