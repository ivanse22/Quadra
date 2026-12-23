/**
 * DualBentoCard — Volt top card + Obsidian bottom card joined by a central bridge pill.
 * Uses `.dual-bento-stack`, `.dual-bento-top`, `.dual-bento-bottom`, `.dual-bento-bridge`
 * from `ds-v2-global.css`.
 */
export default function DualBentoCard({
  topEyebrow,
  topValue,
  topSub,
  bottomEyebrow,
  bottomValue,
  bottomSub,
  children,
  onBridgeClick,
  bridgeAriaLabel = 'Ver desglose',
  bridgeIcon,
  className = '',
}) {
  const defaultIcon = (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <line x1="12" y1="5" x2="12" y2="19" />
      <polyline points="19 12 12 19 5 12" />
    </svg>
  )

  return (
    <div className={`dual-bento-stack${className ? ` ${className}` : ''}`}>
      <div className="dual-bento-top">
        {topEyebrow && (
          <div className="hero-eye" style={{ color: 'rgba(11, 15, 20, 0.72)' }}>
            {topEyebrow}
          </div>
        )}
        {topValue !== undefined && topValue !== null && (
          <div className="hero-amount" style={{ color: '#0B0F14' }}>
            {topValue}
          </div>
        )}
        {topSub && (
          <div className="hero-sub" style={{ color: 'rgba(11, 15, 20, 0.72)' }}>
            {topSub}
          </div>
        )}
      </div>

      {onBridgeClick ? (
        <button
          type="button"
          className="dual-bento-bridge"
          onClick={onBridgeClick}
          aria-label={bridgeAriaLabel}
        >
          {bridgeIcon || defaultIcon}
        </button>
      ) : (
        <div
          className="dual-bento-bridge"
          aria-hidden="true"
          style={{ cursor: 'default', pointerEvents: 'none' }}
        >
          {bridgeIcon || defaultIcon}
        </div>
      )}

      <div className="dual-bento-bottom">
        {bottomEyebrow && (
          <div className="hero-eye" style={{ color: 'rgba(245, 247, 250, 0.64)' }}>
            {bottomEyebrow}
          </div>
        )}
        {bottomValue !== undefined && bottomValue !== null && (
          <div className="hero-amount" style={{ color: '#F5F7FA' }}>
            {bottomValue}
          </div>
        )}
        {bottomSub && (
          <div className="hero-sub" style={{ color: 'rgba(245, 247, 250, 0.64)' }}>
            {bottomSub}
          </div>
        )}
        {children && <div style={{ marginTop: 14 }}>{children}</div>}
      </div>
    </div>
  )
}
