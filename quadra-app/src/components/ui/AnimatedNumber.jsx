import { useEffect, useState } from 'react'
import { useSpring, useReducedMotion } from 'motion/react'

const defaultFormat = (v) => Math.round(v).toLocaleString('es-CO')

/**
 * Smooth spring-interpolated number display with tabular numerals.
 */
export default function AnimatedNumber({
  value = 0,
  format = defaultFormat,
  className = '',
  style,
  stiffness = 220,
  damping = 26,
}) {
  const prefersReduced = useReducedMotion()
  const numeric = Number.isFinite(Number(value)) ? Number(value) : 0
  const spring = useSpring(numeric, { stiffness, damping, mass: 0.8 })
  const [display, setDisplay] = useState(() => format(numeric))

  useEffect(() => {
    if (prefersReduced) return
    spring.set(numeric)
  }, [numeric, prefersReduced, spring])

  useEffect(() => {
    if (prefersReduced) return undefined
    const unsubscribe = spring.on('change', (latest) => {
      setDisplay(format(latest))
    })
    return unsubscribe
  }, [spring, format, prefersReduced])

  return (
    <span
      className={className}
      style={{ fontVariantNumeric: 'tabular-nums', ...style }}
    >
      {prefersReduced ? format(numeric) : display}
    </span>
  )
}
