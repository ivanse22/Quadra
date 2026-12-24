import { useState } from 'react'
import { motion } from 'motion/react'
import { useAppStore } from '../../../store/useAppStore'
import { supabase } from '../../../lib/supabase'
import StatusCard from '../../ui/StatusCard'
import AnimatedNumber from '../../ui/AnimatedNumber'
import SlideToConfirm from '../../ui/SlideToConfirm'
import { IconBuildingBank, IconSend, IconSmartphone } from '../../ui/Icons'

const MotionDiv = motion.div

const CONNECT_OPTIONS = [
  { id: 'bancolombia', label: 'Bancolombia', Icon: IconBuildingBank },
  { id: 'nequi',       label: 'Nequi',       Icon: IconSmartphone  },
  { id: 'wise',        label: 'Wise',        Icon: IconSend        },
  { id: 'later',       label: 'Después',     Icon: null            },
]

export default function O5Resultado() {
  const { switchTab, navigate, profile, session, setPaymentDraft } = useAppStore()
  const [connectChoice, setConnectChoice] = useState(null)

  const firstName = (profile.name || 'tú').split(' ')[0]

  const regimenLabel =
    profile.regimen === 'simple'  ? 'Régimen Simple' :
    profile.regimen === 'unclear' ? 'Régimen por definir' :
                                    'Régimen Ordinario'

  const retencionLabel =
    profile.retencion === 0 || profile.retencion === undefined
      ? 'Sin retención'
      : `Retención ${profile.retencion}%`

  const pilaLabel =
    profile.pila === 'auto'   ? 'Salud y pensión automático' :
    profile.pila === 'manual' ? 'Salud y pensión manual' :
                                'Sin cotización activa'

  const saveProfile = async () => {
    if (session && !session.mock && session.user?.id) {
      const { error } = await supabase.from('profiles').upsert({
        id:            session.user.id,
        name:          profile.name,
        regimen:       profile.regimen,
        tipo_ingreso:  profile.tipo_ingreso,
        es_declarante: profile.es_declarante,
        retencion:     profile.retencion,
        pila:          profile.pila,
        updated_at:    new Date().toISOString(),
      })
      if (error) console.error('[Quadra] O5 upsert profile:', error.message)
    }
  }

  const handleExplore = async () => {
    await saveProfile()
    switchTab(0)
  }

  const handleConnect = async () => {
    await saveProfile()
    if (connectChoice === 'wise') {
      setPaymentDraft({ currency: 'USD', method: 'Wise' })
    } else if (connectChoice === 'bancolombia' || connectChoice === 'nequi') {
      setPaymentDraft({ currency: 'COP', method: 'Transferencia' })
    }
    if (connectChoice === 'later' || !connectChoice) {
      navigate('I2')
    } else {
      navigate('C4')
    }
  }

  const selectedLabel = CONNECT_OPTIONS.find((o) => o.id === connectChoice)?.label

  return (
    <div className="ob-screen" style={{ gap: 14 }}>
      <StatusCard
        variant="success"
        eyebrow="Perfil listo"
        title={
          <>
            Todo quadra,{' '}
            <span style={{ color: '#B8F200' }}>{firstName}.</span>
          </>
        }
        description="Así quedó tu configuración inicial en Quadra."
        meta={
          <MotionDiv
            initial={{ opacity: 0, scale: 0.85, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 22 }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              color: '#B8F200',
              fontWeight: 700,
              fontSize: 12,
            }}
          >
            <AnimatedNumber value={100} format={(v) => `${Math.round(v)}%`} /> configurado
          </MotionDiv>
        }
        actions={
          <>
            <SlideToConfirm
              label={
                connectChoice && connectChoice !== 'later'
                  ? `Desliza para conectar ${selectedLabel}`
                  : 'Desliza para comenzar'
              }
              completedLabel="¡Listo!"
              onConfirm={handleConnect}
              variant="volt"
            />
            <button
              type="button"
              className="btn btn-ghost btn-full"
              onClick={handleExplore}
            >
              Ir al inicio
            </button>
            <p style={{ fontSize: 12, color: 'var(--txt-m)', textAlign: 'center', margin: '4px 0 0', lineHeight: 1.45 }}>
              Puedes cambiar esto cuando quieras en Mi Cuenta.
            </p>
          </>
        }
      >
        {/* Summary rows inside clean borderless card */}
        <MotionDiv
          className="card"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          {[regimenLabel, retencionLabel, pilaLabel].map((line, idx) => (
            <MotionDiv
              key={line}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2, delay: 0.14 + idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
              style={{ display: 'flex', alignItems: 'center', gap: 12 }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 8,
                  background: 'var(--fin-income-dim)',
                  color: 'var(--fin-income)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </span>
              <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--txt)', lineHeight: 1.35 }}>
                {line}
              </span>
            </MotionDiv>
          ))}
        </MotionDiv>

        {/* Conectar cuenta */}
        <div style={{ marginTop: 4 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--txt)', marginBottom: 10, textAlign: 'center' }}>
            ¿Conectar tu cuenta ahora?
          </div>
          <div
            role="radiogroup"
            aria-label="¿Conectar tu cuenta ahora?"
            style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}
          >
            {CONNECT_OPTIONS.map((opt, idx) => {
              const isSelected = connectChoice === opt.id
              const OptionIcon = opt.Icon
              return (
                <MotionDiv
                  key={opt.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, delay: 0.22 + idx * 0.04, ease: [0.22, 1, 0.36, 1] }}
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    className={`q-opt-card ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => setConnectChoice(opt.id)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      textAlign: 'center',
                    }}
                  >
                    <span style={{ color: isSelected ? 'var(--txt)' : 'var(--txt-2)', display: 'flex' }}>
                      {OptionIcon ? (
                        <OptionIcon size={22} />
                      ) : (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M17 8l4 4-4 4M3 12h18" />
                        </svg>
                      )}
                    </span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--txt)' }}>
                      {opt.label}
                    </span>
                  </button>
                </MotionDiv>
              )
            })}
          </div>
        </div>
      </StatusCard>
    </div>
  )
}
