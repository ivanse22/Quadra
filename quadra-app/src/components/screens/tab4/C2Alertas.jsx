import { AnimatePresence, motion } from 'motion/react'
import { useAppStore } from '../../../store/useAppStore'
import Switch from '../../ui/Switch'

const MotionSpan = motion.span

const ALERT_DEFS = [
  { key: 'pila', title: 'Recordatorio PILA', desc: 'Aviso antes del vencimiento mensual de salud y pensión' },
  { key: 'renta', title: 'Recordatorio declaración', desc: 'Alerta cuando se acerque agosto para la declaración de renta' },
  { key: 'nuevoPago', title: 'Confirmar nuevo pago', desc: 'Pedir confirmación antes de guardar cada pago' },
  { key: 'resumenSemanal', title: 'Resumen semanal', desc: 'Cada viernes un resumen de lo que ingresaste esa semana' },
  { key: 'vencimientos', title: 'Alertas de vencimientos', desc: 'Avisos generales sobre fechas importantes de la DIAN' },
]

const LEAD_OPTIONS = [
  { label: '5 días', value: 5 },
  { label: '2 días', value: 2 },
  { label: 'Mismo día', value: 0 },
]

export default function C2Alertas() {
  const { alerts, toggleAlert, alertLeadDays, setAlertLeadDay } = useAppStore()
  const activeCount = ALERT_DEFS.filter((a) => Boolean(alerts?.[a.key])).length

  return (
    <div className="q-body-inner" style={{ paddingTop: 12 }}>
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
          <span style={{ position: 'relative', display: 'inline-block' }}>
            <AnimatePresence mode="popLayout" initial={false}>
              <MotionSpan
                key={activeCount}
                initial={{ opacity: 0, y: 6, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.9 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                style={{ display: 'inline-block' }}
              >
                {activeCount}
              </MotionSpan>
            </AnimatePresence>
          </span>{' '}
          de {ALERT_DEFS.length} alertas activas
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
            border: activeCount > 0 ? '1px solid rgba(184, 242, 0, 0.28)' : '1px solid rgba(255, 255, 255, 0.14)',
            color: activeCount > 0 ? '#B8F200' : 'rgba(255, 255, 255, 0.78)',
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

      <div
        className="tx-list"
        role="group"
        aria-label="Configuración de alertas"
        style={{ border: '1px solid var(--border)', overflow: 'hidden' }}
      >
        {ALERT_DEFS.map((alert, i) => {
          const isOn = Boolean(alerts?.[alert.key])
          return (
            <div
              key={alert.key}
              className="tx-row"
              onClick={() => toggleAlert(alert.key)}
              style={{
                width: '100%',
                textAlign: 'left',
                background: 'transparent',
                border: 'none',
                borderBottom: 'none',
                padding: '16px 18px',
                gap: 14,
                position: 'relative',
                cursor: 'pointer',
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
                {(alert.key === 'pila' || alert.key === 'renta') && isOn && (
                  <div
                    role="group"
                    aria-label={`Anticipación para ${alert.title}`}
                    onClick={(e) => e.stopPropagation()}
                    style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}
                  >
                    {LEAD_OPTIONS.map((opt) => {
                      const currentLead = alertLeadDays?.[alert.key] ?? (alert.key === 'pila' ? 3 : 7)
                      const selected = currentLead === opt.value
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          className="t-btn-press"
                          aria-pressed={selected}
                          onClick={() => setAlertLeadDay(alert.key, opt.value)}
                          style={{
                            padding: '4px 10px',
                            borderRadius: 9999,
                            border: selected ? '1px solid var(--txt)' : '1px solid var(--border)',
                            background: selected ? 'var(--txt)' : 'var(--surf-1)',
                            color: selected ? 'var(--txt-inv)' : 'var(--txt-2)',
                            fontSize: 11.5,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          {opt.label}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
              <div onClick={(e) => e.stopPropagation()} style={{ display: 'inline-flex', flexShrink: 0 }}>
                <Switch
                  checked={isOn}
                  onChange={() => toggleAlert(alert.key)}
                  ariaLabel={alert.title}
                />
              </div>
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
            </div>
          )
        })}
      </div>
    </div>
  )
}
