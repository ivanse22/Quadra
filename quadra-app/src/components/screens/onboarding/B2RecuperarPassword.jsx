import { useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { useAppStore } from '../../../store/useAppStore'
import StatusCard from '../../ui/StatusCard'

export default function B2RecuperarPassword() {
  const { navigate } = useAppStore()

  const [email, setEmail]     = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent]       = useState(false)
  const [error, setError]     = useState(null)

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
                  className={`q-input${error === 'notfound' ? ' err' : ''}`}
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(null) }}
                  placeholder="tu@correo.com"
                  autoComplete="email"
                  required
                />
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
                {loading ? 'Enviando...' : 'Enviar instrucciones'}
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
