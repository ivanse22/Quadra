import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useAppStore } from '../../../store/useAppStore'
import { QuadraLogo } from '../../ui/Icons'

const MotionDiv = motion.div
const MotionPath = motion.path
const MotionButton = motion.button

export default function O1Welcome() {
  const { navigate } = useAppStore()
  const [showSplash, setShowSplash] = useState(true)
  const [frontCard, setFrontCard] = useState('net') // 'net' | 'gross'

  useEffect(() => {
    const reduced = typeof window !== 'undefined'
      && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const timer = setTimeout(() => setShowSplash(false), reduced ? 250 : 1850)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div style={{ position: 'relative', minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
      <AnimatePresence mode="wait">
        {showSplash ? (
          <MotionDiv
            key="quadra-splash"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.06, filter: 'blur(6px)' }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => setShowSplash(false)}
            style={{
              flex: 1,
              minHeight: '100%',
              background: 'radial-gradient(circle at 50% 45%, #D2FF3A 0%, #B8F200 42%, #86B300 100%)',
              position: 'relative',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 20,
              padding: 32,
              cursor: 'pointer',
            }}
          >
            {/* Kinetic Ripple Rings */}
            <MotionDiv
              aria-hidden="true"
              initial={{ scale: 0.4, opacity: 0.55 }}
              animate={{ scale: 2.6, opacity: 0 }}
              transition={{ duration: 1.35, ease: [0.16, 1, 0.3, 1] }}
              style={{
                position: 'absolute',
                width: 150,
                height: 150,
                borderRadius: 9999,
                border: '2px solid rgba(11, 15, 20, 0.25)',
                pointerEvents: 'none',
              }}
            />

            {/* Obsidian Squircle holding 4-quadrant assembling Logo */}
            <MotionDiv
              initial={{ scale: 0.6, opacity: 0, y: 14 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 340, damping: 22 }}
              style={{
                position: 'relative',
                zIndex: 2,
                width: 98,
                height: 98,
                borderRadius: 30,
                background: '#0B0F14',
                boxShadow: '0 24px 54px rgba(11, 15, 20, 0.34), inset 0 1px 0 rgba(255,255,255,0.14)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {/* 4-quadrant SVG snapping into place */}
              <svg width="54" height="54" viewBox="0 0 36 36" fill="none" aria-hidden="true">
                <MotionPath
                  d="M4 11C4 7.134 7.134 4 11 4H16.5V16.5H4V11Z"
                  fill="#FFFFFF"
                  initial={{ opacity: 0, x: -5, y: -5 }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  transition={{ delay: 0.12, type: 'spring', stiffness: 400, damping: 24 }}
                />
                <MotionPath
                  d="M19.5 4H25C28.866 4 32 7.134 32 11V16.5H19.5V4Z"
                  fill="#FFFFFF"
                  initial={{ opacity: 0, x: 5, y: -5 }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  transition={{ delay: 0.2, type: 'spring', stiffness: 400, damping: 24 }}
                />
                <MotionPath
                  d="M4 19.5H16.5V32H11C7.134 32 4 28.866 4 25V19.5Z"
                  fill="#FFFFFF"
                  initial={{ opacity: 0, x: -5, y: 5 }}
                  animate={{ opacity: 1, x: 0, y: 0 }}
                  transition={{ delay: 0.28, type: 'spring', stiffness: 400, damping: 24 }}
                />
                <MotionPath
                  d="M19.5 27C19.5 22.858 22.858 19.5 27 19.5H32V32H19.5V27Z"
                  fill="#B8F200"
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.38, type: 'spring', stiffness: 440, damping: 18 }}
                />
              </svg>
            </MotionDiv>

            {/* Wordmark */}
            <MotionDiv
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              style={{ position: 'relative', zIndex: 2, textAlign: 'center' }}
            >
              <div
                style={{
                  fontSize: 38,
                  fontWeight: 800,
                  letterSpacing: '-0.05em',
                  color: '#0B0F14',
                  lineHeight: 1,
                }}
              >
                quadra
              </div>
              <div
                style={{
                  marginTop: 8,
                  fontSize: 13,
                  fontWeight: 600,
                  color: 'rgba(11, 15, 20, 0.72)',
                }}
              >
                Tu plata real, al instante
              </div>
            </MotionDiv>
          </MotionDiv>
        ) : (
          <MotionDiv
            key="quadra-welcome"
            className="ob-screen"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            style={{ gap: 18, justifyContent: 'space-between', flex: 1 }}
          >
            {/* Prominent Centered Brand Header (uses transform so layout below never shifts) */}
            <div style={{ width: '100%', height: 64, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, transform: 'translate(4px, 22px)' }}>
              <QuadraLogo size={42} color="var(--txt)" />
              <span style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.04em', color: 'var(--txt)' }}>
                quadra
              </span>
            </div>

            {/* Interactive 3D-feel Apple Wallet Stack (tap cards to flip focus) */}
            <div
              style={{
                position: 'relative',
                padding: '22px 6px 28px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
              }}
            >
              {/* Aurora Glow */}
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: '-8px 0',
                  background: 'radial-gradient(circle at 50% 48%, rgba(184, 242, 0, 0.28) 0%, rgba(184, 242, 0, 0.05) 54%, transparent 74%)',
                  pointerEvents: 'none',
                }}
              />

              {/* Back Glass Accent Layer */}
              <div
                aria-hidden="true"
                style={{
                  width: '80%',
                  height: 16,
                  borderRadius: '18px 18px 0 0',
                  background: 'rgba(11, 15, 20, 0.07)',
                  marginBottom: -6,
                }}
              />

              {/* Interactive Top Volt Card (Gross Income) */}
              <MotionDiv
                onClick={() => setFrontCard('gross')}
                whileTap={{ scale: 0.98 }}
                animate={{
                  y: frontCard === 'gross' ? 4 : 0,
                  rotate: frontCard === 'gross' ? 0 : -2.5,
                  scale: frontCard === 'gross' ? 1 : 0.96,
                  zIndex: frontCard === 'gross' ? 3 : 1,
                }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                style={{
                  width: '92%',
                  background: 'linear-gradient(135deg, #CAFF1A 0%, #B8F200 100%)',
                  color: '#0B0F14',
                  borderRadius: 22,
                  padding: '15px 18px 26px',
                  marginBottom: -20,
                  boxShadow: '0 12px 28px rgba(184, 242, 0, 0.26), inset 0 1px 0 rgba(255,255,255,0.55)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 8,
                      background: 'rgba(11, 15, 20, 0.10)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    ↙
                  </span>
                  <span style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: '-0.01em' }}>
                    Factura recibida
                  </span>
                </div>
                <span style={{ fontSize: 14, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>
                  +$3.000.000
                </span>
              </MotionDiv>

              {/* Interactive Obsidian Hero Card (Net Available) */}
              <MotionDiv
                onClick={() => setFrontCard('net')}
                whileTap={{ scale: 0.985 }}
                animate={{
                  y: frontCard === 'net' ? 0 : 6,
                  scale: frontCard === 'net' ? 1 : 0.97,
                  zIndex: frontCard === 'net' ? 3 : 2,
                }}
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                className="hero-card"
                style={{
                  width: '100%',
                  position: 'relative',
                  padding: '22px 22px 20px',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  boxShadow: '0 24px 48px rgba(11, 15, 20, 0.24), inset 0 1px 0 rgba(255,255,255,0.12)',
                  cursor: 'pointer',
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
                      padding: '3px 10px',
                      borderRadius: 9999,
                    }}
                  >
                    ✓ Todo quadra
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

                {/* Animated Live Split Bar */}
                <div style={{ display: 'flex', gap: 4, height: 6, marginBottom: 12 }}>
                  <MotionDiv
                    initial={{ width: 0 }}
                    animate={{ width: '70%' }}
                    transition={{ delay: 0.25, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                    style={{ borderRadius: 99, background: '#B8F200' }}
                  />
                  <MotionDiv
                    initial={{ width: 0 }}
                    animate={{ width: '13%' }}
                    transition={{ delay: 0.32, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                    style={{ borderRadius: 99, background: '#FBBF24' }}
                  />
                  <MotionDiv
                    initial={{ width: 0 }}
                    animate={{ width: '10%' }}
                    transition={{ delay: 0.38, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    style={{ borderRadius: 99, background: '#F87171' }}
                  />
                  <MotionDiv
                    initial={{ width: 0 }}
                    animate={{ width: '7%' }}
                    transition={{ delay: 0.44, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    style={{ borderRadius: 99, background: 'rgba(255,255,255,0.45)' }}
                  />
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
                transition={{ delay: 0.3, type: 'spring', stiffness: 300, damping: 24 }}
                style={{
                  position: 'relative',
                  zIndex: 4,
                  marginTop: -15,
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
                <span
                  style={{
                    background: '#B8F200',
                    color: '#0B0F14',
                    padding: '0 8px',
                    borderRadius: 10,
                    display: 'inline-block',
                  }}
                >
                  quadra.
                </span>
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
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                flexShrink: 0,
                paddingBottom: 'calc(20px + env(safe-area-inset-bottom, 0px))',
              }}
            >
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
