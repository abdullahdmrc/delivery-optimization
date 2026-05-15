const EARTH_R = 6371.0  // km

export function haversineKm(a, b) {
  const toRad = (d) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_R * Math.asin(Math.sqrt(x))
}

export function buildCumulativeDistance(path) {
  if (path.length === 0) return []
  const cum = [0]
  for (let i = 1; i < path.length; i++) {
    cum.push(cum[i - 1] + haversineKm(path[i - 1], path[i]))
  }
  return cum
}

/**
 
 * @param {Array<{lat, lng}>} path
 * @param {Array<number>} cum   
 * @param {number} traveledKm
 * @returns {{lat, lng, segmentIdx}}
 */

export function pointAtDistance(path, cum, traveledKm) {
  if (path.length === 0) return null
  if (traveledKm <= 0) return { ...path[0], segmentIdx: 0 }
  const totalKm = cum[cum.length - 1]
  if (traveledKm >= totalKm) return { ...path[path.length - 1], segmentIdx: path.length - 1 }

 
  let i = 0
  while (i < cum.length - 1 && cum[i + 1] < traveledKm) i++
  
  const segStart = cum[i]
  const segEnd = cum[i + 1]
  const t = (traveledKm - segStart) / Math.max(segEnd - segStart, 1e-9)
  const a = path[i]
  const b = path[i + 1]
  return {
    lat: a.lat + (b.lat - a.lat) * t,
    lng: a.lng + (b.lng - a.lng) * t,
    segmentIdx: i,
  }
}

/**
 * @param {{lat, lng}} pos
 * @param {Array<{lat, lon}>} stops    
 * @returns {{idx: number, distanceKm: number}} 
 */
export function nearestStop(pos, stops) {
  if (stops.length === 0) return { idx: -1, distanceKm: Infinity }
  let bestIdx = 0
  let bestDist = Infinity
  for (let i = 0; i < stops.length; i++) {
    const d = haversineKm(pos, { lat: stops[i].lat, lng: stops[i].lon })
    if (d < bestDist) {
      bestDist = d
      bestIdx = i
    }
  }
  return { idx: bestIdx, distanceKm: bestDist }
}
