import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useAppStore } from '../../../store/useAppStore'
import haptic from '../../../lib/haptics'

const MotionSpan = motion.span
const MotionDiv = motion.div
import { getPaymentDateLabel, toSafeDate } from '../../../lib/dateUtils'
import { formatCompact, formatExact } from '../../../lib/formatUtils'
import DistributionBar from '../../ui/DistributionBar'
import StatusCard from '../../ui/StatusCard'
import { IconSliders } from '../../ui/Icons'
import I1FilterSheet from './I1FilterSheet'

const MONTH_LABELS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
const SWIPE_ACTION_WIDTH = 88
const SWIPE_THRESHOLD = 48

function SwipeRow({ payment, isOpen, onOpen, onClose, onDetail, showDate, showSwipeHint, isLast }) {
  const draggingRef = useRef(false)
  const crossedThresholdRef = useRef(false)

  const isIncome = payment.type !== 'pila'
  const amountMain = isIncome ? payment.gross || 0 : payment.pila || 0
  const isPositiveIncome = isIncome && (payment.disponible || 0) >= 0
  const amountTone = isPositiveIncome ? 'var(--fin-income)' : 'var(--txt)'
  const metaLabel = isIncome ? `Disponible ${formatCompact(payment.disponible || 0)}` : 'Usa tu saldo disponible'
  const isPila = payment.type === 'pila'
  const isFx = isIncome && payment.currency && payment.currency !== 'COP'
  const dirStyle = isPila
    ? { background: 'rgba(217, 119, 6, 0.12)', color: 'var(--fin-reserve)' }
    : isFx
      ? { background: 'rgba(14, 165, 233, 0.12)', color: '#0284C7' }
      : { background: 'rgba(22, 163, 74, 0.12)', color: 'var(--fin-income)' }
  const rowTypeClass = payment.type === 'pila'
    ? 'income-row--pila'
    : payment.type === 'renta'
      ? 'income-row--renta'
      : 'income-row--income'

  const sub = showDate
    ? `${payment.method}${payment.currency !== 'COP' && payment.currency ? ` · ${payment.currency}` : ''} · ${getPaymentDateLabel(payment)}`
    : `${payment.method}${payment.currency !== 'COP' && payment.originalAmount ? ` · ${payment.currency} ${payment.originalAmount.toLocaleString('es-CO')}` : ''}`

  const handleDragStart = () => {
    draggingRef.current = true
    crossedThresholdRef.current = isOpen
  }

  const handleDrag = (_e, info) => {
    const currentX = (isOpen ? -SWIPE_ACTION_WIDTH : 0) + info.offset.x
    if (currentX <= -SWIPE_THRESHOLD && !crossedThresholdRef.current) {
      crossedThresholdRef.current = true
      haptic.selection()
    } else if (currentX > -SWIPE_THRESHOLD && crossedThresholdRef.current) {
      crossedThresholdRef.current = false
    }
  }

  const handleDragEnd = (_e, info) => {
    const currentX = (isOpen ? -SWIPE_ACTION_WIDTH : 0) + info.offset.x
    if (currentX < -SWIPE_THRESHOLD || info.velocity.x < -300) {
      onOpen()
    } else {
      onClose()
    }
    setTimeout(() => {
      draggingRef.current = false
    }, 60)
  }

  const handleRowClick = () => {
    if (draggingRef.current) return
    if (isOpen) onClose()
    else onDetail()
  }

  return (
    <div className="income-swipe-wrap" style={{ background: 'transparent' }}>
      <div className="income-swipe-actions" aria-hidden={!isOpen} style={{ width: SWIPE_ACTION_WIDTH }}>
        <button
          type="button"
          tabIndex={isOpen ? 0 : -1}
          className="income-swipe-btn income-swipe-detail"
          onClick={onDetail}
          aria-label="Ver detalle del pago"
          style={{ width: '100%' }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="7.5" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          Ver detalle
        </button>
      </div>

      <MotionDiv
        className={`tx-row compact-row movement-row income-row ${rowTypeClass}${showSwipeHint ? ' tx-row--swipe-hint' : ''}`}
        drag="x"
        dragConstraints={{ left: -SWIPE_ACTION_WIDTH, right: 0 }}
        dragElastic={0.18}
        onDragStart={handleDragStart}
        onDrag={handleDrag}
        onDragEnd={handleDragEnd}
        animate={{ x: isOpen ? -SWIPE_ACTION_WIDTH : 0 }}
        transition={{ type: 'spring', stiffness: 420, damping: 36 }}
        onClick={handleRowClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onDetail()
          }
        }}
        style={{
          position: 'relative',
          borderBottom: 'none',
          userSelect: 'none',
          touchAction: 'pan-y',
        }}
      >
        <div
          style={{
            width: 38,
            height: 38,
            borderRadius: 13,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            ...dirStyle,
          }}
          aria-hidden="true"
        >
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
        </div>

        <div className="tx-info compact-row-info movement-row-info">
          <div
            className="tx-name compact-row-name movement-row-name income-row-name"
            style={{ fontSize: 'var(--type-body-strong, 14.5px)', fontWeight: 600 }}
          >
            {payment.client}
          </div>
          <div className="tx-sub compact-row-sub movement-row-sub income-row-sub">{sub}</div>
        </div>

        <div className="compact-row-amount movement-row-amount income-row-amount">
          <div
            className="compact-row-amount-main movement-row-amount-main income-row-amount-main"
            style={{
              color: amountTone,
              fontSize: 'var(--type-body-strong, 14.5px)',
              fontWeight: 600,
            }}
          >
            {isIncome ? '+' : '−'}{formatExact(amountMain)}
          </div>
          <div className="compact-row-amount-meta movement-row-amount-meta income-row-amount-meta">{metaLabel}</div>
        </div>

        {!isLast && (
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 66,
              right: 16,
              bottom: 0,
              height: 1,
              background: 'var(--c-divider, rgba(11, 15, 20, 0.06))',
              pointerEvents: 'none',
            }}
          />
        )}
      </MotionDiv>
    </div>
  )
}

