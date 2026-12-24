import { useState } from 'react'
import { motion } from 'motion/react'
const MotionCircle = motion.circle
const MotionDiv = motion.div
import { useAppStore } from '../../../store/useAppStore'
import { calcularMetaRenta } from '../../../lib/calculadoraFinanciera'
import { formatCompact, formatExact } from '../../../lib/formatUtils'
import haptic from '../../../lib/haptics'
import AnimatedNumber from '../../ui/AnimatedNumber'
import ContextualHelp from '../../ui/ContextualHelp'
import TapToLearn from '../../ui/TapToLearn'

export default function D4Reserva() {
  const { navigate, switchTab, kpis, profile, theme, hideBalances, toggleHideBalances } = useAppStore()
  const [expandedKey, setExpandedKey] = useState(null)
  const [customGoal, setCustomGoal] = useState(null)
  const [isEditingGoal, setIsEditingGoal] = useState(false)
  const [goalInput, setGoalInput] = useState('')
  const [showDeductions, setShowDeductions] = useState(false)
  const [afcInput, setAfcInput] = useState('')
  const [fvpInput, setFvpInput] = useState('')
  const [facturasInput, setFacturasInput] = useState('')
  const isDark = theme === 'dark'

  const ytd = kpis?.ytd || 0
  const reservaActual = Math.max(0, kpis?.reservadoRenta || 0)
  const { metaRenta: rawMeta, proyeccionAnual } = calcularMetaRenta(ytd, profile, kpis?.retencionesYTD || 0)
  const afcVal = Number(String(afcInput).replace(/[^\d]/g, '')) || 0
  const fvpVal = Number(String(fvpInput).replace(/[^\d]/g, '')) || 0
  const facturasVal = Number(String(facturasInput).replace(/[^\d]/g, '')) || 0
  const maxAfcFvp = Math.round((proyeccionAnual || ytd) * 0.3)
  const totalDeductions = Math.min(afcVal + fvpVal, maxAfcFvp > 0 ? maxAfcFvp : afcVal + fvpVal) + Math.round(facturasVal * 0.01)
  const deductionTaxSaving = Math.round(totalDeductions * 0.19)
  const calculatedMeta = Math.max(0, Math.round(rawMeta) - deductionTaxSaving)
  const meta = customGoal !== null ? customGoal : calculatedMeta
  const progressPercent = meta > 0
    ? Math.min(Math.round((reservaActual / meta) * 100), 100)
    : 0
  const isProactiveBuffer = meta === 0 && reservaActual > 0
  const ringLabel = meta > 0 ? `${progressPercent}%` : (isProactiveBuffer ? 'Activa' : '0%')
  const ringColor = meta > 0 ? '#B8F200' : 'rgba(255,255,255,0.68)'
  const ringStroke = meta > 0 ? '#B8F200' : 'rgba(255,255,255,0.28)'
  const surplus = Math.max(0, reservaActual - meta)
  const remaining = Math.max(0, meta - reservaActual)

  const progressNote = meta === 0
    ? (reservaActual > 0
        ? 'Tu impuesto estimado hoy es $0. Tu reserva activa queda como colchón preventivo si tus ingresos suben.'
        : 'Con tus ingresos actuales aún no superas el umbral estimado para declarar renta.')
    : (remaining === 0
        ? 'Ya cubriste tu meta estimada para la declaración de este año.'
        : `Te faltan ${formatExact(remaining)} para cubrir tu renta estimada de este año.`)

  const recommendations = [
    {
      key: 'fvp',
      badge: 'Hasta 30%',
      title: 'Fondos voluntarios (FVP)',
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
        explanation="Es una obligación anual en Colombia donde reportas tus ingresos al gobierno y calculas si debes pagar impuesto adicional o si te devuelven dinero. Aplica a personas con ingresos superiores a ~1.400 UVT al año. Al reservar mensualmente, evitas un pago grande de golpe entre agosto–octubre (según tu cédula/NIT)."
      />

      <div className="hero-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="hero-eye">Reservado hasta hoy para tu renta</div>
            <div
              className={`hero-amount d1c-blur-val ${hideBalances ? 'is-blurred' : ''}`}
              onDoubleClick={() => {
                haptic.tap()
                toggleHideBalances()
              }}
              style={{
                cursor: 'pointer',
                userSelect: 'none',
                ...(hideBalances ? { filter: 'blur(9px)', opacity: 0.7 } : {}),
                transition: 'filter 240ms ease, opacity 220ms ease',
              }}
              title="Doble toque para ocultar o mostrar saldo"
            >
              <AnimatedNumber value={reservaActual} format={formatExact} />
            </div>
            <div className="hero-sub">
              Guardado automáticamente de {formatCompact(ytd)} ingresados ·{' '}
              <TapToLearn
                term="1.400 UVT"
                title="Umbral de declaración (1.400 UVT)"
                explanation="En Colombia, si tus ingresos brutos anuales superan 1.400 UVT debes presentar declaración de renta. Quadra aparta tu Reserva mes a mes para que llegues cubierto."
                example={`Tus ingresos YTD: ${formatCompact(ytd)} · Reserva acumulada: ${formatExact(reservaActual)}`}
              />
            </div>
          </div>

          <div style={{ position: 'relative', width: 66, height: 66, flexShrink: 0 }} aria-hidden="true">
            <svg width="66" height="66" viewBox="0 0 66 66">
              <circle cx="33" cy="33" r="27" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="5.5" />
              <MotionCircle
                cx="33"
                cy="33"
                r="27"
                fill="none"
                stroke={ringStroke}
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 27}
                initial={{ strokeDashoffset: 2 * Math.PI * 27 }}
                animate={{ strokeDashoffset: 2 * Math.PI * 27 * (1 - Math.min(1, Math.max(0, progressPercent / 100))) }}
                transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                transform="rotate(-90 33 33)"
              />
            </svg>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: isProactiveBuffer ? 11.5 : 13,
                fontWeight: 700,
                color: ringColor,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {ringLabel}
            </div>
          </div>
        </div>

        <div style={{ marginTop: 14, marginBottom: 16 }}>
          <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.45, color: 'rgba(255,255,255,0.68)' }}>
            {progressNote}
          </p>
        </div>

        {/* Revolut Vaults Milestones Progress Bar (25%, 50%, 100%) */}
        <div style={{ marginBottom: 18 }}>
          <div
            style={{
              position: 'relative',
              height: 8,
              borderRadius: 9999,
              background: 'rgba(255, 255, 255, 0.12)',
              overflow: 'visible',
            }}
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progreso hacia tu meta de renta"
          >
            <MotionDiv
              initial={{ width: 0 }}
              animate={{ width: `${progressPercent}%` }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              style={{
                height: '100%',
                borderRadius: 9999,
                background: '#B8F200',
              }}
            />
            {[25, 50, 100].map((m) => {
              const reached = meta > 0 && progressPercent >= m
              return (
                <div
                  key={m}
                  style={{
                    position: 'absolute',
                    left: `${m}%`,
                    top: '50%',
                    transform: 'translate(-50%, -50%)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    pointerEvents: 'none',
                  }}
                >
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 9999,
                      background: reached ? '#B8F200' : 'rgba(255, 255, 255, 0.28)',
                      border: '2px solid #0B0F14',
                      boxShadow: reached ? '0 0 8px rgba(184, 242, 0, 0.65)' : 'none',
                      transition: 'background 220ms ease, box-shadow 220ms ease',
                    }}
                  />
                </div>
              )
            })}
          </div>
          <div
            style={{
              position: 'relative',
              height: 16,
              marginTop: 5,
              fontSize: 10.5,
              fontWeight: 600,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {[25, 50, 100].map((m) => {
              const reached = meta > 0 && progressPercent >= m
              return (
                <span
                  key={m}
                  style={{
                    position: 'absolute',
                    left: `${m}%`,
                    transform: m === 100 ? 'translateX(-100%)' : 'translateX(-50%)',
                    color: reached ? '#B8F200' : 'rgba(255, 255, 255, 0.45)',
                    transition: 'color 220ms ease',
                  }}
                >
                  {m}%
                </span>
              )
            })}
          </div>
        </div>

        <div className="hero-breakdown">
          <div>
            <div className="hero-bk-lbl">Ingresos YTD</div>
            <div className={`hero-bk-val d1c-blur-val ${hideBalances ? 'is-blurred' : ''}`}>
              <AnimatedNumber value={ytd} format={formatCompact} />
            </div>
          </div>
          <div>
            <div className="hero-bk-lbl" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span>{customGoal !== null ? 'Meta pers.' : 'Meta est.'}</span>
              <button
                type="button"
                onClick={() => {
                  haptic.tap()
                  setGoalInput(String(meta))
                  setIsEditingGoal((v) => !v)
                }}
                aria-label="Editar meta de renta"
                style={{
                  background: 'rgba(255,255,255,0.12)',
                  border: 'none',
                  borderRadius: 6,
                  color: '#B8F200',
                  fontSize: 10,
                  fontWeight: 700,
                  padding: '2px 6px',
                  cursor: 'pointer',
                }}
              >
                {isEditingGoal ? 'Cerrar' : 'Editar'}
              </button>
            </div>
            <div className={`hero-bk-val d1c-blur-val ${hideBalances ? 'is-blurred' : ''}`}>
              <AnimatedNumber value={meta} format={formatExact} />
            </div>
          </div>
          <div>
            <div className="hero-bk-lbl">{remaining > 0 ? 'Pendiente' : 'A tu favor'}</div>
            <div className={`hero-bk-val d1c-blur-val ${hideBalances ? 'is-blurred' : ''}`} style={{ color: remaining === 0 && surplus > 0 ? '#B8F200' : '#FFFFFF' }}>
              <AnimatedNumber value={remaining > 0 ? remaining : surplus} format={formatExact} />
            </div>
          </div>
        </div>

        {isEditingGoal && (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const parsed = Number(String(goalInput).replace(/[^\d]/g, ''))
              if (!Number.isFinite(parsed) || parsed < 0) return
              setCustomGoal(Math.round(parsed))
              setIsEditingGoal(false)
              haptic.success()
            }}
            style={{
              marginTop: 12,
              paddingTop: 12,
              borderTop: '1px solid rgba(255, 255, 255, 0.12)',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <input
              type="text"
              inputMode="numeric"
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value)}
              placeholder="Meta en COP"
              aria-label="Nueva meta de renta en COP"
              style={{
                flex: '1 1 130px',
                minWidth: 0,
                height: 36,
                padding: '0 10px',
                borderRadius: 10,
                border: '1px solid rgba(255, 255, 255, 0.2)',
                background: 'rgba(255, 255, 255, 0.08)',
                color: '#FFFFFF',
                fontSize: 13,
                fontWeight: 600,
              }}
            />
            <button
              type="submit"
              style={{
                height: 36,
                padding: '0 12px',
                borderRadius: 10,
                border: 'none',
                background: '#B8F200',
                color: '#0B0F14',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Guardar
            </button>
            {customGoal !== null && (
              <button
                type="button"
                onClick={() => {
                  haptic.tap()
                  setCustomGoal(null)
                  setIsEditingGoal(false)
                }}
                style={{
                  height: 36,
                  padding: '0 10px',
                  borderRadius: 10,
                  border: '1px solid rgba(255, 255, 255, 0.18)',
                  background: 'transparent',
                  color: 'rgba(255, 255, 255, 0.78)',
                  fontSize: 11.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Auto
              </button>
            )}
          </form>
        )}
      </div>

      {meta > 0 && progressPercent < 50 && ytd > 0 && (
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
                Estás por debajo del 50%. Ajusta tu proyección para llegar a agosto–octubre (según tu cédula/NIT) sin sorpresas.
              </p>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px' }}>
          <h3 className="card-title" style={{ margin: 0 }}>
            Cómo reducir tu impuesto
          </h3>
          <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--txt-m)' }}>
            Deducciones legales
          </span>
        </div>
        {recommendations.map((item) => {
          const isExpanded = expandedKey === item.key
          return (
            <div
              key={item.key}
              className="card"
              style={{ padding: 0, border: '1px solid var(--border)', overflow: 'hidden' }}
            >
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={() => setExpandedKey(isExpanded ? null : item.key)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '14px 16px',
                  background: 'transparent',
                  border: 'none',
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <span className="q-notif-icon" style={{ background: item.bg, color: item.fg }}>
                  {item.icon}
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="tx-name" style={{ lineHeight: 1.3, whiteSpace: 'normal', overflow: 'visible', textOverflow: 'clip' }}>{item.title}</div>
                </div>
                <span
                  style={{
                    flexShrink: 0,
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '3px 9px',
                    borderRadius: 9999,
                    background: item.bg,
                    color: item.fg,
                  }}
                >
                  {item.badge}
                </span>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="var(--txt-m)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  style={{
                    flexShrink: 0,
                    transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>
              {isExpanded && (
                <div
                  style={{
                    padding: '10px 16px 14px',
                    borderTop: '1px solid var(--border)',
                  }}
                >
                  <p className="tx-sub" style={{ margin: 0, lineHeight: 1.5 }}>{item.desc}</p>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="card" style={{ padding: 0, border: '1px solid var(--border)', overflow: 'hidden' }}>
        <button
          type="button"
          aria-expanded={showDeductions}
          onClick={() => {
            haptic.tap()
            setShowDeductions((v) => !v)
          }}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '14px 16px',
            background: 'transparent',
            border: 'none',
            textAlign: 'left',
            cursor: 'pointer',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div className="tx-name">Simular deducciones (AFC / FVP / Facturas 1%)</div>
            <div className="tx-sub" style={{ marginTop: 2 }}>
              {deductionTaxSaving > 0
                ? `Ahorro estimado en meta: −${formatExact(deductionTaxSaving)}`
                : 'Calcula cómo bajan tu meta de renta'}
            </div>
          </div>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--txt-m)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            style={{
              flexShrink: 0,
              transform: showDeductions ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
        {showDeductions && (
          <div style={{ padding: '12px 16px 16px', borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="field" style={{ marginBottom: 0 }}>
              <label className="field-label" htmlFor="ded-afc">Aportes Cuenta AFC (COP/año)</label>
              <input
                id="ded-afc"
                type="text"
                inputMode="numeric"
                className="field-input"
                value={afcInput}
                onChange={(e) => setAfcInput(e.target.value)}
                placeholder="Ej. 3000000"
              />
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label className="field-label" htmlFor="ded-fvp">Fondos voluntarios FVP (COP/año)</label>
              <input
                id="ded-fvp"
                type="text"
                inputMode="numeric"
                className="field-input"
                value={fvpInput}
                onChange={(e) => setFvpInput(e.target.value)}
                placeholder="Ej. 2000000"
              />
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label className="field-label" htmlFor="ded-facturas">Compras con factura electrónica (1% deducible)</label>
              <input
                id="ded-facturas"
                type="text"
                inputMode="numeric"
                className="field-input"
                value={facturasInput}
                onChange={(e) => setFacturasInput(e.target.value)}
                placeholder="Ej. 10000000"
              />
            </div>
          </div>
        )}
      </div>

      <div className="q-status-actions">
        <button type="button" className="btn btn-primary btn-full" onClick={() => navigate('A5')}>
          Proyectar mi renta
        </button>
        <button type="button" className="btn btn-secondary btn-full" onClick={() => switchTab(2)}>
          Ver resumen anual
        </button>
      </div>

      {/* TODO: future — captura automática de datos desde facturas electrónicas y validación automática de pagos PILA desde comprobantes */}
    </div>
  )
}
