import { useEffect, useState } from 'react'
import { useAppStore } from '../../../store/useAppStore'
import StatusCard from '../../ui/StatusCard'

const STEPS = ['Iniciando conexión segura...', 'Autenticando con el banco...', '¡Cuenta conectada!']

export default function C4Conectando() {
  const { navigate, goBack, showToast, addConnectedAccount } = useAppStore()
  const [step, setStep] = useState(0)

  useEffect(() => {
    const t1 = setTimeout(() => setStep(1), 1200)
    const t2 = setTimeout(() => {
      setStep(2)
      addConnectedAccount({
        id: 'bancolombia',
        name: 'Bancolombia',
        type: 'Cuenta bancaria · sincronizada',
      })
    }, 2800)
    const t3 = setTimeout(() => {
      showToast({ type: 'success', message: 'Cuenta conectada exitosamente' })
      navigate('C3')
    }, 4200)
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3) }
  }, [navigate, showToast, addConnectedAccount])

  return (
    <div className="q-body-inner" style={{ justifyContent: 'center', minHeight: '100%' }}>
      <StatusCard
        variant={step < 2 ? 'loading' : 'success'}
        eyebrow="Conexión bancaria"
        title={STEPS[step]}
        description={step < 2 ? 'Esto toma unos segundos. No cierres la app.' : 'Tu cuenta ya está sincronizada con Quadra.'}
        meta={step === 2 ? 'Sincronización activa' : 'Conexión cifrada'}
        actions={step < 2 ? (
          <button className="btn btn-secondary btn-full" type="button" onClick={() => goBack()}>
            Cancelar
          </button>
        ) : null}
      />
    </div>
  )
}
