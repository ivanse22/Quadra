import React from 'react'

/**
 * Reusable shimmer skeleton block for loading states.
 * Respects `prefers-reduced-motion: reduce` via `.q-skeleton` CSS.
 */
export function Skeleton({
  width = '100%',
  height = 16,
  borderRadius = 10,
  className = '',
  style = {},
  ...rest
}) {
  return (
    <span
      className={`q-skeleton ${className}`.trim()}
      style={{ width, height, borderRadius, ...style }}
      aria-hidden="true"
      {...rest}
    />
  )
}

/**
 * Card-shaped shimmer skeleton placeholder with optional header row and body lines.
 */
export function SkeletonCard({
  width = '100%',
  height,
  borderRadius = 22,
  lines = 3,
  showHeader = true,
  className = '',
  style = {},
  ...rest
}) {
  const lineWidths = ['100%', '84%', '62%']

  return (
    <div
      className={`q-skeleton-card ${className}`.trim()}
      style={{ width, ...(height !== undefined ? { height } : {}), borderRadius, ...style }}
      aria-hidden="true"
      {...rest}
    >
      {showHeader && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Skeleton width={40} height={40} borderRadius={9999} style={{ flexShrink: 0 }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minWidth: 0 }}>
            <Skeleton width="52%" height={14} borderRadius={8} />
            <Skeleton width="34%" height={11} borderRadius={6} />
          </div>
        </div>
      )}
      {lines > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          {Array.from({ length: lines }).map((_, idx) => (
            <Skeleton
              key={idx}
              width={lineWidths[idx % lineWidths.length]}
              height={12}
              borderRadius={7}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default Skeleton
