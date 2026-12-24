import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useAppStore } from '../../../store/useAppStore'

const MotionDiv = motion.div
import {
  formatCalendarEventMeta,
  formatDateLabel,
  formatMonthYearLabel,
  getPaymentDateLabel,
  toSafeDate,
} from '../../../lib/dateUtils'
import { formatExact } from '../../../lib/formatUtils'
import { DIAN_DATES } from '../../../lib/notifications'
import '../../../styles/calendar-v2.css'

const WEEK_DAYS = ['D', 'L', 'M', 'M', 'J', 'V', 'S']
const DEFAULT_FILTERS = ['income', 'pila', 'renta', 'vencimiento']

const getEventMeta = (isDark) => ({
  income: {
    label: 'Pago',
    color: 'var(--fin-income)',
    bg: isDark ? 'rgba(74, 222, 128, 0.14)' : 'rgba(22, 163, 74, 0.12)',
  },
  pila: {
    label: 'PILA',
    color: 'var(--fin-reserve)',
    bg: isDark ? 'rgba(251, 191, 36, 0.14)' : 'rgba(217, 119, 6, 0.12)',
  },
  renta: {
    label: 'Renta',
    color: 'var(--txt-2)',
    bg: isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(51, 65, 85, 0.10)',
  },
  vencimiento: {
    label: 'Vencimiento',
    color: 'var(--fin-deduct)',
    bg: isDark ? 'rgba(248, 113, 113, 0.14)' : 'rgba(239, 68, 68, 0.10)',
  },
})

const startOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1)
const addMonths = (date, offset) => new Date(date.getFullYear(), date.getMonth() + offset, 1)
const isSameMonth = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()
const isSameDay = (a, b) => isSameMonth(a, b) && a.getDate() === b.getDate()

const getDayKey = (date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const haptic = (ms = 8) => {
  if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(ms)
}

const getPilaDueDate = (year, month, documentStr) => {
  const digitsOnly = String(documentStr || '').replace(/\D/g, '')
  if (digitsOnly.length < 2) {
    return { date: new Date(year, month, 12), businessDayIndex: null, lastTwo: null }
  }
  const lastTwo = Number(digitsOnly.slice(-2))
  // Decreto 1990 de 2016: 00-07 -> día hábil 2, ..., 92-99 -> día hábil 15
  const businessDayIndex = Math.min(15, Math.floor(lastTwo / 7) + 2)
  let count = 0
  let day = 1
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  while (day <= daysInMonth) {
    const candidate = new Date(year, month, day)
    const dow = candidate.getDay()
    if (dow !== 0 && dow !== 6) {
      count += 1
      if (count === businessDayIndex) {
        return { date: candidate, businessDayIndex, lastTwo: digitsOnly.slice(-2) }
      }
    }
    day += 1
  }
  return { date: new Date(year, month, 12), businessDayIndex: null, lastTwo: null }
}

const buildFiscalEvents = (visibleMonth, profile, alerts) => {
  const year = visibleMonth.getFullYear()
  const month = visibleMonth.getMonth()
  const items = []

  if (profile?.pila !== 'no') {
    const { date: pilaDate, businessDayIndex, lastTwo } = getPilaDueDate(year, month, profile?.document)
    const decretoDesc = lastTwo
      ? `Día hábil ${businessDayIndex} (Decreto 1990 · doc. terminado en ${lastTwo}).`
      : alerts?.pila
        ? 'Alerta activa para este aporte mensual.'
        : 'Salud y pensión del mes.'
    items.push({
      id: `pila-${year}-${month}`,
      dateKey: getDayKey(pilaDate),
      date: pilaDate,
      type: 'pila',
      title: 'Revisar y pagar PILA',
      description: decretoDesc,
      source: 'system',
      amount: null,
      target: 'D3',
      cta: 'Pagar PILA',
    })
  }

  if (month === 7) {
    const rentaDate = new Date(year, 7, 12)
    items.push({
      id: `renta-${year}`,
      dateKey: getDayKey(rentaDate),
      date: rentaDate,
      type: 'renta',
      title: 'Separar reserva para renta',
      description: 'Revisa tu fondo para la declaración.',
      source: 'system',
      amount: null,
      target: 'D4',
      cta: 'Ver reserva',
    })
  }

  if (alerts?.vencimientos) {
    DIAN_DATES.forEach(({ date, title }) => {
      const dianDate = toSafeDate(date)
      if (!dianDate || dianDate.getFullYear() !== year || dianDate.getMonth() !== month) return
      items.push({
        id: `dian-${date}`,
        dateKey: getDayKey(dianDate),
        date: dianDate,
        type: 'vencimiento',
        title,
        description: 'Fecha oficial de la DIAN.',
        source: 'system',
        amount: null,
        target: 'D4',
        cta: 'Ver renta',
      })
    })
  }

  return items
}

const buildMonthCells = (visibleMonth) => {
  const firstDay = startOfMonth(visibleMonth)
  const firstWeekday = firstDay.getDay()
  const daysInMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0).getDate()
  const totalCells = Math.ceil((firstWeekday + daysInMonth) / 7) * 7

  return Array.from({ length: totalCells }, (_, index) => {
    const dayNumber = index - firstWeekday + 1
    const date = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), dayNumber)
    return {
      key: getDayKey(date),
      date,
      dayNumber: date.getDate(),
      inCurrentMonth: date.getMonth() === visibleMonth.getMonth(),
    }
  })
}

