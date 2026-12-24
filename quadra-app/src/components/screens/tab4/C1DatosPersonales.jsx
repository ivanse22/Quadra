import { useMemo, useState, useRef } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useAppStore } from '../../../store/useAppStore'

const MotionDiv = motion.div
import { supabase } from '../../../lib/supabase'
import { calcularPago } from '../../../lib/calculadoraFinanciera'
import { formatExact, getInitials } from '../../../lib/formatUtils'
import { IconBuildingBank, IconInfo, IconMoon, IconSun } from '../../ui/Icons'
import Switch from '../../ui/Switch'
import TapToLearn from '../../ui/TapToLearn'

export default function C1DatosPersonales() {
  const { navigate, profile, kpis, session, setSession, navigateRoot, showToast, theme, toggleTheme, wireframeMode, toggleWireframeMode, setProfile, alerts } = useAppStore()
  const activeAlerts = Object.values(alerts || {}).filter(Boolean).length
  const totalAlerts = Object.keys(alerts || {}).length || 5
  const isDark = theme === 'dark'
  const [isEditing, setIsEditing] = useState(false)
  const [showAppearanceInfo, setShowAppearanceInfo] = useState(false)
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
    const isRapidTap = next.length > 0 && now - next[next.length - 1] < 450
    next.push(now)
    appearanceInfoTapsRef.current = next
    if (next.length >= 5) {
      setShowWireframeControl(true)
      appearanceInfoTapsRef.current = []
      return
    }
    if (!isRapidTap) {
      setShowAppearanceInfo((prev) => !prev)
    }
  }

  const [form, setForm] = useState({
    name: profile.name || '',
    regimen: profile.regimen || 'ordinario',
    tipo_ingreso: profile.tipo_ingreso || 'honorarios',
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
      tipo_ingreso: profile.tipo_ingreso || 'honorarios',
      retencion: profile.retencion ?? 11,
      pila: profile.pila || 'auto',
      document: profile.document || '',
      es_declarante: profile.es_declarante ?? false,
    })
    setIsEditing(false)
  }

  const regimenLabel = { simple: 'Régimen Simple', ordinario: 'Régimen Ordinario', unclear: 'Sin definir' }[profile.regimen] || 'Régimen Ordinario'
  const pilaLabel = { auto: 'Automático (IBC)', manual: 'Manual', no: 'No aplica' }[profile.pila] || 'Automático (IBC)'
  const tipoIngresoLabel = {
    honorarios: 'Honorarios',
    servicios: 'Servicios',
  }[profile.tipo_ingreso] || 'Honorarios'
  const retencionPct = profile.retencion ?? 11

  const exampleSplit = useMemo(
    () => calcularPago(1000000, 'COP', 1, profile, kpis),
    [profile, kpis]
  )

  const fiscalDetails = [
    { label: 'NIT / Cédula', value: profile.document || 'Pendiente' },
    { label: 'Cotización PILA', value: pilaLabel },
    { label: 'Declarante de renta', value: profile.es_declarante ? 'Sí (reserva activa)' : 'No (umbral automático)' },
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
    <div className="q-body-inner" style={{ paddingTop: 12 }}>
      <AnimatePresence
        mode="wait"
        initial={false}
        onExitComplete={() => {
          const scroller = document.querySelector('.q-body[data-active="true"]') || document.querySelector('.q-body')
          if (scroller) scroller.scrollTop = 0
        }}
      >
        <MotionDiv
          key={isEditing ? 'edit' : 'view'}
          initial={{ opacity: 0, y: 8 }}
          animate={{
            opacity: 1,
            y: 0,
            transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
          }}
          exit={{
            opacity: 0,
            y: -6,
            transition: { duration: 0.16, ease: [0.22, 1, 0.36, 1] },
          }}
          style={{ display: 'flex', flexDirection: 'column', gap: 'inherit' }}
        >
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
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0, flex: 1 }}>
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
                    overflowWrap: 'anywhere',
                    wordBreak: 'break-word',
                  }}
                >
                  {profile.name || 'Sin definir'}
                </div>
                <div
                  style={{
                    fontSize: 'var(--type-label)',
                    color: 'rgba(255, 255, 255, 0.72)',
                    marginTop: 3,
                    overflowWrap: 'anywhere',
                    wordBreak: 'break-word',
                  }}
                >
                  {session?.user?.email || 'Pendiente por conectar'}
                </div>
              </div>
            </div>
            <button
              type="button"
              className="t-btn-press"
              onClick={() => setIsEditing(true)}
              aria-label="Editar perfil"
              style={{
                flexShrink: 0,
                padding: '6px 13px',
                borderRadius: 9999,
                background: 'rgba(255, 255, 255, 0.14)',
                border: '1px solid rgba(255, 255, 255, 0.22)',
                color: '#FFFFFF',
                fontSize: 'var(--type-meta)',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Editar
            </button>
          </div>
          <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '4px 11px',
                borderRadius: 9999,
                background: 'rgba(184, 242, 0, 0.16)',
                border: '1px solid rgba(184, 242, 0, 0.28)',
                color: '#B8F200',
                fontSize: 'var(--type-meta)',
                fontWeight: 600,
              }}
            >
              {regimenLabel} · {retencionPct}%
            </span>
          </div>
        </div>
      )}

      {isEditing ? (
        <div className="card" style={{ padding: '20px 18px', border: '1px solid var(--border)' }}>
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
              <label style={fieldLabelStyle}>Tipo de ingreso</label>
              <select className="q-input" value={form.tipo_ingreso} onChange={e => setForm(f => ({ ...f, tipo_ingreso: e.target.value }))}>
                <option value="honorarios">Honorarios / Consultoría</option>
                <option value="servicios">Servicios técnicos / Generales</option>
              </select>
            </div>
            <div>
              <label style={fieldLabelStyle}>Retención habitual (%)</label>
              <input className="q-input" type="number" min="0" max="100" value={form.retencion} onChange={e => setForm(f => ({ ...f, retencion: Number(e.target.value) }))} />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {[11, 10, 4, 6, 0].map((pct) => {
                  const active = Number(form.retencion) === pct
                  return (
                    <button
                      key={pct}
                      type="button"
                      className="t-btn-press"
                      onClick={() => setForm(f => ({ ...f, retencion: pct }))}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 9999,
                        border: active ? '1px solid var(--txt)' : '1px solid var(--border)',
                        background: active ? 'var(--txt)' : 'var(--surf-1)',
                        color: active ? 'var(--txt-inv)' : 'var(--txt-2)',
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {pct}%
                    </button>
                  )
                })}
              </div>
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
              <div
                onClick={() => setForm(f => ({ ...f, es_declarante: !f.es_declarante }))}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: 14,
                  width: '100%',
                  padding: 0,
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
                <span style={{ marginTop: 2 }} onClick={(e) => e.stopPropagation()}>
                  <Switch
                    checked={form.es_declarante}
                    onChange={() => setForm(f => ({ ...f, es_declarante: !f.es_declarante }))}
                    ariaLabel="Soy declarante de renta"
                  />
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Active Fiscal Profile summary card + live $1.000.000 split preview */}
          <div className="card" style={{ padding: '16px 18px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <div className="card-title" style={{ color: 'var(--txt)' }}>Perfil fiscal activo</div>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  padding: '3px 9px',
                  borderRadius: 9999,
                  background: 'var(--surf-2)',
                  color: 'var(--txt-m)',
                }}
              >
                Ejemplo $1.000.000
              </span>
            </div>

            <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--txt-2)', lineHeight: 1.4 }}>
              {regimenLabel} · {tipoIngresoLabel} · PILA {pilaLabel}
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}>
              <div className="tx-drow">
                <span className="tx-drow-l">Disponible estimado</span>
                <span className="tx-drow-v" style={{ color: 'var(--fin-income)' }}>
                  {formatExact(exampleSplit.disponible)}
                </span>
              </div>
              <div className="tx-drow">
                <span className="tx-drow-l" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  PILA (
                  <TapToLearn
                    term="IBC 40%"
                    title="Ingreso Base de Cotización (IBC)"
                    explanation="Por ley en Colombia, los independientes cotizan salud y pensión sobre el 40% de sus ingresos brutos mensuales, con piso mínimo de 1 SMMLV."
                    example="Para un pago de $1.000.000, el 40% equivale a $400.000 (ajustado al mínimo legal si aplica)."
                  />
                  )
                </span>
                <span className="tx-drow-v" style={{ color: 'var(--fin-reserve)' }}>
                  −{formatExact(exampleSplit.pila)}
                </span>
              </div>
              <div className="tx-drow">
                <span className="tx-drow-l">Retención ({retencionPct}%)</span>
                <span className="tx-drow-v" style={{ color: 'var(--fin-deduct)' }}>
                  −{formatExact(exampleSplit.retencion)}
                </span>
              </div>
              <div className="tx-drow" style={{ borderBottom: 'none', paddingBottom: 0 }}>
                <span className="tx-drow-l">Reserva renta</span>
                <span className="tx-drow-v">
                  −{formatExact(exampleSplit.reserva)}
                </span>
              </div>
              <p style={{ margin: '8px 0 0', fontSize: 11, color: 'var(--txt-m)', lineHeight: 1.4 }}>
                * En ingresos de $1.000.000 aplica el piso legal de 1 SMMLV para el IBC de PILA.
              </p>
            </div>
          </div>

          {/* iOS-style grouped action cards: Alertas & Cuentas conectadas */}
          <div className="tx-list" style={{ overflow: 'hidden', border: '1px solid var(--border)' }}>
            <button
              type="button"
              className="tx-row compact-row t-btn-press"
              style={{ width: '100%', textAlign: 'left', background: 'transparent', border: 'none', borderBottom: 'none', padding: '14px 18px', position: 'relative' }}
              onClick={() => navigate('C2')}
            >
              <div
                aria-hidden="true"
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: 'rgba(217, 119, 6, 0.12)',
                  color: isDark ? '#FBBF24' : '#B45309',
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
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--txt-m)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 18l6-6-6-6" />
              </svg>
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: 70,
                  right: 18,
                  bottom: 0,
                  height: 1,
                  background: 'var(--border)',
                }}
              />
            </button>

            <button
              type="button"
              className="tx-row compact-row t-btn-press"
              style={{ width: '100%', textAlign: 'left', background: 'transparent', border: 'none', borderBottom: 'none', padding: '14px 18px' }}
              onClick={() => navigate('C3')}
            >
              <div
                aria-hidden="true"
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 12,
                  background: 'var(--fin-income-dim)',
                  color: 'var(--fin-income)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <IconBuildingBank size={20} />
              </div>
              <div className="tx-info compact-row-info">
                <div className="tx-name compact-row-name">Cuentas conectadas</div>
                <div className="tx-sub compact-row-sub">Bancos y billeteras</div>
              </div>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--txt-m)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </div>

          {/* Apariencia grouped card */}
          <div className="card" style={{ padding: '16px 18px', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div className="card-title" style={{ color: 'var(--txt)' }}>Apariencia</div>
                <button
                  type="button"
                  className="t-btn-press"
                  aria-label="Más información sobre apariencia"
                  aria-expanded={showAppearanceInfo}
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
                className="btn btn-secondary btn-sm t-btn-press"
                style={{ minWidth: 132 }}
                onClick={toggleTheme}
                aria-label="Cambiar tema"
              >
                {theme === 'light' ? <IconMoon /> : <IconSun />}
                {theme === 'light' ? 'Modo oscuro' : 'Modo claro'}
              </button>
            </div>
            {showAppearanceInfo && (
              <p style={{ margin: '10px 0 0', fontSize: 'var(--type-label)', color: 'var(--txt-m)', lineHeight: 1.45 }}>
                Cambia entre modo claro y oscuro según tu preferencia. Tu elección se guarda en este dispositivo.
              </p>
            )}
            {showWireframeControl && (
              <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                <div
                  onClick={toggleWireframeMode}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 14,
                    padding: 0,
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
                  <span onClick={(e) => e.stopPropagation()}>
                    <Switch checked={wireframeMode} onChange={toggleWireframeMode} ariaLabel="Vista wireframe" />
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* NIT / PILA grouped details card */}
          <div className="card" style={{ padding: '14px 18px 6px', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <div className="card-title" style={{ color: 'var(--txt)' }}>Detalles NIT y PILA</div>
              <button
                type="button"
                className="t-btn-press"
                onClick={() => setIsEditing(true)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: '2px 4px',
                  fontSize: 'var(--type-meta)',
                  fontWeight: 600,
                  color: 'var(--txt-m)',
                  cursor: 'pointer',
                }}
              >
                Actualizar
              </button>
            </div>
            {fiscalDetails.map((f, i) => (
              <div key={f.label} className="tx-drow" style={{ borderBottom: 'none', position: 'relative' }}>
                <span className="tx-drow-l">{f.label}</span>
                {f.label === 'NIT / Cédula' && !profile.document ? (
                  <button
                    type="button"
                    className="t-btn-press"
                    onClick={() => setIsEditing(true)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '4px 10px',
                      borderRadius: 9999,
                      border: '1px solid var(--fin-reserve-border, rgba(217, 119, 6, 0.28))',
                      background: 'var(--fin-reserve-dim, rgba(217, 119, 6, 0.12))',
                      color: 'var(--fin-reserve, #D97706)',
                      fontSize: 'var(--type-meta)',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Pendiente · Agregar
                  </button>
                ) : (
                  <span className="tx-drow-v">{f.value}</span>
                )}
                {i < fiscalDetails.length - 1 && (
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
            ))}
          </div>
        </>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {isEditing ? (
          <>
            <button type="button" className="btn btn-primary btn-full t-btn-press" onClick={handleSave}>Guardar cambios</button>
            <button type="button" className="btn btn-ghost btn-full t-btn-press" onClick={handleCancel}>Cancelar</button>
          </>
        ) : (
          <button
            type="button"
            className="btn btn-full t-btn-press"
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
        )}
      </div>
        </MotionDiv>
      </AnimatePresence>
    </div>
  )
}
