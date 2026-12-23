/**
 * Global haptic feedback utility for Quadra.
 * Respects `prefers-reduced-motion` and safely no-ops when Vibration API is unavailable.
 */

function canVibrate() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false
  if (typeof navigator.vibrate !== 'function') return false
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false
  return true
}

export function haptic(pattern = 8) {
  if (!canVibrate()) return
  try {
    navigator.vibrate(pattern)
  } catch {
    // Ignore vibration permission errors on restricted webviews
  }
}

haptic.tap = () => haptic(8)
haptic.selection = () => haptic(6)
haptic.heavy = () => haptic(16)
haptic.success = () => haptic([10, 36, 18])
haptic.warning = () => haptic([14, 40, 14])

export default haptic
