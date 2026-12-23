import DraggableSheet from '../../ui/DraggableSheet'
import haptic from '../../../lib/haptics'

export default function I1FilterSheet({
  open,
  onClose,
  period,
  setPeriod,
  groupBy,
  setGroupBy,
}) {
  const handleSelectPeriod = (next) => {
    haptic.tap()
    setPeriod(next)
  }

  const handleSelectGroup = (next) => {
    haptic.tap()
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

  return (
    <DraggableSheet
      open={open}
      onClose={onClose}
      ariaLabel="Filtros"
      className="filter-sheet"
    >
      <div style={{ padding: '4px 20px 20px' }}>
        <h3
          className="filter-sheet-title"
          style={{ fontWeight: 700, fontFamily: 'var(--q-font)', marginTop: 4 }}
        >
          Filtros
        </h3>

        <div className="filter-group">
          <span className="filter-group-label" style={{ fontFamily: 'var(--q-font)' }}>
            Período
          </span>
          <div className="seg seg-ctrl" style={{ display: 'flex', gap: 4 }}>
            <button
              type="button"
              className={`seg-btn${period === 'mes' ? ' active' : ''}`}
              style={{ flex: 1, borderBottom: 'none', marginBottom: 0, height: 36 }}
              onClick={() => handleSelectPeriod('mes')}
            >
              Este mes
            </button>
            <button
              type="button"
              className={`seg-btn${period === 'anio' ? ' active' : ''}`}
              style={{ flex: 1, borderBottom: 'none', marginBottom: 0, height: 36 }}
              onClick={() => handleSelectPeriod('anio')}
            >
              Este año
            </button>
            <button
              type="button"
              className={`seg-btn${period === 'todo' ? ' active' : ''}`}
              style={{ flex: 1, borderBottom: 'none', marginBottom: 0, height: 36 }}
              onClick={() => handleSelectPeriod('todo')}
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
              onClick={() => handleSelectGroup('fecha')}
            >
              Por fecha
            </button>
            <button
              type="button"
              className={`seg-btn${groupBy === 'cliente' ? ' active' : ''}`}
              style={{ flex: 1, borderBottom: 'none', marginBottom: 0, height: 36 }}
              onClick={() => handleSelectGroup('cliente')}
            >
              Por cliente
            </button>
          </div>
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
