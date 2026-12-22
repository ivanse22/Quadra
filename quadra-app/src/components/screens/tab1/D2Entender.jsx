import { useAppStore } from '../../../store/useAppStore'
import { calcularPago } from '../../../lib/calculadoraFinanciera'
import { formatExact } from '../../../lib/formatUtils'
import DistributionBar from '../../ui/DistributionBar'

const EJEMPLO_BRUTO = 2000000

export default function D2Entender() {
  const { navigate, switchTab, profile, theme } = useAppStore()
  const isDark = theme === 'dark'
  const rentaColor = isDark ? '#94A3B8' : '#334155'
  const rentaBg = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(51, 65, 85, 0.10)'

  const ej = calcularPago(EJEMPLO_BRUTO, 'COP', 1, profile, {
    ytd: 0,
    retencionesYTD: 0,
    ingresosMesActual: 0,
    pilaReservadaMes: 0,
  })
  const pct = (v) => (EJEMPLO_BRUTO > 0 ? Math.round((v / EJEMPLO_BRUTO) * 100) : 0)
  const retLabel = ej.retencionDetalle
    ? `Retención en la fuente (${ej.retencionDetalle.tasaSobreBrutoPct}%)`
    : 'Retención en la fuente (0%)'

  const barSegments = [
    { key: 'disp', label: 'Disp.', pct: pct(ej.disponible), value: `${pct(ej.disponible)}%`, color: '#B8F200' },
    ...(ej.retencion > 0 ? [{ key: 'ret', label: 'Ret.', pct: pct(ej.retencion), value: `${pct(ej.retencion)}%`, color: '#F87171' }] : []),
    ...(ej.pila > 0 ? [{ key: 'pila', label: 'PILA', pct: pct(ej.pila), value: `${pct(ej.pila)}%`, color: '#FBBF24' }] : []),
    ...(ej.reserva > 0 ? [{ key: 'res', label: 'Renta', pct: pct(ej.reserva), value: `${pct(ej.reserva)}%`, color: 'rgba(255,255,255,0.55)' }] : []),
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
      desc: 'Salud (12,5% del IBC), pensión (16% del IBC) y ARL se calculan sobre el IBC mensual, no como un porcentaje fijo de tu factura.',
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
      {/* Obsidian Hero Example Card */}
      <div className="hero-card">
        <div className="hero-eye">Ejemplo: pago de {formatExact(EJEMPLO_BRUTO)}</div>
        <div className="hero-amount">{formatExact(ej.disponible)}</div>
        <div className="hero-sub">Lo que es tuyo hoy después de descuentos</div>
        <DistributionBar tone="dark" segments={barSegments} />
      </div>

      {/* Grouped breakdown rows */}
      <div className="desglose">
        <div className="drow">
          <div className="drow-l">Pago bruto recibido</div>
          <div className="drow-v" style={{ color: 'var(--fin-income)' }}>{formatExact(EJEMPLO_BRUTO)}</div>
        </div>
        <div className="drow">
          <div className="drow-l">{retLabel}</div>
          <div className="drow-v" style={{ color: ej.retencion > 0 ? 'var(--fin-deduct)' : 'var(--txt-m)' }}>
            {ej.retencion > 0 ? `−${formatExact(ej.retencion)}` : formatExact(0)}
          </div>
        </div>
        <div className="drow">
          <div className="drow-l">PILA (salud, pensión y ARL)</div>
          <div className="drow-v" style={{ color: ej.pila > 0 ? '#D97706' : 'var(--txt-m)' }}>
            {ej.pila > 0 ? `−${formatExact(ej.pila)}` : formatExact(0)}
          </div>
        </div>
        <div className="drow">
          <div className="drow-l">Reserva declaración</div>
          <div className="drow-v" style={{ color: ej.reserva > 0 ? rentaColor : 'var(--txt-m)' }}>
            {ej.reserva > 0 ? `−${formatExact(ej.reserva)}` : formatExact(0)}
          </div>
        </div>
        <div className="dtotal">
          <div className="dtotal-l">Lo que es tuyo hoy</div>
          <div className="tx-drow-v">{formatExact(ej.disponible)}</div>
        </div>
      </div>

      {/* Single grouped explainers card */}
      <div className="card" style={{ padding: '4px 0' }}>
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
        <button type="button" className="btn btn-ghost btn-full" onClick={() => switchTab(0)}>
          Volver al inicio
        </button>
      </div>
    </div>
  )
}
