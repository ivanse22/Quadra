/**
 * DS v2 Unified Status / Success / Empty / Progress Hero Card
 * Used across D3PagarPILA ("Estás al día"), B2RecuperarPassword ("Listo"),
 * C4Conectando ("¡Cuenta conectada!"), O5Resultado ("Todo quadra"), and empty states.
 */
export default function StatusCard({
  eyebrow,
  title,
  description,
  meta,
  variant = 'success', // 'success' | 'info' | 'loading' | 'empty'
  icon,
  children,
  actions,
}) {
  const defaultIcon = variant === 'loading' ? (
    <span className="q-status-spinner" aria-hidden="true" />
  ) : variant === 'success' ? (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ) : (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  )

  const isObsidian = variant === 'success' || variant === 'loading'

  return (
    <div className="q-status-wrap">
      <div className={isObsidian ? 'hero-card q-status-hero' : 'card q-status-card'}>
        <div className={`q-status-badge is-${variant}`}>
          {icon || defaultIcon}
        </div>
        {eyebrow && <div className="hero-eye" style={{ marginBottom: 4 }}>{eyebrow}</div>}
        <h2 className={`q-status-title ${isObsidian ? 'is-obsidian' : ''}`}>{title}</h2>
        {description && (
          <p className={`q-status-desc ${isObsidian ? 'is-obsidian' : ''}`}>
            {description}
          </p>
        )}
        {meta && (
          <div className={`q-status-meta-pill ${isObsidian ? 'is-obsidian' : ''}`}>
            <span className="q-status-meta-dot" />
            {meta}
          </div>
        )}
      </div>

      {children && <div className="q-status-extra">{children}</div>}

      {actions && <div className="q-status-actions">{actions}</div>}
    </div>
  )
}
