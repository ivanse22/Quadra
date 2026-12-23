import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'motion/react'
import { useAppStore } from '../../../store/useAppStore'
import haptic from '../../../lib/haptics'
import { calcularPago } from '../../../lib/calculadoraFinanciera'

const MotionDiv = motion.div
import { formatDateButtonLabel, formatDateLabel, toDateInputValue } from '../../../lib/dateUtils'
import { formatExact, getAvatarStyle, getInitials } from '../../../lib/formatUtils'
import AmountField from '../../ui/AmountField'
import ContextualHelp from '../../ui/ContextualHelp'
import DistributionBar from '../../ui/DistributionBar'
import DatePickerSheet from '../../ui/DatePickerSheet'
import { IconAlertTriangle, IconCalendar, IconChevronDown } from '../../ui/Icons'

const METHODS = ['Transferencia', 'PSE', 'Wise', 'Efectivo']
const TASAS_CAMBIO = { COP: 1, USD: 4000, EUR: 4560 }
const DIALOG_CLOSE_MS = 200

export default function I2Registro() {
  const { navigate, addPayment, showToast, profile, kpis, payments } = useAppStore()
  const [amount, setAmount] = useState(0)
  const [client, setClient] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [currency, setCurrency] = useState('COP')
  const [method, setMethod] = useState('Transferencia')
  const [paymentDate, setPaymentDate] = useState(() => toDateInputValue(new Date()))
  const [showDialog, setShowDialog] = useState(false)
  const [dialogClosing, setDialogClosing] = useState(false)
  const [btnState, setBtnState] = useState('default') // default | loading | success
  const [pilaExpanded, setPilaExpanded] = useState(false)
  const [showDatePicker, setShowDatePicker] = useState(false)

  const overlayRef = useRef(null)
  const dialogRef = useRef(null)
  const closeTimerRef = useRef(null)

  const uniqueClients = useMemo(() => {
    const freq = {}
    payments
      .filter((p) => p.type !== 'pila' && p.client)
      .forEach((p) => { freq[p.client] = (freq[p.client] || 0) + 1 })
    return Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name)
      .slice(0, 8)
  }, [payments])

  const suggestions = useMemo(() => {
    if (!client.trim()) return uniqueClients
    return uniqueClients.filter((c) => c.toLowerCase().includes(client.toLowerCase()) && c !== client)
  }, [client, uniqueClients])

  const calc = useMemo(() =>
    calcularPago(amount, currency, TASAS_CAMBIO[currency], profile, kpis),
    [amount, currency, profile, kpis]
  )

  const gross = calc.pago_cop || 0
  const pctDisp = gross > 0 ? Math.round((calc.disponible / gross) * 100) : 0
  const pctRet = gross > 0 ? Math.round((calc.retencion / gross) * 100) : 0
  const pctPila = gross > 0 ? Math.round((calc.pila / gross) * 100) : 0
  const pctRes = gross > 0 ? Math.round((calc.reserva / gross) * 100) : 0

  const closeDialog = useCallback(() => {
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
      setShowDialog(false)
      setDialogClosing(false)
    }, DIALOG_CLOSE_MS)
  }, [dialogClosing])

  useEffect(() => () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
  }, [])

  useEffect(() => {
    if (!showDialog) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        closeDialog()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showDialog, closeDialog])

  const handleConfirm = () => {
    if (!amount) return
    setDialogClosing(false)
    setShowDialog(true)
  }

  const openDatePicker = () => {
    setShowDatePicker(true)
  }

  const executeConfirm = () => {
    setShowDialog(false)
    setDialogClosing(false)
    setBtnState('success')
    addPayment({
      id: Date.now(),
      client,
      method,
      currency,
      originalAmount: currency !== 'COP' ? amount : null,
      gross: calc.pago_cop,
      retencion: calc.retencion,
      pila: calc.pila,
      reserva: calc.reserva,
      disponible: calc.disponible,
      date: paymentDate,
      dateLabel: formatDateLabel(paymentDate),
      pilaDetalle: calc.pilaDetalle,
      retencionDetalle: calc.retencionDetalle,
    })
    showToast({ type: 'success', message: 'Pago guardado correctamente' })
    setTimeout(() => navigate('I2R'), 220)
  }

  const hasPilaWarning = calc.warnings.some((w) => w.id === 'PILA_ALTA' || w.id === 'PILA_MIN')
  const hasIbcFloor = calc.warnings.some((w) => w.id === 'PILA_MIN')
  const otherWarnings = calc.warnings.filter((w) => w.id !== 'PILA_ALTA' && w.id !== 'PILA_MIN')
  const phoneEl = typeof document !== 'undefined' ? document.querySelector('.q-phone') : null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>

      {/* ── Dialog de confirmación — portado a .q-phone ── */}
      {showDialog && phoneEl && createPortal(
        <div ref={overlayRef} className="dialog-overlay" onClick={closeDialog}>
          <div
            ref={dialogRef}
            className="dialog"
            role="dialog"
            aria-modal="true"
            aria-label="¿Confirmar este pago?"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="dialog-body">
              <div
                className="dialog-icon"
                style={{
                  background: 'var(--volt)',
                  color: 'var(--volt-on)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 14px',
                }}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="2" x2="12" y2="22" />
                  <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
                </svg>
              </div>
              <div className="dialog-title">¿Confirmar este pago?</div>
              <div className="dialog-desc">
                <strong>
                  {currency !== 'COP' ? `${currency} ${amount.toLocaleString('es-CO')} → ` : ''}
                  {formatExact(calc.pago_cop)} COP
                </strong>
                {client ? <> de <strong>{client}</strong></> : null}
                {' · '}{formatDateButtonLabel(paymentDate)}
                <br />Quadra calculará tu disponible real al instante.
              </div>
            </div>
            <div className="dialog-btns">
              <button type="button" className="dbtn dbtn-primary" onClick={executeConfirm}>
                Confirmar pago
              </button>
              <button type="button" className="dbtn dbtn-ghost" onClick={closeDialog}>
                Cancelar
              </button>
            </div>
          </div>
        </div>,
        phoneEl
      )}

      {/* ── Formulario ── */}
      <div className="q-body-inner" style={{ flex: 1 }}>
        <div>
          <AmountField
            onChange={setAmount}
            currency={currency}
            onCurrencyChange={setCurrency}
            exchangeRates={TASAS_CAMBIO}
            showCalculatingHint={btnState === 'loading'}
          />
          <p style={{ fontSize: 12, color: 'var(--txt-m)', marginTop: 6, lineHeight: 1.45 }}>
            Ingresa el valor bruto de tu factura o pago recibido.
            {currency !== 'COP' && ' El cálculo se hace en COP con la tasa de referencia del día.'}
          </p>
        </div>

        {/* Método de pago */}
        <div className="field">
          <label className="field-label">Método de pago</label>
          <div className="i2-methods-grid" role="radiogroup" aria-label="Método de pago">
            {METHODS.map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={method === m}
                className={`i2-method-pill${method === m ? ' active' : ''}`}
                onClick={() => {
                  haptic.selection()
                  setMethod(m)
                }}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* Cliente */}
        <div className="field" style={{ position: 'relative' }}>
          <label className="field-label" htmlFor="i2-client-input">Cliente</label>
          <span className="field-sub">Como aparece en tu factura</span>
          <input
            id="i2-client-input"
            className="q-input"
            style={{ marginTop: 4 }}
            value={client}
            onChange={(e) => { setClient(e.target.value); setShowSuggestions(true) }}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
            placeholder="Nombre del cliente"
            autoComplete="off"
          />
          {showSuggestions && suggestions.length > 0 && (
            <div
              className="card"
              style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                right: 0,
                zIndex: 20,
                padding: 0,
                borderRadius: 18,
                marginTop: 6,
                overflow: 'hidden',
              }}
            >
              {suggestions.map((c, i) => {
                const avatarTone = getAvatarStyle(c)
                const isLast = i === suggestions.length - 1
                return (
                  <button
                    key={c}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => { setClient(c); setShowSuggestions(false) }}
                    style={{
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      width: '100%',
                      textAlign: 'left',
                      padding: '10px 14px',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 11,
                        background: avatarTone.bg,
                        color: avatarTone.fg,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      {getInitials(c)}
                    </div>
                    <span style={{ fontSize: 14, color: 'var(--txt)', fontWeight: 500 }}>
                      {c}
                    </span>
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          left: 56,
                          right: 14,
                          bottom: 0,
                          height: 1,
                          background: 'var(--c-divider, rgba(11, 15, 20, 0.06))',
                        }}
                      />
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Fecha */}
        <div className="field">
          <label className="field-label" htmlFor="i2-date-btn">Fecha del pago</label>
          <div
            id="i2-date-btn"
            className={`date-btn${showDatePicker ? ' open' : ''}`}
            style={{ marginTop: 4 }}
            onClick={openDatePicker}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDatePicker() } }}
            role="button"
            tabIndex={0}
            aria-label="Seleccionar fecha del pago"
          >
            <span className="sel">{formatDateButtonLabel(paymentDate)}</span>
            <IconCalendar />
          </div>
          <DatePickerSheet
            open={showDatePicker}
            onClose={() => setShowDatePicker(false)}
            value={paymentDate}
            onChange={setPaymentDate}
            mode="date"
            title="Fecha del pago"
          />
        </div>

        {/* ── Preview Obsidian Hero + Breakdown DS v2 ── */}
        {calc.pago_cop > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 4 }}>
            <div className="hero-card" style={{ padding: '20px 20px 18px' }}>
              <div className="hero-eye" style={{ marginBottom: 8 }}>
                Vista previa del cálculo
              </div>
              <div
                style={{
                  fontSize: 'var(--type-hero, 32px)',
                  fontWeight: 700,
                  color: 'var(--hero-fg)',
                  letterSpacing: '-0.04em',
                  lineHeight: 1.05,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {formatExact(calc.disponible)}
              </div>
              <div
                style={{
                  fontSize: 12.5,
                  color: 'rgba(255, 255, 255, 0.68)',
                  marginTop: 5,
                  marginBottom: 16,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                Disponible neto de {formatExact(calc.pago_cop)} brutos COP
              </div>
              <DistributionBar
                tone="dark"
                segments={[
                  { key: 'disp', label: 'Disp.', pct: pctDisp, value: `${pctDisp}%`, color: 'var(--volt)' },
                  ...(calc.retencion > 0 ? [{ key: 'ret', label: 'Ret.', pct: pctRet, value: `${pctRet}%`, color: '#EF4444' }] : []),
                  ...(calc.pila > 0 ? [{ key: 'pila', label: 'PILA', pct: pctPila, value: `${pctPila}%`, color: '#F59E0B' }] : []),
                  ...(calc.reserva > 0 ? [{ key: 'res', label: 'Renta', pct: pctRes, value: `${pctRes}%`, color: 'var(--fin-renta-bar)' }] : []),
                ]}
              />
            </div>

            {(calc.retencion > 0 || calc.pila > 0 || calc.reserva > 0 || hasPilaWarning || otherWarnings.length > 0) && (
              <MotionDiv
                key={`preview-${calc.disponible}`}
                className="card i2-preview-card"
                style={{ padding: '16px 18px' }}
                initial={{ scale: 0.988, boxShadow: '0 0 0 2px rgba(184, 242, 0, 0.45)' }}
                animate={{ scale: 1, boxShadow: '0 0 0 0px rgba(184, 242, 0, 0)' }}
                transition={{ type: 'spring', stiffness: 400, damping: 26 }}
              >
                <div className="i2-preview-header" style={{ marginBottom: 8 }}>
                  Descuentos estimados
                </div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {calc.retencion > 0 && (
                    <div
                      style={{
                        padding: '10px 0',
                        borderBottom:
                          calc.pila > 0 || calc.reserva > 0
                            ? '1px solid var(--c-divider, rgba(11, 15, 20, 0.06))'
                            : 'none',
                      }}
                    >
                      <div className="tx-drow" style={{ border: 'none', padding: 0, alignItems: 'center' }}>
                        <div className="tx-drow-l" style={{ color: 'var(--txt-2)' }}>Retención en la fuente</div>
                        <div className="tx-drow-v" style={{ color: 'var(--fin-deduct)' }}>
                          −{formatExact(calc.retencion)}
                        </div>
                      </div>
                      <div style={{ marginTop: 4 }}>
                        <ContextualHelp
                          term="¿Qué es la retención?"
                          explanation="Tu cliente descuenta este porcentaje directamente al pagarte. Es un anticipo del impuesto de renta — no es un gasto extra. Al declarar, el gobierno lo reconoce como pago adelantado."
                        />
                      </div>
                    </div>
                  )}

                  {calc.pila > 0 && (
                    <div
                      style={{
                        borderBottom:
                          calc.reserva > 0
                            ? '1px solid var(--c-divider, rgba(11, 15, 20, 0.06))'
                            : 'none',
                      }}
                    >
                      <button
                        type="button"
                        className="i2-pila-toggle"
                        style={{ padding: '11px 0' }}
                        onClick={() => setPilaExpanded((v) => !v)}
                        aria-expanded={pilaExpanded}
                      >
                        <span
                          className="tx-drow-l"
                          style={{
                            color: 'var(--txt-2)',
                            flex: 1,
                            textAlign: 'left',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                          }}
                        >
                          PILA (seg. social, este pago)
                          <span
                            className="ctx-help-chevron"
                            style={{ transform: pilaExpanded ? 'rotate(180deg)' : 'none', color: 'var(--txt-m)' }}
                          >
                            <IconChevronDown />
                          </span>
                        </span>
                        <span style={{ color: 'var(--fin-reserve)', fontSize: 14.5, fontWeight: 600, fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                          −{formatExact(calc.pila)}
                        </span>
                      </button>

                      {hasIbcFloor && (
                        <div style={{ fontSize: 11.5, color: 'var(--txt-m)', paddingBottom: 8 }}>
                          Aplica piso legal: IBC mínimo de 1 SMLMV.
                        </div>
                      )}

                      {pilaExpanded && calc.pilaDetalle && (
                        <div
                          style={{
                            padding: '10px 12px',
                            marginBottom: 10,
                            borderRadius: 14,
                            background: 'var(--surf-1)',
                          }}
                        >
                          <p className="i2-legal-hint" style={{ marginBottom: 8 }}>
                            PILA es mensual sobre el total del mes (todos tus clientes). IBC = 40% del total, con piso 1 SMMLV y tope 25 SMMLV.
                          </p>
                          {[
                            { l: 'IBC del mes', v: formatExact(calc.pilaDetalle.ibc), c: 'var(--txt-2)' },
                            { l: 'Salud 12,5%', v: `−${formatExact(calc.pilaDetalle.salud)}`, c: 'var(--fin-reserve)' },
                            { l: 'Pensión 16%', v: `−${formatExact(calc.pilaDetalle.pension)}`, c: 'var(--fin-reserve)' },
                            { l: 'ARL', v: `−${formatExact(calc.pilaDetalle.arl)}`, c: 'var(--fin-reserve)' },
                          ].map(({ l, v, c }) => (
                            <div key={l} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', fontSize: 12 }}>
                              <span style={{ color: 'var(--txt-m)' }}>{l}</span>
                              <span style={{ color: c, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{v}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {calc.reserva > 0 && (
                    <div style={{ padding: '10px 0' }}>
                      <div className="tx-drow" style={{ border: 'none', padding: 0, alignItems: 'center' }}>
                        <div className="tx-drow-l" style={{ color: 'var(--txt-2)' }}>Reserva para declaración de renta</div>
                        <div className="tx-drow-v" style={{ color: 'var(--txt)' }}>
                          −{formatExact(calc.reserva)}
                        </div>
                      </div>
                      <div style={{ marginTop: 4 }}>
                        <ContextualHelp
                          term="¿Por qué se reserva esto?"
                          explanation="Quadra separa automáticamente una parte de cada pago para que tengas dinero disponible cuando llegue tu declaración de renta en agosto. No lo pierdes — es tuyo, solo está separado."
                        />
                      </div>
                    </div>
                  )}
                </div>

                {hasPilaWarning && (
                  <div
                    style={{
                      marginTop: 12,
                      padding: '12px 14px',
                      background: 'rgba(217, 119, 6, 0.10)',
                      borderRadius: 14,
                    }}
                  >
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        color: 'var(--fin-reserve)',
                        marginBottom: 4,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <IconAlertTriangle size={14} />
                      Seguridad social del mes
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--txt-2)', lineHeight: 1.45 }}>
                      {calc.disponible <= 0
                        ? 'Tus aportes de PILA para este mes superan el valor de este pago, por lo que el disponible hoy es $0. El balance se ajustará con tus próximos ingresos del mes.'
                        : `Tus aportes de PILA para este mes representan una parte importante de este pago. Tu disponible hoy es ${formatExact(calc.disponible)}.`}
                    </div>
                  </div>
                )}

                {otherWarnings.length > 0 && (
                  <div
                    style={{
                      marginTop: 12,
                      paddingTop: 10,
                      borderTop: '1px solid var(--c-divider, rgba(11, 15, 20, 0.06))',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    {otherWarnings.map((w) => (
                      <div key={w.id || w.msg} style={{ fontSize: 12, color: 'var(--txt-2)', lineHeight: 1.4 }}>
                        {w.msg}
                      </div>
                    ))}
                  </div>
                )}
              </MotionDiv>
            )}
          </div>
        )}
      </div>

      {/* ── Botón sticky ── */}
      <div className="q-sticky-footer" style={{ position: 'sticky', bottom: 0, zIndex: 10 }}>
        <button
          type="button"
          className={`btn-confirm${btnState === 'loading' ? ' loading' : ''}${btnState === 'success' ? ' success' : ''}`}
          onClick={handleConfirm}
          disabled={!amount || btnState !== 'default'}
          style={!amount && btnState === 'default' ? {
            background: 'var(--surf-2)',
            color: 'var(--txt-2)',
            opacity: 1,
            boxShadow: 'none',
          } : undefined}
        >
          {btnState === 'loading' && <span className="spin" />}
          {btnState === 'success' && (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          )}
          {btnState === 'default' && 'Confirmar pago'}
          {btnState === 'loading' && 'Calculando tu disponible...'}
          {btnState === 'success' && 'Guardado'}
        </button>
      </div>
    </div>
  )
}
