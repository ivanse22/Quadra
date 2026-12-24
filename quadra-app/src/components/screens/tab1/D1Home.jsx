import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { useAppStore } from '../../../store/useAppStore'

const MotionDiv = motion.div
import { getPaymentDateLabel, formatDateLabel, toDateInputValue } from '../../../lib/dateUtils'
import { calcularPago } from '../../../lib/calculadoraFinanciera'
import { formatCompact, formatExact } from '../../../lib/formatUtils'
import haptic from '../../../lib/haptics'
import DistributionBar from '../../ui/DistributionBar'
import DraggableSheet from '../../ui/DraggableSheet'
import StatusCard from '../../ui/StatusCard'
import { QuadraLogo, IconBell } from '../../ui/Icons'
import '../../../styles/home-concept.css'

function useCountUp(target, duration = 650) {
  const [value, setValue] = useState(target)
  const valueRef = useRef(target)

  useEffect(() => {
    const from = valueRef.current
    if (from === target) return
    let frame
    const start = performance.now()
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      const next = from + (target - from) * eased
      valueRef.current = next
      setValue(next)
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target, duration])

  return value
}

function TxRow({ payment, onClick, hideBalance }) {
  const isPila = payment.type === 'pila'
  const isIncome = payment.disponible > 0 && !isPila
  const isFx = isIncome && payment.currency && payment.currency !== 'COP'
  const sign = isIncome ? '+' : '-'
  const abs = Math.abs(isIncome ? payment.gross : payment.pila)
  const disp = Math.abs(payment.disponible)
  const metaLabel = isIncome
    ? `Disponible ${formatCompact(disp)}`
    : 'Pagado desde tu reserva PILA'

  const dirStyle = isPila
    ? { background: 'rgba(217, 119, 6, 0.12)', color: 'var(--fin-reserve)' }
    : isFx
      ? { background: 'rgba(14, 165, 233, 0.12)', color: '#0284C7' }
      : { background: 'rgba(22, 163, 74, 0.12)', color: 'var(--fin-income)' }

  return (
    <button type="button" className="d1c-tx-row" onClick={onClick}>
      <span className="d1c-tx-avatar" style={dirStyle} aria-hidden="true">
        {isPila ? (
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <line x1="7" y1="17" x2="17" y2="7" />
            <polyline points="7 7 17 7 17 17" />
          </svg>
        ) : isFx ? (
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="17 1 21 5 17 9" />
            <path d="M3 11V9a4 4 0 0 1 4-4h14" />
            <polyline points="7 23 3 19 7 15" />
            <path d="M21 13v2a4 4 0 0 1-4 4H3" />
          </svg>
        ) : (
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <line x1="17" y1="7" x2="7" y2="17" />
            <polyline points="17 17 7 17 7 7" />
          </svg>
        )}
      </span>

      <span className="d1c-tx-info">
        <div className="d1c-tx-name">{payment.client}</div>
        <div className="d1c-tx-sub">
          {[
            payment.method,
            payment.currency && payment.currency !== 'COP' && payment.originalAmount
              ? `${payment.currency} ${payment.originalAmount.toLocaleString('es-CO')}`
              : null,
          ].filter(Boolean).join(' · ')}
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
  const {
    navigate,
    switchTab,
    kpis,
    payments,
    isHydrating,
    loading,
    setSelectedPayment,
    profile,
    theme,
    notifications,
    setNotifDrawerOpen,
    hideBalances,
    toggleHideBalances,
    addPayment,
    showToast,
    session,
    loadUserData,
  } = useAppStore()
  const safePayments = payments || []
  const isSkeletonLoading = Boolean(isHydrating || loading) || payments === undefined
  const unreadCount = (notifications || []).filter((n) => !n.read).length
  const [showMiniPill, setShowMiniPill] = useState(false)
  const [activePocket, setActivePocket] = useState(null)
  const [quickMenuPocket, setQuickMenuPocket] = useState(null)
  const [pressingPocket, setPressingPocket] = useState(null)
  const [pullDistance, setPullDistance] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [refreshPulse, setRefreshPulse] = useState(false)
  const [compareMode, setCompareMode] = useState('prev')
  const [dismissedInsightKey, setDismissedInsightKey] = useState(null)

  const heroRef = useRef(null)
  const pullStartYRef = useRef(null)
  const pullThresholdHitRef = useRef(false)
  const refreshTimersRef = useRef([])
  const longPressTimerRef = useRef(null)
  const longPressTriggeredRef = useRef(false)
  const pressStartPosRef = useRef(null)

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

  const prefersReducedMotion = () =>
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  const handleHeroPointerMove = useCallback((e) => {
    if (prefersReducedMotion()) return
    const el = heroRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
    const tiltY = ((px - 0.5) * 5).toFixed(2)
    const tiltX = ((0.5 - py) * 5).toFixed(2)
    el.classList.add('is-tilting')
    el.style.setProperty('--tilt-x', `${tiltX}deg`)
    el.style.setProperty('--tilt-y', `${tiltY}deg`)
    el.style.setProperty('--sheen-x', `${(px * 100).toFixed(1)}%`)
    el.style.setProperty('--sheen-y', `${(py * 100).toFixed(1)}%`)
  }, [])

  const resetHeroTilt = useCallback(() => {
    const el = heroRef.current
    if (!el) return
    el.classList.remove('is-tilting')
    el.style.setProperty('--tilt-x', '0deg')
    el.style.setProperty('--tilt-y', '0deg')
    el.style.setProperty('--sheen-x', '50%')
    el.style.setProperty('--sheen-y', '50%')
  }, [])

  const handlePullStart = useCallback((e) => {
    if (isRefreshing || e.touches.length !== 1) return
    const scroller = document.querySelector('.q-body[data-active="true"]') || document.querySelector('.q-body')
    if (!scroller || scroller.scrollTop > 2) {
      pullStartYRef.current = null
      return
    }
    pullStartYRef.current = e.touches[0].clientY
    pullThresholdHitRef.current = false
  }, [isRefreshing])

  const handlePullMove = useCallback((e) => {
    if (pullStartYRef.current === null || isRefreshing || e.touches.length !== 1) return
    const scroller = document.querySelector('.q-body[data-active="true"]') || document.querySelector('.q-body')
    if (!scroller || scroller.scrollTop > 2) {
      pullStartYRef.current = null
      setPullDistance(0)
      return
    }
    const dy = e.touches[0].clientY - pullStartYRef.current
    if (dy <= 0) {
      setPullDistance(0)
      pullThresholdHitRef.current = false
      return
    }
    const pull = Math.min(72, Math.pow(dy, 0.78) * 1.3)
    setPullDistance(pull)
    if (pull >= 44 && !pullThresholdHitRef.current) {
      pullThresholdHitRef.current = true
      haptic.selection()
    } else if (pull < 44) {
      pullThresholdHitRef.current = false
    }
  }, [isRefreshing])

  const handlePullEnd = useCallback(() => {
    if (pullStartYRef.current === null) return
    pullStartYRef.current = null
    if (pullThresholdHitRef.current) {
      pullThresholdHitRef.current = false
      haptic.success()
      setIsRefreshing(true)
      setPullDistance(48)
      setRefreshPulse(true)
      if (session && !session.mock && session.user?.id) {
        Promise.resolve(loadUserData(session.user.id)).catch(() => {})
      }
      const t1 = setTimeout(() => {
        setIsRefreshing(false)
        setPullDistance(0)
      }, 650)
      const t2 = setTimeout(() => {
        setRefreshPulse(false)
      }, 850)
      refreshTimersRef.current.push(t1, t2)
    } else {
      setPullDistance(0)
    }
  }, [session, loadUserData])

  const openPocketSheet = useCallback((pocketId) => {
    haptic.tap()
    setActivePocket(pocketId)
  }, [])

  const cancelPocketPress = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    }
    pressStartPosRef.current = null
    setPressingPocket(null)
  }, [])

  const startPocketPress = useCallback((pocketId, e) => {
    if (e.button && e.button !== 0) return
    cancelPocketPress()
    longPressTriggeredRef.current = false
    pressStartPosRef.current = { x: e.clientX, y: e.clientY }
    setPressingPocket(pocketId)
    longPressTimerRef.current = setTimeout(() => {
      longPressTriggeredRef.current = true
      setPressingPocket(null)
      haptic.heavy()
      setQuickMenuPocket(pocketId)
    }, 420)
  }, [cancelPocketPress])

  const movePocketPress = useCallback((e) => {
    const start = pressStartPosRef.current
    if (!start) return
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) {
      cancelPocketPress()
    }
  }, [cancelPocketPress])

  const handlePocketClick = useCallback((pocketId, e) => {
    if (longPressTriggeredRef.current) {
      e.preventDefault()
      longPressTriggeredRef.current = false
      return
    }
    openPocketSheet(pocketId)
  }, [openPocketSheet])

  useEffect(() => {
    if (!quickMenuPocket) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setQuickMenuPocket(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [quickMenuPocket])

  useEffect(() => () => {
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current)
    refreshTimersRef.current.forEach((t) => clearTimeout(t))
  }, [])

  useEffect(() => {
    const scroller = document.querySelector('.q-body[data-active="true"]') || document.querySelector('.q-body')
    if (!scroller) return
    const onScroll = () => setShowMiniPill(scroller.scrollTop > 160)
    scroller.addEventListener('scroll', onScroll, { passive: true })
    return () => scroller.removeEventListener('scroll', onScroll)
  }, [])

  const dispVal = Math.max(0, kpis?.disponibleHoy || 0)
  const pilaVal = Math.max(0, kpis?.reservadoPila || 0)
  const rentaVal = Math.max(0, kpis?.reservadoRenta || 0)
  const isPilaUpToDate = pilaVal <= 0
  const allocTotal = dispVal + pilaVal + rentaVal
  const pct = (v) => (allocTotal > 0 ? (v / allocTotal) * 100 : 0)
  const animatedBalance = useCountUp(dispVal, 700)

  const recentTx = safePayments.slice(0, 3)
  const latestPayment = safePayments[0]

  const now = new Date()
  const cm = now.getMonth()
  const cy = now.getFullYear()
  const prevDate = new Date(now)
  prevDate.setMonth(cm - 1)
  const pm = prevDate.getMonth()
  const py = prevDate.getFullYear()
  const MONTH_NAMES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

  const monthGross = (mo, yr) => safePayments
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

  const avgMonthGross = (() => {
    const currentKey = `${cy}-${String(cm + 1).padStart(2, '0')}`
    const byMonth = {}
    safePayments
      .filter((p) => p.type !== 'pila' && p.type !== 'renta' && p.date)
      .forEach((p) => {
        const key = p.date.slice(0, 7)
        if (key !== currentKey) {
          byMonth[key] = (byMonth[key] || 0) + (p.gross || 0)
        }
      })
    const totals = Object.values(byMonth).filter((v) => v > 0)
    return totals.length > 0 ? totals.reduce((s, v) => s + v, 0) / totals.length : 0
  })()
  const avgTrend = avgMonthGross > 0
    ? Math.round(((currentMonthGross - avgMonthGross) / avgMonthGross) * 100)
    : null

  const smartInsight = (() => {
    if (!safePayments.length) return null
    const hasPilaPayment = safePayments.some((p) => p.type === 'pila')
    if (isPilaUpToDate && hasPilaPayment) {
      return { key: 'pila-covered', text: 'PILA cubierta al 100% este mes', tone: 'volt' }
    }
    const incomePayments = safePayments.filter((p) => p.type !== 'pila' && p.type !== 'renta')
    const totalGross = incomePayments.reduce((s, p) => s + (p.gross || 0), 0)
    const fxGross = incomePayments
      .filter((p) => p.currency && p.currency !== 'COP')
      .reduce((s, p) => s + (p.gross || 0), 0)
    const fxPct = totalGross > 0 ? Math.round((fxGross / totalGross) * 100) : 0
    if (fxPct >= 10) {
      return { key: 'fx-share', text: `${fxPct}% de tus ingresos provienen de moneda extranjera`, tone: 'fx' }
    }
    const activeMonths = new Set(
      incomePayments.filter((p) => p.date).map((p) => p.date.slice(0, 7))
    ).size
    if (activeMonths >= 2) {
      return { key: 'streak', text: `Racha activa: ${activeMonths} meses registrando ingresos`, tone: 'volt' }
    }
    if (allocTotal > 0) {
      return { key: 'disp-ratio', text: `${Math.round(pct(dispVal))}% de tu saldo total es disponible libre`, tone: 'volt' }
    }
    return null
  })()

  const metaAnual = profile?.metaAnual || 0
  const ytdProgress = metaAnual > 0 ? Math.min(100, Math.round(((kpis?.ytd || 0) / metaAnual) * 100)) : null

  const insight = (() => {
    if (!safePayments.length) return null
    const prev2 = new Date(now)
    prev2.setMonth(cm - 2)
    const avg2 = (monthGross(pm, py) + monthGross(prev2.getMonth(), prev2.getFullYear())) / 2

    const pilaList = safePayments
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

    const ytdGross = safePayments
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

  const handleSimulateDemoPayment = useCallback(() => {
    const todayISO = toDateInputValue(new Date())
    const calc = calcularPago(3000000, 'COP', 1, profile, kpis)
    addPayment({
      id: Date.now(),
      client: 'Cliente Demo',
      method: 'Transferencia',
      currency: 'COP',
      originalAmount: null,
      gross: calc.pago_cop,
      retencion: calc.retencion,
      pila: calc.pila,
      reserva: calc.reserva,
      disponible: calc.disponible,
      date: todayISO,
      dateLabel: formatDateLabel(todayISO),
      pilaDetalle: calc.pilaDetalle,
      retencionDetalle: calc.retencionDetalle,
    })
    haptic.success()
    showToast({ type: 'success', message: 'Pago de ejemplo ($3M) registrado' })
  }, [addPayment, kpis, profile, showToast])

  if (isSkeletonLoading) {
    return (
      <div className="d1c-page is-edge-to-edge" aria-busy="true" aria-label="Cargando resumen">
        <div className="d1c-hero-stage">
          <section className="d1c-hero-card is-edge-to-edge" style={{ minHeight: 292 }}>
            <div className="d1c-hero-topbar">
              <span className="q-skeleton" style={{ width: 92, height: 22, borderRadius: 9999, opacity: 0.25 }} />
              <div style={{ display: 'flex', gap: 8 }}>
                <span className="q-skeleton" style={{ width: 32, height: 32, borderRadius: 9999, opacity: 0.22 }} />
                <span className="q-skeleton" style={{ width: 32, height: 32, borderRadius: 9999, opacity: 0.22 }} />
              </div>
            </div>
            <span className="q-skeleton" style={{ width: 130, height: 14, marginTop: 18, opacity: 0.22 }} />
            <span className="q-skeleton" style={{ width: 220, height: 38, marginTop: 10, borderRadius: 12, opacity: 0.28 }} />
            <span className="q-skeleton" style={{ width: 170, height: 20, marginTop: 12, borderRadius: 9999, opacity: 0.2 }} />
            <span className="q-skeleton" style={{ width: '100%', height: 10, marginTop: 18, borderRadius: 9999, opacity: 0.2 }} />
          </section>
          <div className="d1c-actions">
            <span className="q-skeleton" style={{ flex: 1, height: 44, borderRadius: 9999, opacity: 0.24 }} />
            <span className="q-skeleton" style={{ flex: 1, height: 44, borderRadius: 9999, opacity: 0.18 }} />
          </div>
        </div>
        <div className="d1c-sheet-body">
          <div className="d1c-sheet-grab" aria-hidden="true" />
          <div className="d1c-pockets-grid">
            <div className="q-skeleton-card" style={{ padding: 14, gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="q-skeleton" style={{ width: 30, height: 30, borderRadius: 10 }} />
                <span className="q-skeleton" style={{ width: 32, height: 14, borderRadius: 9999 }} />
              </div>
              <span className="q-skeleton" style={{ width: 52, height: 12 }} />
              <span className="q-skeleton" style={{ width: 88, height: 20 }} />
            </div>
            <div className="q-skeleton-card" style={{ padding: 14, gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="q-skeleton" style={{ width: 30, height: 30, borderRadius: 10 }} />
                <span className="q-skeleton" style={{ width: 32, height: 14, borderRadius: 9999 }} />
              </div>
              <span className="q-skeleton" style={{ width: 52, height: 12 }} />
              <span className="q-skeleton" style={{ width: 88, height: 20 }} />
            </div>
          </div>
          <div className="q-skeleton-card" style={{ padding: '12px 14px', flexDirection: 'row', alignItems: 'center', gap: 11 }}>
            <span className="q-skeleton" style={{ width: 34, height: 34, borderRadius: 11, flexShrink: 0 }} />
            <span className="q-skeleton" style={{ flex: 1, height: 14 }} />
            <span className="q-skeleton" style={{ width: 68, height: 28, borderRadius: 9999, flexShrink: 0 }} />
          </div>
          <div className="q-skeleton-card" style={{ padding: '8px 14px', gap: 0 }}>
            {[0, 1].map((idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 0',
                  borderBottom: idx === 0 ? '1px solid var(--c-divider)' : 'none',
                }}
              >
                <span className="q-skeleton" style={{ width: 36, height: 36, borderRadius: 12, flexShrink: 0 }} />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <span className="q-skeleton" style={{ width: '55%', height: 13 }} />
                  <span className="q-skeleton" style={{ width: '36%', height: 11 }} />
                </div>
                <span className="q-skeleton" style={{ width: 72, height: 14, flexShrink: 0 }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (safePayments.length === 0) {
    return (
      <div className="d1c-page" style={{ padding: '16px 16px 120px', paddingTop: 'calc(16px + var(--q-status-h, 0px))', minHeight: '100%' }}>
        <div className="d1c-hero-topbar" style={{ marginBottom: 16 }}>
          <div className="q-hdr-logo">
            <QuadraLogo size={28} color="var(--txt)" />
            <span className="q-hdr-logo-name" style={{ color: 'var(--txt)' }}>quadra</span>
          </div>
          <button
            type="button"
            className="q-hdr-btn"
            onClick={() => {
              haptic.tap()
              setNotifDrawerOpen(true)
            }}
            aria-label={unreadCount > 0 ? `${unreadCount} notificaciones sin leer` : 'Notificaciones'}
            style={{ position: 'relative' }}
          >
            <IconBell />
            {unreadCount > 0 && <span className="bell-badge t-badge-pop">{unreadCount}</span>}
          </button>
        </div>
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
            <>
              <button type="button" className="btn btn-primary btn-full" onClick={() => navigate('I2')}>
                + Registrar mi primer pago
              </button>
              <button type="button" className="btn btn-secondary btn-full" onClick={handleSimulateDemoPayment}>
                Simular pago de ejemplo ($3M)
              </button>
            </>
          }
        />
      </div>
    )
  }

  return (
    <div
      className="d1c-page is-edge-to-edge"
      onTouchStart={handlePullStart}
      onTouchMove={handlePullMove}
      onTouchEnd={handlePullEnd}
      onTouchCancel={handlePullEnd}
    >
      {/* Elastic Pull-to-Refresh Volt Pill */}
      {(pullDistance > 6 || isRefreshing) && (
        <div
          className={`d1c-ptr-wrap ${isRefreshing ? 'is-refreshing' : ''} ${pullDistance >= 44 ? 'is-ready' : ''}`}
          style={{ height: `${Math.round(pullDistance)}px` }}
          aria-live="polite"
        >
          <div className="d1c-ptr-pill">
            <span className="d1c-ptr-dot" aria-hidden="true" />
            <span>Actualizando disponible...</span>
          </div>
        </div>
      )}

      {/* Scroll-reactive mini-balance pill (zero layout flow space) */}
      <button
        type="button"
        className={`d1c-mini-pill ${showMiniPill ? 'is-visible' : ''}`}
        onClick={() => {
          const scroller = document.querySelector('.q-body[data-active="true"]') || document.querySelector('.q-body')
          if (scroller) scroller.scrollTo({ top: 0, behavior: 'smooth' })
        }}
        aria-hidden={!showMiniPill}
      >
        <span className="d1c-mini-pill-dot" />
        <span className={`d1c-blur-val ${hideBalances ? 'is-blurred' : ''}`}>{formatExact(dispVal)}</span>
      </button>

      {/* 1. Edge-to-Edge Obsidian Hero Card + Integrated Header */}
      <div className="d1c-hero-stage">
        <section
          ref={heroRef}
          className={`d1c-hero-card is-edge-to-edge ${refreshPulse ? 'is-refresh-pulse' : ''}`}
          onPointerMove={handleHeroPointerMove}
          onPointerLeave={resetHeroTilt}
          onPointerCancel={resetHeroTilt}
        >
          <div className="d1c-hero-topbar">
            <div className="d1c-hero-brand">
              <QuadraLogo size={26} color="#FFFFFF" />
              <span className="d1c-hero-brand-name">quadra</span>
            </div>

            <div className="d1c-hero-topbar-actions">
              <button
                type="button"
                className="d1c-eye-btn"
                onClick={() => { haptic.tap(); toggleHideBalances() }}
                aria-label={hideBalances ? 'Mostrar saldo' : 'Ocultar saldo'}
              >
                {hideBalances ? (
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

              <button
                type="button"
                className="d1c-eye-btn"
                onClick={() => {
                  haptic.tap()
                  setNotifDrawerOpen(true)
                }}
                aria-label={unreadCount > 0 ? `${unreadCount} notificaciones sin leer` : 'Notificaciones'}
                style={{ position: 'relative' }}
              >
                <IconBell />
                {unreadCount > 0 && <span className="bell-badge t-badge-pop">{unreadCount}</span>}
              </button>
            </div>
          </div>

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
          </div>

          <button
            type="button"
            className={`d1c-balance ${hideBalances ? 'is-blurred' : ''}`}
            onClick={() => {
              if (latestPayment) {
                haptic.tap()
                setSelectedPayment(latestPayment.id)
                navigate('I3')
              }
            }}
            aria-label="Ver desglose de tu disponible real"
          >
            {formatExact(animatedBalance)}
          </button>

          <div className="d1c-hero-meta" style={{ flexWrap: 'wrap', rowGap: 6 }}>
            <span style={{ whiteSpace: 'nowrap' }}>{latestPayment ? getPaymentDateLabel(latestPayment) : 'Sin fecha'}</span>
            <span className={`d1c-status-pill ${isPilaUpToDate ? 'is-quadra' : ''}`} style={{ whiteSpace: 'nowrap' }}>
              <span className="d1c-status-dot" />
              {isPilaUpToDate ? 'Todo quadra · Al día' : 'Disponible actualizado'}
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 10 }}>
            <button
              type="button"
              className="d1c-compare-pill"
              onClick={() => {
                haptic.selection()
                setCompareMode((m) => (m === 'prev' ? 'avg' : 'prev'))
              }}
              aria-label="Cambiar comparación de ingresos del mes"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 11px',
                borderRadius: 9999,
                border: '1px solid rgba(255, 255, 255, 0.14)',
                background: 'rgba(255, 255, 255, 0.08)',
                color: 'rgba(255, 255, 255, 0.88)',
                fontSize: 11.5,
                fontWeight: 600,
                cursor: 'pointer',
                overflow: 'hidden',
                whiteSpace: 'nowrap',
              }}
            >
            <AnimatePresence mode="wait" initial={false}>
              {(() => {
                const activeTrend = compareMode === 'prev' ? monthTrend : avgTrend
                const suffix = compareMode === 'prev' ? 'vs mes pasado' : 'vs promedio'
                const label = activeTrend !== null
                  ? `${activeTrend >= 0 ? '▲' : '▼'} ${activeTrend >= 0 ? '+' : ''}${activeTrend}% ${suffix}`
                  : `Este mes · ${formatCompact(currentMonthGross)}`
                const trendColor = activeTrend === null
                  ? 'rgba(255, 255, 255, 0.88)'
                  : activeTrend >= 0 ? '#B8F200' : '#F87171'

                return (
                  <MotionDiv
                    key={compareMode}
                    initial={{ opacity: 0, y: 4, filter: 'blur(2px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, y: -4, filter: 'blur(2px)' }}
                    transition={{ duration: 0.15, ease: 'easeInOut' }}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: trendColor }}
                  >
                    <span>{label}</span>
                  </MotionDiv>
                )
              })()}
            </AnimatePresence>
            </button>

            {(kpis?.porCobrar || 0) > 0 && (
              <span
                className={`d1c-status-pill d1c-blur-val ${hideBalances ? 'is-blurred' : ''}`}
                style={{ whiteSpace: 'nowrap' }}
              >
                Por cobrar: {formatCompact(kpis.porCobrar)}
              </span>
            )}
          </div>

          {allocTotal > 0 && (
            <div className={`d1c-hero-bar-wrap ${isPilaUpToDate ? 'is-quadra' : ''}`}>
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

        {/* 2. 2 spacious pill quick actions on dark stage */}
        <div className="d1c-actions">
          <button type="button" className="d1c-action-pill is-primary t-btn-press" onClick={() => navigate('I2')}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>Registrar pago</span>
          </button>
          <button type="button" className="d1c-action-pill t-btn-press" onClick={() => navigate('D3')}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            <span>Pagar PILA</span>
          </button>
        </div>
      </div>

      {/* 3. Rounded Light Sheet Body for Pockets & Activity */}
      <div className="d1c-sheet-body">
        <div className="d1c-sheet-grab" aria-hidden="true" />

      {/* 3. Reserved Obligations Pockets (PILA & Renta) */}
      <div className="d1c-pockets-grid" aria-label="Lo que tienes apartado">

        <button
          type="button"
          className={`d1c-pocket t-btn-press ${pressingPocket === 'pila' ? 'is-pressing' : ''}`}
          onClick={(e) => handlePocketClick('pila', e)}
          onPointerDown={(e) => startPocketPress('pila', e)}
          onPointerMove={movePocketPress}
          onPointerUp={cancelPocketPress}
          onPointerCancel={cancelPocketPress}
          onPointerLeave={cancelPocketPress}
          onContextMenu={(e) => e.preventDefault()}
        >
          <div className="d1c-pocket-head">
            <span className="d1c-pocket-icon" style={{ background: pilaTone.bg, color: pilaTone.fg }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </span>
            <span className="d1c-pocket-pct">{Math.round(pct(pilaVal))}%</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 6 }}>
            <div>
              <div className="d1c-pocket-name">PILA</div>
              <div className={`d1c-pocket-val d1c-blur-val ${hideBalances ? 'is-blurred' : ''}`}>{formatCompact(pilaVal)}</div>
            </div>
            <span className="d1c-bento-arrow" aria-hidden="true">›</span>
          </div>
        </button>

        <button
          type="button"
          className={`d1c-pocket t-btn-press ${pressingPocket === 'renta' ? 'is-pressing' : ''}`}
          onClick={(e) => handlePocketClick('renta', e)}
          onPointerDown={(e) => startPocketPress('renta', e)}
          onPointerMove={movePocketPress}
          onPointerUp={cancelPocketPress}
          onPointerCancel={cancelPocketPress}
          onPointerLeave={cancelPocketPress}
          onContextMenu={(e) => e.preventDefault()}
        >
          <div className="d1c-pocket-head">
            <span className="d1c-pocket-icon" style={{ background: rentaTone.bg, color: rentaTone.fg }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11" />
              </svg>
            </span>
            <span className="d1c-pocket-pct">{Math.round(pct(rentaVal))}%</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 6 }}>
            <div>
              <div className="d1c-pocket-name">Renta</div>
              <div className={`d1c-pocket-val d1c-blur-val ${hideBalances ? 'is-blurred' : ''}`}>{formatCompact(rentaVal)}</div>
            </div>
            <span className="d1c-bento-arrow" aria-hidden="true">›</span>
          </div>
        </button>
      </div>

      {/* 4. Swipe-to-dismiss Smart Insight */}
      <AnimatePresence>
        {smartInsight && dismissedInsightKey !== smartInsight.key && (
          <MotionDiv
            key={smartInsight.key}
            className="d1c-insight-card"
            drag="x"
            dragConstraints={{ left: -160, right: 160 }}
            dragElastic={0.25}
            dragSnapToOrigin
            onDragEnd={(_e, info) => {
              if (Math.abs(info.offset.x) > 85) {
                haptic.tap()
                setDismissedInsightKey(smartInsight.key)
              }
            }}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: 160, height: 0, marginBottom: 0, overflow: 'hidden' }}
            transition={{ duration: 0.22 }}
            style={{
              width: '100%',
              background: 'var(--c-surface)',
              borderRadius: 16,
              padding: '10px 14px',
              boxShadow: 'var(--c-shadow)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              cursor: 'grab',
              touchAction: 'pan-y',
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: 9999,
                flexShrink: 0,
                background: smartInsight.tone === 'fx' ? '#0284C7' : '#B8F200',
              }}
              aria-hidden="true"
            />
            <span
              style={{
                flex: 1,
                minWidth: 0,
                fontSize: 12.5,
                fontWeight: 500,
                color: 'var(--c-ink)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {smartInsight.text}
            </span>
            <span style={{ fontSize: 11, color: 'var(--txt-m)', flexShrink: 0 }}>
              Desliza
            </span>
          </MotionDiv>
        )}
      </AnimatePresence>

      {/* 4b. Single calm alert card with micro-progress ring */}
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
                  cx="14" cy="14" r="10.5" fill="none" stroke="var(--fin-reserve)" strokeWidth="2.8"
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
              hideBalance={hideBalances}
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
          <div className={`d1c-kpi-val d1c-blur-val ${hideBalances ? 'is-blurred' : ''}`}>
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
          <div className="d1c-kpi-lbl">Reserva fiscal</div>
          <div className={`d1c-kpi-val d1c-blur-val ${hideBalances ? 'is-blurred' : ''}`}>
            {formatCompact(rentaVal + pilaVal)}
          </div>
          <div className="d1c-kpi-sub">Renta + PILA separados</div>
        </button>
      </div>

      <button type="button" className="d1c-footer-link" onClick={() => navigate('D2')}>
        ¿Cómo se calculan tus descuentos?
      </button>
      </div>

      {/* Long-press Pocket Quick-Action Popover */}
      {quickMenuPocket && (() => {
        const isPila = quickMenuPocket === 'pila'
        const quickActions = [
          {
            key: 'pay',
            label: isPila ? 'Pagar ahora' : 'Ver reserva',
            onSelect: () => navigate(isPila ? 'D3' : 'D4'),
            accent: true,
          },
          {
            key: 'breakdown',
            label: 'Ver desglose',
            onSelect: () => navigate('D2'),
          },
          {
            key: 'adjust',
            label: 'Ajustar',
            onSelect: () => navigate('C1'),
          },
        ]
        return (
          <div
            className="d1c-quickmenu-overlay"
            onClick={() => setQuickMenuPocket(null)}
            role="presentation"
          >
            <div
              className="d1c-quickmenu"
              role="menu"
              aria-label={isPila ? 'Acciones rápidas de PILA' : 'Acciones rápidas de Renta'}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="d1c-quickmenu-head">
                <span className="d1c-quickmenu-title">{isPila ? 'PILA' : 'Renta'}</span>
                <span className={`d1c-quickmenu-val d1c-blur-val ${hideBalances ? 'is-blurred' : ''}`}>
                  {formatExact(isPila ? pilaVal : rentaVal)}
                </span>
              </div>
              <div className="d1c-quickmenu-list">
                {quickActions.map((act) => (
                  <button
                    key={act.key}
                    type="button"
                    role="menuitem"
                    className={`d1c-quickmenu-item ${act.accent ? 'is-accent' : ''}`}
                    onClick={() => {
                      haptic.tap()
                      setQuickMenuPocket(null)
                      act.onSelect()
                    }}
                  >
                    <span>{act.label}</span>
                    <span className="d1c-quickmenu-arrow" aria-hidden="true">›</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )
      })()}

      {/* Pocket quick-detail bottom sheet */}
      {(() => {
        const meta = activePocket ? {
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
        }[activePocket] : null

        return (
          <DraggableSheet
            open={Boolean(meta)}
            onClose={() => setActivePocket(null)}
            ariaLabel={meta?.title || 'Detalle del bolsillo'}
            className="d1c-sheet-draggable"
          >
            {meta && (
              <div className="d1c-sheet-inner">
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
                <div className={`d1c-sheet-amount d1c-blur-val ${hideBalances ? 'is-blurred' : ''}`}>
                  {formatExact(meta.amount)}
                </div>
                <p className="d1c-sheet-desc">{meta.desc}</p>
                <div className="d1c-sheet-actions">
                  <button type="button" className="d1c-sheet-btn d1c-sheet-btn--ghost" onClick={() => setActivePocket(null)}>
                    Cerrar
                  </button>
                  <button
                    type="button"
                    className="d1c-sheet-btn d1c-sheet-btn--primary"
                    onClick={() => {
                      const target = meta.screen
                      setActivePocket(null)
                      navigate(target)
                    }}
                  >
                    {meta.cta}
                  </button>
                </div>
              </div>
            )}
          </DraggableSheet>
        )
      })()}
    </div>
  )
}
