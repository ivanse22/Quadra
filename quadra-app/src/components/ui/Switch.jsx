import haptic from '../../lib/haptics'

/**
 * Accessible DS v2 Switch primitive.
 * Uses `.q-switch` / `.q-switch-thumb` tokens for Light & Dark mode parity.
 */
export default function Switch({
  checked = false,
  onChange,
  disabled = false,
  label,
  ariaLabel,
  id,
  className = '',
  style,
}) {
  return (
    <button
      type="button"
      id={id}
      role="switch"
      aria-checked={Boolean(checked)}
      aria-label={ariaLabel || label || undefined}
      disabled={disabled}
      className={`q-switch t-switch${checked ? ' on' : ''}${className ? ` ${className}` : ''}`}
      onClick={() => {
        if (!disabled) {
          haptic.selection()
          onChange?.(!checked)
        }
      }}
      style={{
        border: 'none',
        padding: 0,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        ...style,
      }}
    >
      <span className="q-switch-thumb t-switch-thumb" aria-hidden="true" />
    </button>
  )
}