function I1VacioFiltro({ period, typeFilter, onReset, onRegister }) {
  const labels = { mes: 'este mes', anio: 'este año', todo: 'todo el histórico' }
  const typeLabel = typeFilter === 'pila' ? ' de PILA' : typeFilter === 'ingresos' ? ' de ingresos' : ''
  return (
    <StatusCard
      variant="empty"
      title={`Sin pagos${typeLabel} en ${labels[period] || ''}`}
      description="No hay movimientos visibles con los filtros actuales. Puedes registrar uno nuevo o limpiar los filtros."
      icon={(
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8" />
          <path d="M21 21l-4.35-4.35" />
        </svg>
      )}
      actions={(
        <>
          <button type="button" className="btn btn-primary btn-full" onClick={onRegister}>
            Registrar pago
          </button>
          <button type="button" className="btn btn-secondary btn-full" onClick={onReset}>
            Limpiar filtros y ver todo
          </button>
        </>
      )}
    />
  )
}

function I1Vacio() {
  const { navigate } = useAppStore()
  return (
    <div className="q-body-inner income-page">
      <StatusCard
        variant="empty"
        title="Tu primer pago está cerca"
        description="Cuando registres un pago, Quadra calcula automáticamente tu disponible, retención y PILA."
        icon={(
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="5" width="20" height="14" rx="2" />
            <line x1="2" y1="10" x2="22" y2="10" />
          </svg>
        )}
        actions={(
          <>
            <button type="button" className="btn btn-primary btn-full" onClick={() => navigate('I2')}>
              + Registrar primer pago
            </button>
            <button type="button" className="btn btn-ghost btn-full" onClick={() => navigate('D2')}>
              ¿Cómo funciona?
            </button>
          </>
        )}
      />
    </div>
  )
}

