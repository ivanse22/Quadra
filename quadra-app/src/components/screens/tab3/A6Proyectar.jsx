import { useMemo, useRef, useState } from 'react'
import { useAppStore } from '../../../store/useAppStore'
import { calcularPago } from '../../../lib/calculadoraFinanciera'
import { toSafeDate } from '../../../lib/dateUtils'
import { formatExact } from '../../../lib/formatUtils'
import DistributionBar from '../../ui/DistributionBar'
import StatusCard from '../../ui/StatusCard'

const PRESETS = [2000000, 4000000, 6000000, 10000000]

export default function A6Proyectar() {
  const { profile, setProfile, showToast, payments } = useAppStore()
  const initialMonthly = profile.metaAnual ? Math.round(profile.metaAnual / 12) : 2000000
  const [monthly, setMonthly] = useState(initialMonthly)
  const [customMode, setCustomMode] = useState(!PRESETS.includes(initialMonthly))
  const [saved, setSaved] = useState(false)
  const customInputRef = useRef(null)

  // Motor único de cálculo (misma lógica legal que I2Registro y D2Entender)
  const calc = useMemo(() => {
    const safeMonthly = Math.max(0, Number(monthly) || 0)
    const fakeYtd = safeMonthly * new Date().getMonth()
    return calcularPago(safeMonthly, 'COP', 1, profile, {
      ytd: fakeYtd,
      retencionesYTD: 0,
      ingresosMesActual: 0,
      pilaReservadaMes: 0,
    })
  }, [monthly, profile])

  const retencionRate = monthly > 0 ? calc.retencion / monthly : 0
  const pilaRate = monthly > 0 ? calc.pila / monthly : 0
  const reservaRate = monthly > 0 ? calc.reserva / monthly : 0
  const disposable = calc.disponible
  const dispPct = monthly > 0 ? Math.max(0, Math.round((disposable / monthly) * 100)) : 0

  const avgMonthly = useMemo(() => {
    const year = new Date().getFullYear()
    const months = new Set()
    const total = payments
      .filter((p) => p.type !== 'pila' && p.type !== 'renta' && p.date)
      .filter((p) => {
        const d = toSafeDate(p.date)
        return d && d.getFullYear() === year
      })
      .reduce((s, p) => {
        const d = toSafeDate(p.date)
        if (d) months.add(d.getMonth())
        return s + (p.gross || 0)
      }, 0)
    return months.size > 0 ? Math.round(total / months.size) : 0
  }, [payments])

  const handleSaveMeta = () => {
    setProfile({ ...profile, metaAnual: monthly * 12 })
    showToast({ type: 'success', message: 'Meta anual guardada en tu perfil.' })
    setSaved(true)
  }

  const selectPreset = (v) => {
    setMonthly(v)
    setCustomMode(false)
    setSaved(false)
  }

  const handleCustomSelect = () => {
    setCustomMode(true)
    setSaved(false)
    requestAnimationFrame(() => customInputRef.current?.focus())
  }

  const chipStyle = (active) => ({
    padding: '9px 16px',
    borderRadius: 9999,
    border: 'none',
    background: active ? 'var(--dock-pill-bg)' : 'var(--surf-1)',
    color: active ? 'var(--dock-pill-fg)' : 'var(--txt)',
    boxShadow: active ? 'none' : 'var(--shadow-sm)',
    fontFamily: 'var(--q-font)',
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'background 150ms ease, color 150ms ease, transform 120ms ease',
  })

  const retPct = Math.round(retencionRate * 100)
  const pilaPct = Math.round(pilaRate * 100)
  const resPct = Math.round(reservaRate * 100)

  const barSegments = [
    { key: 'disp', label: 'Disp.', pct: dispPct, value: `${dispPct}%`, color: '#B8F200' },
    ...(retPct > 0 ? [{ key: 'ret', label: 'Ret.', pct: retPct, value: `${retPct}%`, color: '#F87171' }] : []),
    ...(pilaPct > 0 ? [{ key: 'pila', label: 'PILA', pct: pilaPct, value: `${pilaPct}%`, color: '#FBBF24' }] : []),
    ...(resPct > 0 ? [{ key: 'res', label: 'Renta', pct: resPct, value: `${resPct}%`, color: 'rgba(255,255,255,0.55)' }] : []),
  ]

  const sliderValue = Math.min(20000000, Math.max(1000000, monthly || 1000000))
  const sliderPct = ((sliderValue - 1000000) / (20000000 - 1000000)) * 100

  return (
    <div className="q-body-inner">
      <div className="field">
        <label htmlFor="a6-monthly-input" className="field-label">¿Cuánto esperas ganar por mes?</label>
        <span className="field-sub">Estimación de tu ingreso bruto mensual</span>

        {/* ── Smooth Range Slider ($1M – $20M, step 500k) ── */}
        <div
          className="card"
          style={{
            marginTop: 10,
            padding: '14px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
            <label htmlFor="a6-monthly-slider" style={{ fontSize: 12, fontWeight: 600, color: 'var(--txt-m)' }}>
              Ajuste rápido
            </label>
            <span
              style={{
                fontFamily: 'var(--q-font)',
                fontSize: 16,
                fontWeight: 700,
                color: 'var(--txt)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {formatExact(monthly)}
            </span>
          </div>
          <input
            id="a6-monthly-slider"
            type="range"
            className="d2-sim-slider"
            min={1000000}
            max={20000000}
            step={500000}
            value={sliderValue}
            onChange={(e) => {
              const nextVal = Number(e.target.value)
              setMonthly(nextVal)
              setCustomMode(!PRESETS.includes(nextVal))
              setSaved(false)
            }}
            aria-label="Ingreso mensual esperado"
            style={{
              background: `linear-gradient(to right, #B8F200 0%, #B8F200 ${sliderPct}%, var(--surf-2) ${sliderPct}%, var(--surf-2) 100%)`,
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--txt-m)', fontVariantNumeric: 'tabular-nums' }}>
            <span>$1M</span>
            <span>$10.5M</span>
            <span>$20M</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
          {PRESETS.map((v) => {
            const active = monthly === v && !customMode
            return (
              <button
                key={v}
                type="button"
                onClick={() => selectPreset(v)}
                aria-pressed={active}
                style={chipStyle(active)}
              >
                ${(v / 1000000).toFixed(0)}M
              </button>
            )
          })}
          <button
            type="button"
            onClick={handleCustomSelect}
            aria-pressed={customMode}
            style={chipStyle(customMode)}
          >
            Otro
          </button>
        </div>
        {customMode && (
          <div style={{ position: 'relative', marginTop: 10 }}>
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: 14,
                top: '50%',
                transform: 'translateY(-50%)',
                fontSize: 15,
                fontWeight: 700,
                color: 'var(--txt-m)',
                pointerEvents: 'none',
              }}
            >
              $
            </span>
            <input
              id="a6-monthly-input"
              ref={customInputRef}
              className="q-input"
              style={{ paddingLeft: 28, fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}
              type="text"
              inputMode="numeric"
              value={monthly ? monthly.toLocaleString('es-CO') : ''}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '')
                setMonthly(digits ? Number(digits) : 0)
                setSaved(false)
              }}
              placeholder="Ej. 8.500.000"
            />
          </div>
        )}
      </div>

      {monthly > 0 ? (
        <>
          <div
            className="hero-card"
            style={{
              background: '#0B0F14',
              color: '#FFFFFF',
              borderRadius: 24,
              padding: 20,
              marginBottom: 0,
            }}
          >
            <div className="hero-eye" style={{ color: 'rgba(255, 255, 255, 0.64)', marginBottom: 6 }}>
              Disponible real estimado / mes
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
              <div
                className="hero-amount"
                style={{
                  color: '#FFFFFF',
                  fontFamily: 'var(--q-font)',
                  fontSize: 'var(--type-display)',
                  fontWeight: 700,
                  letterSpacing: '-0.04em',
                  lineHeight: 1.05,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {formatExact(disposable)}
              </div>
              <span
                style={{
                  padding: '3px 9px',
                  borderRadius: 9999,
                  background: 'rgba(184, 242, 0, 0.16)',
                  color: '#B8F200',
                  fontSize: 11.5,
                  fontWeight: 700,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {dispPct}% neto
              </span>
            </div>
            <div className="hero-sub" style={{ color: 'rgba(255, 255, 255, 0.64)', marginTop: 6 }}>
              De {formatExact(monthly)} brutos · basado en tu perfil
            </div>

            <div style={{ marginTop: 14, marginBottom: 14 }}>
              <DistributionBar tone="dark" segments={barSegments} />
            </div>

            <div>
              <div className="tx-drow" style={{ borderColor: 'rgba(255, 255, 255, 0.10)' }}>
                <span className="tx-drow-l" style={{ color: 'rgba(255, 255, 255, 0.68)' }}>PILA</span>
                <span className="tx-drow-v" style={{ color: '#FBBF24' }}>−{formatExact(calc.pila)}</span>
              </div>
              <div className="tx-drow" style={{ borderColor: 'rgba(255, 255, 255, 0.10)' }}>
                <span className="tx-drow-l" style={{ color: 'rgba(255, 255, 255, 0.68)' }}>Retención ({retPct}%)</span>
                <span className="tx-drow-v" style={{ color: '#F87171' }}>−{formatExact(calc.retencion)}</span>
              </div>
              <div className="tx-drow" style={{ borderBottom: 'none' }}>
                <span className="tx-drow-l" style={{ color: 'rgba(255, 255, 255, 0.68)' }}>Reserva renta</span>
                <span className="tx-drow-v" style={{ color: 'rgba(255, 255, 255, 0.88)' }}>−{formatExact(calc.reserva)}</span>
              </div>
            </div>
          </div>

          {avgMonthly > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', padding: '0 4px' }}>
              <span style={{ fontSize: 12, color: 'var(--txt-m)', fontVariantNumeric: 'tabular-nums' }}>
                Tu promedio real: <strong style={{ color: 'var(--txt)', fontWeight: 600 }}>{formatExact(avgMonthly)}/mes</strong>
              </span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  padding: '4px 10px',
                  borderRadius: 9999,
                  fontSize: 11,
                  fontWeight: 600,
                  background: monthly >= avgMonthly ? 'var(--fin-income-dim)' : 'var(--fin-reserve-dim)',
                  color: monthly >= avgMonthly ? 'var(--fin-income)' : 'var(--fin-reserve)',
                }}
              >
                {monthly >= avgMonthly ? 'Por encima de tu media' : 'Por debajo de tu media'}
              </span>
            </div>
          )}

          <div className="card">
            <div className="card-title" style={{ marginBottom: 8 }}>Proyección anual</div>
            <div>
              <div className="tx-drow">
                <span className="tx-drow-l">12 meses bruto</span>
                <span className="tx-drow-v">{formatExact(monthly * 12)}</span>
              </div>
              <div className="tx-drow">
                <span className="tx-drow-l">12 meses disponible</span>
                <span className="tx-drow-v" style={{ color: 'var(--fin-income)' }}>{formatExact(disposable * 12)}</span>
              </div>
              <div className="tx-drow">
                <span className="tx-drow-l">Reserva declaración</span>
                <span className="tx-drow-v" style={{ color: 'var(--txt-2)' }}>{formatExact(calc.reserva * 12)}</span>
              </div>
            </div>
          </div>
        </>
      ) : (
        <StatusCard
          variant="empty"
          eyebrow="Simulador mensual"
          title="Ingresa un monto esperado"
          description="Elige una de las opciones rápidas o escribe cuánto esperas facturar al mes para proyectar tu disponible."
          icon={(
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v8M8 12h8" />
            </svg>
          )}
        />
      )}

      <button
        type="button"
        className={`btn btn-full ${saved ? 'btn-secondary' : 'btn-primary'}`}
        onClick={handleSaveMeta}
        disabled={saved || !monthly}
        style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
      >
        {saved ? (
          <>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            Meta guardada en tu perfil
          </>
        ) : (
          'Aplicar como meta anual →'
        )}
      </button>
    </div>
  )
}
