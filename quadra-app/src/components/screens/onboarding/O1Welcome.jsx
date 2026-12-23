import { useAppStore } from '../../../store/useAppStore'
import { QuadraLogo } from '../../ui/Icons'

export default function O1Welcome() {
  const { navigate } = useAppStore()

  return (
    <div
      className="ob-screen ob-welcome-volt"
      style={{
        minHeight: '100%',
        background: 'var(--volt)',
        color: 'var(--volt-on)',
        padding: '32px 22px 26px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 24,
      }}
    >
      {/* Top brand mark + minimal preview badge */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <QuadraLogo size={32} color="#0B0F14" />
          <span style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.03em', color: '#0B0F14' }}>
            quadra
          </span>
        </div>
        <span
          style={{
            fontSize: 11.5,
            fontWeight: 700,
            color: '#B8F200',
            background: '#0B0F14',
            padding: '5px 11px',
            borderRadius: 9999,
          }}
        >
          Colombia · COP
        </span>
      </div>

      {/* Editorial headline */}
      <div style={{ marginTop: 'auto', marginBottom: 8 }}>
        <h1
          style={{
            fontSize: 'clamp(2.35rem, 10vw, 3rem)',
            fontWeight: 700,
            letterSpacing: '-0.045em',
            lineHeight: 1.0,
            color: '#0B0F14',
            margin: '0 0 14px',
          }}
        >
          Tu plata
          <br />
          por fin cuadra.
        </h1>

        <p
          style={{
            fontSize: 15,
            fontWeight: 500,
            color: 'rgba(11, 15, 20, 0.76)',
            lineHeight: 1.45,
            margin: '0 0 22px',
            maxWidth: 310,
          }}
        >
          Registra lo que te pagaron. Quadra separa PILA, retención y renta al instante para mostrarte lo que realmente es tuyo.
        </p>

        {/* Compact Obsidian proof pill */}
        <div
          style={{
            background: '#0B0F14',
            color: '#FFFFFF',
            borderRadius: 20,
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            boxShadow: '0 14px 30px rgba(11, 15, 20, 0.18)',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
              <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.6)' }}>
                Disponible real
              </span>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  color: 'rgba(255, 255, 255, 0.78)',
                  background: 'rgba(255, 255, 255, 0.12)',
                  padding: '2px 7px',
                  borderRadius: 9999,
                }}
              >
                Ejemplo
              </span>
            </div>
            <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' }}>
              $2.592.000
            </div>
          </div>
          <span
            style={{
              fontSize: 11.5,
              fontWeight: 700,
              color: '#0B0F14',
              background: '#B8F200',
              padding: '5px 10px',
              borderRadius: 9999,
            }}
          >
            79% libre
          </span>
        </div>
      </div>

      {/* CTAs */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <button
          type="button"
          className="btn btn-full"
          style={{
            background: '#0B0F14',
            color: '#FFFFFF',
            height: 52,
            borderRadius: 9999,
            fontWeight: 700,
            fontSize: 15,
            border: 'none',
          }}
          onClick={() => navigate('O1C')}
        >
          Empezar →
        </button>
        <button
          type="button"
          className="btn btn-full"
          style={{
            background: 'rgba(11, 15, 20, 0.08)',
            color: '#0B0F14',
            height: 48,
            borderRadius: 9999,
            fontWeight: 600,
            fontSize: 14,
            border: 'none',
          }}
          onClick={() => navigate('B1')}
        >
          Ya tengo cuenta
        </button>
      </div>
    </div>
  )
}
