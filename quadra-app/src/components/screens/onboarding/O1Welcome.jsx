import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useAppStore } from '../../../store/useAppStore'
import { QuadraLogo } from '../../ui/Icons'

const MotionDiv = motion.div
const MotionButton = motion.button

export default function O1Welcome() {
  const { navigate } = useAppStore()
  const [showSplash, setShowSplash] = useState(true)

  useEffect(() => {
    const reduced = typeof window !== 'undefined'
      && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const timer = setTimeout(() => setShowSplash(false), reduced ? 250 : 1550)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div style={{ position: 'relative', minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <AnimatePresence mode="wait">
        {showSplash ? (
          <MotionDiv
            key="quadra-splash"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => setShowSplash(false)}
            style={{
              flex: 1,
              minHeight: '100%',
              background: 'radial-gradient(circle at 50% 42%, rgba(184, 242, 0, 0.20) 0%, rgba(11, 15, 20, 0) 56%), #0B0F14',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 18,
              padding: 32,
              cursor: 'pointer',
            }}
          >
            <MotionDiv
              initial={{ scale: 0.68, opacity: 0, rotate: -10 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              style={{
                width: 78,
                height: 78,
                borderRadius: 24,
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(184, 242, 0, 0.28)',
                boxShadow: '0 18px 48px rgba(184, 242, 0, 0.16)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <QuadraLogo size={42} color="#FFFFFF" />
            </MotionDiv>

            <MotionDiv
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18, duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
              style={{ textAlign: 'center' }}
            >
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 700,
                  letterSpacing: '-0.04em',
                  color: '#FFFFFF',
                  lineHeight: 1,
                }}
              >
                quadra
              </div>
              <div
                style={{
                  marginTop: 8,
                  fontSize: 12.5,
                  fontWeight: 500,
                  color: 'rgba(255, 255, 255, 0.56)',
                  letterSpacing: '0.01em',
                }}
              >
                Tu plata real, sin sorpresas
              </div>
            </MotionDiv>

            {/* Subtle Volt progress sweep */}
            <div
              style={{
                width: 84,
                height: 3,
                borderRadius: 99,
                background: 'rgba(255, 255, 255, 0.10)',
                overflow: 'hidden',
                marginTop: 6,
              }}
            >
              <MotionDiv
                initial={{ x: '-100%' }}
                animate={{ x: '0%' }}
                transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  width: '100%',
                  height: '100%',
                  background: '#B8F200',
                  borderRadius: 99,
                }}
              />
            </div>
          </MotionDiv>
        ) : (
          <MotionDiv
            key="quadra-welcome"
            className="ob-screen"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            style={{ gap: 20, justifyContent: 'space-between', flex: 1 }}
          >
            {/* Minimal Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <QuadraLogo size={26} color="var(--txt)" />
                <span style={{ fontSize: 17, fontWeight: 700, letterSpacing: '-0.03em', color: 'var(--txt)' }}>
                  quadra
                </span>
              </div>
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: 'var(--txt-2)',
                  background: 'var(--surf-2)',
                  padding: '5px 11px',
                  borderRadius: 9999,
                }}
              >
                Freelancers · CO
              </span>
            </div>

            {/* Layered Floating Card Composition (Apple / Revolut / Wise feel) */}
            <div
              style={{
                position: 'relative',
                padding: '28px 8px 34px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {/* Soft Aurora Glow Backdrop */}
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: '-10px 0',
                  background: 'radial-gradient(circle at 55% 48%, rgba(184, 242, 0, 0.28) 0%, rgba(184, 242, 0, 0.06) 50%, transparent 74%)',
                  pointerEvents: 'none',
                }}
              />

              {/* Back Tilted Volt Card */}
              <MotionDiv
                initial={{ opacity: 0, y: 18, rotate: -6 }}
                animate={{ opacity: 1, y: 0, rotate: -3.5 }}
                transition={{ delay: 0.08, type: 'spring', stiffness: 260, damping: 24 }}
                style={{
                  width: '88%',
                  background: '#B8F200',
                  color: '#0B0F14',
                  borderRadius: 22,
                  padding: '14px 18px 26px',
                  marginBottom: -22,
                  boxShadow: '0 10px 24px rgba(184, 242, 0, 0.24)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '-0.01em' }}>
                  Pago recibido
                </span>
                <span style={{ fontSize: 13, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                  +$3.000.000
                </span>
              </MotionDiv>

              {/* Front Obsidian Hero Card */}
              <MotionDiv
                initial={{ opacity: 0, y: 20, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: 0.14, type: 'spring', stiffness: 280, damping: 24 }}
                className="hero-card"
                style={{
                  width: '100%',
                  position: 'relative',
                  zIndex: 2,
                  padding: '22px 22px 20px',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  boxShadow: '0 22px 44px rgba(11, 15, 20, 0.22)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span className="hero-eye" style={{ margin: 0 }}>Lo que es tuyo hoy</span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#0B0F14',
                      background: '#B8F200',
                      padding: '3px 9px',
                      borderRadius: 9999,
                    }}
                  >
                    ✓ Cuadrado
                  </span>
                </div>

                <div
                  style={{
                    fontSize: 'clamp(2.1rem, 9vw, 2.6rem)',
                    fontWeight: 700,
                    letterSpacing: '-0.04em',
                    lineHeight: 1.04,
                    color: '#FFFFFF',
                    fontVariantNumeric: 'tabular-nums',
                    marginBottom: 14,
                  }}
                >
                  $2.107.000
                </div>

                <div style={{ display: 'flex', gap: 4, height: 6, marginBottom: 10 }}>
                  <div style={{ width: '70%', borderRadius: 99, background: '#B8F200' }} />
                  <div style={{ width: '13%', borderRadius: 99, background: '#FBBF24' }} />
                  <div style={{ width: '10%', borderRadius: 99, background: '#F87171' }} />
                  <div style={{ width: '7%', borderRadius: 99, background: 'rgba(255,255,255,0.45)' }} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'rgba(255,255,255,0.68)', fontWeight: 500 }}>
                  <span>70% libre para ti</span>
                  <span>30% obligaciones</span>
                </div>
              </MotionDiv>

              {/* Floating Glass Pill */}
              <MotionDiv
                initial={{ opacity: 0, y: 12, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ delay: 0.24, type: 'spring', stiffness: 300, damping: 24 }}
                style={{
                  position: 'relative',
                  zIndex: 3,
                  marginTop: -16,
                  alignSelf: 'flex-end',
                  marginRight: 10,
                  background: 'var(--card-bg, #FFFFFF)',
                  border: '1px solid var(--border)',
                  boxShadow: 'var(--shadow-md)',
                  borderRadius: 9999,
                  padding: '8px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 99,
                    background: '#16A34A',
                    flexShrink: 0,
                  }}
                />
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--txt)' }}>
                  PILA, retención y renta al día
                </span>
              </MotionDiv>
            </div>

            {/* Editorial Copy */}
            <MotionDiv
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <h1
                style={{
                  fontSize: 'clamp(2.05rem, 8.8vw, 2.55rem)',
                  fontWeight: 700,
                  letterSpacing: '-0.04em',
                  lineHeight: 1.05,
                  color: 'var(--txt)',
                  margin: '0 0 10px',
                }}
              >
                Tu plata por fin{' '}
                <span style={{ color: 'var(--volt-text)' }}>cuadra.</span>
              </h1>
              <p
                style={{
                  fontSize: 14.5,
                  color: 'var(--txt-2)',
                  lineHeight: 1.48,
                  margin: 0,
                }}
              >
                Sabe exactamente cuánto puedes gastar hoy sin llevarte sorpresas en agosto.
              </p>
            </MotionDiv>

            {/* CTAs */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flexShrink: 0 }}>
              <MotionButton
                type="button"
                whileTap={{ scale: 0.97 }}
                className="btn btn-primary btn-full"
                onClick={() => navigate('O1C')}
              >
                Empezar →
              </MotionButton>
              <MotionButton
                type="button"
                whileTap={{ scale: 0.98 }}
                className="btn btn-secondary btn-full"
                onClick={() => navigate('B1')}
              >
                Ya tengo cuenta
              </MotionButton>
            </div>
          </MotionDiv>
        )}
      </AnimatePresence>
    </div>
  )
}
