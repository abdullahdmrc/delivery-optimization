const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org/reverse'

export async function reverseGeocode(lat, lng) {
  const params = new URLSearchParams({
    format: 'jsonv2',
    lat: String(lat),
    lon: String(lng),
    'accept-language': 'tr',  
    zoom: '16',               
  })

  const url = `${NOMINATIM_BASE}?${params.toString()}`

  try {
    const r = await fetch(url, {
      headers: { 'Accept': 'application/json' },
    })
    if (!r.ok) throw new Error(`Nominatim ${r.status}`)
    const data = await r.json()

    
    const a = data.address || {}

    
    const primary = data.name
                 || a.amenity
                 || a.shop
                 || a.tourism
                 || a.road
                 || a.suburb
                 || a.neighbourhood
    const secondary = a.suburb
                   || a.neighbourhood
                   || a.town
                   || a.city_district
                   || a.city
    const label = [primary, secondary].filter(Boolean).filter((v, i, arr) => arr.indexOf(v) === i).join(', ')

    return label || data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`
  } catch (e) {
    
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`
  }
}
