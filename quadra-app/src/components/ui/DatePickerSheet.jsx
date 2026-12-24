import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion, useDragControls } from 'motion/react'
import { formatDateLabel, parseDateValue, toDateInputValue } from '../../lib/dateUtils'
import haptic from '../../lib/haptics'

const MotionDiv = motion.div

const CLOSE_DURATION_MS = 200
const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const MONTHS_LONG = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]
const MONTHS_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

const buildCalendarGrid = (year, monthIndex) => {
  const firstOfMonth = new Date(year, monthIndex, 1)
  // Monday = 0 ... Sunday = 6
  const startOffset = (firstOfMonth.getDay() + 6) % 7
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const totalWeeks = Math.ceil((startOffset + daysInMonth) / 7)
  const totalCells = totalWeeks * 7
  const gridStart = new Date(year, monthIndex, 1 - startOffset)
  const cells = []
  for (let i = 0; i < totalCells; i++) {
    const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i)
    cells.push({
      date: d,
      value: toDateInputValue(d),
      day: d.getDate(),
      inMonth: d.getMonth() === monthIndex,
    })
  }
  return cells
}

const shiftDays = (baseDate, deltaDays) => {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + deltaDays)
  return toDateInputValue(d)
}

/**
 * Custom Quadra DS v2 calendar bottom sheet for selecting a date (`YYYY-MM-DD`)
 * or a month period (`YYYY-MM` when `mode="month"`).
 */
