import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const CLOSE_DURATION_MS = 200

export default function I1FilterSheet({
  open,
  onClose,
  period,
  setPeriod,
  groupBy,
  setGroupBy,
  typeFilter,
  setTypeFilter,
}) {
  const [prevOpen, setPrevOpen] = useState(open)
  const [mounted, setMounted] = useState(open)
  const [closing, setClosing] = useState(false)
  const sheetRef = useRef(null)
  const overlayRef = useRef(null)
  const closeTimerRef = useRef(null)
  const dragRef = useRef({ startY: null, startTime: null })

  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      setMounted(true)
      setClosing(false)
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

  const onDragStart = (e) => {
    dragRef.current = { startY: e.clientY, startTime: Date.now() }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onDragMove = (e) => {
    const { startY } = dragRef.current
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

  const onDragEnd = (e) => {
    const { startY, startTime } = dragRef.current
    if (startY === null || !sheetRef.current) return
    dragRef.current = { startY: null, startTime: null }
    const dy = Math.max(0, e.clientY - startY)
    const dt = Date.now() - startTime
    const velocity = dt > 0 ? dy / dt : 0
    if (dy > 64 || velocity > 0.45) {
      requestClose()
    } else {
      sheetRef.current.style.transition = 'transform 340ms cubic-bezier(0.34, 1.4, 0.64, 1)'
      sheetRef.current.style.transform = 'translateY(0)'
      if (overlayRef.current) {
        overlayRef.current.style.transition = 'opacity 220ms ease'
        overlayRef.current.style.opacity = '1'
      }
    }
  }

  const phoneEl = typeof document !== 'undefined' ? document.querySelector('.q-phone') : null
  if (!mounted || !phoneEl) return null

  const handleReset = () => {
    setPeriod('mes')
    setGroupBy('fecha')
    setTypeFilter('todos')
  }

  return createPortal(
    <div ref={overlayRef} className="filter-sheet-overlay" onClick={requestClose}>
      <div
        ref={sheetRef}
        className="filter-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Filtros"
      >
        <div
          onPointerDown={onDragStart}
          onPointerMove={onDragMove}
          onPointerUp={onDragEnd}
          onPointerCancel={onDragEnd}
          style={{ touchAction: 'none', cursor: 'grab', paddingTop: 2 }}
        >
          <div className="filter-sheet-handle" aria-hidden="true" />
          <h3
            className="filter-sheet-title"
            style={{ fontWeight: 700, fontFamily: 'var(--q-font)' }}
          >
            Filtros
          </h3>
        </div>

        <div className="filter-group">
          <span className="filter-group-label" style={{ fontFamily: 'var(--q-font)' }}>
            Período
          </span>
          <div className="seg seg-ctrl" style={{ display: 'flex', gap: 4 }}>
            <button
              type="button"
              className={`seg-btn${period === 'mes' ? ' active' : ''}`}
              style={{ flex: 1, borderBottom: 'none', marginBottom: 0, height: 36 }}
              onClick={() => setPeriod('mes')}
            >
              Este mes
            </button>
            <button
              type="button"
              className={`seg-btn${period === 'anio' ? ' active' : ''}`}
              style={{ flex: 1, borderBottom: 'none', marginBottom: 0, height: 36 }}
              onClick={() => setPeriod('anio')}
            >
              Este año
            </button>
            <button
              type="button"
              className={`seg-btn${period === 'todo' ? ' active' : ''}`}
              style={{ flex: 1, borderBottom: 'none', marginBottom: 0, height: 36 }}
              onClick={() => setPeriod('todo')}
            >
              Todo
            </button>
          </div>
        </div>

        <div className="filter-group">
          <span className="filter-group-label" style={{ fontFamily: 'var(--q-font)' }}>
            Agrupar por
          </span>
          <div className="seg seg-ctrl" style={{ display: 'flex', gap: 4 }}>
            <button
              type="button"
              className={`seg-btn${groupBy === 'fecha' ? ' active' : ''}`}
              style={{ flex: 1, borderBottom: 'none', marginBottom: 0, height: 36 }}
              onClick={() => setGroupBy('fecha')}
            >
              Por fecha
            </button>
            <button
              type="button"
              className={`seg-btn${groupBy === 'cliente' ? ' active' : ''}`}
              style={{ flex: 1, borderBottom: 'none', marginBottom: 0, height: 36 }}
              onClick={() => setGroupBy('cliente')}
            >
              Por cliente
            </button>
          </div>
        </div>

        <div className="filter-group">
          <span className="filter-group-label" style={{ fontFamily: 'var(--q-font)' }}>
            Tipo de movimiento
          </span>
          <div className="seg seg-ctrl" style={{ display: 'flex', gap: 4 }}>
            <button
              type="button"
              className={`seg-btn${typeFilter === 'todos' ? ' active' : ''}`}
              style={{ flex: 1, borderBottom: 'none', marginBottom: 0, height: 36 }}
              onClick={() => setTypeFilter('todos')}
            >
              Todos
            </button>
            <button
              type="button"
              className={`seg-btn${typeFilter === 'ingresos' ? ' active' : ''}`}
              style={{ flex: 1, borderBottom: 'none', marginBottom: 0, height: 36 }}
              onClick={() => setTypeFilter('ingresos')}
            >
              Ingresos
            </button>
            <button
              type="button"
              className={`seg-btn${typeFilter === 'pila' ? ' active' : ''}`}
              style={{ flex: 1, borderBottom: 'none', marginBottom: 0, height: 36 }}
              onClick={() => setTypeFilter('pila')}
            >
              PILA
            </button>
          </div>
        </div>

        <div className="filter-sheet-footer">
          <button type="button" className="btn btn-ghost" onClick={handleReset}>
            Restaurar
          </button>
          <button type="button" className="btn btn-primary" onClick={requestClose}>
            Aplicar
          </button>
        </div>
      </div>
    </div>,
    phoneEl
  )
}
