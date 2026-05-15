import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import MapView from './components/MapView'
import LocationList from './components/LocationList'
import ResultsPanel from './components/ResultsPanel'
import AdvancedSettings from './components/AdvancedSettings'
import DriverView from './components/DriverView'
import SimulationPanel from './components/SimulationPanel'
import FuelGauge from './components/FuelGauge'
import RefuelStatus from './components/RefuelStatus'
import { optimizeRoute } from './services/api'
import { SAMPLE_DEPOT, SAMPLE_STOPS } from './lib/sampleScenario'
import { useSimulation } from './hooks/useSimulation'
import { useSnapshotScheduler } from './hooks/useSnapshotScheduler'
import { haversineKm } from './lib/simulation'
import { fetchNearbyGasStations } from './lib/overpassApi'

const DEFAULT_SETTINGS = {
  provider: 'osrm',
  trafficHour: 8,
  vehicle: {
    capacity: 200,
    base_fuel_consumption: 9.0,
    load_fuel_factor: 0.05,
    fuelTankCapacity: 60,        
    currentFuelLevel: 50,        
    lowFuelThreshold: 10,        
    fuelPricePerLiter: 45,      
  },
  weights: { distance: 1.0, time: 0.5, fuel: 30.0 },
}


export default function App() {
 
  const [role, setRole] = useState('manager')
  const [depot, setDepot] = useState(null)
  const [stops, setStops] = useState([])
  const [refuelEvents, setRefuelEvents] = useState([])
  const refuelEventsRef = useRef([])
  const [pendingRefuelStation, setPendingRefuelStation] = useState(null)
  const [isFetchingStations, setIsFetchingStations] = useState(false)
  const refueledStationKeysRef = useRef(new Set())
  const simTotalKmRef = useRef(0) 
  const currentFuelLevelRef = useRef(0);
  const pauseForRef = useRef(null)
  const [idleMessage, setIdleMessage] = useState(null);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [isOptimizing, setIsOptimizing] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [simRunning, setSimRunning] = useState(false)
  const [speedFactor, setSpeedFactor] = useState(60)            
  const [snapshotInterval, setSnapshotInterval] = useState(30)  
  const [simEnabled, setSimEnabled] = useState(true)            
  const [routePath, setRoutePath] = useState([])                
  const [visitedStops, setVisitedStops] = useState([])
  const visitedStopsRef = useRef([])
  const [snapshotHistory, setSnapshotHistory] = useState([])
  const [isSnapshotting, setIsSnapshotting] = useState(false)

  const resetSimulation = useCallback(() => {
    setSimRunning(false)
    setVisitedStops([])
    visitedStopsRef.current = []
    setSnapshotHistory([])
    
    setRefuelEvents([])
    refuelEventsRef.current = []
    setPendingRefuelStation(null)
    refueledStationKeysRef.current = new Set()
  }, [])

  const handleDepotSet = useCallback((location) => {
    setDepot(location); setResult(null); resetSimulation()
  }, [resetSimulation])

  const handleStopAdded = useCallback((location) => {
    const stopWithDemand = { demand: 10, ...location }
    setStops((prev) => [...prev, stopWithDemand])
    setResult(null); resetSimulation()
  }, [resetSimulation])

  const handleStopUpdate = useCallback((idx, partial) => {
    setStops((prev) => prev.map((s, i) => i === idx ? { ...s, ...partial } : s))
    setResult(null); resetSimulation()
  }, [resetSimulation])

  const handleDepotClear = useCallback(() => {
    setDepot(null); setResult(null); resetSimulation()
  }, [resetSimulation])

  const handleStopRemove = useCallback((idx) => {
    setStops((prev) => prev.filter((_, i) => i !== idx)); setResult(null); resetSimulation()
  }, [resetSimulation])

  const handleClearAll = useCallback(() => {
    setDepot(null)
    setStops([])
    setResult(null)
    setError(null)
    resetSimulation()
  }, [resetSimulation])

  const handleLoadSample = useCallback(() => {
    setDepot(SAMPLE_DEPOT); setStops(SAMPLE_STOPS); setResult(null); setError(null); resetSimulation()
  }, [resetSimulation])

  const runOptimize = useCallback(async ({ depotArg, stopsArg, isSnapshot = false }) => {
    if (!depotArg || stopsArg.length < 2) return null

    if (isSnapshot) setIsSnapshotting(true)
    else            setIsOptimizing(true)
    setError(null)

    try {
      const response = await optimizeRoute({
        depot: depotArg,
        deliveryPoints: stopsArg,
        provider: settings.provider,
        trafficHour: settings.provider === 'haversine' ? settings.trafficHour : undefined,
        vehicle: settings.vehicle,
        weights: settings.weights,
      })
      if (!isSnapshot) setResult(response)
      return response
    } catch (err) {
      console.error(err)
      setError(err.message)
      return null
    } finally {
      setIsOptimizing(false)
      setIsSnapshotting(false)
    }
  }, [settings])

  const handleOptimize = useCallback(() => {
    if (!depot || stops.length < 2) return
    runOptimize({ depotArg: depot, stopsArg: stops, isSnapshot: false })
    setVisitedStops([])
    visitedStopsRef.current = [] 
  }, [depot, stops, runOptimize])

  const triggerSnapshot = useCallback(async (reason) => {
    if (!result || !depot) return;
    if (pendingRefuelStation) return;

    const fullRoute = result.optimized_route;
    let currentTripStartIndex = 0;
    let currentTripEndIndex = fullRoute.length - 1;

    const isAtStart = visitedStopsRef.current.length === 0;

    if (!isAtStart) {
      const lastVisited = visitedStopsRef.current[visitedStopsRef.current.length - 1];
      const lastVisitedIdxInFull = fullRoute.findIndex(
        s => s.lat === lastVisited.lat && s.lon === lastVisited.lon
      );

      if (lastVisitedIdxInFull !== -1) {
        for (let i = lastVisitedIdxInFull; i >= 0; i--) {
          if (
            fullRoute[i].lat === depot.lat &&
            fullRoute[i].lon === depot.lon &&
            fullRoute[i].type !== 'truck_position'
          ) {
            currentTripStartIndex = i;
            break;
          }
        }
        for (let i = lastVisitedIdxInFull + 1; i < fullRoute.length; i++) {
          if (
            fullRoute[i].lat === depot.lat &&
            fullRoute[i].lon === depot.lon &&
            fullRoute[i].type !== 'truck_position'
          ) {
            currentTripEndIndex = i;
            break;
          }
        }
      }
    } else {
      for (let i = 1; i < fullRoute.length; i++) {
        if (
          fullRoute[i].lat === depot.lat &&
          fullRoute[i].lon === depot.lon &&
          fullRoute[i].type !== 'truck_position'
        ) {
          currentTripEndIndex = i;
          break;
        }
      }
    }

    const currentTripStops = fullRoute.slice(currentTripStartIndex + 1, currentTripEndIndex);
    const unvisitedStopsInCurrentTrip = currentTripStops.filter(s => {
      if (s.type === 'gas_station') return false;
      if (s.type === 'truck_position') return false;
      if (visitedStopsRef.current.some(v => v.lat === s.lat && v.lon === s.lon)) return false;
      return true;
    });

    if (unvisitedStopsInCurrentTrip.length < 2) return;

    const currentTruckPos = truckPosRef.current;
    let newDepot;
    if (currentTruckPos) {
      newDepot = {
        name: visitedStopsRef.current.length > 0
          ? `${visitedStopsRef.current[visitedStopsRef.current.length - 1].name} sonrası`
          : 'Aracın konumu',
        lat: currentTruckPos.lat,
        lon: currentTruckPos.lng,
      };
    } else if (visitedStopsRef.current.length > 0) {
      newDepot = visitedStopsRef.current[visitedStopsRef.current.length - 1];
    } else {
      newDepot = depot;
    }

    const wasRunning = simRunning;
    setSimRunning(false);
    const oldCost = result.metrics.cost;

    const newResult = await runOptimize({
      depotArg: newDepot,
      stopsArg: unvisitedStopsInCurrentTrip,
      isSnapshot: true,
    });

    if (newResult) {
      const returnedRoute = newResult.optimized_route;
      const N = unvisitedStopsInCurrentTrip.length;
      let optimizedUnvisited = [];

      if (returnedRoute.length >= N + 2) {
        optimizedUnvisited = returnedRoute.slice(1, -1);
      } else if (returnedRoute.length === N + 1) {
        optimizedUnvisited = returnedRoute.slice(1);
      } else {
        optimizedUnvisited = returnedRoute;
      }

      const visitedInThisTrip = currentTripStops.filter(s => {
        if (s.type === 'truck_position') return false;
        if (s.type === 'gas_station') return refueledStationKeysRef.current.has(s._stationKey);
        return visitedStopsRef.current.some(v => v.lat === s.lat && v.lon === s.lon);
      });

      const stitchedRoute = [
        ...fullRoute.slice(0, currentTripStartIndex + 1), 
        ...visitedInThisTrip,                             
        ...optimizedUnvisited,                            
        ...fullRoute.slice(currentTripEndIndex),          
      ];

      setResult({ ...result, optimized_route: stitchedRoute });

      setSnapshotHistory((prev) => [
        ...prev,
        {
          at: new Date(),
          reason,
          costAfter: newResult.metrics.cost,
          delta: newResult.metrics.cost - oldCost,
          routeChanged: true,
        },
      ]);

      if (wasRunning) setSimRunning(true);
    } else {
      if (wasRunning) setSimRunning(true);
    }
  }, [result, depot, stops, runOptimize, simRunning, pendingRefuelStation]);

  
  const onScheduledSnapshot = useCallback(() => {
    triggerSnapshot('interval')
  }, [triggerSnapshot])

  
  useSnapshotScheduler({
    enabled: simEnabled && simRunning && !!result,
    intervalSec: snapshotInterval,
    onSnapshot: onScheduledSnapshot,
  })

  const remainingStopsForSim = useMemo(() => {
    if (!result || !result.optimized_route) return [];
    return result.optimized_route.filter(s =>
      !visitedStops.some(v => v.lat === s.lat && v.lon === s.lon) &&
      !(s.lat === depot?.lat && s.lon === depot?.lon) &&
      s.name !== 'Aracın konumu' &&
      !(s.type === 'gas_station' && refueledStationKeysRef.current.has(s._stationKey))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, visitedStops, depot, refuelEvents]) 

  const handleArriveStop = useCallback((idxInRemaining) => {
    const arrivedStop = remainingStopsForSim[idxInRemaining];
    if (!arrivedStop) return;

  if (arrivedStop.type === 'gas_station') {
    
    const tankCap = Number(settings.vehicle.fuelTankCapacity) || 0;
    const pricePerL = Number(settings.vehicle.fuelPricePerLiter) || 0;
    
    const litersAdded = Math.max(0, tankCap - currentFuelLevelRef.current);
    const cost = litersAdded * pricePerL;

    setTimeout(() => {
      if (litersAdded > 0) {
        const event = {
          at: new Date(),
          station: {
            name: arrivedStop.name?.replace(/^⛽\s*/, '') || 'Benzinlik',
            lat: arrivedStop.lat,
            lon: arrivedStop.lon,
          },
          litersAdded,
          cost,
        };

        const newEvents = [...refuelEventsRef.current, event];
        refuelEventsRef.current = newEvents; 
        
        setRefuelEvents(newEvents);
        
        if (pauseForRef.current) {
            setIdleMessage(`⛽ ${litersAdded.toFixed(1)}L yakıt dolduruluyor...`);
            pauseForRef.current(litersAdded*(2+(speedFactor-1)*8/199)); 
        }
      }

      if (arrivedStop._stationKey) {
        refueledStationKeysRef.current.add(arrivedStop._stationKey);
      }
      setPendingRefuelStation(null);
    }, 0);
    return;
  }
    
    
    if (!visitedStopsRef.current.some(s => s.lat === arrivedStop.lat && s.lon === arrivedStop.lon)) {
      const newVisited = [...visitedStopsRef.current, arrivedStop];
      visitedStopsRef.current = newVisited;
      setTimeout(() => {              
        setVisitedStops(newVisited);

        const demand = Number(arrivedStop.demand);
        if (pauseForRef.current) {
          setIdleMessage(`📦 ${demand} kg yük indiriliyor...`);
          
          pauseForRef.current(demand*(2+(speedFactor-1)*8/199));
          console.log(speedFactor);
        }

        triggerSnapshot('event');
      }, 0);
    }
    
  }, [remainingStopsForSim, triggerSnapshot, settings.vehicle,speedFactor])

  const handleSimComplete = useCallback(() => {
    setSimRunning(false)
  }, [])

  const { position: truckPos, progress: simProgress, traveledKm: simTraveledKm, totalTraveledKm: simTotalKm, reset: resetSimPos,isIdle,   
    pauseFor } = useSimulation({
    path: routePath,
    stops: remainingStopsForSim,
    speedFactor,
    running: simRunning && !!result,
    onArriveStop: handleArriveStop,
    onComplete: handleSimComplete,
  })

  const truckPosRef = useRef(truckPos)
  useEffect(() => { truckPosRef.current = truckPos }, [truckPos])
  useEffect(() => { 
    simTotalKmRef.current = simTotalKm 
  }, [simTotalKm])

  useEffect(() => {
    if (!isIdle) setIdleMessage(null);
  }, [isIdle]);
  
  useEffect(() => { pauseForRef.current = pauseFor }, [pauseFor])
  const refueledLiters = useMemo(
    () => refuelEvents.reduce((s, e) => s + e.litersAdded, 0),
    [refuelEvents]
  )
  const consumedLiters = (simTotalKm * settings.vehicle.base_fuel_consumption) / 100
  const currentFuelLevel = Math.max(
    0,
    Math.min(
      settings.vehicle.fuelTankCapacity,
      settings.vehicle.currentFuelLevel - consumedLiters + refueledLiters
    )
  )
  useEffect(() => { 
    currentFuelLevelRef.current = currentFuelLevel; 
  }, [currentFuelLevel]);
  const detourInFlightRef = useRef(false)

  const insertRefuelDetour = useCallback(async () => {
    if (!result) return
    const truck = truckPosRef.current
    if (!truck) return
    if (detourInFlightRef.current) return

    detourInFlightRef.current = true
    setIsFetchingStations(true)
    try {
      let stations = []
      try {
        stations = await fetchNearbyGasStations(
          { lat: truck.lat, lng: truck.lng },
          10000
        )
      } catch (err) {
        console.error('Overpass benzinlik sorgusu başarısız:', err)
        setError(`Benzinlik bilgisi alınamadı: ${err.message}`)
        return
      }

      
      const candidates = stations.filter(gs => {
        const key = `${gs.lat.toFixed(5)},${gs.lon.toFixed(5)}`
        return !refueledStationKeysRef.current.has(key)
      })

      if (candidates.length === 0) {
        setError('Yakında uygun benzinlik bulunamadı (10km içinde). ' +
                 'Simülasyon durduruldu.')
        setSimRunning(false)
        return
      }

      let nearest = null
      let nearestDist = Infinity
      for (const gs of candidates) {
        const d = haversineKm(
          { lat: truck.lat, lng: truck.lng },
          { lat: gs.lat, lng: gs.lon }
        )
        if (d < nearestDist) {
          nearest = gs
          nearestDist = d
        }
      }
      if (!nearest) return

      const stationKey = `${nearest.lat.toFixed(5)},${nearest.lon.toFixed(5)}`

      const fullRoute = result.optimized_route;
      let insertIdx = 1;
  
      const firstUnvisitedIdx = fullRoute.findIndex(s => {
        if (s.lat === depot?.lat && s.lon === depot?.lon) return false; 
        if (s.type === 'gas_station' && refueledStationKeysRef.current.has(s._stationKey)) return false; 
        if (s.type === 'truck_position') return false; 
        if (visitedStopsRef.current.some(v => v.lat === s.lat && v.lon === s.lon)) return false; 
        return true;
      });

      if (firstUnvisitedIdx !== -1) {
        insertIdx = firstUnvisitedIdx;
      } else {
        insertIdx = fullRoute.length > 1 ? fullRoute.length - 1 : 1;
      }

      const refuelStop = {
        name: `⛽ ${nearest.name}`,
        lat: nearest.lat,
        lon: nearest.lon,
        type: 'gas_station',
        _stationKey: stationKey,
        demand: 0,
      }
      const truckCurrentPosStop = {
        name: 'Aracın konumu',
        lat: truck.lat,
        lon: truck.lng,
        type: 'truck_position'
      };

      const newRoute = [
       ...fullRoute.slice(0, insertIdx), 
        truckCurrentPosStop, 
        refuelStop,          
        ...fullRoute.slice(insertIdx) 
      ];

      setPendingRefuelStation(nearest)
      setResult({ ...result, optimized_route: newRoute })
    } finally {
      setIsFetchingStations(false)
      detourInFlightRef.current = false
    }
  }, [result])

  useEffect(() => {
    if (!simRunning) return
    if (pendingRefuelStation) return
    if (currentFuelLevel > settings.vehicle.lowFuelThreshold) return
    if (currentFuelLevel <= 0) return  
    insertRefuelDetour()
  }, [
    simRunning,
    pendingRefuelStation,
    currentFuelLevel,
    settings.vehicle.lowFuelThreshold,
    insertRefuelDetour,
  ])

  const handleSimReset = useCallback(() => {
    setSimRunning(false)
    setVisitedStops([])
    visitedStopsRef.current = []
    setSnapshotHistory([])
    setRefuelEvents([])
    refuelEventsRef.current = []
    setPendingRefuelStation(null)
    refueledStationKeysRef.current = new Set()
    resetSimPos()
  }, [resetSimPos])

  const canOptimize = depot && stops.length >= 2
  const hasResult = result !== null
  const optimizedRoute = hasResult ? result.optimized_route : null

  return (
    <div className="h-screen w-screen flex flex-col">
      <header className="flex-none border-b border-zinc-200 bg-white">
        <div className="px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-md bg-brand-600 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none"
                   stroke="currentColor" strokeWidth="2.5">
                <path d="M5 12 L10 17 L19 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h1 className="font-display font-semibold text-lg tracking-tight">
              İzmir Kargo Rotası Optimizasyonu
            </h1>
            <span className="text-xs text-zinc-500 font-mono ml-2">
              Tabu Search · v1.0
            </span>
          </div>

          <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-md">
            <RoleButton active={role === 'manager'} onClick={() => setRole('manager')}>
              Yönetici
            </RoleButton>
            <RoleButton active={role === 'driver'} onClick={() => setRole('driver')}>
              Sürücü
            </RoleButton>
          </div>
        </div>
      </header>

      
      {role === 'driver' ? (
        <div className="flex-1 overflow-y-auto">
          <DriverView
            optimizedRoute={optimizedRoute}
            metrics={result?.metrics}
          />
        </div>
      ) : (
        <div className="flex-1 flex min-h-0">
          <main className="flex-1 relative bg-zinc-100">
            <MapView
              depot={depot}
              stops={stops}
              optimizedRoute={optimizedRoute}
              truckPosition={truckPos}
              traveledProgress={simProgress}
              pendingRefuelStation={pendingRefuelStation}
              onDepotSet={handleDepotSet}
              onStopAdded={handleStopAdded}
              onPathReady={setRoutePath}
            />

            
            <div className="absolute top-4 left-4 z-[1000] card px-3 py-2 max-w-xs pointer-events-none">
              {hasResult ? (
                simRunning ? (
                  <>
                    <div className="text-xs font-medium text-brand-700 mb-0.5">
                      Simülasyon: çalışıyor · {speedFactor}x
                    </div>
                    <div className="text-xs text-zinc-500 leading-relaxed">
                      {snapshotHistory.length} snapshot atıldı.
                      Tabu Search durağa varıştan sonra ve her {snapshotInterval}sn'de yeniden çalışır.
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-xs font-medium text-brand-700 mb-0.5">
                      Optimize edildi · simülasyon hazır
                    </div>
                    <div className="text-xs text-zinc-500 leading-relaxed">
                      Sağdaki "Başlat" ile aracın hareketini izle.
                    </div>
                  </>
                )
              ) : !depot ? (
                <>
                  <div className="text-xs font-medium text-zinc-700 mb-0.5">
                    1. adım — Depoyu seç
                  </div>
                  <div className="text-xs text-zinc-500 leading-relaxed">
                    Haritaya tıkla veya örnek senaryo yükle.
                  </div>
                </>
              ) : stops.length < 2 ? (
                <>
                  <div className="text-xs font-medium text-zinc-700 mb-0.5">
                    2. adım — Teslimat noktalarını ekle
                  </div>
                  <div className="text-xs text-zinc-500 leading-relaxed">
                    En az 2 nokta gerekli ({stops.length}/2 eklendi).
                  </div>
                </>
              ) : (
                <>
                  <div className="text-xs font-medium text-brand-700 mb-0.5">
                    Hazır — optimize et
                  </div>
                  <div className="text-xs text-zinc-500 leading-relaxed">
                    Sağdaki butonla rotayı hesaplat.
                  </div>
                </>
              )}
            </div>

            
            {!depot && stops.length === 0 && (
              <div className="absolute bottom-4 left-4 z-[1000]">
                <button
                  onClick={handleLoadSample}
                  className="card px-3 py-2 hover:bg-zinc-50 transition-colors group flex items-center gap-2"
                >
                  <svg className="w-4 h-4 text-brand-600" fill="none" stroke="currentColor"
                       strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round"
                          d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <div className="text-left">
                    <div className="text-xs font-medium text-zinc-900">
                      Örnek senaryo yükle
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      İzmir · 1 depo + 10 nokta
                    </div>
                  </div>
                </button>
              </div>
            )}

            
            {isSnapshotting && (
              <div className="absolute bottom-4 right-4 card px-3 py-2 flex items-center gap-2">
                <svg className="animate-spin h-3.5 w-3.5 text-brand-600"
                     viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"
                          className="opacity-25" />
                  <path d="M4 12 a8 8 0 0 1 8 -8" stroke="currentColor" strokeWidth="3"
                        strokeLinecap="round" />
                </svg>
                <span className="text-xs font-medium text-zinc-700">
                  Snapshot · trafik tazeleniyor
                </span>
              </div>
            )}
          </main>

          <aside className="flex-none w-[380px] border-l border-zinc-200 bg-white overflow-y-auto">
            <div className="p-5 space-y-5">

              <section>
                <div className="flex items-center justify-between mb-2">
                  <h2 className="font-display font-semibold text-sm">Lokasyonlar</h2>
                  <span className="text-xs text-zinc-500 font-mono tabular-nums">
                    {(depot ? 1 : 0) + stops.length} nokta
                  </span>
                </div>
                <LocationList
                  depot={depot}
                  stops={stops}
                  vehicleCapacity={settings.vehicle.capacity}
                  onDepotClear={handleDepotClear}
                  onStopRemove={handleStopRemove}
                  onStopUpdate={handleStopUpdate}
                  onClearAll={handleClearAll}
                />
              </section>

              <button
                className="btn-primary w-full"
                disabled={!canOptimize || isOptimizing}
                onClick={handleOptimize}
                title={!canOptimize ? 'Depo + en az 2 teslimat noktası gerekli' : ''}
              >
                {isOptimizing ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"
                              className="opacity-25" />
                      <path d="M4 12 a8 8 0 0 1 8 -8" stroke="currentColor" strokeWidth="3"
                            strokeLinecap="round" />
                    </svg>
                    {settings.provider === 'osrm'
                      ? 'OSRM\'den yol verisi alınıyor...'
                      : settings.provider === 'google'
                      ? 'Google\'dan trafik alınıyor...'
                      : 'Tabu Search çalışıyor...'}
                  </span>
                ) : hasResult ? (
                  'Yeniden hesapla'
                ) : (
                  'Rota optimize et'
                )}
              </button>

              {error && (
                <div className="rounded-md bg-red-50 border border-red-200 p-3">
                  <div className="text-xs font-medium text-red-800 mb-0.5">Hata</div>
                  <div className="text-xs text-red-700 leading-relaxed">{error}</div>
                </div>
              )}

              {hasResult && (
                <button
                  onClick={() => setRole('driver')}
                  className="w-full text-xs text-brand-700 hover:text-brand-800 transition-colors flex items-center justify-center gap-1.5"
                >
                  Sürücü görünümünde aç
                  <svg className="w-3 h-3" fill="none" stroke="currentColor"
                       strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </button>
              )}

              
              {hasResult && (
                <>
                  
                  <FuelGauge
                    tankCapacity={settings.vehicle.fuelTankCapacity ?? 60}
                    initialFuel={settings.vehicle.currentFuelLevel ?? 50}
                    traveledKm={simTotalKm}
                    consumption={settings.vehicle.base_fuel_consumption}
                    refueledLiters={refueledLiters}
                    lowThresholdL={settings.vehicle.lowFuelThreshold ?? 10}
                    onFuelDepleted={() => setSimRunning(false)}
                  />

                  
                  <RefuelStatus
                    pendingStation={pendingRefuelStation}
                    refuelEvents={refuelEvents}
                    isFetchingStations={isFetchingStations}
                    pricePerLiter={settings.vehicle.fuelPricePerLiter ?? 45}
                  />

                  <SimulationPanel
                    running={simRunning}
                    onToggleRun={() => setSimRunning((r) => !r)}
                    onReset={handleSimReset}
                    speedFactor={speedFactor}
                    onSpeedFactorChange={setSpeedFactor}
                    snapshotInterval={snapshotInterval}
                    onSnapshotIntervalChange={setSnapshotInterval}
                    simEnabled={simEnabled}
                    onSimEnabledChange={setSimEnabled}
                    snapshotHistory={snapshotHistory}
                    isSnapshotting={isSnapshotting}
                    progress={simProgress}
                    onForceSnapshot={() => triggerSnapshot('manual')}
                    isIdle={isIdle}
                    idleMessage={idleMessage}
                  />
                </>
              )}

              {result && (
                <ResultsPanel
                  result={result}
                  fuelPricePerLiter={settings.vehicle.fuelPricePerLiter ?? 45}
                  refuelEvents={refuelEvents}
                />
              )}

              <AdvancedSettings settings={settings} onChange={setSettings} />

            </div>
          </aside>
        </div>
      )}
    </div>
  )
}


function RoleButton({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
        active
          ? 'bg-white text-zinc-900 shadow-sm'
          : 'text-zinc-500 hover:text-zinc-700'
      }`}
    >
      {children}
    </button>
  )
}