import { useState } from 'react'
import { useAppStore } from '../../../store/useAppStore'
import haptic from '../../../lib/haptics'
import { IconBuildingBank, IconCreditCard, IconSend, IconSmartphone } from '../../ui/Icons'

const banks = [
  { id: 'bancolombia', name: 'Bancolombia', Icon: IconBuildingBank },
  { id: 'davivienda',  name: 'Davivienda',  Icon: IconBuildingBank },
  { id: 'bbva',        name: 'BBVA',         Icon: IconBuildingBank },
  { id: 'nequi',       name: 'Nequi',        Icon: IconSmartphone  },
  { id: 'daviplata',   name: 'Daviplata',    Icon: IconCreditCard  },
  { id: 'wise',        name: 'Wise',         Icon: IconSend        },
  { id: 'paypal',      name: 'PayPal',       Icon: IconSend        },
  { id: 'other',       name: 'Otro banco',   Icon: IconBuildingBank },
]

export default function C4AgregarCuenta() {
  const { navigate, switchTab, showToast } = useAppStore()
  const [selected, setSelected] = useState(null)
  const [notifyEmail, setNotifyEmail] = useState('')
  const [notifySent, setNotifySent] = useState(false)

  const isUnsupported = selected === 'other'
  const selectedBank = banks.find(b => b.id === selected)

  const handleNotify = () => {
    // In a real app: POST to backend with email + platform
    setNotifySent(true)
    showToast({ type: 'success', message: 'Te avisaremos cuando esté disponible.' })
  }

  return (
    <div className="q-body-inner">
      <p style={{ fontSize: 'var(--type-body)', color: 'var(--txt-2)', margin: 0, lineHeight: 1.45 }}>
        Selecciona tu banco o billetera para conectar tu cuenta.
      </p>

      <div
        role="radiogroup"
        aria-label="Selecciona una cuenta"
        style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}
      >
        {banks.map((b) => {
          const isSelected = selected === b.id
          return (
            <button
              type="button"
              role="radio"
              aria-checked={isSelected}
              data-state={isSelected ? 'checked' : 'unchecked'}
              key={b.id}
              className={`q-opt-card t-btn-press${isSelected ? ' is-selected' : ''}`}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 10,
                minHeight: 108,
                position: 'relative',
              }}
              onClick={() => { haptic.selection(); setSelected(b.id); setNotifySent(false) }}
            >
              <span
                className="t-radio-circle"
                aria-hidden="true"
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 13,
                  background: isSelected ? '#B8F200' : 'var(--surf-2)',
                  color: isSelected ? '#0B0F14' : 'var(--txt)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: isSelected ? 'scale(1.06)' : 'scale(1)',
                  transition: 'background 150ms var(--ease-smooth-out, cubic-bezier(0.22, 1, 0.36, 1)), color 150ms ease, transform 200ms var(--ease-bounce, cubic-bezier(0.34, 1.36, 0.64, 1))',
                }}
              >
                <b.Icon size={22} />
              </span>
              <span
                style={{
                  fontSize: 'var(--type-body-strong)',
                  fontWeight: 600,
                  color: 'var(--txt)',
                  letterSpacing: '-0.01em',
                  textAlign: 'center',
                  lineHeight: 1.25,
                }}
              >
                {b.name}
              </span>
              {b.id === 'other' && (
                <span
                  style={{
                    position: 'absolute',
                    top: 8,
                    right: 8,
                    fontSize: 'var(--type-meta)',
                    fontWeight: 600,
                    background: 'var(--surf-2)',
                    color: 'var(--txt-2)',
                    padding: '2px 8px',
                    borderRadius: 9999,
                    lineHeight: 1.3,
                  }}
                >
                  Próximo
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* E4.4 — Plataforma no soportada */}
      {isUnsupported && (
        <div className="card" style={{ padding: 20 }}>
          <div className="card-title" style={{ color: 'var(--txt)', marginBottom: 6 }}>
            Esta plataforma aún no está disponible
          </div>
          <p style={{ fontSize: 'var(--type-body)', color: 'var(--txt-2)', lineHeight: 1.48, margin: '0 0 16px' }}>
            Déjanos tu correo y te avisamos en cuanto la agreguemos. Puedes seguir usando Quadra sin conectar una cuenta.
          </p>
          {notifySent ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '12px 14px',
                borderRadius: 14,
                background: 'var(--fin-income-dim)',
                color: 'var(--fin-income)',
                fontSize: 'var(--type-label)',
                fontWeight: 600,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 8,
                  background: 'var(--fin-income)',
                  color: '#FFFFFF',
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
              Listo — te avisamos cuando esté disponible.
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="q-input"
                type="email"
                placeholder="tu@email.com"
                value={notifyEmail}
                onChange={e => setNotifyEmail(e.target.value)}
                style={{ flex: 1, minWidth: 0 }}
              />
              <button
                type="button"
                className="btn btn-secondary t-btn-press"
                style={{ flexShrink: 0 }}
                onClick={handleNotify}
                disabled={!notifyEmail.includes('@')}
              >
                Avisarme
              </button>
            </div>
          )}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button
          type="button"
          className="btn btn-primary btn-full t-btn-press"
          disabled={!selected || isUnsupported}
          onClick={() => navigate('C4C')}
        >
          {isUnsupported ? 'Plataforma no disponible' : `Conectar ${selectedBank?.name || 'cuenta'}`}
        </button>

        {isUnsupported && (
          <button type="button" className="btn btn-ghost btn-full t-btn-press" onClick={() => switchTab(0)}>
            Continuar sin conectar
          </button>
        )}
      </div>
    </div>
  )
}