const EventIcon = ({ type }) => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    {type === 'income' && <><polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" /></>}
    {type === 'pila' && <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></>}
    {type === 'renta' && <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11" />}
    {type === 'vencimiento' && <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="12" y1="12" x2="12" y2="16" /><line x1="12" y1="18" x2="12.01" y2="18" /></>}
  </svg>
)

export default function A8Calendario() {
  const { payments, profile, alerts, navigate, setSelectedPayment, theme } = useAppStore()
  const isDark = theme === 'dark'
  const eventMeta = useMemo(() => getEventMeta(isDark), [isDark])
  const today = useMemo(() => new Date(), [])
  const [visibleMonth, setVisibleMonth] = useState(() => startOfMonth(today))
  const [selectedDateKey, setSelectedDateKey] = useState(() => getDayKey(today))
  const [activeFilters, setActiveFilters] = useState(DEFAULT_FILTERS)

  const handleChangeMonth = (offset) => {
    haptic(6)
    const nextMonth = addMonths(visibleMonth, offset)
    setVisibleMonth(nextMonth)
    setSelectedDateKey((currentKey) => {
      const currentSelected = toSafeDate(currentKey)
      if (currentSelected && isSameMonth(currentSelected, nextMonth)) return currentKey
      return getDayKey(nextMonth)
    })
  }

  const paymentEvents = useMemo(() => (
    payments
      .filter((payment) => payment.date)
      .map((payment) => {
        const date = toSafeDate(payment.date)
        if (!date) return null
        const isPila = payment.type === 'pila'
        return {
          id: `payment-${payment.id}`,
          paymentId: payment.id,
          dateKey: getDayKey(date),
          date,
          type: payment.type === 'renta' ? 'renta' : isPila ? 'pila' : 'income',
          title: isPila ? payment.client || 'Pago de PILA' : payment.client || 'Pago registrado',
          description: isPila ? 'Pago de seguridad social' : getPaymentDateLabel(payment),
          source: 'payment',
          amount: isPila ? payment.pila || 0 : payment.gross || 0,
          target: 'I3',
          cta: 'Ver detalle',
        }
      })
      .filter(Boolean)
  ), [payments])

  const fiscalEvents = useMemo(() => buildFiscalEvents(visibleMonth, profile, alerts), [visibleMonth, profile, alerts])

  const monthEvents = useMemo(() => (
    [...paymentEvents, ...fiscalEvents]
      .filter((e) => e.date.getFullYear() === visibleMonth.getFullYear() && e.date.getMonth() === visibleMonth.getMonth())
      .sort((a, b) => a.date - b.date)
  ), [paymentEvents, fiscalEvents, visibleMonth])

  const filteredMonthEvents = useMemo(
    () => monthEvents.filter((e) => activeFilters.includes(e.type)),
    [monthEvents, activeFilters]
  )

  const eventsByDay = useMemo(() => (
    filteredMonthEvents.reduce((acc, event) => {
      if (!acc[event.dateKey]) acc[event.dateKey] = []
      acc[event.dateKey].push(event)
      return acc
    }, {})
  ), [filteredMonthEvents])

  const monthCells = useMemo(() => buildMonthCells(visibleMonth), [visibleMonth])
  const selectedDayEvents = eventsByDay[selectedDateKey] || []

  const toggleFilter = (key) => {
    haptic(6)
    setActiveFilters((current) => {
      if (current.includes(key)) {
        if (current.length === 1) return current
        return current.filter((item) => item !== key)
      }
      return [...current, key]
    })
  }

  const handleOpenEvent = (event) => {
    haptic(8)
    if (event.paymentId) {
      setSelectedPayment(event.paymentId)
      navigate('I3')
      return
    }
    if (event.target) navigate(event.target)
  }

  const monthKey = `${visibleMonth.getFullYear()}-${visibleMonth.getMonth()}`

  const todayKey = getDayKey(today)
  const todayYear = today.getFullYear()
  const todayMonth = today.getMonth()
  const todayDate = today.getDate()

  const nextDianCountdown = (() => {
    const todayStart = new Date(todayYear, todayMonth, todayDate)
    const sorted = [...DIAN_DATES].sort((a, b) => a.date.localeCompare(b.date))
    const next = sorted.find((d) => d.date >= todayKey)
    if (!next) {
      return {
        title: 'Sin vencimientos próximos',
        badge: 'Al día',
        formattedDate: `Calendario ${todayYear} completado`,
      }
    }
    const targetDate = toSafeDate(next.date)
    if (!targetDate) return null
    const diffDays = Math.max(0, Math.round((targetDate - todayStart) / 86400000))
    const badge = diffDays === 0 ? 'Hoy' : diffDays === 1 ? 'Mañana' : `En ${diffDays} días`
    return {
      ...next,
      diffDays,
      badge,
      formattedDate: formatDateLabel(next.date),
    }
  })()

  return (
    <div className="cal2-page">
      {/* Hero Countdown Card: Próximo vencimiento DIAN */}
      {nextDianCountdown && (
        <section className="a8-hero-card" aria-label="Próximo vencimiento DIAN">
          <div className="a8-hero-top">
            <span className="a8-hero-eyebrow">Próximo vencimiento DIAN</span>
            <span className="a8-hero-pill">{nextDianCountdown.badge}</span>
          </div>
          <div className="a8-hero-title">{nextDianCountdown.title}</div>
          <div className="a8-hero-bottom">
            <span className="a8-hero-date">{nextDianCountdown.formattedDate}</span>
            <button
              type="button"
              className="a8-hero-cta"
              onClick={() => {
                haptic(8)
                navigate('D4')
              }}
            >
              Ver reserva →
            </button>
          </div>
        </section>
      )}

      {/* Main Clean Calendar Card */}
      <div className="cal2-card" style={{ borderRadius: 22 }}>
        <div className="cal2-head">
          <div className="cal2-month">{formatMonthYearLabel(visibleMonth)}</div>
          <div className="cal2-head-actions">
            <button
              type="button"
              className="cal2-today-pill"
              onClick={() => {
                haptic(6)
                setVisibleMonth(startOfMonth(today))
                setSelectedDateKey(getDayKey(today))
              }}
            >
              Hoy
            </button>
            <button
              type="button"
              className="cal2-nav-btn"
              onClick={() => handleChangeMonth(-1)}
              aria-label="Mes anterior"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <button
              type="button"
              className="cal2-nav-btn"
              onClick={() => handleChangeMonth(1)}
              aria-label="Mes siguiente"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </div>
        </div>

        <div className="cal2-weekdays">
          {WEEK_DAYS.map((day, idx) => (
            <span key={idx} className="cal2-weekday">{day}</span>
          ))}
        </div>

        <div className="cal2-grid" key={monthKey}>
          {monthCells.map((cell) => {
            const isToday = isSameDay(cell.date, today)
            const isSelected = cell.key === selectedDateKey
            const dayEvents = eventsByDay[cell.key] || []

            return (
              <button
                key={cell.key}
                type="button"
                className={[
                  'cal2-day-cell',
                  !cell.inCurrentMonth ? 'is-muted' : '',
                  isToday ? 'is-today' : '',
                  isSelected ? 'is-selected' : '',
                ].filter(Boolean).join(' ')}
                onClick={() => {
                  haptic(6)
                  setSelectedDateKey(cell.key)
                }}
                aria-label={`${cell.dayNumber} ${formatMonthYearLabel(cell.date)}`}
              >
                <span
                  className="cal2-day-num"
                  style={isToday && isSelected ? { boxShadow: '0 0 0 2px var(--volt)' } : undefined}
                >
                  {cell.dayNumber}
                </span>
                <span className="cal2-dots" aria-hidden="true">
                  {dayEvents.slice(0, 3).map((ev) => (
                    <span
                      key={ev.id}
                      className="cal2-dot"
                      style={{ background: eventMeta[ev.type]?.color || 'var(--txt-f)' }}
                    />
                  ))}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Single-Row Clean Filter Pills */}
      <div className="cal2-filters" role="group" aria-label="Filtrar eventos">
        {Object.entries(eventMeta).map(([key, meta]) => {
          const active = activeFilters.includes(key)
          return (
            <button
              key={key}
              type="button"
              className={`cal2-chip ${active ? 'is-active' : ''}`}
              onClick={() => toggleFilter(key)}
              aria-pressed={active}
            >
              <span className="cal2-chip-dot" style={{ background: meta.color }} />
              {meta.label}
            </button>
          )
        })}
      </div>

      {/* Selected Day Inline Agenda */}
      <section className="cal2-section">
        <div className="cal2-section-head">
          <span className="cal2-section-title">
            {formatDateLabel(selectedDateKey)}
          </span>
          <span className="cal2-section-meta">
            {selectedDayEvents.length === 0 ? 'Libre' : `${selectedDayEvents.length} ${selectedDayEvents.length === 1 ? 'evento' : 'eventos'}`}
          </span>
        </div>

        <div
          className="cal2-agenda-card"
          style={{ overflow: 'hidden' }}
        >
          <AnimatePresence mode="wait" initial={false}>
            <MotionDiv
              key={selectedDateKey}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            >
              {selectedDayEvents.length === 0 ? (
                <div className="cal2-empty" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 12 }}>
                  <div>
                    <div className="cal2-empty-title">Día despejado</div>
                    <div className="cal2-empty-sub">Sin pagos ni recordatorios para esta fecha.</div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="cal2-empty-btn"
                      onClick={() => { haptic(8); navigate('I2') }}
                    >
                      + Registrar pago
                    </button>
                    <button
                      type="button"
                      className="cal2-chip"
                      style={{ height: 35, padding: '0 14px', background: 'var(--surf-2)', color: 'var(--txt)', boxShadow: 'none' }}
                      onClick={() => { haptic(8); navigate('D3') }}
                    >
                      Pagar PILA
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  {selectedDayEvents.map((ev) => {
                    const meta = eventMeta[ev.type] || eventMeta.income
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        className="cal2-event-row"
                        onClick={() => handleOpenEvent(ev)}
                      >
                        <span className="cal2-event-icon" style={{ background: meta.bg, color: meta.color }}>
                          <EventIcon type={ev.type} />
                        </span>
                        <span className="cal2-event-body">
                          <div className="cal2-event-title">{ev.title}</div>
                          <div className="cal2-event-sub">{ev.description}</div>
                        </span>
                        <span className="cal2-event-right">
                          {ev.amount != null && (
                            <span
                              className={`cal2-event-amt ${ev.type === 'income' ? 'is-income' : ''}`}
                              style={ev.type === 'income' ? { color: meta.color } : undefined}
                            >
                              {ev.type === 'income' ? '+' : '−'}{formatExact(ev.amount)}
                            </span>
                          )}
                          <span className="cal2-event-cta">{ev.cta} ›</span>
                        </span>
                      </button>
                    )
                  })}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '12px 14px',
                      borderTop: '1px solid var(--border)',
                    }}
                  >
                    <button
                      type="button"
                      className="cal2-empty-btn"
                      onClick={() => { haptic(8); navigate('I2') }}
                    >
                      + Registrar pago
                    </button>
                    <button
                      type="button"
                      className="cal2-chip"
                      style={{ height: 35, padding: '0 14px', background: 'var(--surf-2)', color: 'var(--txt)', boxShadow: 'none' }}
                      onClick={() => { haptic(8); navigate('D3') }}
                    >
                      Pagar PILA
                    </button>
                  </div>
                </>
              )}
            </MotionDiv>
          </AnimatePresence>
        </div>
      </section>

      {/* Month Highlights */}
      <AnimatePresence initial={false}>
        {filteredMonthEvents.length > 0 && (
          <MotionDiv
            key={`month-highlights-${monthKey}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="cal2-section"
          >
            <div className="cal2-section-head">
              <span className="cal2-section-title">Este mes</span>
              <span className="cal2-section-meta">
                {filteredMonthEvents.length} {filteredMonthEvents.length === 1 ? 'movimiento' : 'movimientos'}
              </span>
            </div>
            <div className="cal2-agenda-card">
              {filteredMonthEvents.slice(0, 5).map((ev) => {
                const meta = eventMeta[ev.type] || eventMeta.income
                return (
                  <button
                    key={ev.id}
                    type="button"
                    className="cal2-event-row"
                    onClick={() => {
                      haptic(8)
                      setSelectedDateKey(ev.dateKey)
                      handleOpenEvent(ev)
                    }}
                  >
                    <span className="cal2-event-icon" style={{ background: meta.bg, color: meta.color }}>
                      <EventIcon type={ev.type} />
                    </span>
                    <span className="cal2-event-body">
                      <div className="cal2-event-title">{ev.title}</div>
                      <div className="cal2-event-sub">{formatCalendarEventMeta(ev.date)}</div>
                    </span>
                    <span className="cal2-event-right">
                      {ev.amount != null && (
                        <span
                          className={`cal2-event-amt ${ev.type === 'income' ? 'is-income' : ''}`}
                          style={ev.type === 'income' ? { color: meta.color } : undefined}
                        >
                          {ev.type === 'income' ? '+' : '−'}{formatExact(ev.amount)}
                        </span>
                      )}
                    </span>
                  </button>
                )
              })}
            </div>
          </MotionDiv>
        )}
      </AnimatePresence>
    </div>
  )
}
