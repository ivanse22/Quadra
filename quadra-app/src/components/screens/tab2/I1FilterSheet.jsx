import { LayoutGroup, motion } from 'motion/react'
import DraggableSheet from '../../ui/DraggableSheet'
import haptic from '../../../lib/haptics'

const MotionSpan = motion.span

export default function I1FilterSheet({
  open,
  onClose,
  period,
  setPeriod,
  groupBy,
  setGroupBy,
}) {
  const handleSelectPeriod = (next) => {
    haptic.selection()
    setPeriod(next)
  }

  const handleSelectGroup = (next) => {
    haptic.selection()
    setGroupBy(next)
  }

  const handleReset = () => {
    haptic.tap()
    setPeriod('mes')
    setGroupBy('fecha')
  }

  const handleApply = () => {
    haptic.tap()
    onClose()
  }

  const segContainerStyle = {
    display: 'grid',
    gap: 4,
    padding: 4,
    borderRadius: 9999,
    background: 'var(--surf-1)',
    border: '1px solid var(--border)',
  }

  return (
    <DraggableSheet
      open={open}
      onClose={onClose}
      ariaLabel="Filtros"
      className="filter-sheet"
    >
      <div style={{ padding: '4px 20px 22px' }}>
        <h3
          className="filter-sheet-title"
          style={{
            fontFamily: 'var(--q-font)',
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: '-0.025em',
            color: 'var(--txt)',
            margin: '4px 0 16px',
          }}
        >
          Filtros
        </h3>

        <div className="filter-group">
          <span
            className="filter-group-label"
            style={{
              fontFamily: 'var(--q-font)',
              fontSize: 12.5,
              fontWeight: 600,
              letterSpacing: '-0.005em',
              textTransform: 'none',
              color: 'var(--txt-2)',
              marginBottom: 8,
              display: 'block',
            }}
          >
            Período
          </span>
          <LayoutGroup id="filter-period-pill">
            <div style={{ ...segContainerStyle, gridTemplateColumns: 'repeat(3, 1fr)' }} role="tablist" aria-label="Período">
              {[
                { id: 'mes', label: 'Este mes' },
                { id: 'anio', label: 'Este año' },
                { id: 'todo', label: 'Todo' },
              ].map((opt) => {
                const active = period === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`i1-quick-pill${active ? ' is-active' : ''}`}
                    style={{ height: 36, fontSize: 13, fontWeight: active ? 700 : 600 }}
                    onClick={() => handleSelectPeriod(opt.id)}
                  >
                    {active && (
                      <MotionSpan
                        layoutId="filter-period-pill"
                        className="i1-quick-pill-bg"
                        transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                        aria-hidden="true"
                      />
                    )}
                    <span style={{ position: 'relative', zIndex: 1 }}>{opt.label}</span>
                  </button>
                )
              })}
            </div>
          </LayoutGroup>
        </div>

        <div className="filter-group">
          <span
            className="filter-group-label"
            style={{
              fontFamily: 'var(--q-font)',
              fontSize: 12.5,
              fontWeight: 600,
              letterSpacing: '-0.005em',
              textTransform: 'none',
              color: 'var(--txt-2)',
              marginBottom: 8,
              display: 'block',
            }}
          >
            Agrupar por
          </span>
          <LayoutGroup id="filter-group-pill">
            <div style={{ ...segContainerStyle, gridTemplateColumns: 'repeat(2, 1fr)' }} role="tablist" aria-label="Agrupar por">
              {[
                { id: 'fecha', label: 'Por fecha' },
                { id: 'cliente', label: 'Por cliente' },
              ].map((opt) => {
                const active = groupBy === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`i1-quick-pill${active ? ' is-active' : ''}`}
                    style={{ height: 36, fontSize: 13, fontWeight: active ? 700 : 600 }}
                    onClick={() => handleSelectGroup(opt.id)}
                  >
                    {active && (
                      <MotionSpan
                        layoutId="filter-group-pill"
                        className="i1-quick-pill-bg"
                        transition={{ type: 'spring', stiffness: 480, damping: 34 }}
                        aria-hidden="true"
                      />
                    )}
                    <span style={{ position: 'relative', zIndex: 1 }}>{opt.label}</span>
                  </button>
                )
              })}
            </div>
          </LayoutGroup>
        </div>

        <div className="filter-sheet-footer">
          <button type="button" className="btn btn-secondary" onClick={handleReset}>
            Restaurar
          </button>
          <button type="button" className="btn btn-primary" onClick={handleApply}>
            Aplicar
          </button>
        </div>
      </div>
    </DraggableSheet>
  )
}
