const W = 320
const H = 90
const PAD = { top: 8, right: 8, bottom: 18, left: 8 }


export default function IterationChart({ log }) {
  if (!log || log.length === 0) return null

  const innerW = W - PAD.left - PAD.right
  const innerH = H - PAD.top - PAD.bottom

  const xs = log.map((p) => p.iteration)
  const allCosts = [...log.map((p) => p.current_cost), ...log.map((p) => p.best_cost)]
  const minCost = Math.min(...allCosts)
  const maxCost = Math.max(...allCosts)
  const range = Math.max(maxCost - minCost, 1)

  const xScale = (i) => PAD.left + (i / Math.max(xs.length - 1, 1)) * innerW
  const yScale = (c) => PAD.top + innerH - ((c - minCost) / range) * innerH

  
  const currentPath = log
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xScale(i)} ${yScale(p.current_cost)}`)
    .join(' ')

  const bestPath = log
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xScale(i)} ${yScale(p.best_cost)}`)
    .join(' ')

  
  const uphillPoints = log
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p.was_uphill)

  
  const aspirationPoints = log
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p.used_aspiration)

  return (
    <div className="card p-3">
      <div className="flex items-center justify-between mb-2">
        <div className="text-[10px] font-mono tracking-wider text-zinc-500 uppercase">
          Maliyet eğrisi
        </div>
        <div className="flex items-center gap-3 text-[10px] font-mono text-zinc-500">
          <span className="flex items-center gap-1">
            <span className="w-2 h-0.5 bg-brand-300" /> current
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-0.5 bg-brand-700" /> best
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto"
        preserveAspectRatio="none"
      >
        {/* Y-axis ticks (min and max cost) */}
        <text x={PAD.left} y={PAD.top + 8} className="fill-zinc-400"
              fontSize="9" fontFamily="monospace">
          ₺{maxCost.toFixed(0)}
        </text>
        <text x={PAD.left} y={H - PAD.bottom + 8} className="fill-zinc-400"
              fontSize="9" fontFamily="monospace">
          ₺{minCost.toFixed(0)}
        </text>

        
        <path
          d={bestPath}
          fill="none"
          stroke="#047857"   // brand-700 
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        
        <path
          d={currentPath}
          fill="none"
          stroke="#6ee7b7"   // brand-300 
          strokeWidth="1"
          strokeOpacity="0.85"
        />

        
        {uphillPoints.map(({ p, i }) => (
          <circle
            key={`u-${i}`}
            cx={xScale(i)}
            cy={yScale(p.current_cost)}
            r="1.5"
            fill="#f59e0b"
            opacity="0.7"
          />
        ))}

        
        {aspirationPoints.map(({ p, i }) => (
          <circle
            key={`a-${i}`}
            cx={xScale(i)}
            cy={yScale(p.current_cost)}
            r="2.5"
            fill="none"
            stroke="#dc2626"
            strokeWidth="1"
          />
        ))}

        
        <text x={W - PAD.right} y={H - 4} textAnchor="end"
              className="fill-zinc-400" fontSize="9" fontFamily="monospace">
          {log.length} iter
        </text>
      </svg>

      
      <div className="grid grid-cols-3 gap-2 mt-2 text-[10px] font-mono">
        <div>
          <span className="text-amber-600">●</span>
          <span className="text-zinc-500"> {uphillPoints.length} uphill</span>
        </div>
        <div>
          <span className="text-red-600">○</span>
          <span className="text-zinc-500"> {aspirationPoints.length} aspirasyon</span>
        </div>
        <div className="text-right text-zinc-500">
          %{(((log[0]?.current_cost - log[log.length - 1]?.best_cost) / log[0]?.current_cost) * 100).toFixed(1)} ↓
        </div>
      </div>
    </div>
  )
}
