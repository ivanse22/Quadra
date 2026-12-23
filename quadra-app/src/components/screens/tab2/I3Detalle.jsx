import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'motion/react'
import { useAppStore } from '../../../store/useAppStore'

const MotionSpan = motion.span
import { getPaymentDateLabel } from '../../../lib/dateUtils'
import { formatExact } from '../../../lib/formatUtils'
import ContextualHelp from '../../ui/ContextualHelp'
import StatusCard from '../../ui/StatusCard'

const DIALOG_CLOSE_MS = 200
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
  const { payments, selectedPaymentId, navigate, switchTab, removePayment, showToast } = useAppStore()
  const [tab, setTab] = useState('timeline')
  const [showDelDialog, setShowDelDialog] = useState(false)
  const [dialogClosing, setDialogClosing] = useState(false)
  const overlayRef = useRef(null)
  const dialogRef = useRef(null)
  const closeTimerRef = useRef(null)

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

  const closeDelDialog = useCallback(() => {
    if (dialogClosing) return
    setDialogClosing(true)
    if (overlayRef.current) {
      overlayRef.current.style.transition = `opacity ${DIALOG_CLOSE_MS}ms ease`
      overlayRef.current.style.opacity = '0'
    }
    if (dialogRef.current) {
      dialogRef.current.style.transition = `transform ${DIALOG_CLOSE_MS}ms cubic-bezier(0.4, 0, 1, 1), opacity ${DIALOG_CLOSE_MS}ms ease`
      dialogRef.current.style.transform = 'translateY(8px) scale(0.95)'
      dialogRef.current.style.opacity = '0'
    }
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    closeTimerRef.current = setTimeout(() => {
      setShowDelDialog(false)
      setDialogClosing(false)
    }, DIALOG_CLOSE_MS)
  }, [dialogClosing])

  useEffect(() => () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
  }, [])

  useEffect(() => {
    if (!showDelDialog) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        closeDelDialog()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showDelDialog, closeDelDialog])

  const handleDelete = () => {
    setShowDelDialog(false)
    setDialogClosing(false)
    if (p?.id) removePayment(p.id)
    showToast({ type: 'success', message: 'Pago eliminado' })
    switchTab(1)
  }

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

  const phoneEl = typeof document !== 'undefined' ? document.querySelector('.q-phone') : null

  return (
    <div className="q-body-inner">
      {/* ── Dialog eliminar — portado a .q-phone ── */}
      {showDelDialog && phoneEl && createPortal(
        <div ref={overlayRef} className="dialog-overlay" onClick={closeDelDialog}>
          <div
            ref={dialogRef}
            className="dialog"
            role="dialog"
            aria-modal="true"
            aria-label="¿Eliminar este pago?"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="dialog-body">
              <div
                className="dialog-icon"
                style={{
                  background: 'rgba(239, 68, 68, 0.12)',
                  color: 'var(--fin-deduct)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 14px',
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6l-1 14H6L5 6" />
                </svg>
              </div>
              <div className="dialog-title">¿Eliminar este pago?</div>
              <div className="dialog-desc">Esta acción no se puede deshacer. El cálculo será revertido.</div>
            </div>
            <div className="dialog-btns">
              <button type="button" className="dbtn dbtn-danger" onClick={handleDelete}>
                Sí, eliminar
              </button>
              <button type="button" className="dbtn dbtn-ghost" onClick={closeDelDialog}>
                Cancelar
              </button>
            </div>
          </div>
        </div>,
        phoneEl
      )}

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
      </div>

      {/* ── Segmented Switcher (.seg) ── */}
      <div className="seg seg-ctrl" role="tablist" style={{ display: 'flex', gap: 4 }}>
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
              className="seg-btn"
              style={{
                flex: 1,
                position: 'relative',
                borderBottom: 'none',
                marginBottom: 0,
                height: 36,
                background: 'transparent',
                color: isActive ? 'var(--txt)' : 'var(--txt-m)',
                fontWeight: isActive ? 700 : 600,
              }}
              onClick={() => setTab(item.id)}
            >
              {isActive && (
                <MotionSpan
                  layoutId="i3-tab-pill"
                  transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: 9999,
                    background: 'var(--surf-1)',
                    boxShadow: '0 2px 8px rgba(11, 15, 20, 0.08)',
                    zIndex: 0,
                  }}
                />
              )}
              <span style={{ position: 'relative', zIndex: 1 }}>{item.label}</span>
            </button>
          )
        })}
      </div>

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
                    fontSize: 11.5,
                    fontWeight: 600,
                    letterSpacing: '0.01em',
                  }}
                >
                  {item.eyebrow || item.date}
                </div>
                <div className="tl-label" style={{ marginTop: 2 }}>
                  {item.last ? <strong>{item.label}</strong> : item.label}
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
                      fontSize: 12.5,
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
      <div className="i3-footer-actions" style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <button
          type="button"
          className="btn btn-secondary"
          style={{ flex: 1, height: 44 }}
          onClick={() => navigate('D2')}
        >
          ¿Cómo se calculó esto?
        </button>
        <button
          type="button"
          className="btn i3-delete-pill"
          style={{ height: 44, paddingLeft: 18, paddingRight: 18, display: 'inline-flex', alignItems: 'center', gap: 6 }}
          onClick={() => { setDialogClosing(false); setShowDelDialog(true) }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
            <path d="M10 11v6M14 11v6" />
          </svg>
          Eliminar
        </button>
      </div>
    </div>
  )
}
