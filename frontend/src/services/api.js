const BASE = '/api'

/**
 * POST /optimize
 *
 * @param {Object} params
 * @param {{name, lat, lon}} params.depot
 * @param {Array<{name, lat, lon, demand}>} params.deliveryPoints
 * @param {Object} [params.vehicle]      - {capacity, base_fuel_consumption, load_fuel_factor}
 * @param {Object} [params.weights]      - {distance, time, fuel}
 * @param {Object} [params.tabuParams]   - {max_iterations, tabu_tenure, no_improvement_limit}
 * @param {'haversine'|'google'} [params.provider='google']
 * @param {number} [params.trafficHour]  - for haversine
 * @returns {Promise<OptimizeResponse>}
 */
export async function optimizeRoute({
  depot,
  deliveryPoints,
  vehicle,
  weights,
  tabuParams,
  provider = 'google',
  trafficHour,
}) {
  const body = {
    depot: {
      name: depot.name,
      lat: depot.lat,
      lon: depot.lon,
      demand: 0,
    },
    delivery_points: deliveryPoints.map((p) => ({
      name: p.name,
      lat: p.lat,
      lon: p.lon,
      demand: p.demand ?? 10, 
    })),
    provider,
    ...(trafficHour !== undefined && { traffic_hour: trafficHour }),
    ...(vehicle && { vehicle }),
    ...(weights && { weights }),
    ...(tabuParams && { tabu_params: tabuParams }),
  }

  const res = await fetch(`${BASE}/optimize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    let detail = res.statusText
    try {
      const err = await res.json()
      detail = err.detail ?? detail
    } catch { /* gövde JSON değilse dokunma */ }
    throw new Error(`Backend hatası (${res.status}): ${detail}`)
  }

  return res.json()
}

export async function checkHealth() {
  const res = await fetch(`${BASE}/health`)
  if (!res.ok) throw new Error('Backend ulaşılamıyor')
  return res.json()
}