export default function DatePickerSheet({
  open,
  onClose,
  value,
  onChange,
  mode = 'date',
  title = 'Seleccionar fecha',
}) {
  const [prevOpen, setPrevOpen] = useState(open)
  const [mounted, setMounted] = useState(open)
  const [closing, setClosing] = useState(false)

  const initialDate = useMemo(() => {
    if (mode === 'month' && value) {
      const [y, m] = value.split('-').map(Number)
      if (y && m) return new Date(y, m - 1, 1)
    }
    return parseDateValue(value) || new Date()
  }, [mode, value])

  const [draftValue, setDraftValue] = useState(value || toDateInputValue(new Date()))
  const [viewYear, setViewYear] = useState(() => initialDate.getFullYear())
  const [viewMonth, setViewMonth] = useState(() => initialDate.getMonth())
  const [pickingMonth, setPickingMonth] = useState(mode === 'month')

  const sheetRef = useRef(null)
  const overlayRef = useRef(null)
  const closeTimerRef = useRef(null)
  const dragControls = useDragControls()

  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      setMounted(true)
      setClosing(false)
      setDraftValue(value || (mode === 'month' ? toDateInputValue(new Date()).slice(0, 7) : toDateInputValue(new Date())))
      setViewYear(initialDate.getFullYear())
      setViewMonth(initialDate.getMonth())
      setPickingMonth(mode === 'month')
    } else if (mounted && !closing) {
      setClosing(true)
    }
  }

  const clearInlineStyles = useCallback(() => {
    if (sheetRef.current) {
      sheetRef.current.style.transition = ''
      sheetRef.current.style.transform = ''
    }
    if (overlayRef.current) {
      overlayRef.current.style.transition = ''
      overlayRef.current.style.opacity = ''
    }
  }, [])

  const requestClose = useCallback(() => {
    if (closing) return
    setClosing(true)
    if (sheetRef.current) {
      sheetRef.current.style.transition = `transform ${CLOSE_DURATION_MS}ms cubic-bezier(0.4, 0, 1, 1)`
      sheetRef.current.style.transform = 'translateY(100%)'
    }
    if (overlayRef.current) {
      overlayRef.current.style.transition = `opacity ${CLOSE_DURATION_MS}ms ease`
      overlayRef.current.style.opacity = '0'
    }
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null
      setMounted(false)
      setClosing(false)
      clearInlineStyles()
      onClose()
    }, CLOSE_DURATION_MS)
  }, [clearInlineStyles, closing, onClose])

  useEffect(() => {
    if (open && !closing) {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
      const raf = requestAnimationFrame(() => clearInlineStyles())
      return () => cancelAnimationFrame(raf)
    }
    if (closing && !closeTimerRef.current) {
      if (sheetRef.current) {
        sheetRef.current.style.transition = `transform ${CLOSE_DURATION_MS}ms cubic-bezier(0.4, 0, 1, 1)`
        sheetRef.current.style.transform = 'translateY(100%)'
      }
      if (overlayRef.current) {
        overlayRef.current.style.transition = `opacity ${CLOSE_DURATION_MS}ms ease`
        overlayRef.current.style.opacity = '0'
      }
      closeTimerRef.current = setTimeout(() => {
        closeTimerRef.current = null
        setMounted(false)
        setClosing(false)
        clearInlineStyles()
      }, CLOSE_DURATION_MS)
    }
    return undefined
  }, [open, closing, clearInlineStyles])

  useEffect(() => () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
  }, [])

  useEffect(() => {
    if (!mounted) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        requestClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mounted, requestClose])

  const todayStr = toDateInputValue(new Date())
  const yesterdayStr = shiftDays(new Date(), -1)
  const weekAgoStr = shiftDays(new Date(), -7)
  const cells = useMemo(() => buildCalendarGrid(viewYear, viewMonth), [viewYear, viewMonth])

  if (!mounted) return null

  const portalTarget = document.querySelector('.q-phone') || document.body

  const handleDragEnd = (_event, info) => {
    if (info.offset.y > 90 || info.velocity.y > 420) {
      haptic.tap()
      requestClose()
    }
  }

  const stepMonth = (delta) => {
    haptic.selection()
    const next = new Date(viewYear, viewMonth + delta, 1)
    setViewYear(next.getFullYear())
    setViewMonth(next.getMonth())
  }

  const selectQuickDate = (dateStr) => {
    haptic.selection()
    const parsed = parseDateValue(dateStr)
    setDraftValue(dateStr)
    if (parsed) {
      setViewYear(parsed.getFullYear())
      setViewMonth(parsed.getMonth())
    }
    setPickingMonth(false)
  }

  const handleConfirm = () => {
    haptic.tap()
    onChange(draftValue)
    requestClose()
  }

  const subtitleLabel = mode === 'month'
    ? (() => {
        const [y, m] = (draftValue || '').split('-').map(Number)
        return y && m ? `${MONTHS_LONG[m - 1]} ${y}` : 'Selecciona un mes'
      })()
    : (draftValue === todayStr ? `Hoy · ${formatDateLabel(draftValue)}` : formatDateLabel(draftValue))

  return createPortal(
    <div
      ref={overlayRef}
      className={`filter-sheet-overlay${closing ? ' is-closing' : ''}`}
      onClick={(e) => { if (e.target === e.currentTarget) requestClose() }}
    >
      <MotionDiv
        ref={sheetRef}
        className={`filter-sheet q-cal-sheet${closing ? ' is-closing' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{ maxHeight: '82%', overflowY: 'auto', paddingTop: 8, touchAction: 'pan-y' }}
        drag="y"
        dragControls={dragControls}
        dragListener={false}
        dragConstraints={{ top: 0 }}
        dragElastic={{ top: 0.06, bottom: 0.55 }}
        dragSnapToOrigin
        onDragEnd={handleDragEnd}
      >
        <div
          className="filter-sheet-handle-wrap"
          onPointerDown={(e) => dragControls.start(e)}
          style={{ touchAction: 'none', cursor: 'grab' }}
        >
          <div className="filter-sheet-handle" style={{ marginBottom: 8 }} />
        </div>

        <div className="q-cal-head" style={{ marginBottom: 8 }}>
          <div>
            <div className="filter-sheet-title" style={{ marginBottom: 2 }}>{title}</div>
            <div className="q-cal-subtitle">{subtitleLabel}</div>
          </div>
        </div>

        {mode === 'date' && (
          <div className="q-cal-quick" style={{ marginBottom: 10 }}>
            {[
              { label: 'Hoy', val: todayStr },
              { label: 'Ayer', val: yesterdayStr },
              { label: 'Hace 7 días', val: weekAgoStr },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                className={`q-cal-chip${draftValue === chip.val ? ' is-active' : ''}`}
                onClick={() => selectQuickDate(chip.val)}
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}

        <div className="q-cal-nav" style={{ marginBottom: 6 }}>
          {pickingMonth ? (
            <>
              <button
                type="button"
                className="q-cal-nav-btn"
                style={{ width: 40, height: 40 }}
                onClick={() => setViewYear((y) => y - 1)}
                aria-label="Año anterior"
              >
                ‹
              </button>
              <button
                type="button"
                className="q-cal-month-toggle"
                onClick={() => { if (mode === 'date') setPickingMonth(false) }}
              >
                {viewYear}
                {mode === 'date' && <span className="q-cal-caret">▾</span>}
              </button>
              <button
                type="button"
                className="q-cal-nav-btn"
                style={{ width: 40, height: 40 }}
                onClick={() => setViewYear((y) => y + 1)}
                aria-label="Año siguiente"
              >
                ›
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="q-cal-nav-btn"
                style={{ width: 40, height: 40 }}
                onClick={() => stepMonth(-1)}
                aria-label="Mes anterior"
              >
                ‹
              </button>
              <button
                type="button"
                className="q-cal-month-toggle"
                onClick={() => setPickingMonth(true)}
              >
                {MONTHS_LONG[viewMonth]} {viewYear}
                <span className="q-cal-caret">▾</span>
              </button>
              <button
                type="button"
                className="q-cal-nav-btn"
                style={{ width: 40, height: 40 }}
                onClick={() => stepMonth(1)}
                aria-label="Mes siguiente"
              >
                ›
              </button>
            </>
          )}
        </div>

        {pickingMonth ? (
          <div className="q-cal-months-grid">
            {MONTHS_SHORT.map((label, idx) => {
              const monthVal = `${viewYear}-${String(idx + 1).padStart(2, '0')}`
              const isSelected = mode === 'month'
                ? draftValue === monthVal
                : (viewMonth === idx && parseDateValue(draftValue)?.getFullYear() === viewYear)
              return (
                <button
                  key={label}
                  type="button"
                  className={`q-cal-month-cell${isSelected ? ' is-selected' : ''}`}
                  onClick={() => {
                    haptic.selection()
                    if (mode === 'month') {
                      setDraftValue(monthVal)
                    } else {
                      setViewMonth(idx)
                      setPickingMonth(false)
                    }
                  }}
                >
                  {label}
                </button>
              )
            })}
          </div>
        ) : (
          <>
            <div className="q-cal-weekdays">
              {WEEKDAYS.map((wd) => (
                <span key={wd} className="q-cal-wd">{wd}</span>
              ))}
            </div>
            <div className="q-cal-grid">
              {cells.map((cell) => {
                const isSelected = cell.value === draftValue
                const isToday = cell.inMonth && cell.value === todayStr
                return (
                  <button
                    key={cell.value}
                    type="button"
                    className={`q-cal-day${cell.inMonth ? '' : ' is-outside'}${isToday && !isSelected ? ' is-today' : ''}${isSelected ? ' is-selected' : ''}`}
                    style={{ height: 40 }}
                    onClick={() => {
                      haptic.selection()
                      setDraftValue(cell.value)
                      if (!cell.inMonth) {
                        setViewYear(cell.date.getFullYear())
                        setViewMonth(cell.date.getMonth())
                      }
                    }}
                    aria-pressed={isSelected}
                    aria-current={isToday ? 'date' : undefined}
                  >
                    {cell.day}
                  </button>
                )
              })}
            </div>
          </>
        )}

        <div className="filter-sheet-footer" style={{ marginTop: 10 }}>
          <button type="button" className="btn btn-ghost" onClick={requestClose}>
            Cancelar
          </button>
          <button type="button" className="btn btn-primary" onClick={handleConfirm}>
            Confirmar
          </button>
        </div>
      </MotionDiv>
    </div>,
    portalTarget
  )
}