export default function I1Pagos() {
  const {
    payments, navigate, switchTab, setSelectedPayment,
    bannerI1Dismissed, setBannerI1Dismissed, i1SearchOpen, setI1SearchOpen,
  } = useAppStore()

  const [period, setPeriod] = useState('mes')
  const [groupBy, setGroupBy] = useState('fecha')
  const [typeFilter, setTypeFilter] = useState('todos')
  const [search, setSearch] = useState('')
  const showSearch = i1SearchOpen
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [openRowId, setOpenRowId] = useState(null)
  const [footerExpanded, setFooterExpanded] = useState(false)
  const [swipeHintShown, setSwipeHintShown] = useState(() => !!localStorage.getItem('q_swipeHint'))
  const pageRef = useRef(null)

  const now = new Date()
  const currentMonth = now.getMonth()
  const currentYear = now.getFullYear()

  useEffect(() => {
    if (!openRowId) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setOpenRowId(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [openRowId])

  const scrollToTop = () => {
    const el = pageRef.current
    if (!el) return
    let target = el
    while (target) {
      if (target.scrollHeight > target.clientHeight && target.scrollTop > 0) {
        target.scrollTo({ top: 0, behavior: 'smooth' })
        return
      }
      target = target.parentElement
    }
  }

  if (payments.length === 0) return <I1Vacio />

  const filtered = payments.filter((payment) => {
    if (!payment.date) return period === 'todo'
    const date = toSafeDate(payment.date)
    if (!date) return period === 'todo'
    if (period === 'mes') return date.getFullYear() === currentYear && date.getMonth() === currentMonth
    if (period === 'anio') return date.getFullYear() === currentYear
    return true
  })

  const byType = typeFilter === 'ingresos'
    ? filtered.filter((p) => p.type !== 'pila' && p.type !== 'renta')
    : typeFilter === 'pila'
      ? filtered.filter((p) => p.type === 'pila')
      : filtered

  const searchLower = search.toLowerCase()
  const bySearch = search
    ? byType.filter((p) =>
        (p.client || '').toLowerCase().includes(searchLower) ||
        (p.method || '').toLowerCase().includes(searchLower) ||
        (getPaymentDateLabel(p) || '').toLowerCase().includes(searchLower)
      )
    : byType

  const incomePayments = bySearch.filter((p) => p.type !== 'pila' && p.type !== 'renta')
  const filteredDisponible = bySearch.reduce((sum, p) => sum + (p.disponible || 0), 0)
  const filteredBruto = incomePayments.reduce((sum, p) => sum + (p.gross || 0), 0)

  const totalRetencion = incomePayments.reduce((s, p) => s + (p.retencion || 0), 0)
  const totalPila = incomePayments.reduce((s, p) => s + (p.pila || 0), 0)
  const totalReserva = incomePayments.reduce((s, p) => s + (p.reserva || 0), 0)
  const totalDisp = incomePayments.reduce((s, p) => s + (p.disponible || 0), 0)
  const distTotal = Math.max(0, totalDisp) + totalRetencion + totalPila + totalReserva
  const denom = distTotal > 0 ? distTotal : filteredBruto
  const pctDisp = denom > 0 ? (Math.max(0, totalDisp) / denom) * 100 : 0
  const pctRet = denom > 0 ? (totalRetencion / denom) * 100 : 0
  const pctPila = denom > 0 ? (totalPila / denom) * 100 : 0
  const pctRes = denom > 0 ? (totalReserva / denom) * 100 : 0

  const breakdownSlides = [
    { key: 'disp', label: 'Disp.', pct: pctDisp, value: `${Math.round(pctDisp)}%`, color: 'var(--volt)' },
    ...(totalRetencion > 0
      ? [{ key: 'ret', label: 'Ret.', pct: pctRet, value: `${Math.round(pctRet)}%`, color: '#F87171' }]
      : []),
    ...(totalPila > 0
      ? [{ key: 'pila', label: 'PILA', pct: pctPila, value: `${Math.round(pctPila)}%`, color: '#FBBF24' }]
      : []),
    ...(totalReserva > 0
      ? [{ key: 'res', label: 'Renta', pct: pctRes, value: `${Math.round(pctRes)}%`, color: 'rgba(255,255,255,0.55)' }]
      : []),
  ]

  const periodEyebrow =
    period === 'mes' ? 'Período actual' :
    period === 'anio' ? 'Año en curso' :
    'Histórico completo'

  const periodLabel =
    period === 'mes' ? `${MONTH_LABELS[currentMonth]} ${currentYear}` :
    period === 'anio' ? String(currentYear) :
    'Todo el histórico'

  const footerLabel =
    period === 'mes' ? 'Disponible real este mes' :
    period === 'anio' ? `Disponible real ${currentYear}` :
    'Disponible real total'

  const effectiveGroupBy = search ? 'fecha' : groupBy
  const rawGrouped = bySearch.reduce((acc, payment) => {
    const key = effectiveGroupBy === 'cliente'
      ? (payment.type === 'pila' ? 'Pagos PILA' : (payment.client || 'Sin cliente'))
      : getPaymentDateLabel(payment)
    if (!acc[key]) acc[key] = []
    acc[key].push(payment)
    return acc
  }, {})

  const groupEntries = effectiveGroupBy === 'cliente'
    ? Object.entries(rawGrouped).sort(([a], [b]) => a.localeCompare(b, 'es'))
    : Object.entries(rawGrouped)

  const changePeriod = (v) => {
    setPeriod(v)
    setOpenRowId(null)
    setSearch('')
    scrollToTop()
  }

  const changeTypeFilter = (v) => {
    haptic.selection()
    setTypeFilter(v)
    setOpenRowId(null)
    scrollToTop()
  }

  const activeFilterCount =
    (period !== 'mes' ? 1 : 0) +
    (groupBy !== 'fecha' ? 1 : 0)
  const hasActiveFilters = activeFilterCount > 0
  const periodChipLabel = period === 'anio' ? 'Este año' : period === 'todo' ? 'Todo' : null

  return (
    <div className="q-body-inner income-page" ref={pageRef} style={{ position: 'relative' }}>

      {/* Banner orientación — dismissible */}
      {!bannerI1Dismissed && (
        <div
          className="card"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            padding: '12px 14px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                background: 'var(--surf-2)',
                color: 'var(--txt)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
            </div>
            <span style={{ fontSize: 13, color: 'var(--txt-2)', lineHeight: 1.35 }}>
              Tu disponible real está en <strong style={{ color: 'var(--txt)' }}>Mi Dinero</strong>
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => switchTab(0)}
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--txt)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '4px 6px',
                whiteSpace: 'nowrap',
              }}
            >
              Ver →
            </button>
            <button
              type="button"
              onClick={() => setBannerI1Dismissed(true)}
              aria-label="Cerrar aviso"
              style={{
                width: 26,
                height: 26,
                borderRadius: 9999,
                background: 'var(--surf-1)',
                color: 'var(--txt-m)',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Toolbar: Single unified row (Quick Pills + Filter + Search) */}
      <div className="income-list-header">
        <div className="i1-toolbar-row">
          <div className="i1-quick-seg" role="tablist" aria-label="Tipo de movimiento">
            {[
              { id: 'todos', label: 'Todos' },
              { id: 'ingresos', label: 'Ingresos' },
              { id: 'pila', label: 'PILA' },
            ].map((opt) => {
              const active = typeFilter === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`i1-quick-pill${active ? ' is-active' : ''}`}
                  onClick={() => changeTypeFilter(opt.id)}
                >
                  {active && (
                    <MotionSpan
                      layoutId="i1-type-pill"
                      className="i1-quick-pill-bg"
                      transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                      aria-hidden="true"
                    />
                  )}
                  {opt.label}
                </button>
              )
            })}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <button
              type="button"
              className={`filter-icon-btn${activeFilterCount > 0 ? ' is-active' : ''}`}
              onClick={() => setFiltersOpen(true)}
              aria-label={activeFilterCount > 0 ? `Filtros (${activeFilterCount} activos)` : 'Filtros'}
              style={{ position: 'relative' }}
            >
              <IconSliders size={14} />
              {activeFilterCount > 0 && (
                <span className="filter-pill-badge" style={{ position: 'absolute', top: -4, right: -4, minWidth: 16, height: 16, fontSize: 10 }}>
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {showSearch && (
          <div className="i1-search-wrap" style={{ marginTop: 10 }}>
            <svg className="i1-search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="7.5" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <input
              className="q-input"
              style={{ paddingLeft: 34 }}
              placeholder="Buscar cliente, método..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoFocus
            />
            <button
              type="button"
              className="i1-search-clear"
              onClick={() => {
                if (search) setSearch('')
                else setI1SearchOpen(false)
              }}
              aria-label="Limpiar o cerrar búsqueda"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        )}

        {hasActiveFilters && (
          <div className="filter-active-chips">
            {periodChipLabel && (
              <button
                type="button"
                className="filter-active-chip"
                onClick={() => changePeriod('mes')}
              >
                {periodChipLabel}
                <span className="chip-x" aria-hidden="true">×</span>
              </button>
            )}
            {groupBy === 'cliente' && (
              <button
                type="button"
                className="filter-active-chip"
                onClick={() => { setGroupBy('fecha'); setOpenRowId(null) }}
              >
                Por cliente
                <span className="chip-x" aria-hidden="true">×</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Obsidian Summary Hero Card */}
      <div className="card income-summary-card">
        <div className="income-summary-header">
          <div className="income-summary-eyebrow">{periodEyebrow}</div>
          {filteredBruto > 0 && (
            <span className="trend-badge trend-up">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 15l-6-6-6 6" />
              </svg>
              +{formatCompact(filteredBruto)}
            </span>
          )}
        </div>

        <div className="income-summary-kpi">
          <div className="income-summary-amount">{formatExact(filteredBruto)}</div>
          <div className="income-summary-sub">{periodLabel} · Ingreso bruto registrado</div>
        </div>

        <div className="income-summary-available-block">
          <div className="income-summary-available">{formatExact(filteredDisponible)}</div>
          <div className="income-summary-available-sub">
            Disponible real · {incomePayments.length} {incomePayments.length === 1 ? 'movimiento' : 'movimientos'}
          </div>
        </div>

        {incomePayments.length > 0 && filteredBruto > 0 && (
          <div className="income-breakdown-section" style={{ width: '100%' }}>
            <div className="income-breakdown-title" style={{ marginBottom: 8 }}>Distribución del ingreso</div>
            <DistributionBar tone="dark" segments={breakdownSlides} />
            <button type="button" className="income-breakdown-link" onClick={() => navigate('I4')}>
              Ver desglose completo →
            </button>
          </div>
        )}
      </div>

      {/* Historial PILA link card */}
      <button
        type="button"
        className="card"
        style={{ cursor: 'pointer', width: '100%', textAlign: 'left', padding: '14px 16px' }}
        onClick={() => navigate('I5')}
      >
        <div className="settings-link-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 13,
                background: 'rgba(217, 119, 6, 0.12)',
                color: 'var(--fin-reserve)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </div>
            <div className="settings-link-copy">
              <div className="tx-name">Historial PILA</div>
              <div className="tx-sub">Ver cotizaciones y pagos de seguridad social</div>
            </div>
          </div>
          <span className="d1c-bento-arrow" aria-hidden="true">↗</span>
        </div>
      </button>

      {/* Empty search/filter or Grouped Movements List */}
      <AnimatePresence mode="wait">
        {bySearch.length === 0 ? (
          search ? (
            <MotionDiv
              key="empty-search"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              <StatusCard
                variant="empty"
                title="Sin resultados"
                description={`No hay pagos que coincidan con "${search}".`}
                icon={(
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8" />
                    <path d="M21 21l-4.35-4.35" />
                  </svg>
                )}
                actions={(
                  <button type="button" className="btn btn-secondary btn-full" onClick={() => setSearch('')}>
                    Limpiar búsqueda
                  </button>
                )}
              />
            </MotionDiv>
          ) : (
            <MotionDiv
              key={`empty-filter-${period}-${typeFilter}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              <I1VacioFiltro
                period={period}
                typeFilter={typeFilter}
                onRegister={() => navigate('I2')}
                onReset={() => { setPeriod('todo'); setTypeFilter('todos'); setSearch('') }}
              />
            </MotionDiv>
          )
        ) : (
          <MotionDiv
            key="list"
            layout
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="tx-list income-list"
          >
            {groupEntries.map(([label, rows], gIdx) => (
              <MotionDiv
                key={label}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: Math.min(gIdx * 0.04, 0.2), ease: [0.22, 1, 0.36, 1] }}
              >
                <div
                  style={{
                    padding: gIdx === 0 ? '16px 16px 6px' : '14px 16px 6px',
                    fontSize: 12,
                    fontWeight: 600,
                    color: 'var(--txt-m)',
                  }}
                >
                  {label}
                </div>
                {rows.map((payment, rIdx) => {
                  const isFirst = gIdx === 0 && rIdx === 0
                  const showHint = isFirst && !swipeHintShown
                  const isLastInGroup = rIdx === rows.length - 1
                  const isLastOverall = gIdx === groupEntries.length - 1 && isLastInGroup
                  return (
                    <SwipeRow
                      key={payment.id}
                      payment={payment}
                      isOpen={openRowId === payment.id}
                      isLast={isLastOverall}
                      onOpen={() => {
                        if (isFirst && !swipeHintShown) {
                          localStorage.setItem('q_swipeHint', '1')
                          setSwipeHintShown(true)
                        }
                        setOpenRowId(payment.id)
                      }}
                      onClose={() => setOpenRowId(null)}
                      onDetail={() => {
                        setOpenRowId(null)
                        setSelectedPayment(payment.id)
                        navigate('I3')
                      }}
                      showDate={effectiveGroupBy === 'cliente'}
                      showSwipeHint={showHint}
                    />
                  )
                })}
                {effectiveGroupBy === 'cliente' && (() => {
                  const groupIncome = rows.filter((p) => p.type !== 'pila')
                  const groupBruto = groupIncome.reduce((s, p) => s + (p.gross || 0), 0)
                  const groupDisp = groupIncome.reduce((s, p) => s + (p.disponible || 0), 0)
                  return groupBruto > 0 ? (
                    <div className="i1-client-subtotal">
                      <span>{groupIncome.length} pago{groupIncome.length !== 1 ? 's' : ''}</span>
                      <span>Bruto {formatCompact(groupBruto)} · Disponible {formatCompact(groupDisp)}</span>
                    </div>
                  ) : null
                })()}
              </MotionDiv>
            ))}

            <button
              type="button"
              className="tx-total-row"
              onClick={() => setFooterExpanded((e) => !e)}
              style={{
                width: 'calc(100% - 24px)',
                margin: '8px 12px 12px',
                textAlign: 'left',
                background: 'var(--surf-1)',
                border: 'none',
                borderRadius: 14,
              }}
            >
              <div className="tx-total-l" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {footerLabel}
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ transform: footerExpanded ? 'rotate(180deg)' : 'none', transition: '200ms', flexShrink: 0 }}
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </div>
              <div className="tx-total-v" style={{ color: 'var(--txt)', fontWeight: 700, fontSize: 'var(--type-body-strong, 14.5px)' }}>
                {formatExact(filteredDisponible)}
              </div>
            </button>

            {footerExpanded && (
              <div className="i1-footer-breakdown">
                <div className="i1-footer-row">
                  <span>Ingreso bruto</span>
                  <span style={{ color: 'var(--fin-income)', fontWeight: 600 }}>{formatExact(filteredBruto)}</span>
                </div>
                {totalRetencion > 0 && (
                  <div className="i1-footer-row">
                    <span>Retenciones</span>
                    <span style={{ color: 'var(--fin-deduct)', fontWeight: 600 }}>−{formatExact(totalRetencion)}</span>
                  </div>
                )}
                {totalPila > 0 && (
                  <div className="i1-footer-row">
                    <span>PILA reservada</span>
                    <span style={{ color: 'var(--fin-reserve)', fontWeight: 600 }}>−{formatExact(totalPila)}</span>
                  </div>
                )}
                {totalReserva > 0 && (
                  <div className="i1-footer-row">
                    <span>Reserva renta</span>
                    <span style={{ color: 'var(--txt)', fontWeight: 600 }}>−{formatExact(totalReserva)}</span>
                  </div>
                )}
              </div>
            )}
          </MotionDiv>
        )}
      </AnimatePresence>

      <I1FilterSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        period={period}
        setPeriod={changePeriod}
        groupBy={groupBy}
        setGroupBy={(val) => { setGroupBy(val); setOpenRowId(null) }}
        typeFilter={typeFilter}
        setTypeFilter={changeTypeFilter}
      />
    </div>
  )
}
