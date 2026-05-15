import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import 'leaflet/dist/leaflet.css'

import { depotIcon, deliveryIcon, truckIcon, gasStationIcon } from '../lib/markerIcons'
import { reverseGeocode } from '../lib/geocoding'
import { getRoutePath } from '../lib/directions'

const IZMIR_CENTER = { lat: 38.4350, lng: 27.1380 }
const DEFAULT_ZOOM = 11

const GOING_COLOR = '#2563eb'   // blue-600
const RETURN_COLOR = '#ea580c'  // orange-600
const TRAVELED_COLOR = '#a1a1aa' // zinc-400

const TILE_URL = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png'
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'


export default function MapView({
  depot,
  stops,
  optimizedRoute,
  truckPosition,
  traveledProgress = 0,
  pendingRefuelStation = null,
  onDepotSet,
  onStopAdded,
  onPathReady,
}) {
  const [routePath, setRoutePath] = useState([])
  const [returnLegStartIdx, setReturnLegStartIdx] = useState(0)
  const [routeError, setRouteError] = useState(null)

  
  useEffect(() => {
    if (!optimizedRoute) {
      setRoutePath([])
      setReturnLegStartIdx(0)
      setRouteError(null)
      return
    }

    let cancelled = false
    setRouteError(null)
    getRoutePath(optimizedRoute)
      .then(({ path, returnLegStartIdx }) => {
        if (!cancelled) {
          setRoutePath(path)
          setReturnLegStartIdx(returnLegStartIdx)
          onPathReady?.(path)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('OSRM route hatası:', err)
          setRouteError(err.message)
          setRoutePath([])
          setReturnLegStartIdx(0)
          onPathReady?.([])
        }
      })

    return () => { cancelled = true }
  }, [optimizedRoute, onPathReady])

  
  const depotIconObj = useMemo(() => depotIcon(), [])
  const truckIconObj = useMemo(() => truckIcon(), [])

 
  const orderedStops = useMemo(() => {
    if (!optimizedRoute) {
      return stops.map((s, i) => ({ ...s, displayNumber: i + 1 }))
    }
    const depotKey = optimizedRoute.length > 0
      ? `${optimizedRoute[0].lat.toFixed(6)},${optimizedRoute[0].lon.toFixed(6)}`
      : null
    let n = 0
    return optimizedRoute.slice(1, -1)
      .filter(s => `${s.lat.toFixed(6)},${s.lon.toFixed(6)}` !== depotKey)
      .filter(s => s.type !== 'gas_station' && s.type !== 'truck_position')
      .map(s => {
        n += 1
        return { ...s, displayNumber: n }
      })
  }, [stops, optimizedRoute])


  const allGasMarkers = useMemo(() => {
    if (!optimizedRoute) return []
    const map = new Map()
    for (const s of optimizedRoute) {
      if (s.type !== 'gas_station') continue
      const key = `${s.lat.toFixed(5)},${s.lon.toFixed(5)}`
      if (!map.has(key)) {
        map.set(key, {
          ...s,
          
          name: s.name?.replace(/^⛽\s*/, '') || 'Benzinlik',
        })
      }
    }
    return Array.from(map.values())
  }, [optimizedRoute])

  const pendingKey = pendingRefuelStation
    ? `${pendingRefuelStation.lat.toFixed(5)},${pendingRefuelStation.lon.toFixed(5)}`
    : null

  return (
    <>
      <MapContainer
        center={[IZMIR_CENTER.lat, IZMIR_CENTER.lng]}
        zoom={DEFAULT_ZOOM}
        style={{ width: '100%', height: '100%' }}
        zoomControl={true}
      >
        <TileLayer
          attribution={TILE_ATTRIBUTION}
          url={TILE_URL}
        />

       
        <MapClickHandler
          depot={depot}
          optimizedRoute={optimizedRoute}
          onDepotSet={onDepotSet}
          onStopAdded={onStopAdded}
        />

        
        {routePath.length > 1 && (() => {
          const totalLen = routePath.length
          const splitIdx = Math.floor(totalLen * traveledProgress)
          const returnIdx = returnLegStartIdx > 0 ? returnLegStartIdx : totalLen - 1

          const traveled = traveledProgress > 0
            ? routePath.slice(0, Math.min(splitIdx + 1, totalLen))
            : []
          const goingStart = Math.max(splitIdx, 0)
          const goingEnd = Math.min(returnIdx + 1, totalLen)
          const goingForward = goingStart < returnIdx
            ? routePath.slice(goingStart, goingEnd)
            : []
          const returningStart = Math.max(splitIdx, returnIdx)
          const returning = returningStart < totalLen
            ? routePath.slice(returningStart)
            : []

         
          const toLatLng = (arr) => arr.map((p) => [p.lat, p.lng])

          return (
            <>
              
              {returning.length > 1 && (
                <Polyline
                  positions={toLatLng(returning)}
                  pathOptions={{
                    color: RETURN_COLOR,
                    weight: 4,
                    opacity: 0.95,
                    dashArray: '8, 8',  
                  }}
                />
              )}
             
              {goingForward.length > 1 && (
                <Polyline
                  positions={toLatLng(goingForward)}
                  pathOptions={{
                    color: GOING_COLOR,
                    weight: 4,
                    opacity: 0.85,
                  }}
                />
              )}
             
              {traveled.length > 1 && (
                <Polyline
                  positions={toLatLng(traveled)}
                  pathOptions={{
                    color: TRAVELED_COLOR,
                    weight: 3,
                    opacity: 0.7,
                  }}
                />
              )}
            </>
          )
        })()}

       
        {truckPosition && (
          <Marker
            position={[truckPosition.lat, truckPosition.lng]}
            icon={truckIconObj}
            zIndexOffset={1000}
          />
        )}

        
        {depot && (
          <Marker
            position={[depot.lat, depot.lon]}
            icon={depotIconObj}
            zIndexOffset={500}
          >
            <Popup>
              <div className="text-xs">
                <div className="font-semibold text-zinc-900">DEPO</div>
                <div className="text-zinc-600">{depot.name}</div>
              </div>
            </Popup>
          </Marker>
        )}

        
        {orderedStops.map((stop, idx) => (
          <Marker
            key={`stop-${stop.lat}-${stop.lon}-${idx}`}
            position={[stop.lat, stop.lon]}
            icon={deliveryIcon(stop.displayNumber)}
          >
            <Popup>
              <div className="text-xs">
                <div className="font-semibold text-zinc-900">
                  Durak {stop.displayNumber}
                </div>
                <div className="text-zinc-600">{stop.name}</div>
              </div>
            </Popup>
          </Marker>
        ))}

       
        {allGasMarkers.map((gs, idx) => {
          const key = `${gs.lat.toFixed(5)},${gs.lon.toFixed(5)}`
          const isPending = pendingKey === key
          return (
            <Marker
              key={`gas-${key}-${idx}`}
              position={[gs.lat, gs.lon]}
              icon={gasStationIcon({ pending: isPending })}
              zIndexOffset={isPending ? 700 : 300}
            >
              <Popup>
                <div className="text-xs">
                  <div className="font-semibold text-orange-700">⛽ BENZİNLİK</div>
                  <div className="text-zinc-600">{gs.name}</div>
                  {isPending && (
                    <div className="mt-1 text-orange-600 font-medium">
                      Araç buraya yöneliyor
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          )
        })}
      </MapContainer>

      
      {optimizedRoute && routePath.length > 0 && (
        <div className="absolute bottom-4 right-4 card px-3 py-2 z-[1000]">
          <div className="text-[10px] font-mono tracking-wider text-zinc-500 uppercase mb-1.5">
            Rota Renkleri
          </div>
          <div className="space-y-1">
            <LegendItem color={GOING_COLOR} label="Gidiş yolu" />
            <LegendItem color={RETURN_COLOR} label="Dönüş yolu" dashed />
            {traveledProgress > 0 && (
              <LegendItem color={TRAVELED_COLOR} label="Geçildi" />
            )}
          </div>
        </div>
      )}

      
      {routeError && (
        <div className="absolute bottom-4 left-4 card px-3 py-2 max-w-sm border-amber-200 bg-amber-50 z-[1000]">
          <div className="text-xs font-medium text-amber-800">
            Yol çizgisi yüklenemedi
          </div>
          <div className="text-xs text-amber-700 mt-0.5">
            {routeError}
          </div>
          <div className="text-[10px] text-amber-600 mt-1">
            OSRM public API geçici olarak yanıt vermiyor olabilir, biraz sonra tekrar deneyin.
          </div>
        </div>
      )}
    </>
  )
}


function MapClickHandler({ depot, optimizedRoute, onDepotSet, onStopAdded }) {
  useMapEvents({
    click: async (e) => {
      
      if (optimizedRoute) return

      const lat = e.latlng.lat
      const lng = e.latlng.lng

      let name
      try {
        name = await reverseGeocode(lat, lng)
      } catch {
        name = `${lat.toFixed(4)}, ${lng.toFixed(4)}`
      }

      const location = { name, lat, lon: lng }
      if (!depot) onDepotSet(location)
      else        onStopAdded(location)
    },
  })
  return null
}


function LegendItem({ color, label, dashed }) {
  return (
    <div className="flex items-center gap-2">
      <span
        className="inline-block w-6 h-0.5"
        style={{
          backgroundColor: dashed ? 'transparent' : color,
          backgroundImage: dashed
            ? `repeating-linear-gradient(to right, ${color} 0, ${color} 4px, transparent 4px, transparent 8px)`
            : 'none',
          height: '3px',
        }}
      />
      <span className="text-[11px] text-zinc-700">{label}</span>
    </div>
  )
}
