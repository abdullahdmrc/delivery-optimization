export default function LocationList({
  depot,
  stops,
  vehicleCapacity = 200,
  onDepotClear,
  onStopRemove,
  onStopUpdate,
  onClearAll,
}) {
  const isEmpty = !depot && stops.length === 0
  const totalDemand = stops.reduce((sum, s) => sum + (s.demand ?? 0), 0)
  const overCapacity = totalDemand > vehicleCapacity

  if (isEmpty) {
    return (
      <div className="card p-6 text-center">
        <div className="mx-auto w-10 h-10 rounded-full bg-zinc-100 flex items-center justify-center mb-2">
          <svg className="w-5 h-5 text-zinc-400" fill="none" stroke="currentColor"
               strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round"
                  d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" />
            <path strokeLinecap="round" strokeLinejoin="round"
                  d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0z" />
          </svg>
        </div>
        <p className="text-sm text-zinc-500">
          Haritaya tıklayarak başla
        </p>
        <p className="text-xs text-zinc-400 mt-1">
          İlk tıklama: depo · sonrakiler: teslimat
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div className="card divide-y divide-zinc-100">
        
        {depot && (
          <DepotRow depot={depot} onRemove={onDepotClear} />
        )}

        
        {stops.map((stop, idx) => (
          <StopRow
            key={`${stop.lat}-${stop.lon}-${idx}`}
            stop={stop}
            number={idx + 1}
            vehicleCapacity={vehicleCapacity}
            onUpdate={(partial) => onStopUpdate?.(idx, partial)}
            onRemove={() => onStopRemove(idx)}
          />
        ))}

        
        {(depot || stops.length > 0) && (
          <div className="p-3">
            <button
              onClick={onClearAll}
              className="w-full text-xs text-zinc-500 hover:text-red-600 transition-colors"
            >
              Tümünü temizle
            </button>
          </div>
        )}
      </div>

      
      {stops.length > 0 && (
        <CapacityIndicator
          totalDemand={totalDemand}
          capacity={vehicleCapacity}
          over={overCapacity}
        />
      )}
    </div>
  )
}


function DepotRow({ depot, onRemove }) {
  return (
    <div className="flex items-start gap-3 p-3 group">
      <div className="w-7 h-7 rounded-md bg-teal-700 flex items-center justify-center flex-none">
        <svg className="w-3.5 h-3.5 text-white" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 3 L4 10 L4 21 L9 21 L9 14 L15 14 L15 21 L20 21 L20 10 Z"/>
        </svg>
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-[10px] font-medium font-mono tracking-wider text-zinc-400">
          DEPO
        </div>
        <div className="text-sm font-medium text-zinc-900 truncate">
          {depot.name}
        </div>
        <div className="text-[11px] font-mono text-zinc-400 tabular-nums">
          {depot.lat.toFixed(4)}, {depot.lon.toFixed(4)}
        </div>
      </div>
      <RemoveButton onClick={onRemove} />
    </div>
  )
}


function StopRow({ stop, number, vehicleCapacity, onUpdate, onRemove }) {
  const demand = stop.demand ?? 10
  const overSingle = demand > vehicleCapacity   

  const handleDemandChange = (e) => {
    let v = parseFloat(e.target.value)
    if (isNaN(v) || v < 0) v = 0
    
    if (v > vehicleCapacity) v = vehicleCapacity
    onUpdate({ demand: v })
  }

  return (
    <div className="flex items-start gap-3 p-3 group">
      <div className="w-7 h-7 rounded-md bg-brand-600 flex items-center justify-center flex-none">
        <span className="text-white font-display font-semibold text-xs tabular-nums">
          {number}
        </span>
      </div>

      <div className="flex-1 min-w-0">
        <div className="text-[10px] font-medium font-mono tracking-wider text-zinc-400">
          DURAK {number}
        </div>
        <div className="text-sm font-medium text-zinc-900 truncate">
          {stop.name}
        </div>

        
        <div className="mt-1.5 flex items-center gap-1.5">
          <span className="text-[10px] font-mono text-zinc-400">YÜK</span>
          <input
            type="number"
            value={demand}
            min={0}
            max={vehicleCapacity}
            step={0.5}
            onChange={handleDemandChange}
            className={`w-16 px-1.5 py-0.5 text-xs font-mono tabular-nums
                       border rounded focus:outline-none
                       ${overSingle
                         ? 'border-red-300 text-red-700 bg-red-50 focus:border-red-500'
                         : 'border-zinc-200 focus:border-brand-600'
                       }`}
          />
          <span className="text-[10px] font-mono text-zinc-400">kg</span>
          {overSingle && (
            <span className="text-[10px] text-red-600 font-medium ml-1">
              ⚠ kapasiteyi aşıyor
            </span>
          )}
        </div>
      </div>

      <RemoveButton onClick={onRemove} />
    </div>
  )
}


function RemoveButton({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="flex-none p-1 rounded text-zinc-300 hover:text-red-600 hover:bg-red-50 transition-colors opacity-0 group-hover:opacity-100"
      title="Sil"
    >
      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2"
           viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
      </svg>
    </button>
  )
}


function CapacityIndicator({ totalDemand, capacity, over }) {
  const pct = Math.min((totalDemand / capacity) * 100, 100)
  const fillColor = over
    ? 'bg-blue-500'
    : pct > 75
    ? 'bg-amber-500'
    : 'bg-brand-600'

  
  const estimatedTrips = over ? Math.ceil(totalDemand / capacity) : 1

  return (
    <div className={`card p-3 ${over ? 'border-blue-200 bg-blue-50/30' : ''}`}>
      <div className="flex items-baseline justify-between mb-1.5">
        <span className="text-[10px] font-mono tracking-wider text-zinc-500 uppercase">
          Toplam yük / Kapasite
        </span>
        <span className={`text-xs font-mono tabular-nums ${over ? 'text-blue-700 font-semibold' : 'text-zinc-700'}`}>
          {totalDemand.toFixed(1)} / {capacity} kg
        </span>
      </div>
      <div className="h-1.5 bg-zinc-100 rounded-full overflow-hidden">
        <div
          className={`h-full ${fillColor} transition-all duration-200`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {over && (
        <div className="mt-1.5 flex items-start gap-1.5">
          <svg className="w-3.5 h-3.5 text-blue-600 flex-none mt-0.5" fill="none"
               stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round"
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-[10px] text-blue-700 leading-relaxed">
            Toplam yük kapasiteyi aşıyor — sistem rotayı{' '}
            <span className="font-semibold">~{estimatedTrips} sefere</span>{' '}
            bölecek. Araç her sefer arasında depoya dönüp yeniden yüklenir.
          </p>
        </div>
      )}
    </div>
  )
}
