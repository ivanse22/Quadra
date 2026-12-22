import { useState, useEffect, useRef, useCallback } from 'react'
import { useAppStore } from '../../../store/useAppStore'
import { getPaymentDateLabel } from '../../../lib/dateUtils'
import { formatCompact, formatExact, getInitials, getAvatarStyle } from '../../../lib/formatUtils'
import DistributionBar from '../../ui/DistributionBar'
import StatusCard from '../../ui/StatusCard'
import '../../../styles/home-concept.css'

function useCountUp(target, duration = 650) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    let frame
    const start = performance.now()
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setValue(target * eased)
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target, duration])
  return value
}

const haptic = (ms = 8) => {
  if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(ms)
}

function TxRow({ payment, onClick, hideBalance }) {
  const isPila = payment.type === 'pila'
  const isIncome = payment.disponible > 0 && !isPila
  const sign = isIncome ? '+' : '-'
  const abs = Math.abs(isIncome ? payment.gross : payment.pila)
  const disp = Math.abs(payment.disponible)
  const metaLabel = isIncome
    ? `Disponible ${formatCompact(disp)}`
    : 'Usa tu saldo disponible'
  const avatarTone = getAvatarStyle(payment.client)

  return (
    <button type="button" className="d1c-tx-row" onClick={onClick}>
      <span
        className={`d1c-tx-avatar ${isPila ? 'is-pila' : ''}`}
        style={isPila ? undefined : { background: avatarTone.bg, color: avatarTone.fg }}
      >
        {isPila ? (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
        ) : (
          getInitials(payment.client)
        )}
      </span>

      <span className="d1c-tx-info">
        <div className="d1c-tx-name">{payment.client}</div>
        <div className="d1c-tx-sub">
          {payment.method}
          {payment.currency && payment.currency !== 'COP' && payment.originalAmount
            ? ` · ${payment.currency} ${payment.originalAmount.toLocaleString('es-CO')}`
            : ''}
        </div>
      </span>

      <span className="d1c-tx-right">
        <div className={`d1c-tx-amount ${isIncome ? 'is-income' : 'is-out'} d1c-blur-val ${hideBalance ? 'is-blurred' : ''}`}>
          {sign}{formatExact(abs)}
        </div>
        <div className={`d1c-tx-meta d1c-blur-val ${hideBalance ? 'is-blurred' : ''}`}>
          {metaLabel}
        </div>
      </span>
    </button>
  )
}

