import IterationChart from './IterationChart'

const STRATEGY_LABELS = {
  naive:            'Naive',
  nearest_neighbor: 'Nearest Neighbor',
  tabu_search:      'Tabu Search',
}

export default function ResultsPanel({ result, fuelPricePerLiter = 45, refuelEvents = [] }) {
  if (!result) return null

  const naive = result.comparison.find((c) => c.strategy === 'naive')
  const nn    = result.comparison.find((c) => c.strategy === 'nearest_neighbor')
  const tabu  = result.comparison.find((c) => c.strategy === 'tabu_search')

  const improvement = naive
    ? ((1 - tabu.metrics.cost / naive.metrics.cost) * 100).toFixed(1)
    : '0.0'

  
  const estimatedFuelCost = tabu.metrics.fuel_liters * fuelPricePerLiter

  
  const actualRefuelCost = refuelEvents.reduce((s, e) => s + (e.cost || 0), 0)
  const actualRefuelLiters = refuelEvents.reduce((s, e) => s + (e.litersAdded || 0), 0)

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-semibold text-sm">Sonuçlar</h2>
        <span className="text-xs font-mono text-zinc-500">
          {result.provider_used} · {result.iterations_run} iter
        </span>
      </div>

      
      {result.is_multi_trip && result.trips && (
        <div className="rounded-md border border-blue-200 bg-blue-50/50 p-3">
          <div className="flex items-start gap-2">
            <svg className="w-4 h-4 text-blue-600 flex-none mt-0.5" fill="none"
                 stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round"
                    d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium text-blue-800 mb-0.5">
                Çoklu sefer modu — {result.trips.length} sefer
              </div>
              <div className="text-[11px] text-blue-700 leading-relaxed">
                Toplam yük tek sefere sığmıyor. Tabu Search her seferi
                ayrı ayrı optimize etti, araç her sefer arasında depoya
                dönüp yeniden yüklenecek.
              </div>
            </div>
          </div>

          
          <div className="mt-2.5 space-y-1">
            {result.trips.map((trip, i) => {
              const tripStops = trip.sequence.slice(1, -1)
              const tripLoad = tripStops.reduce((s, st) => s + (st.demand ?? 0), 0)
              return (
                <div key={i} className="flex items-baseline gap-2 text-[11px]">
                  <span className="font-mono text-blue-700 font-semibold tabular-nums">
                    Sefer {i + 1}
                  </span>
                  <span className="text-blue-600 tabular-nums">
                    {tripStops.length} durak · {tripLoad.toFixed(1)}kg
                  </span>
                  <span className="ml-auto font-mono text-blue-700 tabular-nums">
                    ₺{trip.metrics.cost.toFixed(0)} · {trip.metrics.distance_km.toFixed(1)}km
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      
      <div className="rounded-lg bg-gradient-to-br from-brand-50 to-emerald-50 border border-brand-100 p-4">
        <div className="text-xs font-medium text-brand-700 mb-1 font-mono tracking-wider">
          TABU SEARCH İYİLEŞTİRME
        </div>
        <div className="flex items-baseline gap-1">
          <div className="text-3xl font-display font-bold text-brand-700 tabular-nums">
            %{improvement}
          </div>
          <div className="text-xs text-brand-600">naive'e göre</div>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
          <Metric label="Mesafe" value={`${tabu.metrics.distance_km.toFixed(1)} km`} />
          <Metric label="Süre" value={`${Math.round(tabu.metrics.duration_min)} dk`} />
          <Metric label="Yakıt" value={`${tabu.metrics.fuel_liters.toFixed(1)} L`} />
        </div>
      </div>

      
      <div className="card p-3 border-orange-200">
        <div className="flex items-center gap-1.5 mb-2">
          <span className="text-sm">⛽</span>
          <h3 className="text-xs font-display font-semibold text-orange-700">
            Yakıt maliyeti
          </h3>
          <span className="ml-auto text-[10px] font-mono text-zinc-500">
            ₺{fuelPricePerLiter.toFixed(2)}/L
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <div className="text-[10px] font-mono tracking-wider text-zinc-400 uppercase">
              Tahmini (rota)
            </div>
            <div className="font-mono font-semibold text-zinc-900 tabular-nums">
              ₺{estimatedFuelCost.toFixed(2)}
            </div>
            <div className="text-[10px] text-zinc-500 tabular-nums">
              {tabu.metrics.fuel_liters.toFixed(1)} L tüketim
            </div>
          </div>
          <div>
            <div className="text-[10px] font-mono tracking-wider text-zinc-400 uppercase">
              Dolum (gerçek)
            </div>
            <div className={`font-mono font-semibold tabular-nums ${
              refuelEvents.length > 0 ? 'text-orange-700' : 'text-zinc-400'
            }`}>
              ₺{actualRefuelCost.toFixed(2)}
            </div>
            <div className="text-[10px] text-zinc-500 tabular-nums">
              {refuelEvents.length} dolum · {actualRefuelLiters.toFixed(1)} L
            </div>
          </div>
        </div>
        {refuelEvents.length === 0 && (
          <p className="text-[10px] text-zinc-500 mt-2 leading-relaxed">
            Simülasyon sırasında yakıt eşiği aşılırsa benzinlik dolumları
            burada gerçek maliyet olarak görünür.
          </p>
        )}
      </div>

      
      <div className="card overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-zinc-50 text-zinc-500 font-medium">
            <tr>
              <th className="text-left px-3 py-2 font-medium">Strateji</th>
              <th className="text-right px-3 py-2 font-medium">Maliyet</th>
              <th className="text-right px-3 py-2 font-medium">Mesafe</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {[naive, nn, tabu].map((s) => {
              const isBest = s.strategy === 'tabu_search'
              return (
                <tr key={s.strategy} className={isBest ? 'bg-brand-50/50' : ''}>
                  <td className="px-3 py-2 font-medium text-zinc-700">
                    {STRATEGY_LABELS[s.strategy]}
                    {isBest && <span className="ml-1.5 text-brand-600">●</span>}
                  </td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums text-zinc-900">
                    ₺{s.metrics.cost.toFixed(0)}
                  </td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums text-zinc-600">
                    {s.metrics.distance_km.toFixed(1)} km
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      
      {result.iteration_log && result.iteration_log.length > 0 && (
        <IterationChart log={result.iteration_log} />
      )}

      <div className="text-xs text-zinc-500 font-mono leading-relaxed">
        Durdu: <span className="text-zinc-700">{result.stopped_reason}</span>
      </div>
    </section>
  )
}


function Metric({ label, value }) {
  return (
    <div>
      <div className="text-[10px] font-mono text-brand-600/70 tracking-wider">
        {label.toUpperCase()}
      </div>
      <div className="font-mono font-medium text-brand-800 tabular-nums">
        {value}
      </div>
    </div>
  )
}
