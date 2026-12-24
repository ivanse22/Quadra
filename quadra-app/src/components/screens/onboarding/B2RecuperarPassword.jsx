import { useState, useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { supabase } from '../../../lib/supabase'
import haptic from '../../../lib/haptics'
import { useAppStore } from '../../../store/useAppStore'
import StatusCard from '../../ui/StatusCard'

const MotionDiv = motion.div

export default function B2RecuperarPassword() {
  const { navigate } = useAppStore()

  const [email, setEmail]     = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent]       = useState(false)
  const [error, setError]     = useState(null)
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

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      })

      if (resetError) {
        const msg = resetError.message?.toLowerCase() || ''
        if (msg.includes('user not found') || msg.includes('no user')) {
          setError('notfound')
        } else {
          setError('network')
        }
      } else {
        setSent(true)
      }
    } catch {
      setError('network')
    } finally {
      setLoading(false)
    }
  }

  const errorMsg = {
    notfound: 'No encontramos ese correo. ¿Seguro que es el que usaste para crear tu cuenta?',
    network:  'Sin conexión. Revisa tu red e intenta de nuevo.',
  }[error]

  return (
    <div className="ob-screen" style={{ gap: 14 }}>
      {!sent ? (
        <>
          <p style={{ fontSize: 14, color: 'var(--txt-2)', lineHeight: 1.45, margin: 0 }}>
            Escribe tu email y te enviamos las instrucciones para restablecer tu contraseña.
          </p>

          <div className="card" style={{ padding: 20 }}>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="field">
                <label className="field-label" htmlFor="b2-email">Email</label>
                <input
                  id="b2-email"
                  type="email"
                  className={`q-input${error === 'notfound' ? ` err${shaking ? ' t-shake' : ''}` : ''}`}
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(null); setShaking(false) }}
                  placeholder="tu@correo.com"
                  autoComplete="email"
                  required
                />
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
                  Enviar instrucciones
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
        </>
      ) : (
        <StatusCard
          variant="success"
          eyebrow="Recuperar acceso"
          title="Listo, revisa tu correo"
          description={`Enviamos las instrucciones a ${email}. Si no llega en unos minutos, revisa spam.`}
          meta={email}
          actions={
            <button type="button" className="btn btn-primary btn-full" onClick={() => navigate('B1')}>
              Volver a iniciar sesión
            </button>
          }
        />
      )}
    </div>
  )
}
