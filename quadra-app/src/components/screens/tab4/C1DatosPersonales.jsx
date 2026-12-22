import { useState, useRef } from 'react'
import { useAppStore } from '../../../store/useAppStore'
import { supabase } from '../../../lib/supabase'
import { getInitials } from '../../../lib/formatUtils'
import { IconInfo, IconMoon, IconSun } from '../../ui/Icons'

function SwitchPill({ checked, dark }) {
  const trackBg = checked ? (dark ? '#B8F200' : '#0B0F14') : 'var(--surf-3)'
  const thumbBg = checked && dark ? '#0B0F14' : '#FFFFFF'
  return (
    <span
      aria-hidden="true"
      style={{
        width: 44,
        height: 26,
        borderRadius: 9999,
        background: trackBg,
        position: 'relative',
        flexShrink: 0,
        transition: 'background 160ms cubic-bezier(0.16, 1, 0.3, 1)',
        display: 'inline-block',
      }}
    >
      <span
        style={{
          width: 20,
          height: 20,
          borderRadius: '50%',
          background: thumbBg,
          position: 'absolute',
          top: 3,
          left: 3,
          boxShadow: '0 1px 3px rgba(11, 15, 20, 0.18)',
          transform: checked ? 'translateX(18px)' : 'translateX(0)',
          transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      />
    </span>
  )
}

export default function C1DatosPersonales() {
  const { navigate, profile, session, setSession, navigateRoot, showToast, theme, toggleTheme, wireframeMode, toggleWireframeMode, setProfile, alerts } = useAppStore()
  const activeAlerts = Object.values(alerts || {}).filter(Boolean).length
  const totalAlerts = Object.keys(alerts || {}).length || 5
  const isDark = theme === 'dark'
  const [isEditing, setIsEditing] = useState(false)
  const [showWireframeControl, setShowWireframeControl] = useState(false)
  const appearanceInfoTapsRef = useRef([])
  const appearanceInfoLongPressRef = useRef(null)

  const clearAppearanceInfoLongPress = () => {
    if (appearanceInfoLongPressRef.current != null) {
      clearTimeout(appearanceInfoLongPressRef.current)
      appearanceInfoLongPressRef.current = null
    }
  }

  const onAppearanceInfoPointerDown = () => {
    clearAppearanceInfoLongPress()
    appearanceInfoLongPressRef.current = window.setTimeout(() => {
      setShowWireframeControl(true)
      appearanceInfoLongPressRef.current = null
    }, 800)
  }

  const onAppearanceInfoPointerUp = () => {
    clearAppearanceInfoLongPress()
  }

  const onAppearanceInfoClick = () => {
    const now = Date.now()
    const next = appearanceInfoTapsRef.current.filter((t) => now - t < 3000)
    next.push(now)
    appearanceInfoTapsRef.current = next
    if (next.length >= 5) {
      setShowWireframeControl(true)
      appearanceInfoTapsRef.current = []
    }
  }

  const [form, setForm] = useState({
    name: profile.name || '',
    regimen: profile.regimen || 'ordinario',
    retencion: profile.retencion ?? 11,
    pila: profile.pila || 'auto',
    document: profile.document || '',
    es_declarante: profile.es_declarante ?? false,
  })

  const handleSave = () => {
    setProfile(form)
    showToast({ type: 'success', message: 'Perfil actualizado' })
    setIsEditing(false)
  }

  const handleCancel = () => {
    setForm({
      name: profile.name || '',
      regimen: profile.regimen || 'ordinario',
      retencion: profile.retencion ?? 11,
      pila: profile.pila || 'auto',
      document: profile.document || '',
      es_declarante: profile.es_declarante ?? false,
    })
    setIsEditing(false)
  }

  const regimenLabel = { simple: 'Régimen Simple', ordinario: 'Régimen Ordinario', unclear: 'Sin definir' }[profile.regimen] || 'Régimen Ordinario'

  const fields = [
    { label: 'Nombre', value: profile.name || 'Sin definir' },
    { label: 'Régimen', value: regimenLabel },
    { label: 'Retención habitual', value: `${profile.retencion ?? 11}%` },
    { label: 'PILA', value: { auto: 'Automático (IBC)', manual: 'Manual', no: 'No aplica' }[profile.pila] || 'Automático (IBC)' },
    { label: 'Declarante de renta', value: profile.es_declarante ? 'Sí (reserva activa)' : 'No (por umbral automático)' },
    { label: 'Email', value: session?.user?.email || 'Pendiente por conectar' },
    { label: 'NIT / Cédula', value: profile.document || 'Pendiente' },
  ]

  const handleSignOut = async () => {
    try {
      if (session?.mock) {
        setSession(null)
      } else {
        await supabase.auth.signOut()
        setSession(null)
      }
      showToast({ type: 'success', message: 'Sesión cerrada correctamente' })
    } catch (error) {
      console.error('Error cerrando sesión:', error)
      setSession(null)
    } finally {
      navigateRoot('B1')
    }
  }

  const fieldLabelStyle = {
    display: 'block',
    marginBottom: 6,
    fontSize: 'var(--type-eyebrow)',
    fontWeight: 600,
    letterSpacing: '0.05em',
    textTransform: 'uppercase',
    color: 'var(--txt-m)',
  }

  return (
    <div className="q-body-inner">
      {isEditing ? (
        <div style={{ padding: '4px 2px 0' }}>
          <div
            style={{
              fontSize: 'var(--type-eyebrow)',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: 'var(--txt-m)',
              marginBottom: 6,
            }}
          >
            Mi perfil fiscal
          </div>
          <h2
            style={{
              fontSize: 'var(--type-title-lg)',
              fontWeight: 700,
              letterSpacing: '-0.025em',
              color: 'var(--txt)',
              lineHeight: 1.2,
              margin: '0 0 6px',
            }}
          >
            Editar datos
          </h2>
          <p style={{ fontSize: 'var(--type-body)', color: 'var(--txt-2)', lineHeight: 1.48, margin: 0 }}>
            Quadra usa esta información para calcular tu disponible real y adaptar tus recordatorios.
          </p>
        </div>
      ) : (
        <div className="hero-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div
              aria-hidden="true"
              style={{
                width: 54,
                height: 54,
                borderRadius: 18,
                background: '#B8F200',
                color: '#0B0F14',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 18,
                fontWeight: 700,
                letterSpacing: '-0.02em',
                flexShrink: 0,
              }}
            >
              {getInitials(profile.name)}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontSize: 'var(--type-title-lg)',
                  fontWeight: 700,
                  letterSpacing: '-0.025em',
                  color: '#FFFFFF',
                  lineHeight: 1.2,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {profile.name || 'Sin definir'}
              </div>
              {session?.user?.email && (
                <div
                  style={{
                    fontSize: 'var(--type-label)',
                    color: 'rgba(255, 255, 255, 0.66)',
                    marginTop: 2,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {session.user.email}
                </div>
              )}
              <span className="hero-year-tag" style={{ display: 'inline-block', marginTop: 8 }}>
                {regimenLabel}
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="card" style={{ padding: isEditing ? '20px 18px' : '6px 18px' }}>
        {isEditing ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={fieldLabelStyle}>Nombre</label>
              <input className="q-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Tu nombre completo" />
            </div>
            <div>
              <label style={fieldLabelStyle}>Régimen tributario</label>
              <select className="q-input" value={form.regimen} onChange={e => setForm(f => ({ ...f, regimen: e.target.value }))}>
                <option value="ordinario">Régimen Ordinario</option>
                <option value="simple">Régimen Simple</option>
                <option value="unclear">Sin definir</option>
              </select>
            </div>
            <div>
              <label style={fieldLabelStyle}>Retención habitual (%)</label>
              <input className="q-input" type="number" min="0" max="100" value={form.retencion} onChange={e => setForm(f => ({ ...f, retencion: Number(e.target.value) }))} />
            </div>
            <div>
              <label style={fieldLabelStyle}>Cotización PILA</label>
              <select className="q-input" value={form.pila} onChange={e => setForm(f => ({ ...f, pila: e.target.value }))}>
                <option value="auto">Automático (IBC)</option>
                <option value="manual">Manual</option>
                <option value="no">No aplica</option>
              </select>
            </div>
            <div>
              <label style={fieldLabelStyle}>NIT / Cédula</label>
              <input className="q-input" value={form.document} onChange={e => setForm(f => ({ ...f, document: e.target.value }))} placeholder="Tu NIT o número de cédula" />
            </div>

            <div
              style={{
                borderTop: '1px solid var(--border)',
                paddingTop: 16,
              }}
            >
              <button
                type="button"
                role="switch"
                aria-checked={form.es_declarante}
                onClick={() => setForm(f => ({ ...f, es_declarante: !f.es_declarante }))}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: 14,
                  width: '100%',
                  padding: 0,
                  background: 'transparent',
                  border: 'none',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 'var(--type-body-strong)', fontWeight: 600, color: 'var(--txt)', marginBottom: 4 }}>
                    Soy declarante de renta
                  </div>
                  <p style={{ fontSize: 'var(--type-label)', color: 'var(--txt-m)', lineHeight: 1.45, margin: 0 }}>
                    Activa esto si sabes que tus ingresos superarán ~$73.3M este año (1.400 UVT). Quadra reservará un porcentaje desde el primer peso.
                  </p>
                </div>
                <span style={{ marginTop: 2 }}>
                  <SwitchPill checked={form.es_declarante} dark={isDark} />
                </span>
              </button>
            </div>
          </div>
        ) : (
          fields.map((f, i) => (
            <div key={f.label} className="tx-drow" style={{ borderBottom: 'none', position: 'relative' }}>
              <span className="tx-drow-l">{f.label}</span>
              <span className="tx-drow-v">{f.value}</span>
              {i < fields.length - 1 && (
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    height: 1,
                    background: 'var(--border)',
                  }}
                />
              )}
            </div>
          ))
        )}
      </div>

      {!isEditing && (
        <div className="tx-list" style={{ overflow: 'hidden' }}>
          <button
            type="button"
            className="tx-row compact-row"
            style={{ width: '100%', textAlign: 'left', background: 'transparent', border: 'none', borderBottom: 'none', position: 'relative' }}
            onClick={() => navigate('C2')}
          >
            <div
              aria-hidden="true"
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: 'rgba(217, 119, 6, 0.12)',
                color: '#D97706',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 01-3.46 0" />
              </svg>
            </div>
            <div className="tx-info compact-row-info">
              <div className="tx-name compact-row-name">Alertas y notificaciones</div>
              <div className="tx-sub compact-row-sub">{activeAlerts} de {totalAlerts} activas</div>
            </div>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#87909E" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 18l6-6-6-6" />
            </svg>
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: 68,
                right: 16,
                bottom: 0,
                height: 1,
                background: 'var(--border)',
              }}
            />
          </button>

          <button
            type="button"
            className="tx-row compact-row"
            style={{ width: '100%', textAlign: 'left', background: 'transparent', border: 'none', borderBottom: 'none' }}
            onClick={() => navigate('C3')}
          >
            <div
              aria-hidden="true"
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: 'rgba(22, 163, 74, 0.12)',
                color: 'var(--fin-income)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="10" width="2" height="8" />
                <rect x="7" y="10" width="2" height="8" />
                <rect x="11" y="10" width="2" height="8" />
                <rect x="15" y="10" width="2" height="8" />
                <rect x="19" y="10" width="2" height="8" />
                <polygon points="12 2 2 9 22 9" />
                <rect x="2" y="18" width="20" height="3" />
              </svg>
            </div>
            <div className="tx-info compact-row-info">
              <div className="tx-name compact-row-name">Cuentas conectadas</div>
              <div className="tx-sub compact-row-sub">Bancos y billeteras</div>
            </div>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#87909E" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
        </div>
      )}

      {!isEditing && (
        <div className="card" style={{ padding: '16px 18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div className="card-title" style={{ color: 'var(--txt)' }}>Apariencia</div>
              <button
                type="button"
                aria-label="Más información sobre apariencia"
                title="Cambia entre modo claro y oscuro. Mantén pulsado o toca 5 veces para opciones de vista."
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 9999,
                  border: 'none',
                  background: 'var(--surf-2)',
                  color: 'var(--txt-m)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
                onClick={onAppearanceInfoClick}
                onPointerDown={onAppearanceInfoPointerDown}
                onPointerUp={onAppearanceInfoPointerUp}
                onPointerCancel={onAppearanceInfoPointerUp}
                onPointerLeave={onAppearanceInfoPointerUp}
              >
                <IconInfo />
              </button>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ minWidth: 132 }}
              onClick={toggleTheme}
              aria-label="Cambiar tema"
            >
              {theme === 'light' ? <IconMoon /> : <IconSun />}
              {theme === 'light' ? 'Modo oscuro' : 'Modo claro'}
            </button>
          </div>
          {showWireframeControl && (
            <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
              <button
                type="button"
                role="switch"
                aria-checked={wireframeMode}
                onClick={toggleWireframeMode}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 14,
                  padding: 0,
                  background: 'transparent',
                  border: 'none',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 'var(--type-body-strong)', fontWeight: 600, color: 'var(--txt)' }}>
                    Vista wireframe
                  </div>
                  <div style={{ fontSize: 'var(--type-label)', color: 'var(--txt-m)', marginTop: 2, lineHeight: 1.4 }}>
                    Estructura monocroma y bordes guía. La preferencia se guarda en este dispositivo.
                  </div>
                </div>
                <SwitchPill checked={wireframeMode} dark={isDark} />
              </button>
            </div>
          )}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {isEditing ? (
          <>
            <button type="button" className="btn btn-primary btn-full" onClick={handleSave}>Guardar cambios</button>
            <button type="button" className="btn btn-ghost btn-full" onClick={handleCancel}>Cancelar</button>
          </>
        ) : (
          <>
            <button type="button" className="btn btn-secondary btn-full" onClick={() => setIsEditing(true)}>Editar datos</button>
            <button
              type="button"
              className="btn btn-full"
              style={{
                height: 50,
                background: 'rgba(239, 68, 68, 0.10)',
                color: isDark ? '#F87171' : '#DC2626',
                border: 'none',
                fontWeight: 600,
                fontSize: 'var(--type-body-strong)',
              }}
              onClick={handleSignOut}
            >
              Cerrar sesión
            </button>
          </>
        )}
      </div>
    </div>
  )
}
