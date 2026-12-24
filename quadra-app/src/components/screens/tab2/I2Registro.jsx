import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { useAppStore } from '../../../store/useAppStore'
import haptic from '../../../lib/haptics'
import { calcularPago } from '../../../lib/calculadoraFinanciera'

const MotionDiv = motion.div
const MotionSpan = motion.span
import { formatDateButtonLabel, formatDateLabel, toDateInputValue } from '../../../lib/dateUtils'
import { formatExact, getAvatarStyle, getInitials } from '../../../lib/formatUtils'
import AmountField from '../../ui/AmountField'
import AnimatedNumber from '../../ui/AnimatedNumber'
import ContextualHelp from '../../ui/ContextualHelp'
import DistributionBar from '../../ui/DistributionBar'
import DatePickerSheet from '../../ui/DatePickerSheet'
import Switch from '../../ui/Switch'
import TapToLearn from '../../ui/TapToLearn'
import SlideToConfirm from '../../ui/SlideToConfirm'
import { IconAlertTriangle, IconCalendar, IconChevronDown } from '../../ui/Icons'

const METHODS = ['Transferencia', 'PSE', 'Wise', 'Efectivo']
const DEFAULT_TASAS_CAMBIO = { COP: 1, USD: 4000, EUR: 4560 }
const DIALOG_CLOSE_MS = 200

