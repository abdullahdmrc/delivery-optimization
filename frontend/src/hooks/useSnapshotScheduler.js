import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Snapshot scheduler, and triggering.
 *
 * @param {boolean} enabled
 * @param {number} intervalSec
 * @param {() => void} onSnapshot
 */
export function useSnapshotScheduler({ enabled, intervalSec, onSnapshot }) {
  const [lastSnapshotAt, setLastSnapshotAt] = useState(null)
  const [snapshotCount, setSnapshotCount] = useState(0)
  const timerRef = useRef(null)

  
  const onSnapshotRef = useRef(onSnapshot)
  useEffect(() => { onSnapshotRef.current = onSnapshot }, [onSnapshot])

  const fire = useCallback((reason = 'interval') => {
    setLastSnapshotAt({ at: new Date(), reason })
    setSnapshotCount((c) => c + 1)
    onSnapshotRef.current?.()
  }, [])

  
  useEffect(() => {
    if (!enabled || !intervalSec || intervalSec <= 0) return

    timerRef.current = setInterval(() => {
      fire('interval')
    }, intervalSec * 1000)

    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [enabled, intervalSec, fire])

  
  const triggerByEvent = useCallback(() => {
    if (!enabled) return
    fire('event')
  }, [enabled, fire])

  return {
    lastSnapshotAt,
    snapshotCount,
    triggerByEvent,
  }
}
