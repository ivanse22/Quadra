import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { useAppStore } from '../../../store/useAppStore'
import { CONSTANTES } from '../../../lib/calculadoraFinanciera'
import { formatExact } from '../../../lib/formatUtils'
import haptic from '../../../lib/haptics'
import AnimatedNumber from '../../ui/AnimatedNumber'
import ContextualHelp from '../../ui/ContextualHelp'
import DistributionBar from '../../ui/DistributionBar'
import StatusCard from '../../ui/StatusCard'

const MotionDiv = motion.div
const MotionPath = motion.path
const UMBRAL_DECLARANTE_COP = CONSTANTES.UMBRAL_DECLARANTE_UVT * CONSTANTES.UVT

const CONFETTI_COLORS = ['#B8F200', '#60EFFF', '#FF6B6B', '#FFD166', '#A78BFA']

function triggerConfetti() {
  const container = document.querySelector('.i2r-confetti')
  if (!container) return
  for (let i = 0; i < 20; i += 1) {
    const el = document.createElement('div')
    el.className = 'confetti-particle'
    el.style.setProperty('--p-x', `${(Math.random() - 0.5) * 220}px`)
    el.style.setProperty('--p-y', `${-(Math.random() * 160 + 50)}px`)
    el.style.setProperty('--p-color', CONFETTI_COLORS[i % CONFETTI_COLORS.length])
    el.style.setProperty('--p-delay', `${Math.random() * 180}ms`)
    container.appendChild(el)
    setTimeout(() => el.remove(), 900)
  }
}

