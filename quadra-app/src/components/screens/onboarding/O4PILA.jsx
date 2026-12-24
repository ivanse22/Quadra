import { useState } from 'react'
import { motion } from 'motion/react'
import { useAppStore } from '../../../store/useAppStore'
import haptic from '../../../lib/haptics'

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
      <MotionDiv
        style={{ flexShrink: 0 }}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      >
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
          <div style={{ width: '100%', height: '100%', borderRadius: 9999, background: '#B8F200', transition: 'width 350ms var(--ease-smooth-out, cubic-bezier(0.22, 1, 0.36, 1))' }} />
        </div>
      </MotionDiv>

      <div className="ob-screen-main" style={{ gap: 12 }}>
        <MotionDiv
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
        >
          <p style={{ fontSize: 14, color: 'var(--txt-2)', lineHeight: 1.45, margin: 0 }}>
            Quadra puede apartar lo necesario de cada pago para que llegues sin sorpresas a fin de mes.
          </p>
        </MotionDiv>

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
                  data-state={isSelected ? 'checked' : 'unchecked'}
                  className={`ob-option q-opt-card t-btn-press ${isSelected ? 'selected is-selected' : ''}`}
                  onClick={() => { haptic.selection(); setSelected(opt.id) }}
                >
                  <span
                    className="t-radio-circle"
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
                      transition: 'background 80ms var(--ease-smooth-out, cubic-bezier(0.22, 1, 0.36, 1)), transform 180ms var(--ease-bounce, cubic-bezier(0.34, 1.36, 0.64, 1))',
                    }}
                  >
                    {isSelected && (
                      <span
                        className="t-radio-dot"
                        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                      >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </span>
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
                    Como independiente cotizas sobre el <strong>40% de tus ingresos</strong> (IBC). Si ese 40% supera 1 salario mínimo ($1.750.905 — es decir, si facturas más de ~$4.377.000 al mes), cotizar salud y pensión es obligatorio. Quadra te avisa cuando te acerques.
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
          className="btn btn-primary btn-full t-btn-press"
          onClick={handleContinue}
          disabled={selected === null}
        >
          Listo, ver mi perfil
        </button>
      </div>
    </div>
  )
}
