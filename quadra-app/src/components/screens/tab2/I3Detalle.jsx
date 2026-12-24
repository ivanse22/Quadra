import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { LayoutGroup, motion } from 'motion/react'
import { useAppStore } from '../../../store/useAppStore'
import haptic from '../../../lib/haptics'

const MotionSpan = motion.span
const MotionDiv = motion.div
import { formatDateLabel, getPaymentDateLabel, toDateInputValue } from '../../../lib/dateUtils'
import { formatExact } from '../../../lib/formatUtils'
import ContextualHelp from '../../ui/ContextualHelp'
import StatusCard from '../../ui/StatusCard'

const HOLD_DELETE_MS = 850
const HOLD_RING_RADIUS = 7.5
const HOLD_RING_CIRC = 2 * Math.PI * HOLD_RING_RADIUS
const fmt = (n) => formatExact(Math.abs(n || 0))
const fmtSigned = (n) => (Number(n) < 0 ? '−' : '') + fmt(n)

function TlIcon({ type, isLast }) {
  const color = isLast ? 'var(--txt)' : 'var(--txt-m)'
  if (type === 'doc') {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
        <polyline points="14 2 14 8 20 8" />
      </svg>
    )
  }
  if (type === 'calc') {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="2" width="16" height="20" rx="2" />
        <line x1="8" y1="6" x2="16" y2="6" />
        <line x1="8" y1="10" x2="16" y2="10" />
        <line x1="8" y1="14" x2="12" y2="14" />
      </svg>
    )
  }
  if (type === 'shield') {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    )
  }
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  )
}

