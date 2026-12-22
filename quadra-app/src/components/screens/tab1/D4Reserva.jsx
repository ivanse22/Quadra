import { useAppStore } from '../../../store/useAppStore'
import { calcularMetaRenta } from '../../../lib/calculadoraFinanciera'
import { formatCompact, formatExact } from '../../../lib/formatUtils'
import ContextualHelp from '../../ui/ContextualHelp'

export default function D4Reserva() {
  const { navigate, switchTab, kpis, profile, theme } = useAppStore()
  const isDark = theme === 'dark'

  const ytd = kpis?.ytd || 0
  const reservaActual = kpis?.reservadoRenta || 0
  const { metaRenta: meta } = calcularMetaRenta(ytd, profile, kpis?.retencionesYTD || 0)
  const progressPercent = meta > 0 ? Math.min(Math.round((reservaActual / meta) * 100), 100) : 100

  const recommendations = [
    {
      key: 'fvp',
      title: 'Fondos voluntarios de pensión (FVP)',
      desc: 'Los aportes voluntarios son deducibles hasta el 30% del ingreso. Habla con tu entidad financiera.',
      bg: 'var(--fin-income-dim)',
      fg: 'var(--fin-income)',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
          <polyline points="17 6 23 6 23 12" />
        </svg>
      ),
    },
    {
      key: 'afc',
      title: 'Cuenta AFC',
      desc: 'El ahorro para vivienda también es deducible. Aplica si tienes crédito hipotecario o planeas uno.',
      bg: 'rgba(14, 165, 233, 0.12)',
      fg: isDark ? '#38BDF8' : '#0369A1',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
          <polyline points="9 22 9 12 15 12 15 22" />
        </svg>
      ),
    },
    {
      key: 'facturas',
      title: 'Facturas electrónicas',
      desc: 'Exige factura en tus gastos personales. El mínimo para aplicar el descuento es el 1% de tus compras.',
      bg: 'rgba(217, 119, 6, 0.12)',
      fg: '#D97706',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z" />
          <line x1="8" y1="9" x2="16" y2="9" />
          <line x1="8" y1="13" x2="16" y2="13" />
          <line x1="8" y1="17" x2="12" y2="17" />
        </svg>
      ),
    },
    {
      key: 'gastos',
      title: '¿Tienes gastos deducibles?',
      desc: 'Un contador puede ayudarte a identificar más deducciones según tu actividad específica.',
      bg: isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(51, 65, 85, 0.10)',
      fg: isDark ? '#94A3B8' : '#334155',
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="7" width="20" height="14" rx="2" />
          <path d="M16 7V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2" />
          <line x1="12" y1="12" x2="12.01" y2="12" />
        </svg>
      ),
    },
  ]

  return (
    <div className="q-body-inner">
      <ContextualHelp
        term="¿Qué es la declaración de renta?"
        explanation="Es una obligación anual en Colombia donde reportas tus ingresos al gobierno y calculas si debes pagar impuesto adicional o si te devuelven dinero. Aplica a personas con ingresos superiores a ~1.400 UVT al año. Al reservar mensualmente, evitas un pago grande de golpe en agosto."
      />

      <div className="hero-card">
        <div className="hero-eye">Reservado hasta hoy para tu renta</div>
        <div className="hero-amount">{formatExact(reservaActual)}</div>
        <div className="hero-sub">
          Guardado automáticamente de {formatCompact(ytd)} ingresados.
        </div>

        {/* Progress Bar Container */}
        <div className="hero-year-progress" style={{ marginBottom: 16 }}>
          <div className="hero-year-progress-head">
            <span className="hero-year-progress-lbl">Progreso de la meta anual</span>
            <span className="hero-year-tag">{progressPercent}%</span>
          </div>
          <div className="hero-year-bar-track" style={{ height: 6, overflow: 'hidden' }}>
            <div className="hero-year-bar-fill" style={{ width: `${progressPercent}%` }} />
          </div>
          <p className="hero-year-progress-meta" style={{ margin: 0, lineHeight: 1.45 }}>
            Meta estimada: {formatExact(meta)}. Consulta con un contador para identificar deducciones y reducir esta cifra.
          </p>
        </div>

        <div className="hero-breakdown">
          <div>
            <div className="hero-bk-lbl">Ingresos Tot. (YTD)</div>
            <div className="hero-bk-val">{formatExact(ytd)}</div>
          </div>
          <div>
            <div className="hero-bk-lbl">Meta Renta Est.</div>
            <div className="hero-bk-val">{formatExact(meta)}</div>
          </div>
        </div>
      </div>

      {/* E2.3 — Alerta si reserva baja */}
      {progressPercent < 50 && ytd > 0 && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
            <span
              className="q-notif-icon"
              style={{ background: 'rgba(217, 119, 6, 0.12)', color: '#D97706' }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </span>
            <div className="q-notif-body">
              <div className="card-title" style={{ marginBottom: 4 }}>
                Reserva por debajo de la meta
              </div>
              <p className="tx-sub" style={{ margin: 0, lineHeight: 1.48 }}>
                Estás por debajo del 50%. Ajusta tu proyección o revisa cuánto necesitas reservar para llegar a agosto sin sorpresas.
              </p>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              type="button"
              className="btn btn-secondary btn-full"
              style={{ height: 44, padding: '0 12px', fontSize: 13 }}
              onClick={() => navigate('A5')}
            >
              Proyectar reserva
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-full"
              style={{ height: 44, padding: '0 12px', fontSize: 13 }}
              onClick={() => switchTab(2)}
            >
              Ver mi año
            </button>
          </div>
        </div>
      )}

      {/* E2.3 — Recomendaciones accionables */}
      <div className="card" style={{ padding: '16px 0 4px' }}>
        <h3 className="card-title" style={{ margin: '0 16px 6px' }}>
          Cómo reducir tu impuesto
        </h3>
        {recommendations.map((item) => (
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

      <div className="q-status-actions">
        <button type="button" className="btn btn-secondary btn-full" onClick={() => switchTab(2)}>
          Ver resumen anual
        </button>
        <button type="button" className="btn btn-ghost btn-full" onClick={() => switchTab(0)}>
          Volver al inicio
        </button>
      </div>

      {/* TODO: future — captura automática de datos desde facturas electrónicas y validación automática de pagos PILA desde comprobantes */}
    </div>
  )
}