export default function I2Registro() {
  const {
    navigate, addPayment, updatePayment, showToast, profile, kpis, payments,
    editingPaymentId, setEditingPaymentId, paymentDraft, setPaymentDraft, alerts,
  } = useAppStore()
  const editingPayment = useMemo(
    () => (editingPaymentId ? payments.find((p) => p.id === editingPaymentId) : null),
    [editingPaymentId, payments]
  )
  const initialCurrency = editingPayment?.currency || paymentDraft?.currency || 'COP'
  const [amount, setAmount] = useState(() => (editingPayment ? (editingPayment.originalAmount ?? editingPayment.gross ?? 0) : 0))
  const [client, setClient] = useState(() => editingPayment?.client || paymentDraft?.client || '')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [currency, setCurrency] = useState(initialCurrency)
  const [rates, setRates] = useState(DEFAULT_TASAS_CAMBIO)
  const [editingRate, setEditingRate] = useState(false)
  const [rateDraft, setRateDraft] = useState('')
  const [swapFlipped, setSwapFlipped] = useState(false)
  const [method, setMethod] = useState(() => editingPayment?.method || paymentDraft?.method || 'Transferencia')
  const [paymentDate, setPaymentDate] = useState(() => editingPayment?.date || toDateInputValue(new Date()))
  const [isPending, setIsPending] = useState(() => editingPayment?.status === 'pending')
  const [sinRetencion, setSinRetencion] = useState(() => {
    if (editingPayment) return Boolean(editingPayment.sinRetencion) || (editingPayment.retencion === 0 && (editingPayment.currency === 'USD' || editingPayment.currency === 'EUR'))
    return initialCurrency === 'USD' || initialCurrency === 'EUR'
  })
  const [bankFeeOpen, setBankFeeOpen] = useState(() => Boolean(editingPayment?.bankFee))
  const [bankFee, setBankFee] = useState(() => (editingPayment?.bankFee ? String(editingPayment.bankFee) : ''))
  const [showDialog, setShowDialog] = useState(false)
  const [dialogClosing, setDialogClosing] = useState(false)
  const [btnState, setBtnState] = useState('default') // default | loading | success
  const [pilaExpanded, setPilaExpanded] = useState(false)
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [amountShake, setAmountShake] = useState(false)
  const [rateShake, setRateShake] = useState(false)
  const didSkipInitialZeroRef = useRef(false)

  const overlayRef = useRef(null)
  const dialogRef = useRef(null)
  const closeTimerRef = useRef(null)
  const amountShakeTimerRef = useRef(null)
  const rateShakeTimerRef = useRef(null)

  const triggerAmountShake = useCallback(() => {
    haptic.tap()
    setAmountShake(false)
    requestAnimationFrame(() => {
      setAmountShake(true)
      if (amountShakeTimerRef.current) clearTimeout(amountShakeTimerRef.current)
      amountShakeTimerRef.current = setTimeout(() => setAmountShake(false), 320)
    })
  }, [])

  const triggerRateShake = useCallback(() => {
    haptic.tap()
    setRateShake(false)
    requestAnimationFrame(() => {
      setRateShake(true)
      if (rateShakeTimerRef.current) clearTimeout(rateShakeTimerRef.current)
      rateShakeTimerRef.current = setTimeout(() => setRateShake(false), 320)
    })
  }, [])

  const recentClients = useMemo(() => {
    const excluded = new Set(['pago pila', 'cliente demo', 'sin cliente'])
    const seen = new Set()
    const list = []
    const sorted = [...payments].sort((a, b) => (b.id || 0) - (a.id || 0))
    for (const p of sorted) {
      if (p.type === 'pila') continue
      const name = (p.client || '').trim()
      if (!name) continue
      const key = name.toLowerCase()
      if (excluded.has(key) || seen.has(key)) continue
      seen.add(key)
      list.push({
        name,
        currency: p.currency,
        method: p.method,
      })
      if (list.length >= 4) break
    }
    return list
  }, [payments])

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

  const activeRate = rates[currency] || 1

  const calc = useMemo(() =>
    calcularPago(amount, currency, activeRate, profile, kpis),
    [amount, currency, activeRate, profile, kpis]
  )

  const handleCurrencyChange = (nextCurrency) => {
    setCurrency(nextCurrency)
    setEditingRate(false)
    setSwapFlipped(false)
    if (nextCurrency === 'USD' || nextCurrency === 'EUR') {
      setSinRetencion(true)
    } else if (nextCurrency === 'COP' && !editingPayment) {
      setSinRetencion(false)
    }
  }

  const startEditingRate = () => {
    if (currency === 'COP') return
    haptic.selection()
    setRateDraft(String(rates[currency] || ''))
    setEditingRate(true)
  }

  const commitRateEdit = () => {
    const parsed = Number(String(rateDraft).replace(/[^\d.]/g, ''))
    if (parsed > 0 && Number.isFinite(parsed)) {
      setRates((prev) => ({ ...prev, [currency]: Math.round(parsed) }))
      haptic.selection()
    } else {
      triggerRateShake()
    }
    setEditingRate(false)
  }

  const handleRateDraftChange = (val) => {
    setRateDraft(val)
    const parsed = Number(String(val).replace(/[^\d.]/g, ''))
    if (parsed >= 100 && Number.isFinite(parsed)) {
      setRates((prev) => ({ ...prev, [currency]: Math.round(parsed) }))
    }
  }

  const gross = calc.pago_cop || 0
  const effectiveRetencion = sinRetencion ? 0 : calc.retencion
  const numericBankFee = Math.max(0, Number(String(bankFee).replace(/[^\d]/g, '')) || 0)
  const effectiveDisponible = Math.max(gross - effectiveRetencion - calc.pila - calc.reserva - numericBankFee, 0)
  const pctDisp = gross > 0 ? Math.round((effectiveDisponible / gross) * 100) : 0
  const pctRet = gross > 0 ? Math.round((effectiveRetencion / gross) * 100) : 0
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
    if (amountShakeTimerRef.current) clearTimeout(amountShakeTimerRef.current)
    if (rateShakeTimerRef.current) clearTimeout(rateShakeTimerRef.current)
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

  const executeConfirm = () => {
    setShowDialog(false)
    setDialogClosing(false)
    setBtnState('success')
    const payload = {
      client,
      method,
      currency,
      originalAmount: currency !== 'COP' ? amount : null,
      gross: calc.pago_cop,
      retencion: effectiveRetencion,
      pila: calc.pila,
      reserva: calc.reserva,
      bankFee: numericBankFee > 0 ? numericBankFee : undefined,
      disponible: effectiveDisponible,
      status: isPending ? 'pending' : 'collected',
      sinRetencion,
      date: paymentDate,
      dateLabel: formatDateLabel(paymentDate),
      pilaDetalle: calc.pilaDetalle,
      retencionDetalle: effectiveRetencion > 0 ? calc.retencionDetalle : null,
    }
    if (editingPayment) {
      updatePayment(editingPayment.id, payload)
      setEditingPaymentId(null)
      setPaymentDraft(null)
      showToast({ type: 'success', message: 'Pago actualizado correctamente' })
      setTimeout(() => navigate('I3'), 220)
    } else {
      addPayment({ id: Date.now(), ...payload })
      setPaymentDraft(null)
      showToast({ type: 'success', message: 'Pago guardado correctamente' })
      setTimeout(() => navigate('I2R'), 220)
    }
  }

  const handleConfirm = () => {
    if (!amount || amount <= 0 || !Number.isFinite(amount)) {
      triggerAmountShake()
      return
    }
    if (alerts?.nuevoPago) {
      setDialogClosing(false)
      setShowDialog(true)
    } else {
      executeConfirm()
    }
  }

  const openDatePicker = () => {
    setShowDatePicker(true)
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
              <button type="button" className="dbtn dbtn-primary t-btn-press" onClick={executeConfirm}>
                Confirmar pago
              </button>
              <button type="button" className="dbtn dbtn-ghost t-btn-press" onClick={closeDialog}>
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
          {editingPayment && (
            <div
              style={{
                marginBottom: 10,
                padding: '8px 12px',
                borderRadius: 12,
                background: 'var(--surf-1)',
                border: '1px solid var(--border)',
                fontSize: 12,
                color: 'var(--txt-2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <span>Editando pago</span>
              <strong style={{ color: 'var(--txt)', fontVariantNumeric: 'tabular-nums' }}>
                Monto actual: {editingPayment.currency !== 'COP' && editingPayment.originalAmount
                  ? `${editingPayment.currency} ${editingPayment.originalAmount.toLocaleString('es-CO')}`
                  : formatExact(editingPayment.gross || 0)}
              </strong>
            </div>
          )}
          <div className={amountShake ? 't-shake is-shaking' : ''}>
            <AmountField
              onChange={(val) => {
                if (editingPayment && !didSkipInitialZeroRef.current && val === 0) {
                  didSkipInitialZeroRef.current = true
                  return
                }
                setAmount(val)
              }}
              currency={currency}
              onCurrencyChange={handleCurrencyChange}
              exchangeRates={rates}
              showCalculatingHint={btnState === 'loading'}
            />
          </div>

          <AnimatePresence>
            {(currency === 'USD' || currency === 'EUR') && (
              <MotionDiv
                key={`trm-pill-${currency}`}
                className={rateShake ? 't-shake is-shaking' : ''}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                style={{
                  marginTop: 10,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: '8px 12px',
                  borderRadius: 9999,
                  background: 'var(--surf-1)',
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1 }}>
                  <button
                    type="button"
                    className="t-btn-press"
                    onClick={() => {
                      haptic.tap()
                      setSwapFlipped((v) => !v)
                    }}
                    aria-label="Alternar vista de tasa de cambio"
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 9999,
                      border: 'none',
                      background: 'var(--volt)',
                      color: 'var(--volt-on)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      flexShrink: 0,
                      fontSize: 13,
                      fontWeight: 700,
                    }}
                  >
                    <MotionSpan
                      animate={{ rotate: swapFlipped ? 180 : 0 }}
                      transition={{ type: 'spring', stiffness: 360, damping: 22 }}
                      style={{ display: 'inline-block', lineHeight: 1 }}
                    >
                      ⇄
                    </MotionSpan>
                  </button>

                  {editingRate ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 }}>
                      <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--txt-2)', whiteSpace: 'nowrap' }}>
                        1 {currency} =
                      </span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min="1"
                        value={rateDraft}
                        onChange={(e) => handleRateDraftChange(e.target.value)}
                        onBlur={commitRateEdit}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            commitRateEdit()
                          } else if (e.key === 'Escape') {
                            setEditingRate(false)
                          }
                        }}
                        autoFocus
                        aria-label={`Tasa de cambio ${currency} a COP`}
                        style={{
                          width: 82,
                          padding: '3px 8px',
                          borderRadius: 8,
                          border: '1px solid var(--txt)',
                          background: 'var(--bg)',
                          color: 'var(--txt)',
                          fontSize: 13,
                          fontWeight: 700,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      />
                      <span style={{ fontSize: 12, color: 'var(--txt-m)', fontWeight: 600 }}>COP</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="t-btn-press"
                      onClick={startEditingRate}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        color: 'var(--txt)',
                        fontSize: 12.5,
                        fontWeight: 600,
                        fontVariantNumeric: 'tabular-nums',
                        textAlign: 'left',
                      }}
                      title="Toca para editar la TRM"
                    >
                      <span>
                        {swapFlipped
                          ? `1.000 COP ≈ ${(1000 / activeRate).toFixed(2)} ${currency}`
                          : `1 ${currency} = ${activeRate.toLocaleString('es-CO')} COP`}
                      </span>
                      <span style={{ fontSize: 11, color: 'var(--txt-m)', textDecoration: 'underline' }}>
                        Editar TRM
                      </span>
                    </button>
                  )}
                </div>

                {amount > 0 && (
                  <span
                    style={{
                      fontSize: 11.5,
                      fontWeight: 700,
                      color: 'var(--fin-income)',
                      fontVariantNumeric: 'tabular-nums',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    ≈ {formatExact(calc.pago_cop)}
                  </span>
                )}
              </MotionDiv>
            )}
          </AnimatePresence>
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
                className={`i2-method-pill t-btn-press${method === m ? ' active' : ''}`}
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
          {recentClients.length > 0 && (
            <div
              role="group"
              aria-label="Clientes recientes"
              style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8, marginBottom: 4 }}
            >
              {recentClients.map((item) => {
                const isSelected = client === item.name
                const tone = getAvatarStyle(item.name)
                return (
                  <button
                    key={item.name}
                    type="button"
                    className="t-btn-press"
                    onClick={() => {
                      haptic.selection()
                      setClient(item.name)
                      setShowSuggestions(false)
                      if (item.method && METHODS.includes(item.method)) {
                        setMethod(item.method)
                      }
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '5px 10px 5px 6px',
                      borderRadius: 9999,
                      border: isSelected ? '1px solid var(--volt-text)' : '1px solid var(--border-s)',
                      background: isSelected ? 'var(--volt-dim)' : 'var(--surf-1)',
                      color: isSelected ? 'var(--volt-text)' : 'var(--txt)',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <span
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: 9999,
                        background: tone.bg,
                        color: tone.fg,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 9.5,
                        fontWeight: 700,
                        flexShrink: 0,
                      }}
                    >
                      {getInitials(item.name)}
                    </span>
                    <span>{item.name}</span>
                  </button>
                )
              })}
            </div>
          )}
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
            className={`date-btn t-btn-press${showDatePicker ? ' open' : ''}`}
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

        {/* Opciones fiscales y estado del pago */}
        <div className="card" style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            onClick={() => setIsPending((v) => !v)}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, cursor: 'pointer' }}
          >
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--txt)' }}>Por cobrar (pendiente de pago)</div>
              <div style={{ fontSize: 11.5, color: 'var(--txt-m)' }}>No suma a tu disponible hasta que lo marques cobrado</div>
            </div>
            <span onClick={(e) => e.stopPropagation()}>
              <Switch checked={isPending} onChange={() => setIsPending((v) => !v)} ariaLabel="Por cobrar (pendiente de pago)" />
            </span>
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
            <div
              onClick={() => setSinRetencion((v) => !v)}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, cursor: 'pointer' }}
            >
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--txt)' }}>Sin retención / Pago del exterior</div>
                <div style={{ fontSize: 11.5, color: 'var(--txt-m)' }}>
                  {currency !== 'COP' ? 'Sugerido automáticamente para pagos en USD o EUR' : 'Úsalo si tu cliente no es agente retenedor'}
                </div>
              </div>
              <span onClick={(e) => e.stopPropagation()}>
                <Switch checked={sinRetencion} onChange={() => setSinRetencion((v) => !v)} ariaLabel="Sin retención / Pago del exterior" />
              </span>
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}>
            <button
              type="button"
              onClick={() => setBankFeeOpen((v) => !v)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'none',
                border: 'none',
                padding: '2px 0',
                cursor: 'pointer',
                color: 'var(--txt)',
                fontSize: 13,
                fontWeight: 600,
              }}
              aria-expanded={bankFeeOpen}
            >
              <span>Comisión bancaria / 4×1000</span>
              <span style={{ fontSize: 12, color: 'var(--txt-m)' }}>
                {numericBankFee > 0 ? `−${formatExact(numericBankFee)}` : (bankFeeOpen ? 'Ocultar' : 'Opcional')}
              </span>
            </button>
            {bankFeeOpen && (
              <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="number"
                  inputMode="numeric"
                  min="0"
                  className="q-input"
                  value={bankFee}
                  onChange={(e) => setBankFee(e.target.value)}
                  placeholder="Ej. 15000"
                  aria-label="Comisión bancaria o 4x1000 en COP"
                  style={{ flex: 1 }}
                />
                {calc.pago_cop > 0 && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setBankFee(String(Math.round(calc.pago_cop * 0.004)))}
                  >
                    4×1000
                  </button>
                )}
              </div>
            )}
          </div>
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
                  fontSize: 'var(--type-display, 32px)',
                  fontWeight: 700,
                  color: 'var(--hero-fg)',
                  letterSpacing: '-0.04em',
                  lineHeight: 1.05,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {formatExact(effectiveDisponible)}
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
                  ...(effectiveRetencion > 0 ? [{ key: 'ret', label: 'Ret.', pct: pctRet, value: `${pctRet}%`, color: '#EF4444' }] : []),
                  ...(calc.pila > 0 ? [{ key: 'pila', label: 'PILA', pct: pctPila, value: `${pctPila}%`, color: '#F59E0B' }] : []),
                  ...(calc.reserva > 0 ? [{ key: 'res', label: 'Renta', pct: pctRes, value: `${pctRes}%`, color: 'var(--fin-renta-bar)' }] : []),
                ]}
              />
            </div>

            <MotionDiv
              key="i2-preview-card"
              className="card i2-preview-card"
              style={{ padding: '16px 18px' }}
              initial={{ scale: 0.988, boxShadow: '0 0 0 2px rgba(184, 242, 0, 0.45)' }}
              animate={{ scale: 1, boxShadow: '0 0 0 0px rgba(184, 242, 0, 0)' }}
              transition={{ type: 'spring', stiffness: 400, damping: 26 }}
            >
              <div className="i2-preview-header" style={{ marginBottom: 10 }}>
                Desglose transparente
              </div>

              <div
                className="wise-nodes"
                style={{
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  marginBottom: (calc.retencion > 0 || calc.pila > 0 || calc.reserva > 0 || hasPilaWarning || otherWarnings.length > 0) ? 12 : 0,
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: 5,
                    top: 10,
                    bottom: 10,
                    width: 2,
                    background: 'var(--border-s)',
                    borderRadius: 2,
                  }}
                />
                {[
                  {
                    key: 'bruto',
                    label: 'Bruto',
                    value: calc.pago_cop,
                    sign: '',
                    dot: 'var(--txt)',
                    color: 'var(--txt)',
                    bold: false,
                  },
                  {
                    key: 'ret',
                    label: 'Retención',
                    value: effectiveRetencion,
                    sign: effectiveRetencion > 0 ? '−' : '',
                    dot: effectiveRetencion > 0 ? 'var(--fin-deduct)' : 'var(--txt-f)',
                    color: effectiveRetencion > 0 ? 'var(--fin-deduct)' : 'var(--txt-m)',
                    bold: false,
                  },
                  {
                    key: 'pila',
                    label: 'PILA',
                    value: calc.pila,
                    sign: calc.pila > 0 ? '−' : '',
                    dot: calc.pila > 0 ? 'var(--fin-reserve)' : 'var(--txt-f)',
                    color: calc.pila > 0 ? 'var(--fin-reserve)' : 'var(--txt-m)',
                    bold: false,
                  },
                  {
                    key: 'renta',
                    label: 'Renta',
                    value: calc.reserva,
                    sign: calc.reserva > 0 ? '−' : '',
                    dot: calc.reserva > 0 ? 'var(--txt-2)' : 'var(--txt-f)',
                    color: calc.reserva > 0 ? 'var(--txt)' : 'var(--txt-m)',
                    bold: false,
                  },
                  ...(numericBankFee > 0 ? [{
                    key: 'fee',
                    label: 'Comisión / 4×1000',
                    value: numericBankFee,
                    sign: '−',
                    dot: 'var(--txt-m)',
                    color: 'var(--txt-m)',
                    bold: false,
                  }] : []),
                  {
                    key: 'tuyo',
                    label: '= Tuyo',
                    value: effectiveDisponible,
                    sign: '',
                    dot: 'var(--fin-income)',
                    color: 'var(--fin-income)',
                    bold: true,
                  },
                ].map((node) => (
                  <div
                    key={node.key}
                    className="wise-node"
                    style={{
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      paddingLeft: 20,
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        left: 0,
                        width: 12,
                        height: 12,
                        borderRadius: 9999,
                        background: node.dot,
                        border: '2px solid var(--bg)',
                        boxShadow: '0 0 0 1px var(--border)',
                      }}
                    />
                    <span
                      style={{
                        fontSize: node.bold ? 13.5 : 12.5,
                        fontWeight: node.bold ? 700 : 500,
                        color: node.bold ? 'var(--txt)' : 'var(--txt-2)',
                      }}
                    >
                      {node.label}
                    </span>
                    <span
                      style={{
                        fontSize: node.bold ? 15 : 13.5,
                        fontWeight: node.bold ? 800 : 600,
                        color: node.color,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {node.sign}
                      <AnimatedNumber value={node.value} format={formatExact} />
                    </span>
                  </div>
                ))}
              </div>

              {(effectiveRetencion > 0 || calc.pila > 0 || calc.reserva > 0 || hasPilaWarning || otherWarnings.length > 0) && (
                <>
                <div style={{ display: 'flex', flexDirection: 'column', borderTop: '1px solid var(--c-divider, rgba(11, 15, 20, 0.06))', paddingTop: 4 }}>
                  {effectiveRetencion > 0 && (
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
                        <div className="tx-drow-l" style={{ color: 'var(--txt-2)', display: 'inline-flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                          <TapToLearn
                            term="Retención"
                            title="¿Por qué y cuándo aplica retención?"
                            explanation="Aplica cuando tu cliente es una empresa o agente retenedor en Colombia y el pago supera los topes legales (ej. honorarios o servicios, normalmente 10% u 11%). No aplica en pagos desde el exterior ni entre personas naturales no retenedoras."
                            example={`En este pago se descuentan ${formatExact(effectiveRetencion)} como anticipo de tu renta.`}
                          />
                          <span>en la fuente</span>
                        </div>
                        <div className="tx-drow-v" style={{ color: 'var(--fin-deduct)', flexShrink: 0, whiteSpace: 'nowrap' }}>
                          −{formatExact(effectiveRetencion)}
                        </div>
                      </div>
                    </div>
                  )}

                  {calc.pila > 0 && (
                    <div
                      className={`t-accordion ${pilaExpanded ? 'is-open' : ''}`}
                      data-open={pilaExpanded ? 'true' : 'false'}
                      style={{
                        borderBottom:
                          calc.reserva > 0
                            ? '1px solid var(--c-divider, rgba(11, 15, 20, 0.06))'
                            : 'none',
                      }}
                    >
                      <button
                        type="button"
                        className="i2-pila-toggle t-btn-press"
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
                            className={`t-chevron ${pilaExpanded ? 'is-open' : ''}`}
                            style={{
                              display: 'inline-flex',
                              color: 'var(--txt-m)',
                            }}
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
                          Aplica piso legal: IBC mínimo de 1{' '}
                          <TapToLearn
                            term="SMMLV"
                            title="Salario Mínimo Mensual Legal Vigente"
                            explanation="Por ley en Colombia, el Ingreso Base de Cotización (IBC) para seguridad social nunca puede ser inferior a 1 SMMLV."
                          />.
                        </div>
                      )}

                      {calc.pilaDetalle && (
                        <div
                          className={`t-accordion ${pilaExpanded ? 'is-open' : ''}`}
                          data-open={pilaExpanded ? 'true' : 'false'}
                          aria-hidden={!pilaExpanded}
                        >
                          <div className="t-accordion-inner">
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
                          </div>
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
                </>
              )}
            </MotionDiv>
          </div>
        )}
      </div>

      {/* ── Botón sticky ── */}
      <div
        className="q-sticky-footer"
        style={{ position: 'sticky', bottom: 0, zIndex: 10, height: 'auto', padding: '12px var(--screen-px)' }}
        onClick={() => {
          if (!amount || amount <= 0) triggerAmountShake()
        }}
      >
        <SlideToConfirm
          label={amount ? (editingPayment ? 'Desliza para guardar cambios' : 'Desliza para confirmar pago') : 'Ingresa un monto para continuar'}
          loading={btnState === 'loading'}
          loadingLabel="Calculando tu disponible..."
          completed={btnState === 'success'}
          completedLabel="Guardado"
          disabled={!amount || btnState !== 'default'}
          onConfirm={handleConfirm}
          variant="volt"
        />
      </div>
    </div>
  )
}
