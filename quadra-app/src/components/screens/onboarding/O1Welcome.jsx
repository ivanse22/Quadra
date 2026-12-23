import { useAppStore } from '../../../store/useAppStore'
import { QuadraLogo } from '../../ui/Icons'
import heroImg from '../../../assets/hero-ob.jpg'

export default function O1Welcome() {
  const { navigate } = useAppStore()

  return (
    <div className="ob-screen" style={{ gap: 16 }}>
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
            padding: '4px 10px',
            borderRadius: 9999,
          }}
        >
          Colombia · COP
        </span>
      </div>

      {/* Borderless rounded hero image */}
      <div
        style={{
          borderRadius: 24,
          overflow: 'hidden',
          boxShadow: 'var(--shadow-sm)',
          flexShrink: 0,
        }}
      >
        <img
          src={heroImg}
          alt="Bienvenido a Quadra"
          style={{
            width: '100%',
            aspectRatio: '16/10',
            maxHeight: 200,
            objectFit: 'cover',
            objectPosition: 'center',
          }}
        />
      </div>

      {/* Obsidian Hero Card */}
      <div className="hero-card" style={{ flexShrink: 0 }}>
        <h1
          style={{
            fontSize: 'clamp(1.95rem, 8.2vw, 2.45rem)',
            fontWeight: 700,
            letterSpacing: '-0.035em',
            lineHeight: 1.06,
            color: '#FFFFFF',
            margin: '0 0 10px',
          }}
        >
          Tu plata
          <br />
          <span style={{ color: '#B8F200' }}>por fin cuadra.</span>
        </h1>

        <p
          style={{
            fontSize: 14,
            color: 'rgba(255, 255, 255, 0.72)',
            lineHeight: 1.48,
            margin: 0,
          }}
        >
          Registra lo que te pagaron. Quadra separa PILA, retención y renta al instante para mostrarte lo que realmente es tuyo.
        </p>
      </div>

      {/* CTAs */}
      <div
        style={{
          marginTop: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          className="btn btn-primary btn-full"
          onClick={() => navigate('O1C')}
        >
          Empezar →
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-full"
          onClick={() => navigate('B1')}
        >
          Ya tengo cuenta
        </button>
      </div>
    </div>
  )
}
