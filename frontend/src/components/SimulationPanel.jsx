export default function SimulationPanel({
  running, onToggleRun, onReset,
  speedFactor, onSpeedFactorChange,
  snapshotInterval, onSnapshotIntervalChange,
  simEnabled, onSimEnabledChange,
  snapshotHistory,
  isSnapshotting,
  progress,
  onForceSnapshot,
  isIdle, 
  idleMessage,
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-semibold text-sm">
          Simülasyon
        </h2>
        <span className="text-xs font-mono text-zinc-500">
          {running ? 'çalışıyor' : 'durdu'}
        </span>
      </div>

      
      <div className="card p-3 space-y-3">
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={onToggleRun}
            className={running ? 'btn-secondary' : 'btn-primary'}
          >
            {running ? '⏸ Duraklat' : '▶ Başlat'}
          </button>
          <button onClick={onReset} className="btn-secondary col-span-2">
            ↻ Sıfırla
          </button>
        </div>

        
        <div>
          <div className="flex justify-between text-[10px] font-mono text-zinc-500 mb-1">
            <span>İlerleme</span>
            <span className="tabular-nums">%{(progress * 100).toFixed(0)}</span>
          </div>
          <div className="h-1.5 bg-zinc-100 rounded-full overflow-hidden">
            <div
              className="h-full transition-all duration-100 bg-brand-600"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
        </div>

        
        {idleMessage && (
          <div className={`flex items-center justify-center gap-2 p-2 border rounded-md ${
            idleMessage.includes('⛽') ? 'bg-orange-50 border-orange-200 text-orange-800' : 'bg-blue-50 border-blue-200 text-blue-800'
          }`}>
            <svg className={`animate-spin h-4 w-4 ${idleMessage.includes('⛽') ? 'text-orange-600' : 'text-blue-600'}`} viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
              <path d="M4 12 a8 8 0 0 1 8 -8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
            <span className="text-xs font-medium">
              {idleMessage}
            </span>
          </div>
        )}
      </div>

      
      <div className="card p-3 space-y-2">
        <Slider
          label="Simülasyon hızı"
          min={1} max={200} step={1}
          value={speedFactor}
          onChange={onSpeedFactorChange}
          format={(v) => `${v}x`}
          help={`1 ger\u00e7ek sn = ${speedFactor} sim sn`}
        />
        <Slider
          label="Snapshot aralığı"
          min={10} max={300} step={5}
          value={snapshotInterval}
          onChange={onSnapshotIntervalChange}
          format={(v) => `${v} sn`}
          help={`Her ${snapshotInterval} sn'de bir Tabu Search yeniden çalışır`}
          disabled={!simEnabled}
        />

        
        <label className="flex items-center justify-between pt-2 border-t border-zinc-100 cursor-pointer">
          <div>
            <div className="text-xs font-medium text-zinc-700">Otomatik snapshot</div>
            <div className="text-[10px] text-zinc-500">
              Aralık + durağa varış olayında tetikle
            </div>
          </div>
          <input
            type="checkbox"
            checked={simEnabled}
            onChange={(e) => onSimEnabledChange(e.target.checked)}
            className="accent-brand-600 h-4 w-4"
          />
        </label>

        <button
          onClick={onForceSnapshot}
          disabled={isSnapshotting}
          className="w-full text-xs text-brand-700 hover:text-brand-800 transition-colors py-1 disabled:text-zinc-400"
        >
          {isSnapshotting ? 'Snapshot atılıyor...' : 'Şimdi snapshot al →'}
        </button>
      </div>

      
      {snapshotHistory.length > 0 && (
        <div className="card p-3">
          <div className="text-[10px] font-mono tracking-wider text-zinc-500 uppercase mb-2">
            Snapshot geçmişi · {snapshotHistory.length}
          </div>
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {snapshotHistory.slice().reverse().map((s, i) => (
              <SnapshotItem key={i} entry={s} />
            ))}
          </div>
        </div>
      )}
    </section>
  )
}



function Slider({ label, min, max, step, value, onChange, format, help, disabled }) {
  return (
    <div className={disabled ? 'opacity-40' : ''}>
      <div className="flex justify-between items-baseline mb-1">
        <span className="text-[10px] font-mono tracking-wider text-zinc-500 uppercase">
          {label}
        </span>
        <span className="text-xs font-mono text-zinc-700 tabular-nums">
          {format(value)}
        </span>
      </div>
      <input
        type="range"
        min={min} max={max} step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(parseInt(e.target.value))}
        className="w-full accent-brand-600"
      />
      {help && <div className="text-[10px] text-zinc-400 mt-0.5">{help}</div>}
    </div>
  )
}


function SnapshotItem({ entry }) {
  const time = entry.at instanceof Date
    ? entry.at.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : '-'

  const reasonStyle = entry.reason === 'event'
    ? 'bg-amber-100 text-amber-700'
    : entry.reason === 'manual'
    ? 'bg-blue-100 text-blue-700'
    : 'bg-zinc-100 text-zinc-600'

  const reasonLabel = entry.reason === 'event' ? 'durağa varış'
                    : entry.reason === 'manual' ? 'manuel'
                    : 'periyodik'

  return (
    <div className="flex items-start gap-2 text-xs py-1">
      <span className="font-mono text-zinc-400 tabular-nums flex-none">{time}</span>
      <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono flex-none ${reasonStyle}`}>
        {reasonLabel}
      </span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          {entry.costAfter !== undefined && (
            <span className="font-mono text-zinc-700 tabular-nums">
              ₺{entry.costAfter.toFixed(0)}
            </span>
          )}
          {entry.delta !== undefined && entry.delta !== 0 && (
            <span className={`text-[10px] font-mono tabular-nums ${
              entry.delta < 0 ? 'text-emerald-700' : 'text-amber-700'
            }`}>
              {entry.delta < 0 ? '↓' : '↑'} {Math.abs(entry.delta).toFixed(0)}
            </span>
          )}
        </div>
        
        {entry.routeChanged === true && (
          <div className="text-[10px] text-emerald-700 font-medium flex items-center gap-1 mt-0.5">
            <span>●</span>
            <span>Rota güncellendi</span>
          </div>
        )}
        {entry.routeChanged === false && (
          <div className="text-[10px] text-zinc-400 flex items-center gap-1 mt-0.5">
            <span>○</span>
            <span>Rota değişmedi (trafik aynı)</span>
          </div>
        )}
      </div>
    </div>
  )
}
