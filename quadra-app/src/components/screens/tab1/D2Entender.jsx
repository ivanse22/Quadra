import { useRef, useState } from 'react'
import { useAppStore } from '../../../store/useAppStore'
import { calcularPago } from '../../../lib/calculadoraFinanciera'
import { formatExact } from '../../../lib/formatUtils'
import haptic from '../../../lib/haptics'
import AnimatedNumber from '../../ui/AnimatedNumber'
import DistributionBar from '../../ui/DistributionBar'

export default function D2Entender() {
  const { navigate, profile, theme } = useAppStore()
  const [montoBruto, setMontoBruto] = useState(2000000)
  const lastHapticRef = useRef(0)
  const lastSliderValRef = useRef(2000000)
  const isDark = theme === 'dark'
  const rentaColor = isDark ? '#94A3B8' : '#334155'
  const rentaBg = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(51, 65, 85, 0.10)'

  const ej = calcularPago(montoBruto, 'COP', 1, profile, {
    ytd: 0,
    retencionesYTD: 0,
    ingresosMesActual: 0,
    pilaReservadaMes: 0,
  })
  const pct = (v) => (montoBruto > 0 ? Math.round((v / montoBruto) * 100) : 0)

  const barSegments = [
    { key: 'disp', label: 'Disp.', pct: pct(ej.disponible), value: `${pct(ej.disponible)}%`, color: '#B8F200' },
    ...(ej.retencion > 0 ? [{ key: 'ret', label: 'Ret.', pct: pct(ej.retencion), value: `${pct(ej.retencion)}%`, color: '#F87171' }] : []),
    ...(ej.pila > 0 ? [{ key: 'pila', label: 'PILA', pct: pct(ej.pila), value: `${pct(ej.pila)}%`, color: '#FBBF24' }] : []),
    ...(ej.reserva > 0 ? [{ key: 'res', label: 'Renta', pct: pct(ej.reserva), value: `${pct(ej.reserva)}%`, color: 'rgba(255,255,255,0.55)' }] : []),
  ]

  const retPct = ej.retencionDetalle?.tasaSobreBrutoPct

  const handleSliderChange = (e) => {
    const next = Number(e.target.value)
    if (next !== lastSliderValRef.current) {
      lastSliderValRef.current = next
      const now = Date.now()
      if (now - lastHapticRef.current >= 55) {
        lastHapticRef.current = now
        haptic.selection()
      }
    }
    setMontoBruto(next)
  }

  const wiseNodes = [
    {
      key: 'bruto',
      label: 'Bruto',
      amount: montoBruto,
      sign: '',
      dotColor: 'rgba(255, 255, 255, 0.72)',
      valueColor: '#FFFFFF',
      isTotal: false,
    },
    {
      key: 'ret',
      label: retPct != null ? `Retención ${retPct}%` : 'Retención',
      amount: ej.retencion,
      sign: ej.retencion > 0 ? '−' : '',
      dotColor: ej.retencion > 0 ? '#FCA5A5' : 'rgba(255, 255, 255, 0.32)',
      valueColor: ej.retencion > 0 ? '#FCA5A5' : 'rgba(255, 255, 255, 0.55)',
      isTotal: false,
    },
    {
      key: 'pila',
      label: 'PILA',
      amount: ej.pila,
      sign: ej.pila > 0 ? '−' : '',
      dotColor: ej.pila > 0 ? '#FCD34D' : 'rgba(255, 255, 255, 0.32)',
      valueColor: ej.pila > 0 ? '#FCD34D' : 'rgba(255, 255, 255, 0.55)',
      isTotal: false,
    },
    {
      key: 'renta',
      label: 'Renta',
      amount: ej.reserva,
      sign: ej.reserva > 0 ? '−' : '',
      dotColor: ej.reserva > 0 ? '#CBD5E1' : 'rgba(255, 255, 255, 0.32)',
      valueColor: ej.reserva > 0 ? '#E2E8F0' : 'rgba(255, 255, 255, 0.55)',
      isTotal: false,
    },
    {
      key: 'tuyo',
      label: '= Tuyo',
      amount: ej.disponible,
      sign: '',
      dotColor: '#B8F200',
      valueColor: '#B8F200',
      isTotal: true,
    },
  ]

  const explainers = [
    {
      key: 'ret',
      title: '¿Qué es la retención en la fuente?',
      desc: `Tu cliente descuenta ${ej.retencionDetalle ? ej.retencionDetalle.tasaSobreBrutoPct + '%' : 'un porcentaje'} antes de transferirte. No es un gasto extra — lo declara tu cliente ante la DIAN a tu nombre.`,
      bg: 'var(--fin-deduct-dim)',
      fg: 'var(--fin-deduct)',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="19" y1="5" x2="5" y2="19" />
          <circle cx="6.5" cy="6.5" r="2.5" />
          <circle cx="17.5" cy="17.5" r="2.5" />
        </svg>
      ),
    },
    {
      key: 'pila',
      title: '¿Qué es el PILA?',
      desc: 'Salud (12,5%), pensión (16%) y ARL (0,522%) suman 29,022% sobre el 40% de tus ingresos (IBC, mínimo 1 SMMLV), equivalente a ~11,6% del bruto.',
      bg: 'rgba(217, 119, 6, 0.12)',
      fg: '#D97706',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      ),
    },
    {
      key: 'renta',
      title: '¿Qué es la reserva para renta?',
      desc: 'Si tus ingresos proyectados superan el tope anual para declarar, Quadra aparta una reserva para que no te tome por sorpresa.',
      bg: rentaBg,
      fg: rentaColor,
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11" />
        </svg>
      ),
    },
  ]

  return (
    <div className="q-body-inner">
      {/* Compact Interactive Simulador rápido */}
      <div className="hero-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div className="hero-eye">Simulador rápido</div>
          <span
            style={{
              fontSize: 'var(--type-meta)',
              fontWeight: 700,
              color: '#B8F200',
              background: 'rgba(184, 242, 0, 0.14)',
              border: '1px solid rgba(184, 242, 0, 0.28)',
              borderRadius: 9999,
              padding: '3px 10px',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            Bruto: {formatExact(montoBruto)}
          </span>
        </div>

        <div className="hero-amount" style={{ marginTop: 10 }}>
          <AnimatedNumber value={ej.disponible} format={formatExact} />
        </div>
        <div className="hero-sub">Lo que es tuyo hoy después de descuentos</div>

        <div style={{ marginTop: 14, marginBottom: 14 }}>
          <input
            type="range"
            className="d2-sim-slider"
            min={1000000}
            max={15000000}
            step={500000}
            value={montoBruto}
            onChange={handleSliderChange}
            aria-label="Simular monto bruto del pago"
          />
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 11,
              color: 'rgba(255, 255, 255, 0.62)',
              marginTop: 4,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <span>$1.000.000</span>
            <span>$15.000.000</span>
          </div>
        </div>

        <DistributionBar tone="dark" segments={barSegments} />

        <div
          className="wise-nodes"
          style={{
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            gap: 9,
            marginTop: 16,
            paddingTop: 14,
            borderTop: '1px solid rgba(255, 255, 255, 0.12)',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 5,
              top: 24,
              bottom: 10,
              width: 2,
              background: 'rgba(255, 255, 255, 0.18)',
              borderRadius: 2,
            }}
          />
          {wiseNodes.map((node) => (
            <div
              key={node.key}
              className="wise-node"
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                paddingLeft: 20,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: 0,
                  width: 12,
                  height: 12,
                  borderRadius: 9999,
                  background: node.dotColor,
                  border: '2px solid rgba(15, 20, 16, 0.85)',
                }}
              />
              <span
                style={{
                  fontSize: node.isTotal ? 13 : 12,
                  fontWeight: node.isTotal ? 700 : 500,
                  color: node.isTotal ? '#FFFFFF' : 'rgba(255, 255, 255, 0.74)',
                }}
              >
                {node.label}
              </span>
              <span
                style={{
                  fontSize: node.isTotal ? 14 : 12.5,
                  fontWeight: node.isTotal ? 800 : 600,
                  color: node.valueColor,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {node.sign}
                <AnimatedNumber value={node.amount} format={formatExact} />
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Concise grouped explainers card */}
      <div className="card" style={{ padding: '4px 0', border: '1px solid var(--border)' }}>
        {explainers.map((item) => (
          <div key={item.key} className="q-notif-item">
            <span className="q-notif-icon" style={{ background: item.bg, color: item.fg }}>
              {item.icon}
            </span>
            <div className="q-notif-body">
              <div className="tx-name">{item.title}</div>
              <p className="tx-sub" style={{ margin: '3px 0 0', lineHeight: 1.48 }}>{item.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* CTAs */}
      <div className="q-status-actions">
        <button type="button" className="btn btn-primary btn-full" onClick={() => navigate('I2')}>
          + Registrar un pago
        </button>
      </div>
    </div>
  )
}
