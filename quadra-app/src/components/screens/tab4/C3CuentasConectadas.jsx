import { useMemo } from 'react'
import { useAppStore } from '../../../store/useAppStore'
import { IconBuildingBank } from '../../ui/Icons'
import StatusCard from '../../ui/StatusCard'

function AccountIcon({ id }) {
  if (id === 'wise') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="22" y1="2" x2="11" y2="13" />
        <polygon points="22 2 15 22 11 13 2 9 22 2" />
      </svg>
    )
  }
  if (id === 'pse') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    )
  }
  return <IconBuildingBank size={20} />
}

const ACCOUNT_STYLES = {
  wise: { bg: 'rgba(22, 163, 74, 0.12)', color: 'var(--fin-income)' },
  bank: { bg: 'rgba(51, 65, 85, 0.10)', color: 'var(--txt)' },
  pse: { bg: 'rgba(217, 119, 6, 0.12)', color: '#D97706' },
}

export default function C3CuentasConectadas() {
  const { navigate, switchTab, payments, profile, alerts, connectedAccounts, removeConnectedAccount, showToast } = useAppStore()

  const accounts = useMemo(() => {
    const accountMap = new Map()
    ;(connectedAccounts || []).forEach((acc) => {
      accountMap.set(acc.id, {
        ...acc,
        isManual: true,
      })
    })
    payments.forEach((payment) => {
      if (payment.currency && payment.currency !== 'COP' && !accountMap.has('wise')) {
        accountMap.set('wise', {
          id: 'wise',
          name: 'Wise',
          type: `Cuenta ${payment.currency} · pagos internacionales`,
          isManual: false,
        })
      }
      if (payment.method === 'Transferencia' && !accountMap.has('bank')) {
        accountMap.set('bank', {
          id: 'bank',
          name: 'Cuenta bancaria',
          type: 'Transferencias en COP registradas',
          isManual: false,
        })
      }
      if ((payment.method === 'PSE' || payment.type === 'pila') && !accountMap.has('pse')) {
        accountMap.set('pse', {
          id: 'pse',
          name: 'PSE',
          type: 'Usada para pagos de PILA',
          isManual: false,
        })
      }
    })
    return [...accountMap.values()]
  }, [payments, connectedAccounts])

  const activeAlerts = Object.values(alerts || {}).filter(Boolean).length
  const totalAlerts = Object.keys(alerts || {}).length || 5
  const regimenLabel = { simple: 'Régimen Simple', ordinario: 'Régimen Ordinario', unclear: 'Sin definir' }[profile?.regimen] || 'Régimen Ordinario'

  return (
    <div className="q-body-inner">
      <div className="hero-card">
        <div className="hero-eye">Cuentas y bancos</div>

        <div
          style={{
            marginTop: 8,
            fontSize: 'var(--type-title-lg)',
            fontWeight: 700,
            letterSpacing: '-0.03em',
            color: '#FFFFFF',
            fontVariantNumeric: 'tabular-nums',
            lineHeight: 1.15,
          }}
        >
          {accounts.length === 0
            ? 'Sin cuentas conectadas'
            : `${accounts.length} ${accounts.length === 1 ? 'cuenta conectada' : 'cuentas conectadas'}`}
        </div>
        <div className="hero-sub" style={{ marginTop: 6 }}>
          {accounts.length === 0
            ? 'Conecta tu banco o billetera para sincronizar tus movimientos.'
            : 'Métodos detectados en tus ingresos y pagos de PILA.'}
        </div>

        <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => navigate('C4')}
          >
            + Agregar cuenta
          </button>
        </div>
      </div>

      {accounts.length === 0 ? (
        <StatusCard
          variant="empty"
          eyebrow="Sin conexiones"
          title="Sin cuentas conectadas aún"
          description="Conecta una cuenta bancaria o billetera para ver aquí tus métodos frecuentes."
        />
      ) : (
        <div
          className="tx-list"
          role="list"
          aria-label="Cuentas conectadas"
          style={{ border: '1px solid var(--border)', overflow: 'hidden' }}
        >
          {accounts.map((acc, i) => {
            const iconStyle = ACCOUNT_STYLES[acc.id] || ACCOUNT_STYLES.bank
            return (
              <div
                key={acc.id}
                className="tx-row compact-row"
                role="listitem"
                style={{ cursor: 'default', borderBottom: 'none', padding: '14px 18px', position: 'relative' }}
              >
                <div
                  aria-hidden="true"
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    background: iconStyle.bg,
                    color: iconStyle.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <AccountIcon id={acc.id} />
                </div>
                <div className="tx-info compact-row-info">
                  <div className="tx-name compact-row-name">{acc.name}</div>
                  <div className="tx-sub compact-row-sub">{acc.type}</div>
                </div>
                <div className="compact-row-side" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '4px 10px',
                      borderRadius: 9999,
                      fontSize: 'var(--type-meta)',
                      fontWeight: 600,
                      background: acc.isManual ? 'var(--fin-income-dim)' : 'var(--surf-2)',
                      border: acc.isManual ? '1px solid var(--fin-income-border)' : '1px solid var(--border)',
                      color: acc.isManual ? 'var(--fin-income)' : 'var(--txt-2)',
                    }}
                  >
                    {acc.isManual ? 'Conectada' : 'Detectada en registros'}
                  </span>
                  {acc.isManual && (
                    <button
                      type="button"
                      className="t-btn-press"
                      onClick={() => {
                        removeConnectedAccount(acc.id)
                        showToast({ type: 'info', message: `${acc.name} desconectada` })
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        fontSize: 11,
                        fontWeight: 600,
                        color: 'var(--fin-deduct)',
                        cursor: 'pointer',
                      }}
                    >
                      Desconectar
                    </button>
                  )}
                </div>
                {i < accounts.length - 1 && (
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
                )}
              </div>
            )
          })}
        </div>
      )}

      <div
        className="tx-list"
        role="navigation"
        aria-label="Accesos de cuenta"
        style={{ border: '1px solid var(--border)', overflow: 'hidden' }}
      >
        <button
          type="button"
          className="tx-row compact-row"
          style={{ width: '100%', textAlign: 'left', background: 'transparent', border: 'none', borderBottom: 'none', padding: '14px 18px', position: 'relative' }}
          onClick={() => switchTab(3)}
        >
          <div
            aria-hidden="true"
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: 'rgba(51, 65, 85, 0.10)',
              color: 'var(--txt)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </div>
          <div className="tx-info compact-row-info">
            <div className="tx-name compact-row-name">Datos personales</div>
            <div className="tx-sub compact-row-sub">{profile?.name || 'Tu perfil'} · {regimenLabel}</div>
          </div>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#87909E" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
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
          className="tx-row compact-row"
          style={{ width: '100%', textAlign: 'left', background: 'transparent', border: 'none', borderBottom: 'none', padding: '14px 18px' }}
          onClick={() => navigate('C2')}
        >
          <div
            aria-hidden="true"
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: 'rgba(217, 119, 6, 0.12)',
              color: '#D97706',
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
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#87909E" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>
      </div>
    </div>
  )
}
