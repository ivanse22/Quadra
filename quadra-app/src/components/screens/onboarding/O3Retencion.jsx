import { useState } from 'react'
import { motion } from 'motion/react'
import { useAppStore } from '../../../store/useAppStore'
import haptic from '../../../lib/haptics'
import ContextualHelp from '../../ui/ContextualHelp'

const MotionDiv = motion.div

// Opciones para Régimen Ordinario / No lo tengo claro
const OPTIONS_ORDINARIO = [
  { id: 11, tipo_ingreso: 'honorarios', title: '11%',                    desc: 'Honorarios o comisiones — si ya declaras renta' },
  { id: 10, tipo_ingreso: 'honorarios', title: '10%',                    desc: 'Honorarios o comisiones — si aún no declaras renta' },
  { id: 4,  tipo_ingreso: 'servicios',  title: '4%',                     desc: 'Servicios generales — si ya declaras renta' },
  { id: 6,  tipo_ingreso: 'servicios',  title: '6%',                     desc: 'Servicios generales — si aún no declaras renta' },
  { id: 0,  tipo_ingreso: 'honorarios', title: 'No me retienen / No sé', desc: 'Lo reviso después en Mi Cuenta' },
]

// Opciones para Régimen Simple (ingresos anuales → tarifa)
const OPTIONS_SIMPLE = [
  { id: 2.0, tipo_ingreso: 'honorarios', title: 'Menos de $89 millones', desc: 'Tarifa estimada: 2%' },
  { id: 2.8, tipo_ingreso: 'honorarios', title: 'Entre $89M y $214M',    desc: 'Tarifa estimada: 2.8%' },
  { id: 3.3, tipo_ingreso: 'honorarios', title: 'Más de $214 millones',  desc: 'Tarifa estimada: 3.3% o más' },
  { id: 2.0, tipo_ingreso: 'honorarios', title: 'Prefiero no decirlo',   desc: 'Configuro mi tarifa manualmente' },
]

export default function O3Retencion() {
  const { navigate, setProfile, profile } = useAppStore()
  const isSimple = profile.regimen === 'simple'
  const options  = isSimple ? OPTIONS_SIMPLE : OPTIONS_ORDINARIO

  const [selectedIdx, setSelectedIdx] = useState(null)

  const handleContinue = () => {
    if (selectedIdx === null) return
    const chosen = options[selectedIdx]
    setProfile({
      retencion: chosen.id,
      tipo_ingreso: chosen.tipo_ingreso || profile.tipo_ingreso || 'honorarios',
    })
    navigate('O4')
  }

  const selectedOption = selectedIdx !== null ? options[selectedIdx] : null
  const previewNet = selectedOption
    ? Math.round(3000000 * (1 - selectedOption.id / 100))
    : null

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
            Paso 2 de 3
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
            66%
          </span>
        </div>
        <div style={{ height: 6, borderRadius: 9999, background: 'var(--surf-2)', overflow: 'hidden' }}>
          <div style={{ width: '66%', height: '100%', borderRadius: 9999, background: '#B8F200', transition: 'width 350ms var(--ease-smooth-out, cubic-bezier(0.22, 1, 0.36, 1))' }} />
        </div>
      </MotionDiv>

      <div className="ob-screen-main" style={{ gap: 12 }}>
        <MotionDiv
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
        >
          <p style={{ fontSize: 14, color: 'var(--txt-2)', lineHeight: 1.45, margin: 0 }}>
            {isSimple
              ? 'Estima tus ingresos anuales para calcular tu tarifa del Régimen Simple. Puedes ajustarlo después.'
              : 'Tu cliente descuenta este porcentaje antes de transferirte. Lo encuentras en tu factura o contrato.'}
          </p>
        </MotionDiv>

        {!isSimple && (
          <ContextualHelp
            term="¿Qué es la retención?"
            explanation="La retención es un descuento que tu cliente le paga a la DIAN en tu nombre. No es una multa ni un gasto extra — es parte del impuesto que de todas formas deberías pagar."
          />
        )}

        <div className="ob-options" role="radiogroup" aria-label={isSimple ? 'Ingresos anuales' : 'Porcentaje de retención'} style={{ marginTop: 4 }}>
          {options.map((opt, i) => {
            const isSelected = selectedIdx === i
            return (
              <MotionDiv
                key={opt.title}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  data-state={isSelected ? 'checked' : 'unchecked'}
                  className={`ob-option q-opt-card t-btn-press ${isSelected ? 'selected is-selected' : ''}`}
                  onClick={() => { haptic.selection(); setSelectedIdx(i) }}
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
              </MotionDiv>
            )
          })}
        </div>

        {previewNet !== null && (
          <div
            className="ctx-help-body"
            style={{
              marginTop: 4,
              fontWeight: 500,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            Por cada $3.000.000 recibes ~${previewNet.toLocaleString('es-CO')} antes de PILA
          </div>
        )}
      </div>

      <div className="ob-screen-actions" style={{ paddingTop: 8 }}>
        <button
          type="button"
          className="btn btn-primary btn-full t-btn-press"
          onClick={handleContinue}
          disabled={selectedIdx === null}
        >
          Continuar
        </button>
      </div>
    </div>
  )
}
