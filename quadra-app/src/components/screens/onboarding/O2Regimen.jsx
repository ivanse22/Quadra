import { useState } from 'react'
import { motion } from 'motion/react'
import { useAppStore } from '../../../store/useAppStore'

const MotionDiv = motion.div

const OPTIONS = [
  { id: 'ordinario', title: 'Régimen Ordinario', desc: 'Me retienen un porcentaje de cada pago antes de recibirlo' },
  { id: 'simple',    title: 'Régimen Simple',    desc: 'Pago mis impuestos directo a la DIAN cada dos meses' },
  { id: 'unclear',   title: 'No lo tengo claro', desc: 'Quadra me ayuda a entenderlo más adelante' },
]

export default function O2Regimen() {
  const { navigate, setProfile, profile } = useAppStore()
  const [selected, setSelected] = useState(profile.regimen || null)
  const [showError, setShowError] = useState(false)

  const handleContinue = () => {
    if (!selected) { setShowError(true); return }
    setProfile({ regimen: selected })
    navigate('O3')
  }

  return (
    <div className="ob-screen" style={{ gap: 16 }}>
      {/* Progreso DS v2 */}
      <div style={{ flexShrink: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--txt-m)' }}>
            Paso 1 de 3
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
            33%
          </span>
        </div>
        <div style={{ height: 6, borderRadius: 9999, background: 'var(--surf-2)', overflow: 'hidden' }}>
          <div style={{ width: '33%', height: '100%', borderRadius: 9999, background: '#B8F200', transition: 'width 260ms var(--ease-out)' }} />
        </div>
      </div>

      <div className="ob-screen-main" style={{ gap: 14 }}>
        <p style={{ fontSize: 14, color: 'var(--txt-2)', lineHeight: 1.45, margin: 0 }}>
          Así Quadra sabe cómo calcular tus descuentos cada vez que recibes un pago.
        </p>

        <div className="ob-options" role="radiogroup" aria-label="¿Cómo tributas?">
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
                  onClick={() => { setSelected(opt.id); setShowError(false) }}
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
              </MotionDiv>
            )
          })}
        </div>

        {showError && (
          <div
            role="alert"
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 8,
              padding: '10px 12px',
              borderRadius: 14,
              background: 'var(--fin-deduct-dim)',
              color: 'var(--fin-deduct)',
              fontSize: 13,
              fontWeight: 500,
              lineHeight: 1.4,
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 1 }}>
              <circle cx="12" cy="12" r="9" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>Elige una opción para continuar. Si no estás seguro, selecciona la última.</span>
          </div>
        )}
      </div>

      <div className="ob-screen-actions" style={{ paddingTop: 8 }}>
        <button type="button" className="btn btn-primary btn-full" onClick={handleContinue}>
          Continuar
        </button>
      </div>
    </div>
  )
}
