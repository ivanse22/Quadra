import { useState, useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { supabase } from '../../../lib/supabase'
import haptic from '../../../lib/haptics'
import { useAppStore } from '../../../store/useAppStore'

const MotionDiv = motion.div

export default function B1Login() {
  const { navigate, loadUserData, switchTab, setSession, setProfile, profile, showToast } = useAppStore()

  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd]   = useState(false)
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState(null)
  const [errorDetail, setErrorDetail] = useState('')
  const [shaking, setShaking]   = useState(false)

  useEffect(() => {
    if (!error) return
    haptic.warning()
    const raf = requestAnimationFrame(() => {
      setShaking(false)
      requestAnimationFrame(() => setShaking(true))
    })
    const timer = setTimeout(() => setShaking(false), 320)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(timer)
    }
  }, [error])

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
    setErrorDetail('')

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('invalid_email')
      return
    }
    if (!password) {
      setError('empty_password')
      return
    }

    setLoading(true)

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({ email: trimmedEmail, password })

      if (authError) {
        const msg = authError.message || ''
        if (/invalid login credentials/i.test(msg)) {
          setError('credentials')
        } else if (/email not confirmed/i.test(msg)) {
          setError('unconfirmed')
        } else if (/network|fetch/i.test(msg)) {
          setError('network')
        } else {
          setErrorDetail(msg)
          setError('generic')
        }
        return
      }

      if (data?.session?.user?.id) {
        loadUserData(data.session.user.id)
      }
      switchTab(0)
    } catch {
      setError('network')
    } finally {
      setLoading(false)
    }
  }

  const errorMsg = {
    invalid_email:  'Ingresa un correo válido.',
    empty_password: 'Ingresa tu contraseña.',
    credentials:    'Correo o contraseña incorrectos. Verifica tus datos o recupérala.',
    unconfirmed:    'Tu correo aún no está confirmado. Revisa tu bandeja de entrada.',
    notfound:       'No encontramos esa cuenta. ¿Quieres crear una nueva?',
    password:       'Contraseña incorrecta. Puedes intentarlo de nuevo o recuperarla.',
    network:        'Sin conexión. Revisa tu red e intenta de nuevo.',
    generic:        errorDetail || 'No pudimos iniciar sesión. Intenta de nuevo.',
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
        <form onSubmit={handleLogin} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="field">
            <label className="field-label" htmlFor="b1-email">Email</label>
            <input
              id="b1-email"
              type="email"
              className={`q-input${(error === 'notfound' || error === 'invalid_email' || error === 'credentials') ? ` err${shaking ? ' t-shake' : ''}` : ''}`}
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(null); setShaking(false) }}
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
                className={`q-input${(error === 'password' || error === 'empty_password' || error === 'credentials') ? ` err${shaking ? ' t-shake' : ''}` : ''}`}
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(null); setShaking(false) }}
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

          <AnimatePresence initial={false}>
            {errorMsg && (
              <MotionDiv
                key="auth-error"
                role="alert"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 0 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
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
              </MotionDiv>
            )}
          </AnimatePresence>

          <button
            type="submit"
            className="btn btn-primary btn-full t-btn-press"
            disabled={loading}
            aria-busy={loading}
            style={{ marginTop: 4, position: 'relative' }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: 20,
                opacity: loading ? 0 : 1,
                transform: loading ? 'scale(0.6)' : 'scale(1)',
                filter: loading ? 'blur(2px)' : 'blur(0px)',
                transition: 'opacity 200ms ease-in-out, transform 200ms ease-in-out, filter 200ms ease-in-out',
              }}
            >
              Entrar
            </span>
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                display: 'grid',
                placeItems: 'center',
                opacity: loading ? 1 : 0,
                transform: loading ? 'scale(1)' : 'scale(0.6)',
                filter: loading ? 'blur(0px)' : 'blur(2px)',
                transition: 'opacity 200ms ease-in-out, transform 200ms ease-in-out, filter 200ms ease-in-out',
                pointerEvents: 'none',
              }}
            >
              <span
                className="spin"
                style={{
                  width: 16,
                  height: 16,
                  borderColor: 'rgba(11, 15, 20, 0.2)',
                  borderTopColor: 'currentColor',
                }}
              />
            </span>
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
        <button
          type="button"
          className="btn btn-ghost btn-full"
          onClick={() => enterDemoSession(email)}
        >
          Probar en modo demo
        </button>
      </div>
    </div>
  )
}
