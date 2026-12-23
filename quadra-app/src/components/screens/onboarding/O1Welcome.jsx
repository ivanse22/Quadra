import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useAppStore } from '../../../store/useAppStore'
import { QuadraLogo } from '../../ui/Icons'

const MotionDiv = motion.div
const MotionButton = motion.button

const SCENARIOS = [
  {
    id: 'cop',
    chip: 'Factura $3M',
    gross: '$3.000.000',
    net: '$2.107.000',
    pctDisp: 70,
    pctPila: 13,
    pctRet: 10,
    pctRenta: 7,
    pills: [
      { label: 'Retención −$300k', bg: 'var(--fin-deduct-dim)', fg: 'var(--fin-deduct)' },
      { label: 'PILA −$393k', bg: 'var(--fin-reserve-dim)', fg: 'var(--fin-reserve)' },
      { label: 'Renta −$200k', bg: 'rgba(255,255,255,0.10)', fg: 'rgba(255,255,255,0.82)' },
    ],
  },
  {
    id: 'usd',
    chip: 'Pago USD $1.000',
    gross: '$4.000.000 COP',
    net: '$3.176.000',
    pctDisp: 79,
    pctPila: 13,
    pctRet: 0,
    pctRenta: 8,
    pills: [
      { label: 'Tasa $4.000', bg: 'rgba(184, 242, 0, 0.16)', fg: '#B8F200' },
      { label: 'PILA −$524k', bg: 'var(--fin-reserve-dim)', fg: 'var(--fin-reserve)' },
      { label: 'Renta −$300k', bg: 'rgba(255,255,255,0.10)', fg: 'rgba(255,255,255,0.82)' },
    ],
  },
  {
    id: 'pila',
    chip: 'PILA al día',
    gross: '$5.000.000',
    net: '$4.150.000',
    pctDisp: 83,
    pctPila: 0,
    pctRet: 10,
    pctRenta: 7,
    pills: [
      { label: 'PILA mes cubierta', bg: 'rgba(184, 242, 0, 0.16)', fg: '#B8F200' },
      { label: 'Retención −$500k', bg: 'var(--fin-deduct-dim)', fg: 'var(--fin-deduct)' },
      { label: 'Renta −$350k', bg: 'rgba(255,255,255,0.10)', fg: 'rgba(255,255,255,0.82)' },
    ],
  },
]

export default function O1Welcome() {
  const { navigate } = useAppStore()
  const [idx, setIdx] = useState(0)
  const sc = SCENARIOS[idx]

  return (
    <div className="ob-screen" style={{ gap: 18, justifyContent: 'space-between' }}>
      {/* Top brand bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <QuadraLogo size={28} color="var(--txt)" />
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
          Colombia · COP
        </span>
      </div>

      {/* Interactive Animated Bento Showcase */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Scenario Switcher Pills */}
        <div
          role="tablist"
          aria-label="Ejemplos de cálculo"
          style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}
        >
          {SCENARIOS.map((item, i) => {
            const active = i === idx
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setIdx(i)}
                style={{
                  border: '1px solid var(--border)',
                  background: active ? 'var(--txt)' : 'var(--card-bg, #FFFFFF)',
                  color: active ? 'var(--txt-inv)' : 'var(--txt-2)',
                  fontSize: 11.5,
                  fontWeight: 600,
                  padding: '6px 12px',
                  borderRadius: 9999,
                  cursor: 'pointer',
                  transition: 'all 160ms ease',
                }}
              >
                {item.chip}
              </button>
            )
          })}
        </div>

        {/* Stacked Obsidian Interactive Card */}
        <div style={{ position: 'relative', paddingTop: 10 }}>
          {/* Subtle back stack layer */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: 2,
              left: 16,
              right: 16,
              height: 36,
              borderRadius: 22,
              background: 'var(--volt)',
              opacity: 0.45,
            }}
          />

          <MotionDiv
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="hero-card"
            style={{ position: 'relative', zIndex: 1, padding: '20px 20px 18px' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <span className="hero-eye" style={{ margin: 0 }}>Lo que es tuyo hoy</span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: 'rgba(255,255,255,0.68)',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                De {sc.gross}
              </span>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <MotionDiv
                key={sc.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              >
                <div
                  style={{
                    fontSize: 'clamp(2rem, 8.8vw, 2.55rem)',
                    fontWeight: 700,
                    letterSpacing: '-0.04em',
                    lineHeight: 1.05,
                    color: '#FFFFFF',
                    fontVariantNumeric: 'tabular-nums',
                    marginBottom: 14,
                  }}
                >
                  {sc.net}
                </div>

                {/* Animated proportion bar */}
                <div style={{ display: 'flex', gap: 3, height: 6, marginBottom: 14 }}>
                  <div style={{ width: `${sc.pctDisp}%`, borderRadius: 99, background: '#B8F200', transition: 'width 320ms cubic-bezier(0.22, 1, 0.36, 1)' }} />
                  {sc.pctPila > 0 && (
                    <div style={{ width: `${sc.pctPila}%`, borderRadius: 99, background: '#FBBF24', transition: 'width 320ms cubic-bezier(0.22, 1, 0.36, 1)' }} />
                  )}
                  {sc.pctRet > 0 && (
                    <div style={{ width: `${sc.pctRet}%`, borderRadius: 99, background: '#F87171', transition: 'width 320ms cubic-bezier(0.22, 1, 0.36, 1)' }} />
                  )}
                  <div style={{ width: `${sc.pctRenta}%`, borderRadius: 99, background: 'rgba(255,255,255,0.45)', transition: 'width 320ms cubic-bezier(0.22, 1, 0.36, 1)' }} />
                </div>

                {/* Floating breakdown pills */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {sc.pills.map((pill) => (
                    <span
                      key={pill.label}
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        padding: '4px 9px',
                        borderRadius: 9999,
                        background: pill.bg,
                        color: pill.fg,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {pill.label}
                    </span>
                  ))}
                </div>
              </MotionDiv>
            </AnimatePresence>
          </MotionDiv>
        </div>
      </div>

      {/* Editorial Copy */}
      <div>
        <h1
          style={{
            fontSize: 'clamp(2rem, 8.6vw, 2.55rem)',
            fontWeight: 700,
            letterSpacing: '-0.04em',
            lineHeight: 1.04,
            color: 'var(--txt)',
            margin: '0 0 10px',
          }}
        >
          Tu plata{' '}
          <span
            style={{
              background: 'var(--volt)',
              color: '#0B0F14',
              padding: '0 8px',
              borderRadius: 10,
              display: 'inline-block',
            }}
          >
            por fin cuadra.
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
          Toca los ejemplos arriba y mira cómo Quadra separa PILA, retención y renta al instante.
        </p>
      </div>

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
    </div>
  )
}
