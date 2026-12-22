import { useAppStore } from '../../../store/useAppStore'
import { calcularMetaRenta } from '../../../lib/calculadoraFinanciera'
import { formatCompact, formatExact } from '../../../lib/formatUtils'
import ContextualHelp from '../../ui/ContextualHelp'

export default function D4Reserva() {
  const { navigate, switchTab, kpis, profile, theme } = useAppStore()
  const isDark = theme === 'dark'

  const ytd = kpis?.ytd || 0
  const reservaActual = Math.max(0, kpis?.reservadoRenta || 0)
  const { metaRenta: rawMeta } = calcularMetaRenta(ytd, profile, kpis?.retencionesYTD || 0)
  const meta = Math.max(0, Math.round(rawMeta))
  const progressPercent = meta > 0
    ? Math.min(Math.round((reservaActual / meta) * 100), 100)
    : (reservaActual > 0 ? 100 : 0)
  const surplus = Math.max(0, reservaActual - meta)
  const remaining = Math.max(0, meta - reservaActual)

  const progressNote = meta === 0
    ? (reservaActual > 0
        ? 'Tu impuesto estimado hoy es $0. Lo que separaste queda a tu favor si tus ingresos suben.'
        : 'Con tus ingresos actuales aún no superas el umbral estimado para declarar renta.')
    : (remaining === 0
        ? 'Ya cubriste tu meta estimada para la declaración de este año.'
        : `Te faltan ${formatExact(remaining)} para cubrir tu renta estimada de este año.`)

  const recommendations = [
    {
      key: 'fvp',
      badge: 'Hasta 30%',
      title: 'Fondos voluntarios de pensión (FVP)',
      desc: 'Tus aportes voluntarios son deducibles hasta el 30% del ingreso. Consúltalo con tu entidad financiera.',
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
      badge: 'Vivienda',
      title: 'Cuenta AFC',
      desc: 'El ahorro programado para vivienda también es deducible si tienes crédito hipotecario o planeas uno.',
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
      badge: '1% compras',
      title: 'Facturas electrónicas',
      desc: 'Pide factura electrónica en tus compras personales; puedes deducir el 1% del valor total.',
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

        <div style={{ marginTop: 16, marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: 12.5, fontWeight: 500, color: 'rgba(255,255,255,0.72)' }}>
              Progreso de la meta anual
            </span>
            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: '#B8F200',
                background: 'rgba(184, 242, 0, 0.14)',
                padding: '3px 9px',
                borderRadius: 9999,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {progressPercent}%
            </span>
          </div>
          <div style={{ height: 6, background: 'rgba(255,255,255,0.14)', borderRadius: 9999, overflow: 'hidden', marginBottom: 10 }}>
            <div
              style={{
                height: '100%',
                width: `${progressPercent}%`,
                background: '#B8F200',
                borderRadius: 9999,
                transition: 'width 0.7s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          </div>
          <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.45, color: 'rgba(255,255,255,0.68)' }}>
            {progressNote}
          </p>
        </div>

        <div className="hero-breakdown">
          <div>
            <div className="hero-bk-lbl">Ingresos YTD</div>
            <div className="hero-bk-val">{formatCompact(ytd)}</div>
          </div>
          <div>
            <div className="hero-bk-lbl">Meta est.</div>
            <div className="hero-bk-val">{formatExact(meta)}</div>
          </div>
          <div>
            <div className="hero-bk-lbl">{remaining > 0 ? 'Pendiente' : 'A tu favor'}</div>
            <div className="hero-bk-val" style={{ color: remaining === 0 && surplus > 0 ? '#B8F200' : '#FFFFFF' }}>
              {formatExact(remaining > 0 ? remaining : surplus)}
            </div>
          </div>
        </div>
      </div>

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
                Estás por debajo del 50%. Ajusta tu proyección para llegar a agosto sin sorpresas.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="card" style={{ padding: '16px 0 6px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '0 16px 6px' }}>
          <h3 className="card-title" style={{ margin: 0 }}>
            Cómo reducir tu impuesto
          </h3>
          <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--txt-m)' }}>
            Deducciones legales
          </span>
        </div>
        {recommendations.map((item) => (
          <div key={item.key} className="q-notif-item">
            <span className="q-notif-icon" style={{ background: item.bg, color: item.fg }}>
              {item.icon}
            </span>
            <div className="q-notif-body">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div className="tx-name">{item.title}</div>
                <span
                  style={{
                    flexShrink: 0,
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: 9999,
                    background: item.bg,
                    color: item.fg,
                  }}
                >
                  {item.badge}
                </span>
              </div>
              <p className="tx-sub" style={{ margin: '4px 0 0', lineHeight: 1.48 }}>{item.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="q-status-actions">
        <button type="button" className="btn btn-primary btn-full" onClick={() => navigate('A5')}>
          Proyectar mi renta
        </button>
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
