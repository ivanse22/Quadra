import { useState } from 'react'
import { supabase } from '../../../lib/supabase'
import { useAppStore } from '../../../store/useAppStore'

export default function O1CreaCuenta() {
  const { navigate, setProfile, showToast } = useAppStore()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const trimmedName = name.trim()
    const trimmedEmail = email.trim().toLowerCase()

    try {
      const { data, error: authError } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: { data: { name: trimmedName, full_name: trimmedName } },
      })

      if (authError) {
        const msg = authError.message?.toLowerCase() || ''
        if (msg.includes('already') || msg.includes('registered') || msg.includes('exists')) {
          setError('exists')
        } else if (msg.includes('password') && msg.includes('6')) {
          setError('weak')
        } else {
          setError('network')
        }
        return
      }

      setProfile({ name: trimmedName })

      if (data?.session) {
        navigate('O2')
        return
      }

      showToast({
        type: 'info',
        message: 'Revisa tu bandeja y confirma el correo. Luego inicia sesión para continuar.',
      })
      navigate('B1')
    } catch {
      setError('network')
    } finally {
      setLoading(false)
    }
  }

  const errorMsg = {
    exists: 'Ese correo ya está registrado. Inicia sesión o usa otro email.',
    weak: 'La contraseña debe tener al menos 6 caracteres.',
    network: 'No se pudo completar el registro. Revisa tu conexión e inténtalo de nuevo.',
  }[error]

  return (
    <div className="ob-screen" style={{ gap: 14 }}>
      <p style={{ fontSize: 14, color: 'var(--txt-2)', lineHeight: 1.45, margin: 0 }}>
        Nombre, correo y contraseña. Luego afinamos tu perfil fiscal.
      </p>

      <div className="card" style={{ padding: 20 }}>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="field">
            <label className="field-label" htmlFor="o1c-name">Nombre</label>
            <input
              id="o1c-name"
              type="text"
              className="q-input"
              value={name}
              onChange={(e) => { setName(e.target.value); setError(null) }}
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
              className={`q-input${error === 'exists' ? ' err' : ''}`}
              value={email}
              onChange={(e) => { setEmail(e.target.value); setError(null) }}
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
                className={`q-input${error === 'weak' ? ' err' : ''}`}
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(null) }}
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
            {loading ? 'Creando cuenta...' : 'Continuar'}
          </button>
        </form>
      </div>

      <div style={{ marginTop: 'auto', paddingTop: 4, display: 'flex', justifyContent: 'center' }}>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => navigate('B1')}
        >
          ¿Ya tienes cuenta? Iniciar sesión
        </button>
      </div>
    </div>
  )
}
