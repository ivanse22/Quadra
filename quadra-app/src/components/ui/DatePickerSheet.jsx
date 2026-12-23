import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { formatDateLabel, parseDateValue, toDateInputValue } from '../../lib/dateUtils'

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
  const dragRef = useRef({ startY: null, startTime: null })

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

  const handlePointerDown = (e) => {
    if (e.button && e.button !== 0) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    dragRef.current = { startY: e.clientY, startTime: Date.now(), pointerId: e.pointerId }
    if (sheetRef.current) sheetRef.current.style.transition = 'none'
  }

  const handlePointerMove = (e) => {
    if (dragRef.current.startY === null || dragRef.current.pointerId !== e.pointerId) return
    const dy = Math.max(0, e.clientY - dragRef.current.startY)
    if (sheetRef.current) sheetRef.current.style.transform = `translateY(${dy}px)`
    if (overlayRef.current) overlayRef.current.style.opacity = `${Math.max(0.2, 1 - dy / 320)}`
  }

  const handlePointerUp = (e) => {
    if (dragRef.current.startY === null || dragRef.current.pointerId !== e.pointerId) return
    e.currentTarget.releasePointerCapture?.(e.pointerId)
    const dy = Math.max(0, e.clientY - dragRef.current.startY)
    const elapsed = Math.max(1, Date.now() - dragRef.current.startTime)
    dragRef.current = { startY: null, startTime: null, pointerId: null }
    if (dy > 90 || dy / elapsed > 0.6) {
      requestClose()
      return
    }
    if (sheetRef.current) {
      sheetRef.current.style.transition = 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)'
      sheetRef.current.style.transform = 'translateY(0)'
    }
    if (overlayRef.current) {
      overlayRef.current.style.transition = 'opacity 220ms ease'
      overlayRef.current.style.opacity = '1'
    }
  }

  const stepMonth = (delta) => {
    const next = new Date(viewYear, viewMonth + delta, 1)
    setViewYear(next.getFullYear())
    setViewMonth(next.getMonth())
  }

  const selectQuickDate = (dateStr) => {
    const parsed = parseDateValue(dateStr)
    setDraftValue(dateStr)
    if (parsed) {
      setViewYear(parsed.getFullYear())
      setViewMonth(parsed.getMonth())
    }
    setPickingMonth(false)
  }

  const handleConfirm = () => {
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
      <div
        ref={sheetRef}
        className={`filter-sheet q-cal-sheet${closing ? ' is-closing' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{ maxHeight: '82%', overflowY: 'auto', paddingTop: 8 }}
      >
        <div
          className="filter-sheet-handle-wrap"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{ touchAction: 'none' }}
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
                style={{ width: 34, height: 34 }}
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
                style={{ width: 34, height: 34 }}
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
                style={{ width: 34, height: 34 }}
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
                style={{ width: 34, height: 34 }}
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
                    style={{ height: 34 }}
                    onClick={() => {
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
      </div>
    </div>,
    portalTarget
  )
}
