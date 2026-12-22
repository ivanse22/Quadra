/**
 * Shared thin stacked bar + inline legend used identically across
 * D1Home, I1Pagos, I4TotalGanado, etc.
 */
export default function DistributionBar({
  segments = [],
  tone = 'dark',
  onClick,
  ariaLabel = 'Distribución del saldo',
}) {
  const visible = segments.filter((s) => (s.pct || 0) > 0)
  if (!visible.length) return null

  const Wrapper = onClick ? 'button' : 'div'
  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      className={`q-dist is-${tone} ${onClick ? 'is-interactive' : ''}`}
      onClick={onClick}
      aria-label={onClick ? ariaLabel : undefined}
    >
      <span className="q-dist-track">
        {visible.map((seg) => (
          <span
            key={seg.key}
            className="q-dist-seg"
            style={{ width: `${seg.pct}%`, background: seg.color }}
          />
        ))}
      </span>
      <span className="q-dist-legend">
        {visible.map((seg) => (
          <span key={seg.key} className="q-dist-item">
            <span className="q-dist-dot" style={{ background: seg.color }} />
            <span>
              {seg.label}{' '}
              <strong className="q-dist-val">{seg.value}</strong>
            </span>
          </span>
        ))}
      </span>
    </Wrapper>
  )
}
