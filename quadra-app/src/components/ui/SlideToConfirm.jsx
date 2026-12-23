import { useEffect, useRef, useState } from 'react'
import { animate, motion, useMotionValue, useTransform } from 'motion/react'
import haptic from '../../lib/haptics'

const MotionDiv = motion.div

const KNOB_SIZE = 46
const TRACK_PAD = 4

/**
 * Reusable Revolut/Apple-style Slide-to-Confirm control.
 * Supports responsive track measurement, haptic threshold feedback,
 * loading/completed states, and keyboard accessibility.
 */
export default function SlideToConfirm({
  label = 'Desliza para confirmar',
  completedLabel = 'Confirmado',
  loadingLabel = 'Procesando...',
  disabled = false,
  loading = false,
  completed = false,
  onConfirm,
  variant = 'obsidian',
  className = '',
  ariaLabel,
}) {
  const trackRef = useRef(null)
  const [maxDrag, setMaxDrag] = useState(240)
  const passedMidRef = useRef(false)
  const confirmedRef = useRef(false)

  const x = useMotionValue(0)
  const safeMax = Math.max(120, maxDrag)
  const fillWidth = useTransform(x, [0, safeMax], [KNOB_SIZE + TRACK_PAD, safeMax + KNOB_SIZE + TRACK_PAD])
  const labelOpacity = useTransform(x, [0, safeMax * 0.5], [1, 0], { clamp: true })

  useEffect(() => {
    const el = trackRef.current
    if (!el) return undefined
    const measure = () => {
      const w = el.getBoundingClientRect().width
      if (w > 0) {
        setMaxDrag(Math.max(120, Math.round(w - KNOB_SIZE - TRACK_PAD * 2)))
      }
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return undefined
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (completed || loading) {
      animate(x, safeMax, { type: 'spring', stiffness: 420, damping: 32 })
    } else {
      confirmedRef.current = false
      passedMidRef.current = false
      animate(x, 0, { type: 'spring', stiffness: 460, damping: 32 })
    }
  }, [completed, loading, safeMax, x])

  const triggerConfirm = () => {
    if (disabled || loading || completed || confirmedRef.current) return
    confirmedRef.current = true
    animate(x, safeMax, { type: 'spring', stiffness: 420, damping: 32 })
    haptic.success()
    onConfirm?.()
  }

  const isLocked = disabled || loading || completed
  const isVoltTrack = variant === 'volt'
  const trackBg = isVoltTrack ? '#B8F200' : '#0B0F14'
  const knobBg = isVoltTrack ? '#0B0F14' : '#B8F200'
  const knobColor = isVoltTrack ? '#B8F200' : '#0B0F14'
  const textColor = isVoltTrack ? '#0B0F14' : '#FFFFFF'
  const fillBg = isVoltTrack ? 'rgba(11, 15, 20, 0.10)' : 'rgba(184, 242, 0, 0.18)'

  const displayLabel = loading
    ? loadingLabel
    : completed
      ? completedLabel
      : label

  return (
    <div
      ref={trackRef}
      className={`q-slide-confirm ${disabled ? 'is-disabled' : ''} ${className}`}
      style={{
        position: 'relative',
        width: '100%',
        height: 54,
        borderRadius: 9999,
        background: disabled ? 'var(--surf-2, #E2E8F0)' : trackBg,
        padding: TRACK_PAD,
        display: 'flex',
        alignItems: 'center',
        overflow: 'hidden',
        userSelect: 'none',
        touchAction: 'pan-y',
        opacity: disabled ? 0.68 : 1,
        boxShadow: disabled
          ? 'none'
          : isVoltTrack
            ? '0 8px 22px rgba(184, 242, 0, 0.28)'
            : '0 8px 24px rgba(11, 15, 20, 0.22)',
        transition: 'background-color 180ms ease, opacity 180ms ease',
      }}
    >
      {/* Progressive Fill */}
      {!disabled && (
        <MotionDiv
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: fillWidth,
            borderRadius: 9999,
            background: fillBg,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Center Label */}
      <MotionDiv
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          paddingLeft: KNOB_SIZE + 8,
          paddingRight: 18,
          fontSize: 13.5,
          fontWeight: 700,
          letterSpacing: '-0.01em',
          color: disabled ? 'var(--txt-2, #64748B)' : textColor,
          opacity: loading || completed ? 1 : labelOpacity,
          pointerEvents: 'none',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {displayLabel}
      </MotionDiv>

      {/* Draggable Knob */}
      <MotionDiv
        drag={isLocked ? false : 'x'}
        dragConstraints={{ left: 0, right: safeMax }}
        dragElastic={0.04}
        dragMomentum={false}
        style={{
          x,
          width: KNOB_SIZE,
          height: KNOB_SIZE,
          borderRadius: 9999,
          background: disabled ? 'var(--surf-0, #FFFFFF)' : knobBg,
          color: disabled ? 'var(--txt-2, #64748B)' : knobColor,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: isLocked ? 'default' : 'grab',
          boxShadow: disabled ? '0 1px 3px rgba(0,0,0,0.08)' : '0 4px 12px rgba(0, 0, 0, 0.22)',
          zIndex: 2,
          flexShrink: 0,
        }}
        whileDrag={isLocked ? undefined : { scale: 1.05, cursor: 'grabbing' }}
        onDrag={(_, info) => {
          const cur = Math.max(x.get(), info.offset.x)
          if (!passedMidRef.current && cur >= safeMax * 0.45) {
            passedMidRef.current = true
            haptic.selection()
          }
        }}
        onDragEnd={(_, info) => {
          const cur = Math.max(x.get(), info.offset.x)
          if (cur >= safeMax * 0.78) {
            triggerConfirm()
          } else {
            passedMidRef.current = false
            animate(x, 0, { type: 'spring', stiffness: 460, damping: 32 })
          }
        }}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={ariaLabel || label}
        aria-disabled={disabled}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={completed ? 100 : 0}
        onKeyDown={(e) => {
          if (disabled) return
          if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
            e.preventDefault()
            triggerConfirm()
          }
        }}
      >
        {loading ? (
          <span
            className="spin"
            style={{
              width: 18,
              height: 18,
              border: '2.2px solid currentColor',
              borderTopColor: 'transparent',
              borderRadius: '50%',
              display: 'inline-block',
            }}
          />
        ) : completed ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        )}
      </MotionDiv>
    </div>
  )
}
