import { useState } from 'react'

export default function DriverView({ optimizedRoute, metrics }) {
  const [currentStepIdx, setCurrentStepIdx] = useState(0)

  if (!optimizedRoute || optimizedRoute.length < 3) {
    return <WaitingForDispatch />
  }

  const depot = optimizedRoute[0]
  
  const innerSteps = optimizedRoute.slice(1, -1)
  
  const depotKey = `${depot.lat.toFixed(6)},${depot.lon.toFixed(6)}`
  let deliveryNumber = 0
  const steps = innerSteps.map((s) => {
    if (s.type === 'gas_station') {
      return { type: 'refuel', location: s }
    }
    const isReload = `${s.lat.toFixed(6)},${s.lon.toFixed(6)}` === depotKey
    if (isReload) {
      return { type: 'reload', location: s }
    }
    deliveryNumber += 1
    return { type: 'delivery', location: s, deliveryNumber }
  })

  const totalDeliveries = deliveryNumber  
  const allDelivered = currentStepIdx >= steps.length

  if (allDelivered) {
    return <AllDelivered onReset={() => setCurrentStepIdx(0)} depot={depot} />
  }

  const currentStep = steps[currentStepIdx]
  const completedDeliveries = steps
    .slice(0, currentStepIdx)
    .filter(s => s.type === 'delivery').length
  const remainingCount = steps.length - currentStepIdx
  const progressPct = (currentStepIdx / steps.length) * 100

  
  const reloadStepsCount = steps.filter(s => s.type === 'reload').length
  const totalTrips = reloadStepsCount + 1  
  const currentTripIndex = steps
    .slice(0, currentStepIdx)
    .filter(s => s.type === 'reload').length + 1

  const isMultiTrip = reloadStepsCount > 0

  return (
    <div className="min-h-full bg-zinc-50">
      
      <div className="bg-brand-700 text-white">
        <div className="max-w-2xl mx-auto px-6 py-4">
          <div className="flex items-baseline justify-between mb-2">
            <div className="text-xs font-mono tracking-wider opacity-80">
              SÜRÜCÜ GÖRÜNÜMÜ
              {isMultiTrip && (
                <span className="ml-2 px-1.5 py-0.5 rounded bg-white/15 text-[10px]">
                  Sefer {currentTripIndex}/{totalTrips}
                </span>
              )}
            </div>
            <div className="text-xs font-mono opacity-80">
              {currentStep.type === 'delivery'
                ? `${completedDeliveries + 1} / ${totalDeliveries}`
                : 'Depo'}
            </div>
          </div>
          <div className="font-display text-2xl font-semibold">
            {currentStep.type === 'reload'
              ? 'Depoya dön ve yeniden yükle'
              : currentStep.type === 'refuel'
              ? `Benzinliğe uğra: ${currentStep.location.name.replace(/^⛽\s*/, '')}`
              : `Sıradaki: ${currentStep.location.name}`}
          </div>
          
          <div className="mt-3 h-1 bg-brand-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-300 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      
      <div className="max-w-2xl mx-auto px-6 py-6">
        <div className="card p-6">
          <div className="flex items-start gap-4 mb-5">
            <div className={`flex-none w-12 h-12 rounded-lg flex items-center justify-center ${
              currentStep.type === 'reload'
                ? 'bg-teal-700'
                : currentStep.type === 'refuel'
                ? 'bg-orange-500'
                : 'bg-brand-600'
            }`}>
              {currentStep.type === 'reload' ? (
                <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 3 L4 10 L4 21 L9 21 L9 14 L15 14 L15 21 L20 21 L20 10 Z" />
                </svg>
              ) : currentStep.type === 'refuel' ? (
                <span className="text-2xl">⛽</span>
              ) : (
                <span className="font-display font-bold text-xl text-white tabular-nums">
                  {currentStep.deliveryNumber}
                </span>
              )}
            </div>
            <div className="flex-1">
              <div className="text-[10px] font-mono tracking-wider text-zinc-400 mb-0.5">
                {currentStep.type === 'reload'
                  ? `SEFER ${currentTripIndex} BİTTİ — DEPOYA DÖN`
                  : currentStep.type === 'refuel'
                  ? 'YAKIT AZ — BENZİNLİĞE SAP'
                  : 'MEVCUT DURAK'}
              </div>
              <div className="text-lg font-display font-semibold text-zinc-900">
                {currentStep.location.name}
              </div>
              <div className="text-xs font-mono text-zinc-400 tabular-nums mt-1">
                {currentStep.location.lat.toFixed(4)}, {currentStep.location.lon.toFixed(4)}
              </div>
              {currentStep.type === 'delivery' && currentStep.location.demand > 0 && (
                <div className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full
                                bg-zinc-100 text-xs font-mono text-zinc-600">
                  Yük: {currentStep.location.demand} kg
                </div>
              )}
              {currentStep.type === 'reload' && (
                <div className="mt-2 text-xs text-teal-700 leading-relaxed">
                  Sefer {currentTripIndex} tamamlandı. Depoda yeniden yüklen,
                  sonra sefer {currentTripIndex + 1}'in ilk durağına yönel.
                </div>
              )}
              {currentStep.type === 'refuel' && (
                <div className="mt-2 text-xs text-orange-700 leading-relaxed">
                  Yakıt eşiğin altında. Tankı doldur, sonra teslimatlara devam et.
                </div>
              )}
            </div>
          </div>

          
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setCurrentStepIdx((i) => Math.max(0, i - 1))}
              disabled={currentStepIdx === 0}
              className="btn-secondary"
            >
              ← Önceki
            </button>
            <button
              onClick={() => setCurrentStepIdx((i) => i + 1)}
              className="btn-primary"
            >
              {currentStepIdx === steps.length - 1
                ? 'Tamamla ✓'
                : currentStep.type === 'reload'
                ? 'Yüklendim, devam et →'
                : currentStep.type === 'refuel'
                ? 'Tankı doldurdum →'
                : 'Bu durağa vardım →'}
            </button>
          </div>
        </div>

        
        <div className="mt-5">
          <h3 className="text-xs font-mono tracking-wider text-zinc-500 mb-2 px-1">
            KALAN ROTA · {remainingCount} adım
          </h3>
          <div className="card divide-y divide-zinc-100">
            {steps.map((step, idx) => {
              const isPast = idx < currentStepIdx
              const isCurrent = idx === currentStepIdx
              return (
                <div
                  key={`step-${idx}`}
                  className={`flex items-center gap-3 px-3 py-2.5 ${
                    isCurrent ? 'bg-brand-50/50' : isPast ? 'opacity-40' : ''
                  }`}
                >
                  <div className={`flex-none w-7 h-7 rounded-md flex items-center justify-center ${
                    isPast
                      ? 'bg-zinc-200 text-zinc-500'
                      : isCurrent
                      ? (step.type === 'reload'
                          ? 'bg-teal-700 text-white'
                          : step.type === 'refuel'
                          ? 'bg-orange-500 text-white'
                          : 'bg-brand-600 text-white')
                      : (step.type === 'reload'
                          ? 'bg-teal-100 text-teal-700'
                          : step.type === 'refuel'
                          ? 'bg-orange-100 text-orange-700'
                          : 'bg-zinc-100 text-zinc-700')
                  }`}>
                    {isPast ? (
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor"
                           strokeWidth="3" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    ) : step.type === 'reload' ? (
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 3 L4 10 L4 21 L9 21 L9 14 L15 14 L15 21 L20 21 L20 10 Z" />
                      </svg>
                    ) : step.type === 'refuel' ? (
                      <span className="text-[11px]">⛽</span>
                    ) : (
                      <span className="text-xs font-display font-semibold tabular-nums">
                        {step.deliveryNumber}
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`text-sm truncate ${isCurrent ? 'font-medium' : ''}`}>
                      {step.type === 'reload'
                        ? 'Depoya dön (yeniden yükle)'
                        : step.type === 'refuel'
                        ? `Benzinlik: ${step.location.name.replace(/^⛽\s*/, '')}`
                        : step.location.name}
                    </div>
                  </div>
                  {step.type === 'delivery' && step.location.demand > 0 && (
                    <div className="text-[10px] font-mono text-zinc-400 tabular-nums">
                      {step.location.demand}kg
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        
        {metrics && (
          <div className="mt-5 grid grid-cols-3 gap-2">
            <SmallMetric label="Toplam mesafe" value={`${metrics.distance_km.toFixed(1)} km`} />
            <SmallMetric label="Toplam süre" value={`${Math.round(metrics.duration_min)} dk`} />
            <SmallMetric label="Yakıt" value={`${metrics.fuel_liters.toFixed(1)} L`} />
          </div>
        )}
      </div>
    </div>
  )
}


function WaitingForDispatch() {
  return (
    <div className="min-h-full bg-zinc-50 flex items-center justify-center p-6">
      <div className="card max-w-md p-8 text-center">
        <div className="mx-auto w-12 h-12 rounded-full bg-zinc-100 flex items-center justify-center mb-3">
          <svg className="w-6 h-6 text-zinc-400" fill="none" stroke="currentColor"
               strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round"
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h3 className="font-display font-semibold text-base mb-1">
          Rota bekleniyor
        </h3>
        <p className="text-sm text-zinc-500">
          Yöneticinin teslimat rotasını hazırlamasını bekliyoruz.
          Hazır olunca burada görünecek.
        </p>
      </div>
    </div>
  )
}

function AllDelivered({ depot, onReset }) {
  return (
    <div className="min-h-full bg-zinc-50 flex items-center justify-center p-6">
      <div className="card max-w-md p-8 text-center">
        <div className="mx-auto w-14 h-14 rounded-full bg-brand-100 flex items-center justify-center mb-3">
          <svg className="w-8 h-8 text-brand-600" fill="none" stroke="currentColor"
               strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 className="font-display font-semibold text-lg mb-1">
          Tüm teslimatlar tamamlandı
        </h3>
        <p className="text-sm text-zinc-500 mb-4">
          Şimdi <span className="font-medium text-zinc-700">{depot.name}</span>'e dönebilirsin.
        </p>
        <button onClick={onReset} className="btn-secondary text-xs">
          Sıfırla (test için)
        </button>
      </div>
    </div>
  )
}

function SmallMetric({ label, value }) {
  return (
    <div className="card p-3">
      <div className="text-[10px] font-mono tracking-wider text-zinc-400 uppercase">
        {label}
      </div>
      <div className="font-display font-semibold text-zinc-900 tabular-nums">
        {value}
      </div>
    </div>
  )
}
