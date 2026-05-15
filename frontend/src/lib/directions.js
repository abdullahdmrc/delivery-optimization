/**
 * Public OSRM endpoint:
 *   https://router.project-osrm.org/route/v1/driving/{coords}?...
 *
 * @param {Array<{lat, lon}>} orderedLocations
 * @returns {Promise<{
 *   path: Array<{lat, lng}>,        
 *   returnLegStartIdx: number      
 * }>}
 */

const OSRM_BASE = 'https://router.project-osrm.org/route/v1/driving'

export async function getRoutePath(orderedLocations) {
  if (orderedLocations.length < 2) {
    return { path: [], returnLegStartIdx: 0 }
  }

  
  const coordsStr = orderedLocations
    .map((loc) => `${loc.lon},${loc.lat}`)
    .join(';')

  const params = new URLSearchParams({
    overview: 'full',           
    geometries: 'geojson',       
    steps: 'false',              
    annotations: 'false',
  })

  const url = `${OSRM_BASE}/${coordsStr}?${params.toString()}`

  const r = await fetch(url)
  if (!r.ok) {
    throw new Error(`OSRM /route hatası: ${r.status}`)
  }
  const data = await r.json()

  if (data.code !== 'Ok' || !data.routes?.length) {
    throw new Error(`OSRM hata: ${data.code} - ${data.message ?? ''}`)
  }

  const route = data.routes[0]
  const legs = route.legs ?? []

  
  const allCoords = route.geometry?.coordinates ?? []
  const path = allCoords.map(([lon, lat]) => ({ lat, lng: lon }))

  
  let returnLegStartIdx = 0
  if (legs.length > 1 && path.length > 0) {
    const totalDistance = legs.reduce((s, l) => s + (l.distance ?? 0), 0)
    let cumDist = 0
    for (let i = 0; i < legs.length - 1; i++) {
      cumDist += legs[i].distance ?? 0
    }
    
    const ratio = totalDistance > 0 ? cumDist / totalDistance : 0.9
    returnLegStartIdx = Math.floor(path.length * ratio)
  }

  return { path, returnLegStartIdx }
}
