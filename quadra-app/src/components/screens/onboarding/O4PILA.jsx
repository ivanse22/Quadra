import { useState } from 'react'
import { motion } from 'motion/react'
import { useAppStore } from '../../../store/useAppStore'

const MotionDiv = motion.div

const OPTIONS = [
  { id: 'auto',   title: 'Quadra lo calcula solo',  desc: 'Cada pago que registres incluye tu reserva automática' },
  { id: 'manual', title: 'Yo decido cuánto apartar', desc: 'Tú eliges el monto cuando lo necesites' },
  { id: 'no',     title: 'Todavía no cotizo',        desc: 'Quadra te avisa cuando debas empezar' },
]

export default function O4PILA() {
  const { navigate, setProfile, profile } = useAppStore()
  const [selected, setSelected] = useState(profile.pila || null)

  const handleContinue = () => {
    if (!selected) return
    setProfile({ pila: selected })
    navigate('O5')
  }

  return (
    <div className="ob-screen" style={{ gap: 16 }}>
      {/* Progreso DS v2 */}
      <div style={{ flexShrink: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--txt-m)' }}>
            Paso 3 de 3
          </span>
          <span
            style={{
              background: 'var(--surf-2)',
              color: 'var(--txt)',
              borderRadius: 9999,
              padding: '3px 9px',
              fontSize: 11,
              fontWeight: 700,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            100%
          </span>
        </div>
        <div style={{ height: 6, borderRadius: 9999, background: 'var(--surf-2)', overflow: 'hidden' }}>
          <div style={{ width: '100%', height: '100%', borderRadius: 9999, background: '#B8F200', transition: 'width 260ms var(--ease-out)' }} />
        </div>
      </div>

      <div className="ob-screen-main" style={{ gap: 12 }}>
        <p style={{ fontSize: 14, color: 'var(--txt-2)', lineHeight: 1.45, margin: 0 }}>
          Quadra puede apartar lo necesario de cada pago para que llegues sin sorpresas a fin de mes.
        </p>

        <div className="ob-options" role="radiogroup" aria-label="¿Cómo manejas salud y pensión?" style={{ marginTop: 4 }}>
          {OPTIONS.map((opt, idx) => {
            const isSelected = selected === opt.id
            return (
              <MotionDiv
                key={opt.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={`ob-option q-opt-card ${isSelected ? 'selected is-selected' : ''}`}
                  onClick={() => setSelected(opt.id)}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: '50%',
                      flexShrink: 0,
                      marginTop: 1,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: isSelected ? '#B8F200' : 'var(--surf-2)',
                      color: '#0B0F14',
                      transition: 'background 150ms ease, transform 150ms ease',
                    }}
                  >
                    {isSelected && (
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--txt)', lineHeight: 1.3 }}>
                      {opt.title}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--txt-2)', lineHeight: 1.45, marginTop: 3 }}>
                      {opt.desc}
                    </div>
                  </div>
                </button>
                {opt.id === 'no' && isSelected && (
                  <div className="ctx-help-body" style={{ marginTop: 8 }}>
                    Si ganas más de $1.750.905 al mes, cotizar es obligatorio. Quadra te recuerda.
                  </div>
                )}
              </MotionDiv>
            )
          })}
        </div>
      </div>

      <div className="ob-screen-actions" style={{ paddingTop: 8 }}>
        <button
          type="button"
          className="btn btn-primary btn-full"
          onClick={handleContinue}
          disabled={selected === null}
        >
          Listo, ver mi perfil
        </button>
      </div>
    </div>
  )
}
