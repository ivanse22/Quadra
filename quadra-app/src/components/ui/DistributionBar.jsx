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

  const roundedPcts = visible.map((s) => Math.round(s.pct || 0))
  const sum = roundedPcts.reduce((acc, n) => acc + n, 0)
  if (sum !== 100) {
    let largestIdx = 0
    for (let i = 1; i < roundedPcts.length; i++) {
      if (roundedPcts[i] > roundedPcts[largestIdx]) largestIdx = i
    }
    roundedPcts[largestIdx] = Math.max(0, roundedPcts[largestIdx] + (100 - sum))
  }

  const normalized = visible.map((seg, idx) => {
    const pct = roundedPcts[idx]
    const isPctValue = typeof seg.value === 'string' && /^\s*\d+(?:[.,]\d+)?%\s*$/.test(seg.value)
    return {
      ...seg,
      pct,
      value: isPctValue ? `${pct}%` : seg.value,
    }
  })

  const Wrapper = onClick ? 'button' : 'div'
  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      className={`q-dist is-${tone} ${onClick ? 'is-interactive' : ''}`}
      onClick={onClick}
      aria-label={onClick ? ariaLabel : undefined}
    >
      <span className="q-dist-track">
        {normalized.map((seg) => (
          <span
            key={seg.key}
            className="q-dist-seg"
            style={{ width: `${seg.pct}%`, background: seg.color }}
          />
        ))}
      </span>
      <span className="q-dist-legend">
        {normalized.map((seg) => (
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