export default function I2Resultado() {
  const { navigate, payments, switchTab, setSelectedPayment } = useAppStore()
  const [pilaDetailOpen, setPilaDetailOpen] = useState(false)

  const latest = payments[0]
  const gross = latest?.gross ?? 0
  const retencion = latest?.retencion ?? 0
  const pila = latest?.pila ?? 0
  const reserva = latest?.reserva ?? 0
  const disponible = latest?.disponible ?? 0
  const client = latest?.client || 'Cliente'

  useEffect(() => {
    if (!latest) return undefined
    haptic.success()
    const timer = setTimeout(() => {
      triggerConfetti()
    }, 180)
    return () => clearTimeout(timer)
  }, [latest])

  const fmt = (n) => formatExact(Math.abs(n || 0))
  const pilaD = latest?.pilaDetalle

  const retPctoBruto = gross > 0 && retencion > 0 ? (Math.round((retencion / gross) * 1000) / 10) : null
  const pilaPctoBruto = gross > 0 && pila > 0 ? (Math.round((pila / gross) * 1000) / 10) : null

  const pctDisp = gross > 0 ? Math.round((disponible / gross) * 100) : 0
  const pctRet = gross > 0 ? Math.round((retencion / gross) * 100) : 0
  const pctPila = gross > 0 ? Math.round((pila / gross) * 100) : 0
  const pctRes = gross > 0 ? Math.round((reserva / gross) * 100) : 0

  if (!latest) {
    return (
      <div className="q-body-inner">
        <StatusCard
          variant="empty"
          title="Sin resultado reciente"
          description="Registra un pago primero para ver el disponible calculado con cifras reales."
          icon={(
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <line x1="8" y1="12" x2="16" y2="12" />
            </svg>
          )}
          actions={(
            <>
              <button type="button" className="btn btn-primary btn-full" onClick={() => navigate('I2')}>
                Registrar un pago
              </button>
              <button type="button" className="btn btn-ghost btn-full" onClick={() => switchTab(0)}>
                Ir al inicio
              </button>
            </>
          )}
        />
      </div>
    )
  }

  return (
    <div className="q-body-inner">
      {/* ── Top bar sutil con botón de cierre ── */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
        <button
          type="button"
          onClick={() => switchTab(0)}
          aria-label="Cerrar"
          style={{
            width: 34,
            height: 34,
            borderRadius: 9999,
            border: 'none',
            background: 'var(--surf-2)',
            color: 'var(--txt-2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* ── Obsidian Hero Card ── */}
      <div className="hero-card" style={{ position: 'relative', overflow: 'hidden' }}>
        <div className="i2r-confetti" aria-hidden="true" />

        <div style={{ marginBottom: 14, position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
          <MotionDiv
            aria-hidden="true"
            initial={{ scale: 0.4, opacity: 0.75 }}
            animate={{ scale: 2.2, opacity: 0 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            style={{
              position: 'absolute',
              inset: -12,
              borderRadius: 9999,
              background: 'radial-gradient(circle, rgba(184, 242, 0, 0.42) 0%, rgba(184, 242, 0, 0) 70%)',
              pointerEvents: 'none',
            }}
          />
          <span
            style={{
              position: 'relative',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 12px',
              borderRadius: 9999,
              background: 'rgba(184, 242, 0, 0.16)',
              color: 'var(--volt)',
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
              <MotionPath
                d="M20 6L9 17L4 12"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.45, delay: 0.1, ease: 'easeOut' }}
              />
            </svg>
            Pago guardado
          </span>
        </div>

        <div className="hero-eye">Disponible real</div>
        <div className="hero-amount">
          <AnimatedNumber
            value={disponible}
            format={(v) => `$${Math.round(v).toLocaleString('es-CO')}`}
          />
        </div>
        <div className="hero-sub">De {fmt(gross)} brutos · {client}</div>

        {gross > 0 && (
          <div style={{ marginTop: 16 }}>
            <DistributionBar
              tone="dark"
              segments={[
                { key: 'disp', label: 'Disp.', pct: pctDisp, value: `${pctDisp}%`, color: 'var(--volt)' },
                ...(retencion > 0 ? [{ key: 'ret', label: 'Ret.', pct: pctRet, value: `${pctRet}%`, color: '#F87171' }] : []),
                ...(pila > 0 ? [{ key: 'pila', label: 'PILA', pct: pctPila, value: `${pctPila}%`, color: '#FBBF24' }] : []),
                ...(reserva > 0 ? [{ key: 'res', label: 'Renta', pct: pctRes, value: `${pctRes}%`, color: 'rgba(255,255,255,0.55)' }] : []),
              ]}
            />
          </div>
        )}
      </div>

      {/* ── Desglose completo ── */}
      <div className="desglose">
        <div className="tx-drow">
          <div className="tx-drow-l" style={{ color: 'var(--txt-2)' }}>
            <div className="drow-dot" style={{ background: 'var(--fin-income)' }} />
            Ingreso bruto
          </div>
          <div className="tx-drow-v" style={{ color: 'var(--fin-income)' }}>{fmt(gross)}</div>
        </div>

        <div className="tx-drow" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
            <div className="tx-drow-l" style={{ color: 'var(--txt-2)' }}>
              <div className="drow-dot" style={{ background: 'var(--fin-deduct)' }} />
              <span>Retención en la fuente</span>
            </div>
            <div className="tx-drow-v" style={{ color: 'var(--fin-deduct)' }}>−{fmt(retencion)}</div>
          </div>
          <ContextualHelp
            term="¿Qué es la retención?"
            explanation={`Anticipo del impuesto de renta que tu cliente te descuenta al pagarte.${retPctoBruto != null ? ` Equivale a ~${String(retPctoBruto).replace(/\.0$/, '')}% de este pago.` : ''} Al declarar renta, este valor se abona como pago anticipado.`}
          />
        </div>

        {(pila > 0 || pilaD) && (
          <div>
            {pilaD ? (
              <div
                className="pila-mes-blk"
                style={{
                  marginTop: 8,
                  padding: '12px 14px',
                  borderRadius: 16,
                  background: 'var(--surf-1)',
                }}
              >
                <button
                  type="button"
                  className="i2-pila-toggle"
                  onClick={() => setPilaDetailOpen((open) => !open)}
                  aria-expanded={pilaDetailOpen}
                >
                  <div className="tx-drow-l" style={{ color: 'var(--txt-2)', flex: 1, textAlign: 'left' }}>
                    <div className="drow-dot" style={{ background: 'var(--fin-reserve)' }} />
                    PILA del mes
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        color: pila > 0 ? 'var(--fin-reserve)' : 'var(--fin-income)',
                        fontSize: 14.5,
                        fontWeight: 600,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {pila > 0 ? `−${fmt(pila)}` : '$0'}
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--txt-m)', fontWeight: 600 }}>
                      {pilaDetailOpen ? 'Ocultar' : 'Ver cálculo'}
                    </span>
                  </div>
                </button>
                {pilaDetailOpen && (
                  <div
                    style={{
                      borderTop: '1px solid var(--c-divider, rgba(11, 15, 20, 0.06))',
                      marginTop: 8,
                      paddingTop: 10,
                    }}
                  >
                    <p className="i2-legal-hint" style={{ marginBottom: 10 }}>
                      La PILA es mensual sobre el total de tus ingresos del mes. IBC = 40% del total, con piso 1 SMMLV y tope 25 SMMLV.
                    </p>
                    {[
                      { l: 'IBC del mes (base)', v: fmt(pilaD.ibc) },
                      { l: 'Salud 12,5% del IBC', v: `−${fmt(pilaD.salud)}`, c: 'var(--fin-reserve)' },
                      { l: 'Pensión 16% del IBC', v: `−${fmt(pilaD.pension)}`, c: 'var(--fin-reserve)' },
                      { l: 'ARL (riesgo I)', v: `−${fmt(pilaD.arl)}`, c: 'var(--fin-reserve)' },
                      { l: 'Obligación total del mes', v: `−${fmt(pilaD.obligacionMensual)}`, bold: true },
                      ...(pilaD.yaReservadoMes > 0
                        ? [{ l: 'Ya reservado este mes', v: `−${fmt(pilaD.yaReservadoMes)}`, c: 'var(--txt-m)' }]
                        : []),
                    ].map(({ l, v, c, bold }) => (
                      <div key={l} className="tx-drow" style={{ border: 'none', padding: '4px 0' }}>
                        <span className="tx-drow-l" style={bold ? { fontWeight: 600, color: 'var(--txt)' } : undefined}>{l}</span>
                        <span className="tx-drow-v" style={{ ...(c ? { color: c } : undefined), ...(bold ? { fontWeight: 700 } : undefined) }}>{v}</span>
                      </div>
                    ))}
                    <div
                      className="tx-drow"
                      style={{
                        border: 'none',
                        padding: '8px 0 0',
                        marginTop: 6,
                        borderTop: '1px solid var(--c-divider, rgba(11, 15, 20, 0.06))',
                      }}
                    >
                      {pila > 0 ? (
                        <>
                          <span className="tx-drow-l" style={{ fontWeight: 600, color: 'var(--txt)' }}>Reservado en este pago</span>
                          <span className="tx-drow-v" style={{ color: 'var(--fin-reserve)', fontWeight: 700 }}>−{fmt(pila)}</span>
                        </>
                      ) : (
                        <>
                          <span className="tx-drow-l" style={{ fontWeight: 600, color: 'var(--fin-income)', display: 'flex', alignItems: 'center', gap: 6 }}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                            Seguridad social del mes ya cubierta
                          </span>
                          <span className="tx-drow-v" style={{ color: 'var(--fin-income)', fontWeight: 700 }}>$0</span>
                        </>
                      )}
                    </div>
                    {pila > 0 && pilaPctoBruto != null && (
                      <p className="i2-legal-hint" style={{ marginTop: 8, marginBottom: 0 }}>
                        Equivale a ~{String(pilaPctoBruto).replace(/\.0$/, '')}% del bruto de <em>este</em> pago (distinto al 12,5% de salud sobre IBC).
                      </p>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="tx-drow">
                <div className="tx-drow-l" style={{ color: 'var(--txt-2)' }}>
                  <div className="drow-dot" style={{ background: 'var(--fin-reserve)' }} />
                  PILA (registrado previamente sin desglose)
                </div>
                <div className="tx-drow-v" style={{ color: 'var(--fin-reserve)' }}>−{fmt(pila)}</div>
              </div>
            )}
          </div>
        )}

        <div>
          {reserva > 0 ? (
            <div className="tx-drow">
              <div className="tx-drow-l" style={{ color: 'var(--txt-2)' }}>
                <div className="drow-dot" style={{ background: 'var(--fin-renta-bar)' }} />
                Reserva declaración renta
              </div>
              <div className="tx-drow-v" style={{ color: 'var(--txt)' }}>−{fmt(reserva)}</div>
            </div>
          ) : (
            <div className="tx-drow">
              <div className="tx-drow-l" style={{ color: 'var(--txt-2)', flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div className="drow-dot" style={{ background: 'var(--txt-f)' }} />
                  <span>Reserva renta</span>
                </div>
                <ContextualHelp
                  term="¿Por qué $0?"
                  explanation={`Tu proyección anual aún no supera el umbral de ~$${UMBRAL_DECLARANTE_COP.toLocaleString('es-CO')} (1.400 UVT). Si eres declarante voluntario, actívalo en tu perfil.`}
                />
              </div>
              <div className="tx-drow-v" style={{ color: 'var(--txt-m)' }}>$0</div>
            </div>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: 14,
            marginTop: 6,
            borderTop: '1px solid var(--c-divider, rgba(11, 15, 20, 0.06))',
          }}
        >
          <span style={{ fontSize: 14.5, fontWeight: 600, color: 'var(--txt)' }}>Lo que es tuyo hoy</span>
          <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--txt)', fontVariantNumeric: 'tabular-nums' }}>
            {fmt(disponible)}
          </span>
        </div>
      </div>

      {/* ── CTAs limpias sin demora ── */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button
          type="button"
          className="btn btn-primary btn-full"
          onClick={() => { setSelectedPayment(latest.id); navigate('I3') }}
        >
          Ver detalle completo
        </button>
        <button type="button" className="btn btn-secondary btn-full" onClick={() => navigate('I2')}>
          + Registrar otro
        </button>
        <button type="button" className="btn btn-ghost btn-full" onClick={() => switchTab(0)}>
          Ir al inicio
        </button>
      </div>
    </div>
  )
}
