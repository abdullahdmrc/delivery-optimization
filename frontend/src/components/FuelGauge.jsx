import { useEffect, useMemo, useRef } from 'react'

export default function FuelGauge({
  tankCapacity = 60,
  initialFuel = 50,
  traveledKm = 0,
  consumption = 9.0,
  refueledLiters = 0,
  lowThresholdL = 10,
  onFuelDepleted,
}) {
  
  const consumed = traveledKm * (consumption / 100)
  const currentFuel = Math.max(0, Math.min(tankCapacity, initialFuel - consumed + refueledLiters))
  const pct = (currentFuel / tankCapacity) * 100

  
  const depletedRef = useRef(false)
  useEffect(() => {
    if (currentFuel <= 0 && !depletedRef.current) {
      depletedRef.current = true
      onFuelDepleted?.()
    }
    if (currentFuel > 0 && depletedRef.current) {
      
      depletedRef.current = false
    }
  }, [currentFuel, onFuelDepleted])

  const tone = useMemo(() => {
    if (pct <= 0)                        return 'depleted'
    if (currentFuel < lowThresholdL)     return 'critical'
    if (currentFuel < lowThresholdL * 2) return 'warning'
    return 'ok'
  }, [pct, currentFuel, lowThresholdL])

  const colorClasses = {
    ok:       { bar: 'bg-emerald-500', text: 'text-emerald-700', border: 'border-emerald-200' },
    warning:  { bar: 'bg-amber-500',   text: 'text-amber-700',   border: 'border-amber-200' },
    critical: { bar: 'bg-red-500',     text: 'text-red-700',     border: 'border-red-200' },
    depleted: { bar: 'bg-zinc-400',    text: 'text-zinc-700',    border: 'border-zinc-300' },
  }[tone]

 
  const FuelIcon = () => (
    <svg className={`w-4 h-4 ${colorClasses.text}`} fill="none" stroke="currentColor"
         strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round"
            d="M3 21V8a2 2 0 012-2h7a2 2 0 012 2v13M3 21h11M3 12h11M14 11l3-3m0 0l3 3m-3-3v9a2 2 0 002 2h0a2 2 0 002-2v-7" />
    </svg>
  )

  return (
    <div className={`card p-3 border ${colorClasses.border}`}>
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-1.5">
          <FuelIcon />
          <span className="text-[10px] font-mono tracking-wider text-zinc-500 uppercase">
            Yakıt
          </span>
        </div>
        <span className={`text-xs font-mono tabular-nums ${colorClasses.text} font-semibold`}>
          {currentFuel.toFixed(1)} / {tankCapacity} L
        </span>
      </div>

      {/* Bar */}
      <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
        <div
          className={`h-full ${colorClasses.bar} transition-all duration-100`}
          style={{ width: `${Math.max(0, Math.min(pct, 100))}%` }}
        />
      </div>

      
      <div className="flex items-center justify-between mt-1.5 text-[10px] font-mono">
        <span className="text-zinc-500">
          %{pct.toFixed(0)} dolu · {consumed.toFixed(2)}L tüketildi
        </span>
        {tone === 'critical' && (
          <span className="text-red-600 font-medium">⚠ Kritik</span>
        )}
        {tone === 'depleted' && (
          <span className="text-zinc-700 font-medium">⛔ Bitti</span>
        )}
        {tone === 'warning' && (
          <span className="text-amber-700">Dikkat</span>
        )}
      </div>

      {tone === 'critical' && (
        <p className="text-[10px] text-red-700 mt-1.5 leading-relaxed">
          Yakıt eşiğin altında — sürücü bir sonraki teslimattan önce
          en yakın benzinliğe sapacak (benzinlik tanımlıysa).
        </p>
      )}
    </div>
  )
}
