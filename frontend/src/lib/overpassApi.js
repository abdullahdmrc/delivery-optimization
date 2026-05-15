const OVERPASS_ENDPOINT = 'https://overpass-api.de/api/interpreter'

/**
 *
 * @param {{lat: number, lng: number}} center  
 * @param {number} radiusMeters               
 * @returns {Promise<Array<{name, lat, lon}>>}
 *
 */
export async function fetchNearbyGasStations(center, radiusMeters = 10000) {
  if (!center || typeof center.lat !== 'number' || typeof center.lng !== 'number') {
    return []
  }

  const query = `
[out:json][timeout:15];
(
  node["amenity"="fuel"](around:${radiusMeters},${center.lat},${center.lng});
  way["amenity"="fuel"](around:${radiusMeters},${center.lat},${center.lng});
);
out center tags;
`.trim()

  const r = await fetch(OVERPASS_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'data=' + encodeURIComponent(query),
  })

  if (!r.ok) {
    throw new Error(`Overpass hatası: ${r.status}`)
  }

  const data = await r.json()
  const elements = data.elements ?? []

  const stations = []
  for (const el of elements) {
    
    const lat = el.lat ?? el.center?.lat
    const lon = el.lon ?? el.center?.lon
    if (typeof lat !== 'number' || typeof lon !== 'number') continue

    const tags = el.tags ?? {}
    const name = tags.name || tags.brand || tags.operator || 'İsimsiz benzinlik'

    stations.push({
      name,
      lat,
      lon,
      _osmId: `${el.type}/${el.id}`,  // unique key 
    })
  }

  return stations
}
