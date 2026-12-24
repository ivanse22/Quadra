import { useState, useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { supabase } from '../../../lib/supabase'
import haptic from '../../../lib/haptics'
import { useAppStore } from '../../../store/useAppStore'

const MotionDiv = motion.div

export default function O1CreaCuenta() {
  const { navigate, setProfile, setSession, showToast } = useAppStore()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [errorDetail, setErrorDetail] = useState('')
  const [shaking, setShaking] = useState(false)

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

  const enterDemoOnboarding = (trimmedName, trimmedEmail) => {
    const cleanEmail = trimmedEmail || 'demo@quadra.app'
    setSession({ mock: true, user: { id: 'demo-user', email: cleanEmail } })
    setProfile({ name: trimmedName || cleanEmail.split('@')[0], email: cleanEmail })
    showToast({ type: 'info', message: 'Cuenta demo creada para probar Quadra' })
    navigate('O2')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setErrorDetail('')
    const trimmedName = name.trim()
    const trimmedEmail = email.trim().toLowerCase()

    if (!trimmedName) {
      setError('name')
      return
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('invalid_email')
      return
    }
    if (password.length < 6) {
      setError('weak')
      return
    }

    setLoading(true)

    try {
      const { data, error: authError } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: { data: { name: trimmedName, full_name: trimmedName } },
      })

      if (authError) {
        const msg = authError.message || ''
        if (/already registered|already exists/i.test(msg)) {
          setError('exists')
        } else if (/password/i.test(msg)) {
          setError('weak')
        } else if (/network|fetch/i.test(msg)) {
          setError('network')
        } else {
          setErrorDetail(msg)
          setError('generic')
        }
        return
      }

      if (!data?.session) {
        setError('confirm_email')
        return
      }

      setProfile({ name: trimmedName, email: trimmedEmail })
      navigate('O2')
    } catch {
      setError('network')
    } finally {
      setLoading(false)
    }
  }

  const errorMsg = {
    name:          'Ingresa tu nombre para continuar.',
    invalid_email: 'Ingresa un correo válido.',
    exists:        'Ese correo ya está registrado. Inicia sesión o usa otro email.',
    weak:          'La contraseña debe tener al menos 6 caracteres.',
    confirm_email: 'Te enviamos un correo de confirmación. Confirma tu cuenta para continuar.',
    network:       'No se pudo completar el registro. Revisa tu conexión e inténtalo de nuevo.',
    generic:       errorDetail || 'No se pudo completar el registro. Intenta de nuevo.',
  }[error]

  return (
    <div className="ob-screen" style={{ gap: 14 }}>
      <p style={{ fontSize: 14, color: 'var(--txt-2)', lineHeight: 1.45, margin: 0 }}>
        Nombre, correo y contraseña. Luego afinamos tu perfil fiscal.
      </p>

      <div className="card" style={{ padding: 20 }}>
        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="field">
            <label className="field-label" htmlFor="o1c-name">Nombre</label>
            <input
              id="o1c-name"
              type="text"
              className={`q-input${error === 'name' ? ` err${shaking ? ' t-shake' : ''}` : ''}`}
              value={name}
              onChange={(e) => { setName(e.target.value); setError(null); setShaking(false) }}
              placeholder="Cómo te llamamos"
              autoComplete="name"
              required
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="o1c-email">Correo</label>
            <input
              id="o1c-email"
              type="email"
              className={`q-input${(error === 'exists' || error === 'invalid_email') ? ` err${shaking ? ' t-shake' : ''}` : ''}`}
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(null); setShaking(false) }}
              placeholder="tu@correo.com"
              autoComplete="email"
              required
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="o1c-pwd">Contraseña</label>
            <div style={{ position: 'relative' }}>
              <input
                id="o1c-pwd"
                type={showPwd ? 'text' : 'password'}
                className={`q-input${error === 'weak' ? ` err${shaking ? ' t-shake' : ''}` : ''}`}
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(null); setShaking(false) }}
                placeholder="Mínimo 6 caracteres"
                autoComplete="new-password"
                minLength={6}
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
              Continuar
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

      <div style={{ marginTop: 'auto', paddingTop: 4, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => navigate('B1')}
        >
          ¿Ya tienes cuenta? Iniciar sesión
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => enterDemoOnboarding(name.trim(), email.trim().toLowerCase())}
        >
          Probar en modo demo
        </button>
      </div>
    </div>
  )
}