export default function I3Detalle() {
  const { payments, selectedPaymentId, setSelectedPayment, setEditingPaymentId, addPayment, navigate, switchTab, removePayment, restorePayment, showToast } = useAppStore()
  const [tab, setTab] = useState('timeline')
  const [holdProgress, setHoldProgress] = useState(0)
  const holdRafRef = useRef(null)
  const holdStartRef = useRef(0)
  const holdCompletedRef = useRef(false)

  const p = payments.find((x) => x.id === selectedPaymentId) || payments[0]
  const isPilaPayment = p?.type === 'pila'
  const paymentDateLabel = getPaymentDateLabel(p)

  const paymentMethodLabel = useMemo(() => {
    if (!p) return 'Sin método'
    if (p.currency && p.currency !== 'COP' && p.originalAmount) {
      return `${p.method || 'Wise'} · ${p.currency} ${p.originalAmount.toLocaleString('es-CO')}`
    }
    return [p.method, p.currency || 'COP'].filter(Boolean).join(' · ')
  }, [p])

  const timelineItems = useMemo(() => {
    if (!p) return []
    if (isPilaPayment) {
      return [
        {
          icon: 'doc',
          date: paymentDateLabel,
          label: 'Quadra registró tu pago de PILA',
          note: [p.periodLabel ? `Período ${p.periodLabel}` : null, paymentMethodLabel].filter(Boolean).join(' · '),
          last: false,
        },
        {
          icon: 'shield',
          date: paymentDateLabel,
          label: `Se pagó ${fmt(p.pila)} de seguridad social`,
          note: 'Este movimiento usa el dinero que Quadra ya había reservado para tu PILA.',
          last: false,
        },
        {
          icon: 'check',
          date: paymentDateLabel,
          label: `Impacto en tu disponible: ${fmtSigned(p.disponible)}`,
          note: Number(p.disponible) < 0 ? 'El saldo disponible baja porque este pago ya fue ejecutado.' : 'Ya estaba reservado al registrar tus ingresos.',
          last: true,
        },
      ]
    }
    return [
      {
        icon: 'doc',
        eyebrow: 'Registro',
        label: 'Quadra registró tu pago',
        note: [p.client, paymentMethodLabel].filter(Boolean).join(' · '),
        last: false,
      },
      {
        icon: 'calc',
        eyebrow: 'Obligaciones separadas',
        label: 'Cálculo completado',
        pills: [
          p.retencion > 0 ? { text: `Retención −${fmt(p.retencion)}`, bg: 'var(--fin-deduct-dim)', fg: 'var(--fin-deduct)' } : null,
          p.pila > 0 ? { text: `PILA −${fmt(p.pila)}`, bg: 'var(--fin-reserve-dim)', fg: 'var(--fin-reserve)' } : null,
          p.reserva > 0 ? { text: `Renta −${fmt(p.reserva)}`, bg: 'var(--surf-2)', fg: 'var(--txt-2)' } : null,
        ].filter(Boolean),
        last: false,
      },
      {
        icon: 'check',
        eyebrow: 'Disponible hoy',
        label: `Tu disponible real: ${fmt(p.disponible)}`,
        note: 'Libre para usar hoy después de separar tus obligaciones.',
        last: true,
      },
    ]
  }, [p, isPilaPayment, paymentDateLabel, paymentMethodLabel])

  const handleDelete = useCallback(() => {
    if (!p?.id) return
    const snapshot = { ...p }
    removePayment(p.id)
    showToast({
      type: 'success',
      message: 'Pago eliminado',
      action: { label: 'Deshacer', fn: () => restorePayment(snapshot) },
    })
    switchTab(1)
  }, [p, removePayment, restorePayment, showToast, switchTab])

  const cancelHoldDelete = useCallback(() => {
    if (holdRafRef.current) {
      cancelAnimationFrame(holdRafRef.current)
      holdRafRef.current = null
    }
    holdStartRef.current = 0
    if (!holdCompletedRef.current) {
      setHoldProgress(0)
    }
  }, [])

  const startHoldDelete = useCallback(() => {
    if (holdRafRef.current || holdCompletedRef.current) return
    haptic.selection()
    holdStartRef.current = performance.now()
    const step = (now) => {
      const elapsed = now - holdStartRef.current
      const progress = Math.min(1, elapsed / HOLD_DELETE_MS)
      setHoldProgress(progress)
      if (progress >= 1) {
        holdRafRef.current = null
        holdCompletedRef.current = true
        haptic.heavy()
        handleDelete()
        return
      }
      holdRafRef.current = requestAnimationFrame(step)
    }
    holdRafRef.current = requestAnimationFrame(step)
  }, [handleDelete])

  useEffect(() => () => {
    if (holdRafRef.current) cancelAnimationFrame(holdRafRef.current)
  }, [])

  const handleDuplicate = () => {
    if (!p) return
    const today = toDateInputValue(new Date())
    const newId = Date.now()
    addPayment({
      id: newId,
      client: p.client,
      method: p.method,
      currency: p.currency || 'COP',
      originalAmount: p.originalAmount ?? null,
      gross: p.gross || 0,
      retencion: p.retencion || 0,
      pila: p.pila || 0,
      reserva: p.reserva || 0,
      disponible: p.disponible || 0,
      date: today,
      dateLabel: formatDateLabel(today),
      type: p.type || 'income',
      periodLabel: p.periodLabel,
      pilaDetalle: p.pilaDetalle,
      retencionDetalle: p.retencionDetalle,
    })
    haptic.success()
    setSelectedPayment(newId)
    showToast({ type: 'success', message: 'Pago duplicado para hoy' })
  }

  const cascadeSegments = useMemo(() => {
    if (!p || isPilaPayment || !(p.gross > 0)) return []
    const total = p.gross
    const items = [
      { key: 'tuyo', label: 'Tuyo', amount: Math.max(0, p.disponible || 0), color: 'var(--volt)' },
      { key: 'ret', label: 'Retención', amount: p.retencion || 0, color: '#EF4444' },
      { key: 'pila', label: 'PILA', amount: p.pila || 0, color: '#F59E0B' },
      { key: 'renta', label: 'Renta', amount: p.reserva || 0, color: 'rgba(255, 255, 255, 0.45)' },
    ].filter((s) => s.amount > 0)
    return items.map((s) => ({
      ...s,
      pct: Math.max(3, Math.round((s.amount / total) * 100)),
    }))
  }, [p, isPilaPayment])

  if (!p) {
    return (
      <div className="q-body-inner">
        <StatusCard
          variant="empty"
          title="Movimiento no encontrado"
          description="Este pago ya no está disponible o fue eliminado."
          actions={(
            <button type="button" className="btn btn-primary btn-full" onClick={() => switchTab(1)}>
              Volver a Mis Ingresos
            </button>
          )}
        />
      </div>
    )
  }

  return (
    <div className="q-body-inner">

      {/* ── Obsidian Hero Card ── */}
      <div className="hero-card">
        <div style={{ marginBottom: 14 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 12px',
              borderRadius: 9999,
              background: isPilaPayment ? 'rgba(251, 191, 36, 0.18)' : 'rgba(184, 242, 0, 0.16)',
              color: isPilaPayment ? 'var(--fin-reserve)' : 'var(--volt)',
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            {isPilaPayment ? (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            ) : (
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            )}
            {isPilaPayment ? 'Pago PILA' : 'Disponible real'}
          </span>
        </div>

        <div className="hero-amount">
          {isPilaPayment ? `−${fmt(p.pila)}` : fmt(p.gross)}
        </div>

        {!isPilaPayment ? (
          <div className="hero-sub">
            Disponible real <strong style={{ color: 'var(--volt)', fontWeight: 700 }}>{fmt(p.disponible)}</strong> · COP
          </div>
        ) : (
          <div className="hero-sub">Seguridad social · COP</div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 14 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '5px 10px',
              background: 'rgba(255, 255, 255, 0.09)',
              borderRadius: 9999,
              fontSize: 11.5,
              fontWeight: 500,
              color: 'rgba(255, 255, 255, 0.86)',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            {isPilaPayment ? (p.periodLabel || 'Pago PILA') : (p.client || 'Sin cliente')}
          </span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '5px 10px',
              background: 'rgba(255, 255, 255, 0.09)',
              borderRadius: 9999,
              fontSize: 11.5,
              fontWeight: 500,
              color: 'rgba(255, 255, 255, 0.86)',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            {paymentDateLabel}
          </span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '5px 10px',
              background: 'rgba(255, 255, 255, 0.09)',
              borderRadius: 9999,
              fontSize: 11.5,
              fontWeight: 500,
              color: 'rgba(255, 255, 255, 0.86)',
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="1" y="4" width="22" height="16" rx="2" />
              <line x1="1" y1="10" x2="23" y2="10" />
            </svg>
            {paymentMethodLabel}
          </span>
        </div>

        {/* ── Smart Receipt Cascade ── */}
        {cascadeSegments.length > 0 && (
          <div
            style={{
              marginTop: 16,
              paddingTop: 14,
              borderTop: '1px solid rgba(255, 255, 255, 0.10)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 11,
                fontWeight: 600,
                color: 'rgba(255, 255, 255, 0.62)',
                marginBottom: 8,
              }}
            >
              <span>Bruto → Retención → PILA → Renta → Tuyo</span>
              <span style={{ fontVariantNumeric: 'tabular-nums', color: 'rgba(255, 255, 255, 0.85)' }}>
                {fmt(p.gross)}
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                height: 8,
                borderRadius: 9999,
                overflow: 'hidden',
                background: 'rgba(255, 255, 255, 0.10)',
                gap: 2,
              }}
              aria-label="Desglose proporcional del recibo"
            >
              {cascadeSegments.map((seg, idx) => (
                <MotionDiv
                  key={seg.key}
                  initial={{ width: 0 }}
                  animate={{ width: `${seg.pct}%` }}
                  transition={{ duration: 0.5, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    height: '100%',
                    background: seg.color,
                    borderRadius: 9999,
                  }}
                />
              ))}
            </div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '6px 12px',
                marginTop: 9,
                fontSize: 11,
                color: 'rgba(255, 255, 255, 0.78)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {cascadeSegments.map((seg) => (
                <span key={seg.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 7, height: 7, borderRadius: 9999, background: seg.color, flexShrink: 0 }} />
                  <span>{seg.label}</span>
                  <strong style={{ color: '#fff', fontWeight: 600 }}>{seg.pct}%</strong>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Segmented Switcher (consistent with I1Pagos pill switcher) ── */}
      <LayoutGroup id="i3-tab-pill">
        <div
          role="tablist"
          aria-label="Vista del detalle"
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 4,
            padding: 4,
            borderRadius: 9999,
            background: 'var(--bg)',
            border: '1px solid var(--border)',
            boxShadow: 'var(--shadow-xs)',
          }}
        >
          {[
            { id: 'timeline', label: 'Resumen' },
            { id: 'details', label: 'Detalles' },
          ].map((item) => {
            const isActive = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`i1-quick-pill${isActive ? ' is-active' : ''}`}
                style={{
                  height: 36,
                  padding: '0 14px',
                  fontSize: 13,
                  fontWeight: isActive ? 700 : 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                onClick={() => {
                  haptic.selection()
                  setTab(item.id)
                }}
              >
                {isActive && (
                  <MotionSpan
                    layoutId="i3-tab-pill"
                    className="i1-quick-pill-bg"
                    transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                    aria-hidden="true"
                  />
                )}
                <span style={{ position: 'relative', zIndex: 1 }}>{item.label}</span>
              </button>
            )
          })}
        </div>
      </LayoutGroup>

      {/* ── Timeline Tab ── */}
      {tab === 'timeline' && (
        <div className="card tx-timeline" style={{ padding: '18px 16px' }}>
          {timelineItems.map((item, i) => (
            <div
              key={i}
              className="tl-row"
              style={{ paddingBottom: item.last ? 0 : 20, position: 'relative' }}
            >
              <div className="tl-left" style={{ width: 30, position: 'relative' }}>
                <div
                  className="tl-check"
                  style={item.last
                    ? {
                        background: 'var(--volt)',
                        width: 30,
                        height: 30,
                        borderRadius: 9999,
                        border: 'none',
                        boxShadow: '0 0 0 4px rgba(184, 242, 0, 0.24)',
                        zIndex: 1,
                      }
                    : {
                        background: 'var(--surf-2)',
                        width: 28,
                        height: 28,
                        borderRadius: 9999,
                        border: '1px solid var(--border)',
                        zIndex: 1,
                      }
                  }
                >
                  <TlIcon type={item.icon} isLast={item.last} />
                </div>
                {!item.last && (
                  <div
                    className="tl-line-seg"
                    style={{
                      width: 2,
                      flex: 1,
                      background: 'var(--border)',
                      margin: 0,
                      marginBottom: -20,
                      minHeight: 20,
                    }}
                  />
                )}
              </div>
              <div className="tl-content" style={{ minWidth: 0, flex: 1 }}>
                <div
                  className="tl-date"
                  style={{
                    color: item.last ? 'var(--fin-income)' : 'var(--txt-m)',
                    fontFamily: 'var(--q-font)',
                    fontSize: 12,
                    fontWeight: 600,
                    letterSpacing: '-0.005em',
                  }}
                >
                  {item.eyebrow || item.date}
                </div>
                <div
                  className="tl-label"
                  style={{
                    marginTop: 2,
                    fontFamily: 'var(--q-font)',
                    fontSize: 15,
                    fontWeight: 700,
                    letterSpacing: '-0.02em',
                    lineHeight: 1.3,
                    color: 'var(--txt)',
                  }}
                >
                  {item.label}
                </div>
                {item.pills && item.pills.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    {item.pills.map((pill) => (
                      <span
                        key={pill.text}
                        style={{
                          fontSize: 11.5,
                          fontWeight: 600,
                          fontVariantNumeric: 'tabular-nums',
                          padding: '4px 9px',
                          borderRadius: 9999,
                          background: pill.bg,
                          color: pill.fg,
                        }}
                      >
                        {pill.text}
                      </span>
                    ))}
                  </div>
                )}
                {item.note && (
                  <div
                    style={{
                      marginTop: 4,
                      fontFamily: 'var(--q-font)',
                      fontSize: 13,
                      fontWeight: 400,
                      lineHeight: 1.45,
                      color: 'var(--txt-2)',
                    }}
                  >
                    {item.note}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Details Tab ── */}
      {tab === 'details' && (
        <div className="card tx-detail-data">
          <div className="card-title" style={{ marginBottom: 12 }}>
            {isPilaPayment ? 'Detalle del movimiento' : 'Detalles del cálculo'}
          </div>

          {isPilaPayment ? (
            [
              { l: 'Valor pagado de PILA', v: `−${fmt(p.pila)}`, c: 'var(--fin-reserve)' },
              { l: 'Impacto en disponible', v: fmtSigned(p.disponible), c: Number(p.disponible) < 0 ? 'var(--fin-reserve)' : undefined },
              { l: 'Retención aplicada', v: fmt(p.retencion) },
              { l: 'Reserva renta afectada', v: fmt(p.reserva) },
            ].map((row, i, rows) => (
              <div key={row.l} className="tx-drow" style={i === rows.length - 1 ? { borderBottom: 'none' } : undefined}>
                <span className="tx-drow-l">{row.l}</span>
                <span className="tx-drow-v" style={row.c ? { color: row.c } : undefined}>{row.v}</span>
              </div>
            ))
          ) : (
            <>
              <div className="tx-drow">
                <span className="tx-drow-l">Pago bruto recibido</span>
                <span className="tx-drow-v" style={{ color: 'var(--fin-income)' }}>{fmt(p.gross)}</span>
              </div>
              <div className="tx-drow">
                <div className="tx-drow-l" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
                  <span>Retención en la fuente</span>
                  {p.gross > 0 && p.retencion > 0 && (
                    <span className="i3-legal-hint">
                      ~{(Math.round((p.retencion / p.gross) * 1000) / 10).toString().replace(/\.0$/, '')}% del bruto
                    </span>
                  )}
                </div>
                <span className="tx-drow-v" style={{ color: p.retencion > 0 ? 'var(--fin-deduct)' : 'var(--txt-m)' }}>
                  {p.retencion > 0 ? `−${fmt(p.retencion)}` : '$0'}
                </span>
              </div>

              {p.pilaDetalle && p.pila > 0 ? (
                <div
                  className="pila-mes-blk"
                  style={{
                    margin: '10px 0',
                    padding: '12px 14px',
                    borderRadius: 16,
                    background: 'var(--surf-1)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--txt)' }}>
                      PILA (seguridad social)
                    </span>
                  </div>
                  <div style={{ marginBottom: 8 }}>
                    <ContextualHelp
                      term="¿Cómo se calcula el IBC?"
                      explanation="Salud 12,5% y pensión 16% se aplican sobre el IBC (40% de tus ingresos con ajustes legales), no sobre el 100% de la factura."
                    />
                  </div>
                  {[
                    { l: 'IBC del mes (base)', v: fmt(p.pilaDetalle.ibc) },
                    { l: 'Salud 12,5% del IBC', v: `−${fmt(p.pilaDetalle.salud)}`, c: 'var(--fin-reserve)' },
                    { l: 'Pensión 16% del IBC', v: `−${fmt(p.pilaDetalle.pension)}`, c: 'var(--fin-reserve)' },
                    { l: 'ARL riesgo I', v: `−${fmt(p.pilaDetalle.arl)}`, c: 'var(--fin-reserve)' },
                    { l: 'Obligación del mes', v: `−${fmt(p.pilaDetalle.obligacionMensual)}`, bold: true },
                    ...(p.pilaDetalle.yaReservadoMes > 0
                      ? [{ l: 'Ya reservado en el mes', v: `−${fmt(p.pilaDetalle.yaReservadoMes)}`, c: 'var(--txt-m)' }]
                      : []),
                  ].map(({ l, v, c, bold }) => (
                    <div key={l} className="tx-drow" style={{ border: 'none', padding: '3px 0' }}>
                      <span className="tx-drow-l" style={bold ? { fontWeight: 600, color: 'var(--txt)' } : undefined}>{l}</span>
                      <span className="tx-drow-v" style={{ ...(c ? { color: c } : undefined), ...(bold ? { fontWeight: 700 } : undefined) }}>{v}</span>
                    </div>
                  ))}
                  <div
                    className="tx-drow"
                    style={{
                      border: 'none',
                      padding: '8px 0 0',
                      marginTop: 6,
                      borderTop: '1px solid var(--c-divider, rgba(11, 15, 20, 0.06))',
                    }}
                  >
                    <span className="tx-drow-l" style={{ fontWeight: 600, color: 'var(--txt)' }}>Reservado en este pago</span>
                    <span className="tx-drow-v" style={{ color: 'var(--fin-reserve)', fontWeight: 700 }}>−{fmt(p.pila)}</span>
                  </div>
                </div>
              ) : p.pila > 0 ? (
                <div className="tx-drow">
                  <span className="tx-drow-l">PILA (total reservado)</span>
                  <span className="tx-drow-v" style={{ color: 'var(--fin-reserve)' }}>−{fmt(p.pila)}</span>
                </div>
              ) : null}

              <div className="tx-drow">
                <span className="tx-drow-l">Reserva declaración renta</span>
                <span className="tx-drow-v" style={{ color: p.reserva > 0 ? 'var(--txt)' : 'var(--txt-m)' }}>
                  {p.reserva > 0 ? `−${fmt(p.reserva)}` : '$0'}
                </span>
              </div>
              <div
                className="tx-drow"
                style={{
                  borderBottom: 'none',
                  borderTop: '1px solid var(--c-divider, rgba(11, 15, 20, 0.06))',
                  paddingTop: 12,
                  marginTop: 4,
                }}
              >
                <span className="tx-drow-l" style={{ fontWeight: 600, color: 'var(--txt)' }}>Disponible real</span>
                <span className="tx-drow-v" style={{ color: 'var(--txt)', fontWeight: 700, fontSize: 16 }}>{fmt(p.disponible)}</span>
              </div>
            </>
          )}

          {/* Datos del pago */}
          <div className="card-divider" />
          <div className="card-title" style={{ marginBottom: 12 }}>
            Datos del pago
          </div>
          {(isPilaPayment
            ? [
                { icon: 'user', l: 'Concepto', v: p.client || 'Pago PILA' },
                { icon: 'cal', l: 'Período', v: p.periodLabel || 'Mes en curso' },
                { icon: 'cal', l: 'Fecha', v: paymentDateLabel },
                { icon: 'card', l: 'Método', v: paymentMethodLabel },
              ]
            : [
                { icon: 'user', l: 'Cliente', v: p.client || '—' },
                { icon: 'cal', l: 'Fecha', v: paymentDateLabel },
                { icon: 'card', l: 'Método', v: paymentMethodLabel },
              ]
          ).map((row, i, rows) => (
            <div key={row.l} className="tx-drow" style={i === rows.length - 1 ? { borderBottom: 'none' } : undefined}>
              <span className="tx-drow-l" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                {row.icon === 'user' && (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--txt-m)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                )}
                {row.icon === 'cal' && (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--txt-m)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                  </svg>
                )}
                {row.icon === 'card' && (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--txt-m)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="1" y="4" width="22" height="16" rx="2" />
                    <line x1="1" y1="10" x2="23" y2="10" />
                  </svg>
                )}
                {row.l}
              </span>
              <span className="tx-drow-v">{row.v}</span>
            </div>
          ))}
        </div>
      )}

      {/* ── Footer acciones DS v2 ── */}
      <div className="i3-footer-actions" style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%' }}>
        <div style={{ display: 'grid', gridTemplateColumns: isPilaPayment ? '1fr 1fr' : '1fr 1fr 1fr', gap: 8, width: '100%' }}>
          {!isPilaPayment && (
            <button
              type="button"
              className="btn btn-secondary"
              style={{ width: '100%', minWidth: 0, height: 44, padding: '0 10px', fontSize: 13, fontWeight: 600 }}
              onClick={() => {
                haptic.tap()
                setEditingPaymentId(p.id)
                navigate('I2')
              }}
            >
              Editar
            </button>
          )}
          <button
            type="button"
            className="btn btn-secondary"
            style={{ width: '100%', minWidth: 0, height: 44, padding: '0 10px', fontSize: 13, fontWeight: 600 }}
            onClick={() => navigate('D2')}
          >
            Ver cálculo
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ width: '100%', minWidth: 0, height: 44, padding: '0 10px', fontSize: 13, fontWeight: 600, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
            onClick={handleDuplicate}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
            Duplicar
          </button>
        </div>

        <button
          type="button"
          className="btn i3-delete-pill"
          style={{
            width: '100%',
            height: 44,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            position: 'relative',
            overflow: 'hidden',
            userSelect: 'none',
            touchAction: 'none',
          }}
          onPointerDown={startHoldDelete}
          onPointerUp={cancelHoldDelete}
          onPointerLeave={cancelHoldDelete}
          onPointerCancel={cancelHoldDelete}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              startHoldDelete()
            }
          }}
          onKeyUp={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              cancelHoldDelete()
            }
          }}
          aria-label="Mantén presionado para eliminar este pago"
        >
          <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" style={{ flexShrink: 0 }}>
            <circle
              cx="10"
              cy="10"
              r={HOLD_RING_RADIUS}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.22"
              strokeWidth="2.2"
            />
            <circle
              cx="10"
              cy="10"
              r={HOLD_RING_RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeDasharray={HOLD_RING_CIRC}
              strokeDashoffset={HOLD_RING_CIRC * (1 - holdProgress)}
              transform="rotate(-90 10 10)"
            />
          </svg>
          <span>{holdProgress > 0 ? 'Eliminando...' : 'Mantén presionado para eliminar'}</span>
        </button>
      </div>
    </div>
  )
}
