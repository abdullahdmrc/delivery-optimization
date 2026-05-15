export default function RefuelStatus({
  pendingStation,
  refuelEvents = [],
  isFetchingStations = false,
  pricePerLiter = 45,
}) {
  const totalCost = refuelEvents.reduce((s, e) => s + (e.cost || 0), 0)
  const totalLiters = refuelEvents.reduce((s, e) => s + (e.litersAdded || 0), 0)
  const lastEvent = refuelEvents[refuelEvents.length - 1]

  
  if (isFetchingStations) {
    return (
      <div className="card p-3 border-orange-200 bg-orange-50/50">
        <div className="flex items-center gap-2">
          <svg className="animate-spin h-4 w-4 text-orange-600" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"
                    className="opacity-25" />
            <path d="M4 12 a8 8 0 0 1 8 -8" stroke="currentColor" strokeWidth="3"
                  strokeLinecap="round" />
          </svg>
          <div className="flex-1">
            <div className="text-xs font-semibold text-orange-700">
              Yakıt eşiği aşıldı — benzinlik aranıyor
            </div>
            <div className="text-[10px] text-orange-600 leading-relaxed">
              Aracın 10km çevresindeki benzinlikler OpenStreetMap'ten çekiliyor.
            </div>
          </div>
        </div>
      </div>
    )
  }

  
  if (pendingStation) {
    return (
      <div className="card p-3 border-orange-300 bg-orange-50">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-base animate-pulse">⛽</span>
          <div className="text-xs font-semibold text-orange-700">
            Benzinliğe sapılıyor
          </div>
        </div>
        <div className="text-[11px] text-orange-700 leading-relaxed">
          Hedef: <span className="font-medium">{pendingStation.name}</span>.
          Tank dolduktan sonra teslimatlara devam edilecek.
        </div>
      </div>
    )
  }

  
  if (refuelEvents.length === 0) {
    return (
      <div className="card p-3 border-zinc-200">
        <div className="flex items-center gap-2">
          <span className="text-base opacity-60">⛽</span>
          <div className="flex-1">
            <div className="text-xs font-medium text-zinc-700">
              Yakıt yeterli
            </div>
            <div className="text-[10px] text-zinc-500 leading-relaxed">
              Eşik aşılınca en yakın benzinlik OpenStreetMap'ten otomatik
              bulunacak · ₺{pricePerLiter.toFixed(2)}/L
            </div>
          </div>
        </div>
      </div>
    )
  }

  
  return (
    <div className="card p-3 border-orange-200">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <span className="text-sm">⛽</span>
          <span className="text-xs font-display font-semibold text-orange-700">
            {refuelEvents.length} dolum yapıldı
          </span>
        </div>
        <span className="text-xs font-mono font-semibold text-orange-700 tabular-nums">
          ₺{totalCost.toFixed(2)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-[10px] mb-2">
        <div>
          <div className="font-mono tracking-wider text-zinc-400 uppercase">
            Toplam dolum
          </div>
          <div className="font-mono text-zinc-700 tabular-nums">
            {totalLiters.toFixed(1)} L
          </div>
        </div>
        <div>
          <div className="font-mono tracking-wider text-zinc-400 uppercase">
            Birim fiyat
          </div>
          <div className="font-mono text-zinc-700 tabular-nums">
            ₺{pricePerLiter.toFixed(2)}/L
          </div>
        </div>
      </div>

      {lastEvent && (
        <div className="pt-2 border-t border-zinc-100">
          <div className="text-[10px] font-mono tracking-wider text-zinc-400 uppercase mb-0.5">
            Son dolum
          </div>
          <div className="text-[11px] text-zinc-700 truncate">
            {lastEvent.station?.name || 'Benzinlik'}
          </div>
          <div className="text-[10px] font-mono text-zinc-500 tabular-nums">
            +{lastEvent.litersAdded.toFixed(1)} L · ₺{lastEvent.cost.toFixed(2)}
          </div>
        </div>
      )}
    </div>
  )
}
