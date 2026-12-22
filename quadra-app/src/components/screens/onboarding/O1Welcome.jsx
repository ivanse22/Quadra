import { useAppStore } from '../../../store/useAppStore'
import { QuadraLogo } from '../../ui/Icons'
import heroImg from '../../../assets/hero-ob.jpg'

export default function O1Welcome() {
  const { navigate } = useAppStore()

  return (
    <div className="ob-screen" style={{ gap: 16 }}>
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
            maxHeight: 220,
            objectFit: 'cover',
            objectPosition: 'center',
          }}
        />
      </div>

      {/* Obsidian Hero Card */}
      <div className="hero-card" style={{ flexShrink: 0 }}>
        <div style={{ marginBottom: 16 }}>
          <QuadraLogo size={32} color="#FFFFFF" />
        </div>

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
          Registra lo que te pagaron. Quadra calcula lo que realmente es tuyo.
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