export default function D1Home() {
  const { navigate, switchTab, kpis, payments, setSelectedPayment, profile, theme } = useAppStore()
  const [hideBalance, setHideBalance] = useState(false)
  const [showMiniPill, setShowMiniPill] = useState(false)
  const [activePocket, setActivePocket] = useState(null)
  const [sheetClosing, setSheetClosing] = useState(false)

  const sheetRef = useRef(null)
  const overlayRef = useRef(null)
  const sheetCloseTimerRef = useRef(null)
  const sheetDragRef = useRef({ startY: null, startTime: null })

  const isDark = theme === 'dark'
  const rentaTone = {
    bg: isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(51, 65, 85, 0.10)',
    fg: isDark ? '#94A3B8' : '#334155',
  }
  const dispTone = {
    bg: isDark ? 'rgba(184, 242, 0, 0.16)' : 'rgba(184, 242, 0, 0.22)',
    fg: 'var(--fin-available)',
  }
  const pilaTone = {
    bg: 'var(--c-amber-soft)',
    fg: 'var(--c-amber)',
  }

  const closePocketSheet = useCallback((cb) => {
    if (!activePocket || sheetClosing) {
      if (cb) cb()
      return
    }
    const reducedMotion = typeof window !== 'undefined'
      && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (reducedMotion) {
      setActivePocket(null)
      setSheetClosing(false)
      if (cb) cb()
      return
    }

    setSheetClosing(true)
    const sheetEl = sheetRef.current
    if (sheetEl) {
      sheetEl.style.animation = 'none'
      const currentTransform = sheetEl.style.transform || 'translateY(0)'
      if (typeof sheetEl.animate === 'function') {
        sheetEl.animate(
          [{ transform: currentTransform }, { transform: 'translateY(100%)' }],
          { duration: 200, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' }
        )
      } else {
        sheetEl.style.transition = 'transform 200ms cubic-bezier(0.4, 0, 1, 1)'
        sheetEl.style.transform = 'translateY(100%)'
      }
    }
    if (sheetCloseTimerRef.current) clearTimeout(sheetCloseTimerRef.current)
    sheetCloseTimerRef.current = setTimeout(() => {
      setActivePocket(null)
      setSheetClosing(false)
      if (cb) cb()
    }, 200)
  }, [activePocket, sheetClosing])

  useEffect(() => {
    if (!activePocket) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closePocketSheet()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activePocket, closePocketSheet])

  useEffect(() => () => {
    if (sheetCloseTimerRef.current) clearTimeout(sheetCloseTimerRef.current)
  }, [])

  const onSheetPointerDown = (e) => {
    if (sheetClosing) return
    sheetDragRef.current = { startY: e.clientY, startTime: Date.now() }
    if (sheetRef.current) sheetRef.current.style.animation = 'none'
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }

  const onSheetPointerMove = (e) => {
    const { startY } = sheetDragRef.current
    if (startY === null || !sheetRef.current) return
    const rawDy = e.clientY - startY
    const dy = rawDy >= 0 ? rawDy : -Math.pow(Math.abs(rawDy), 0.72) * 1.4
    sheetRef.current.style.transition = 'none'
    sheetRef.current.style.transform = `translateY(${dy}px)`
    if (overlayRef.current) {
      const fade = Math.max(0.15, 1 - Math.max(0, rawDy) / 220)
      overlayRef.current.style.transition = 'none'
      overlayRef.current.style.opacity = String(fade)
    }
  }

  const onSheetPointerUp = (e) => {
    const { startY, startTime } = sheetDragRef.current
    if (startY === null || !sheetRef.current) return
    sheetDragRef.current = { startY: null, startTime: null }
    const dy = Math.max(0, e.clientY - startY)
    const dt = Date.now() - startTime
    const velocity = dt > 0 ? dy / dt : 0
    if (dy > 64 || velocity > 0.45) {
      if (overlayRef.current) {
        overlayRef.current.style.transition = ''
        overlayRef.current.style.opacity = ''
      }
      closePocketSheet()
    } else {
      sheetRef.current.style.transition = 'transform 340ms cubic-bezier(0.34, 1.4, 0.64, 1)'
      sheetRef.current.style.transform = 'translateY(0)'
      if (overlayRef.current) {
        overlayRef.current.style.transition = 'opacity 220ms ease'
        overlayRef.current.style.opacity = '1'
      }
    }
  }

  const openPocketSheet = (pocketId) => {
    haptic(8)
    if (sheetCloseTimerRef.current) clearTimeout(sheetCloseTimerRef.current)
    setSheetClosing(false)
    setActivePocket(pocketId)
  }

  useEffect(() => {
    const scroller = document.querySelector('.q-body')
    if (!scroller) return
    const onScroll = () => setShowMiniPill(scroller.scrollTop > 160)
    scroller.addEventListener('scroll', onScroll, { passive: true })
    return () => scroller.removeEventListener('scroll', onScroll)
  }, [])

  const dispVal = Math.max(0, kpis?.disponibleHoy || 0)
  const pilaVal = Math.max(0, kpis?.reservadoPila || 0)
  const rentaVal = Math.max(0, kpis?.reservadoRenta || 0)
  const allocTotal = dispVal + pilaVal + rentaVal
  const pct = (v) => (allocTotal > 0 ? (v / allocTotal) * 100 : 0)
  const animatedBalance = useCountUp(dispVal, 700)

  const recentTx = payments.slice(0, 3)
  const latestPayment = payments[0]

  const now = new Date()
  const cm = now.getMonth()
  const cy = now.getFullYear()
  const prevDate = new Date(now)
  prevDate.setMonth(cm - 1)
  const pm = prevDate.getMonth()
  const py = prevDate.getFullYear()
  const MONTH_NAMES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

  const monthGross = (mo, yr) => payments
    .filter((p) => p.type !== 'pila' && p.date)
    .filter((p) => {
      const d = new Date(p.date + 'T12:00:00')
      return d.getMonth() === mo && d.getFullYear() === yr
    })
    .reduce((s, p) => s + (p.gross || 0), 0)

  const currentMonthGross = monthGross(cm, cy)
  const prevMonthGross = monthGross(pm, py)
  const monthTrend = prevMonthGross > 0
    ? Math.round(((currentMonthGross - prevMonthGross) / prevMonthGross) * 100)
    : null

  const metaAnual = profile?.metaAnual || 0
  const ytdProgress = metaAnual > 0 ? Math.min(100, Math.round(((kpis?.ytd || 0) / metaAnual) * 100)) : null

  const insight = (() => {
    if (!payments.length) return null
    const prev2 = new Date(now)
    prev2.setMonth(cm - 2)
    const avg2 = (monthGross(pm, py) + monthGross(prev2.getMonth(), prev2.getFullYear())) / 2

    const pilaList = payments
      .filter((p) => p.type === 'pila' && p.date)
      .sort((a, b) => new Date(b.date + 'T12:00:00') - new Date(a.date + 'T12:00:00'))

    if (!pilaList[0]) {
      const pilaPend = kpis?.reservadoPila || 0
      if (pilaPend > 0) {
        return { type: 'pila', msg: `Tienes ${formatExact(pilaPend)} reservados para tu PILA`, cta: 'Pagar PILA', screen: 'D3' }
      }
      return { type: 'pila', msg: 'Aún no registras pagos de PILA este mes', cta: 'Ver PILA', screen: 'D3' }
    }

    const daysSincePila = Math.floor((now - new Date(pilaList[0].date + 'T12:00:00')) / 86400000)
    if (daysSincePila > 60) {
      return { type: 'pila', msg: `Llevas más de ${Math.round(daysSincePila / 30)} meses sin registrar PILA`, cta: 'Ver PILA', screen: 'D3' }
    }

    const ytdGross = payments
      .filter((p) => p.type !== 'pila' && p.date && new Date(p.date + 'T12:00:00').getFullYear() === cy)
      .reduce((s, p) => s + (p.gross || 0), 0)
    if (ytdGross > 0 && dispVal < ytdGross * 0.30) {
      return { type: 'low', msg: 'Tu disponible es menor de lo habitual · revisa tus deducciones', cta: 'Entender', screen: 'D2' }
    }

    if (avg2 > 0 && currentMonthGross > avg2 * 1.2) {
      return { type: 'best', msg: 'Mejor mes del trimestre', cta: 'Ver ingresos', screen: 'I4' }
    }

    return null
  })()

  if (payments.length === 0) {
    return (
      <div className="d1c-page">
        <StatusCard
          variant="empty"
          icon={
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <line x1="2" y1="10" x2="22" y2="10" />
            </svg>
          }
          title="Sin movimientos"
          description="Aún no has registrado ningún pago. Registra el primero para ver tu disponible real."
          actions={
            <button type="button" className="btn btn-primary btn-full" onClick={() => navigate('I2')}>
              + Registrar mi primer pago
            </button>
          }
        />
      </div>
    )
  }

  return (
    <div className="d1c-page">
      {/* Scroll-reactive mini-balance pill (zero layout flow space) */}
      <button
        type="button"
        className={`d1c-mini-pill ${showMiniPill ? 'is-visible' : ''}`}
        onClick={() => {
          const scroller = document.querySelector('.q-body')
          if (scroller) scroller.scrollTo({ top: 0, behavior: 'smooth' })
        }}
        aria-hidden={!showMiniPill}
      >
        <span className="d1c-mini-pill-dot" />
        <span className={`d1c-blur-val ${hideBalance ? 'is-blurred' : ''}`}>{formatExact(dispVal)}</span>
      </button>

      {/* 1. Elevated Obsidian Hero Card */}
      <section className="d1c-hero-card">
        <div className="d1c-hero-row">
          <span className="d1c-eyebrow-wrap">
            <span className="d1c-eyebrow">Lo que es tuyo hoy</span>
            <button
              type="button"
              className="d1c-help-btn"
              onClick={() => navigate('D2')}
              aria-label="¿Cómo se calcula este número?"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </button>
          </span>

          <button
            type="button"
            className="d1c-eye-btn"
            onClick={() => { haptic(8); setHideBalance((v) => !v) }}
            aria-label={hideBalance ? 'Mostrar saldo' : 'Ocultar saldo'}
          >
            {hideBalance ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                <line x1="1" y1="1" x2="23" y2="23" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        </div>

        <button
          type="button"
          className={`d1c-balance ${hideBalance ? 'is-blurred' : ''}`}
          onClick={() => { if (latestPayment) { setSelectedPayment(latestPayment.id); navigate('I3') } }}
          aria-label="Ver desglose de tu disponible real"
        >
          {formatExact(animatedBalance)}
        </button>

        <div className="d1c-hero-meta">
          <span>{latestPayment ? getPaymentDateLabel(latestPayment) : 'Sin fecha'}</span>
          <span className="d1c-status-pill">
            <span className="d1c-status-dot" />
            Disponible actualizado
          </span>
        </div>

        {allocTotal > 0 && (
          <div className="d1c-hero-bar-wrap">
            <DistributionBar
              tone="dark"
              onClick={() => navigate('D2')}
              ariaLabel="Ver distribución del saldo"
              segments={[
                { key: 'disp', label: 'Disp.', pct: pct(dispVal), value: `${Math.round(pct(dispVal))}%`, color: '#B8F200' },
                { key: 'pila', label: 'PILA', pct: pct(pilaVal), value: `${Math.round(pct(pilaVal))}%`, color: '#FBBF24' },
                { key: 'renta', label: 'Renta', pct: pct(rentaVal), value: `${Math.round(pct(rentaVal))}%`, color: 'rgba(255,255,255,0.55)' },
              ]}
            />
          </div>
        )}
      </section>

      {/* 2. 4 crisp quick actions (squircle Apple/Revolut style) */}
      <div className="d1c-actions">
        <button type="button" className="d1c-action" onClick={() => navigate('I2')}>
          <span className="d1c-action-circle is-primary">
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </span>
          <span className="d1c-action-label">Registrar</span>
        </button>
        <button type="button" className="d1c-action" onClick={() => navigate('D3')}>
          <span className="d1c-action-circle">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </span>
          <span className="d1c-action-label">Pagar PILA</span>
        </button>
        <button type="button" className="d1c-action" onClick={() => navigate('D4')}>
          <span className="d1c-action-circle">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v3M12 14v3M16 14v3" />
            </svg>
          </span>
          <span className="d1c-action-label">Renta</span>
        </button>
        <button type="button" className="d1c-action" onClick={() => navigate('D2')}>
          <span className="d1c-action-circle">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
              <path d="M22 12A10 10 0 0 0 12 2v10z" />
            </svg>
          </span>
          <span className="d1c-action-label">Desglose</span>
        </button>
      </div>

      {/* 3. 3 equal Pockets (opens quick-detail bottom sheet) */}
      <div className="d1c-pockets-grid" aria-label="Bolsillos de tu dinero">
        <button type="button" className="d1c-pocket" onClick={() => openPocketSheet('disp')}>
          <div className="d1c-pocket-head">
            <span className="d1c-pocket-icon" style={{ background: dispTone.bg, color: dispTone.fg }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="5" width="20" height="14" rx="2" />
                <line x1="2" y1="10" x2="22" y2="10" />
              </svg>
            </span>
            <span className="d1c-pocket-pct">{Math.round(pct(dispVal))}%</span>
          </div>
          <div>
            <div className="d1c-pocket-name">Disponible</div>
            <div className={`d1c-pocket-val d1c-blur-val ${hideBalance ? 'is-blurred' : ''}`}>{formatCompact(dispVal)}</div>
          </div>
        </button>

        <button type="button" className="d1c-pocket" onClick={() => openPocketSheet('pila')}>
          <div className="d1c-pocket-head">
            <span className="d1c-pocket-icon" style={{ background: pilaTone.bg, color: pilaTone.fg }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </span>
            <span className="d1c-pocket-pct">{Math.round(pct(pilaVal))}%</span>
          </div>
          <div>
            <div className="d1c-pocket-name">PILA</div>
            <div className={`d1c-pocket-val d1c-blur-val ${hideBalance ? 'is-blurred' : ''}`}>{formatCompact(pilaVal)}</div>
          </div>
        </button>

        <button type="button" className="d1c-pocket" onClick={() => openPocketSheet('renta')}>
          <div className="d1c-pocket-head">
            <span className="d1c-pocket-icon" style={{ background: rentaTone.bg, color: rentaTone.fg }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11" />
              </svg>
            </span>
            <span className="d1c-pocket-pct">{Math.round(pct(rentaVal))}%</span>
          </div>
          <div>
            <div className="d1c-pocket-name">Renta</div>
            <div className={`d1c-pocket-val d1c-blur-val ${hideBalance ? 'is-blurred' : ''}`}>{formatCompact(rentaVal)}</div>
          </div>
        </button>
      </div>

      {/* 4. Single calm alert card with micro-progress ring */}
      {insight && (
        <button type="button" className="d1c-alert" onClick={() => navigate(insight.screen)}>
          <span
            className="d1c-alert-icon"
            style={{
              background: insight.type === 'best' ? dispTone.bg : insight.type === 'pila' ? pilaTone.bg : 'var(--c-surface-muted)',
              color: insight.type === 'best' ? dispTone.fg : insight.type === 'pila' ? pilaTone.fg : 'var(--c-ink-2)',
            }}
          >
            {insight.type === 'pila' ? (
              <svg width="26" height="26" viewBox="0 0 28 28">
                <circle cx="14" cy="14" r="10.5" fill="none" stroke="rgba(217,119,6,0.22)" strokeWidth="2.8" />
                <circle
                  cx="14" cy="14" r="10.5" fill="none" stroke="#D97706" strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 10.5}`}
                  strokeDashoffset={`${2 * Math.PI * 10.5 * (1 - Math.min(1, Math.max(0.12, pct(pilaVal) / 100)))}`}
                  transform="rotate(-90 14 14)"
                />
              </svg>
            ) : (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                {insight.type === 'best' ? (
                  <>
                    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                    <polyline points="17 6 23 6 23 12" />
                  </>
                ) : (
                  <>
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </>
                )}
              </svg>
            )}
          </span>
          <span className="d1c-alert-msg">{insight.msg}</span>
          <span className="d1c-alert-cta">{insight.cta}</span>
        </button>
      )}

      {/* 5. Movimientos */}
      <section className="d1c-section">
        <div className="d1c-section-head">
          <span className="d1c-section-title">Movimientos</span>
          <button type="button" className="d1c-section-link" onClick={() => switchTab(1)}>
            Ver todo →
          </button>
        </div>
        <div className="d1c-tx-card">
          {recentTx.map((p) => (
            <TxRow
              key={p.id}
              payment={p}
              hideBalance={hideBalance}
              onClick={() => {
                setSelectedPayment(p.id)
                navigate('I3')
              }}
            />
          ))}
        </div>
      </section>

      {/* 6. Summary Bento */}
      <div className="d1c-kpi-grid">
        <button type="button" className="d1c-kpi-card" onClick={() => navigate('I4')}>
          <div className="d1c-kpi-lbl">Ingresado YTD</div>
          <div className={`d1c-kpi-val d1c-blur-val ${hideBalance ? 'is-blurred' : ''}`}>
            {formatCompact(kpis?.ytd || 0)}
          </div>
          {monthTrend !== null && (
            <div className={`d1c-kpi-sub ${monthTrend >= 0 ? 'is-up' : 'is-down'}`}>
              {monthTrend >= 0 ? '↑' : '↓'} {Math.abs(monthTrend)}% vs {MONTH_NAMES[pm]}
            </div>
          )}
          {ytdProgress !== null && (
            <div className="d1c-progress">
              <div className="d1c-progress-bar" style={{ width: `${ytdProgress}%` }} />
            </div>
          )}
        </button>

        <button type="button" className="d1c-kpi-card" onClick={() => navigate('D4')}>
          <div className="d1c-kpi-lbl">Para tu renta</div>
          <div className={`d1c-kpi-val d1c-blur-val ${hideBalance ? 'is-blurred' : ''}`}>
            {formatCompact(rentaVal + pilaVal)}
          </div>
          <div className="d1c-kpi-sub">Renta + PILA separados</div>
        </button>
      </div>

      <button type="button" className="d1c-footer-link" onClick={() => navigate('D2')}>
        ¿Cómo se calculan tus descuentos?
      </button>

      {/* Pocket quick-detail bottom sheet */}
      {activePocket && (() => {
        const meta = {
          disp: {
            title: 'Disponible',
            amount: dispVal,
            pctLabel: `${Math.round(pct(dispVal))}% del total`,
            bg: dispTone.bg,
            fg: dispTone.fg,
            cta: 'Entender mis descuentos',
            screen: 'D2',
            desc: 'Dinero libre después de apartar tus obligaciones.',
          },
          pila: {
            title: 'PILA',
            amount: pilaVal,
            pctLabel: `${Math.round(pct(pilaVal))}% del total`,
            bg: pilaTone.bg,
            fg: pilaTone.fg,
            cta: 'Pagar PILA',
            screen: 'D3',
            desc: 'Apartado para tus aportes de salud y pensión.',
          },
          renta: {
            title: 'Renta',
            amount: rentaVal,
            pctLabel: `${Math.round(pct(rentaVal))}% del total`,
            bg: rentaTone.bg,
            fg: rentaTone.fg,
            cta: 'Ver reserva',
            screen: 'D4',
            desc: 'Reserva acumulada para tu declaración de renta.',
          },
        }[activePocket]
        return (
          <>
            <div
              ref={overlayRef}
              className="d1c-sheet-overlay"
              style={sheetClosing ? { animation: 'fabFadeOut 200ms ease both', pointerEvents: 'none' } : undefined}
              onClick={() => closePocketSheet()}
              aria-hidden="true"
            />
            <div
              ref={sheetRef}
              className="d1c-sheet"
              style={sheetClosing ? { pointerEvents: 'none' } : undefined}
              role="dialog"
              aria-label={meta.title}
            >
              <div
                className="fab-sheet-drag-zone"
                onPointerDown={onSheetPointerDown}
                onPointerMove={onSheetPointerMove}
                onPointerUp={onSheetPointerUp}
                onPointerCancel={onSheetPointerUp}
              >
                <div className="d1c-sheet-handle" />
                <div className="d1c-sheet-head">
                  <span className="d1c-sheet-icon" style={{ background: meta.bg, color: meta.fg }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      {activePocket === 'disp' && (
                        <>
                          <rect x="2" y="5" width="20" height="14" rx="2" />
                          <line x1="2" y1="10" x2="22" y2="10" />
                        </>
                      )}
                      {activePocket === 'pila' && <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />}
                      {activePocket === 'renta' && <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11" />}
                    </svg>
                  </span>
                  <div>
                    <h3 className="d1c-sheet-title">{meta.title}</h3>
                    <span className="d1c-sheet-pct">{meta.pctLabel}</span>
                  </div>
                </div>
              </div>
              <div className={`d1c-sheet-amount d1c-blur-val ${hideBalance ? 'is-blurred' : ''}`}>
                {formatExact(meta.amount)}
              </div>
              <p className="d1c-sheet-desc">{meta.desc}</p>
              <div className="d1c-sheet-actions">
                <button type="button" className="d1c-sheet-btn d1c-sheet-btn--ghost" onClick={() => closePocketSheet()}>
                  Cerrar
                </button>
                <button
                  type="button"
                  className="d1c-sheet-btn d1c-sheet-btn--primary"
                  onClick={() => closePocketSheet(() => navigate(meta.screen))}
                >
                  {meta.cta}
                </button>
              </div>
            </div>
          </>
        )
      })()}
    </div>
  )
}
