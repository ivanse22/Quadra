import { useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { useAppStore } from '../../../store/useAppStore'

export default function B1Login() {
  const { navigate, loadUserData, switchTab, setSession, setProfile, profile, showToast } = useAppStore()

  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd]   = useState(false)
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState(null)

  const enterDemoSession = (rawEmail) => {
    const cleanEmail = rawEmail.trim().toLowerCase() || 'demo@quadra.app'
    const fallbackName = cleanEmail.split('@')[0] || 'Usuario'
    setSession({ mock: true, user: { id: 'demo-user', email: cleanEmail } })
    setProfile({
      email: cleanEmail,
      name: profile?.name && profile.name !== 'Valentina Gómez' ? profile.name : fallbackName,
    })
    showToast({ type: 'info', message: `Acceso demo activo (${cleanEmail})` })
    switchTab(0)
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password })

      if (authError) {
        enterDemoSession(email)
        return
      }

      if (data?.session?.user?.id) {
        loadUserData(data.session.user.id)
      }
      switchTab(0)
    } catch {
      enterDemoSession(email)
    } finally {
      setLoading(false)
    }
  }

  const errorMsg = {
    notfound: 'No encontramos esa cuenta. ¿Quieres crear una nueva?',
    password: 'Contraseña incorrecta. Puedes intentarlo de nuevo o recuperarla.',
    network:  'Sin conexión. Revisa tu red e intenta de nuevo.',
  }[error]

  return (
    <div
      className="ob-screen"
      style={{
        gap: 14,
        background: 'var(--bg, #FFFFFF)',
        minHeight: '100%',
        position: 'relative',
        zIndex: 2,
      }}
    >
      <div>
        <h1 className="ob-question" style={{ margin: '0 0 6px' }}>
          Bienvenido de nuevo.
        </h1>
        <p style={{ fontSize: 14, color: 'var(--txt-2)', lineHeight: 1.45, margin: 0 }}>
          Entra con tu email y contraseña de Quadra.
        </p>
      </div>

      <div className="card" style={{ padding: 20 }}>
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="field">
            <label className="field-label" htmlFor="b1-email">Email</label>
            <input
              id="b1-email"
              type="email"
              className={`q-input${error === 'notfound' ? ' err' : ''}`}
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(null) }}
              placeholder="tu@correo.com"
              autoComplete="email"
              required
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="b1-pwd">Contraseña</label>
            <div style={{ position: 'relative' }}>
              <input
                id="b1-pwd"
                type={showPwd ? 'text' : 'password'}
                className={`q-input${error === 'password' ? ' err' : ''}`}
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(null) }}
                placeholder="••••••••"
                autoComplete="current-password"
                style={{ paddingRight: 68 }}
                required
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                style={{
                  position: 'absolute',
                  right: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--txt-2)',
                  padding: '6px 8px',
                  lineHeight: 1,
                  fontSize: 13,
                  fontWeight: 600,
                }}
                aria-label={showPwd ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {showPwd ? 'Ocultar' : 'Ver'}
              </button>
            </div>
          </div>

          {errorMsg && (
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
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={loading}
            style={{ marginTop: 4 }}
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </div>

      <div style={{ marginTop: 'auto', paddingTop: 4, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button
          type="button"
          className="btn btn-secondary btn-full"
          onClick={() => navigate('O1C')}
        >
          ¿No tienes cuenta? Crear una
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-full"
          onClick={() => navigate('B2')}
        >
          Olvidé mi contraseña
        </button>
      </div>
    </div>
  )
}
