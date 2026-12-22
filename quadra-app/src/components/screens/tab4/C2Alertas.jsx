import { useAppStore } from '../../../store/useAppStore'

const ALERT_DEFS = [
  { key: 'pila', title: 'Recordatorio PILA', desc: 'Aviso antes del vencimiento mensual de salud y pensión' },
  { key: 'renta', title: 'Recordatorio declaración', desc: 'Alerta cuando se acerque agosto para la declaración de renta' },
  { key: 'nuevoPago', title: 'Confirmar nuevo pago', desc: 'Pedir confirmación antes de guardar cada pago' },
  { key: 'resumenSemanal', title: 'Resumen semanal', desc: 'Cada viernes un resumen de lo que ingresaste esa semana' },
  { key: 'vencimientos', title: 'Alertas de vencimientos', desc: 'Avisos generales sobre fechas importantes de la DIAN' },
]

export default function C2Alertas() {
  const { alerts, toggleAlert, theme } = useAppStore()
  const isDark = theme === 'dark'
  const activeCount = ALERT_DEFS.filter((a) => Boolean(alerts?.[a.key])).length

  return (
    <div className="q-body-inner">
      <div className="hero-card">
        <div className="hero-eye">Canal · En la app</div>
        <div
          style={{
            marginTop: 6,
            fontSize: 'var(--type-title-lg)',
            fontWeight: 700,
            letterSpacing: '-0.03em',
            color: '#FFFFFF',
            fontVariantNumeric: 'tabular-nums',
            lineHeight: 1.15,
          }}
        >
          {activeCount} de {ALERT_DEFS.length} alertas activas
        </div>
        <div className="hero-sub" style={{ marginTop: 6 }}>
          Recordatorios dentro de Quadra sobre tus fechas PILA, declaración y movimientos.
        </div>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            marginTop: 14,
            padding: '5px 11px',
            borderRadius: 9999,
            background: activeCount > 0 ? 'rgba(184, 242, 0, 0.16)' : 'rgba(255, 255, 255, 0.10)',
            color: activeCount > 0 ? '#B8F200' : 'rgba(255, 255, 255, 0.70)',
            fontSize: 'var(--type-meta)',
            fontWeight: 600,
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: 6,
              height: 6,
              borderRadius: 9999,
              background: 'currentColor',
            }}
          />
          {activeCount > 0 ? 'Notificaciones activas' : 'Todas pausadas'}
        </div>
      </div>

      <div className="tx-list" role="group" aria-label="Configuración de alertas">
        {ALERT_DEFS.map((alert, i) => {
          const isOn = Boolean(alerts?.[alert.key])
          const trackBg = isOn ? (isDark ? '#B8F200' : '#0B0F14') : 'var(--surf-3)'
          const thumbBg = isOn && isDark ? '#0B0F14' : '#FFFFFF'
          return (
            <button
              key={alert.key}
              type="button"
              role="switch"
              aria-checked={isOn}
              className="tx-row"
              onClick={() => toggleAlert(alert.key)}
              style={{
                width: '100%',
                textAlign: 'left',
                background: 'transparent',
                border: 'none',
                borderBottom: 'none',
                padding: '15px 18px',
                gap: 14,
                position: 'relative',
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="tx-name">{alert.title}</div>
                <div
                  style={{
                    fontSize: 'var(--type-label)',
                    color: 'var(--txt-m)',
                    lineHeight: 1.4,
                    marginTop: 2,
                  }}
                >
                  {alert.desc}
                </div>
              </div>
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
                    transform: isOn ? 'translateX(18px)' : 'translateX(0)',
                    transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                />
              </span>
              {i < ALERT_DEFS.length - 1 && (
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: 18,
                    right: 18,
                    bottom: 0,
                    height: 1,
                    background: 'var(--border)',
                  }}
                />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
