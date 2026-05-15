import { useCallback, useEffect, useRef, useState } from 'react'
import { buildCumulativeDistance, pointAtDistance, haversineKm } from '../lib/simulation'


function dot(a, b) { return a.x * b.x + a.y * b.y }

function normalize(v) {
  const len = Math.sqrt(v.x * v.x + v.y * v.y) || 1
  return { x: v.x / len, y: v.y / len }
}

function projectPointToSegment(p, a, b) {
  const ap = { x: p.lng - a.lng, y: p.lat - a.lat }
  const ab = { x: b.lng - a.lng, y: b.lat - a.lat }
  const abLenSq = dot(ab, ab)
  if (abLenSq === 0) return { point: a, t: 0 }
  const t = Math.max(0, Math.min(1, dot(ap, ab) / abLenSq))
  return {
    point: { lat: a.lat + ab.y * t, lng: a.lng + ab.x * t },
    t,
  }
}


function snapToPath({ currentPos, path, cum, lastHeading }) {
  let bestScore = Infinity
  let bestKm    = 0

  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i]
    const b = path[i + 1]

    const { point, t } = projectPointToSegment(currentPos, a, b)
    const dist = haversineKm(currentPos, point)
    const km   = cum[i] + (cum[i + 1] - cum[i]) * t

    let dirMultiplier = 1
    if (lastHeading) {
      const segDir    = normalize({ x: b.lng - a.lng, y: b.lat - a.lat })
      const alignment = dot(segDir, lastHeading)
      dirMultiplier   = 1 + Math.max(0, -alignment) * 4
    }

    const score = dist * dirMultiplier
    if (score < bestScore) {
      bestScore = score
      bestKm    = km
    }
  }

  return { km: bestKm }
}

/* ─────────────────────────────────────────────────────────────
   HOOK
───────────────────────────────────────────────────────────── */

export function useSimulation({
  path,
  stops,
  speedFactor,
  running,
  onArriveStop,
  onComplete,
}) {
  const AVG_SPEED_KMH = 40
  const ARRIVE_RADIUS = 0.15  // km — 150m

  const [position,        setPosition]        = useState(null)
  const [traveledKm,      setTraveledKm]      = useState(0)
  const [totalTraveledKm, setTotalTraveledKm] = useState(0)
  const [progress,        setProgress]        = useState(0)
  const [nextStep,        setNextStep]        = useState(null)
  const [isIdle,          setIsIdle]          = useState(false)

  const positionRef    = useRef(null)
  const lastHeadingRef = useRef(null)
  const cum            = useRef([])
  const visitedRef     = useRef(new Set())
  const pauseUntilRef  = useRef(0)
  const rafRef         = useRef(null)

  const stopsRef = useRef(stops)
  useEffect(() => { stopsRef.current = stops }, [stops])

  const onArriveStopRef = useRef(onArriveStop)
  const onCompleteRef   = useRef(onComplete)
  useEffect(() => { onArriveStopRef.current = onArriveStop }, [onArriveStop])
  useEffect(() => { onCompleteRef.current   = onComplete   }, [onComplete])
  useEffect(() => { positionRef.current     = position     }, [position])

  const pathSignature = path?.length > 0
    ? `${path.length}:${path[0].lat.toFixed(5)},${path[0].lng.toFixed(5)}>${path[path.length - 1].lat.toFixed(5)},${path[path.length - 1].lng.toFixed(5)}`
    : 'empty'


  useEffect(() => {
    if (!path || path.length < 2) {
      setPosition(null)
      setTraveledKm(0)
      setProgress(0)
      setNextStep(null)
      cum.current            = []
      visitedRef.current     = new Set()
      lastHeadingRef.current = null
      return
    }

    const newCum = buildCumulativeDistance(path)
    cum.current  = newCum

    setTraveledKm(prevKm => {
      const currentPos = positionRef.current

      if (!currentPos || prevKm === 0) {
        setPosition({ ...path[0] })
        setProgress(0)
        visitedRef.current = new Set()
        return 0
      }

      
      const { km: snappedKm } = snapToPath({
        currentPos,
        path,
        cum: newCum,
        lastHeading: lastHeadingRef.current,
      })

      const newTotalKm = newCum[newCum.length - 1] || 1
      const pos = pointAtDistance(path, newCum, snappedKm)
      if (pos) setPosition(pos)
      setProgress(snappedKm / newTotalKm)

      
      visitedRef.current = new Set()

      return snappedKm
    })

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathSignature])

  
  useEffect(() => {
    if (!running || !path || path.length < 2) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      return
    }

    const totalKm = cum.current[cum.current.length - 1] ?? 0
    if (totalKm <= 0) return

    let last = null

    const tick = (ts) => {
      if (!last) {
        last = ts
        rafRef.current = requestAnimationFrame(tick)
        return
      }

      const realDt = (ts - last) / 1000
      last = ts

      if (performance.now() < pauseUntilRef.current) {
        rafRef.current = requestAnimationFrame(tick)
        return
      }
      if (isIdle) setIsIdle(false)

      const stepKm = (AVG_SPEED_KMH / 3600) * realDt * speedFactor
      setTotalTraveledKm(prev => prev + stepKm)

      setTraveledKm(prev => {
        const next = Math.min(prev + stepKm, totalKm)
        const pos  = pointAtDistance(path, cum.current, next)

        if (pos) {
          if (positionRef.current) {
            const dx  = pos.lng - positionRef.current.lng
            const dy  = pos.lat - positionRef.current.lat
            const len = Math.sqrt(dx * dx + dy * dy)
            if (len > 1e-9) lastHeadingRef.current = { x: dx / len, y: dy / len }
          }
          setPosition(pos)
          setProgress(next / totalKm)

          setNextStep({
            current:     pos,
            next:        pointAtDistance(path, cum.current, Math.min(next + 0.2, totalKm)),
            remainingKm: totalKm - next,
          })

          
          const currentStops = stopsRef.current
          if (currentStops?.length > 0) {
            const target  = currentStops[0]
            const d       = haversineKm(pos, { lat: target.lat, lng: target.lon })
            const stopKey = `${target.lat},${target.lon}`

            if (d < ARRIVE_RADIUS && !visitedRef.current.has(stopKey)) {
              visitedRef.current.add(stopKey)
              onArriveStopRef.current?.(0)
            }
          }
        }

        if (next >= totalKm) onCompleteRef.current?.()
        return next
      })

      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [running, path, speedFactor, isIdle])  

  /* ─── RESET / PAUSE ─────────────────────────────────────── */
  const pathRef = useRef(path)
  useEffect(() => { pathRef.current = path }, [path])

  const reset = useCallback(() => {
    const p = pathRef.current
    setPosition(p?.length > 0 ? { ...p[0] } : null)
    setTraveledKm(0)
    setTotalTraveledKm(0)
    setProgress(0)
    setNextStep(null)
    setIsIdle(false)
    visitedRef.current     = new Set()
    pauseUntilRef.current  = 0
    lastHeadingRef.current = null
  }, [])

  const pauseFor = useCallback((simSeconds) => {
    pauseUntilRef.current = performance.now() + (simSeconds / speedFactor) * 1000
    setIsIdle(true)
  }, [speedFactor])

  return {
    position,
    traveledKm,
    totalTraveledKm,
    progress,
    nextStep,
    isIdle,
    pauseFor,
    reset,
  }
}
