import { useState } from 'react'


export default function AdvancedSettings({ settings, onChange }) {
  const [open, setOpen] = useState(false)

  const update = (path, value) => {
    const next = { ...settings }
    if (path.length === 1) {
      next[path[0]] = value
    } else {
      next[path[0]] = { ...next[path[0]], [path[1]]: value }
    }
    onChange(next)
  }

  
  const applyProfile = (profileName) => {
    const profiles = {
      balanced:  { distance: 1.0, time: 0.5,  fuel: 30.0 },
      economic:  { distance: 0.5, time: 0.2,  fuel: 50.0 },  
      fast:      { distance: 0.5, time: 1.5,  fuel: 20.0 },  
      green:     { distance: 0.3, time: 0.3,  fuel: 60.0 }, 
    }
    onChange({
      ...settings,
      weights: profiles[profileName] ?? settings.weights,
    })
  }

  return (
    <section>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full text-left group"
      >
        <h2 className="font-display font-semibold text-sm">Gelişmiş ayarlar</h2>
        <svg
          className={`w-4 h-4 text-zinc-400 group-hover:text-zinc-600 transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="mt-2 space-y-3">

          
          <Section title="Veri kaynağı" icon="cloud">
            <div className="grid grid-cols-3 gap-1 p-1 bg-zinc-100 rounded-md">
              <ToggleButton
                active={settings.provider === 'osrm'}
                onClick={() => update(['provider'], 'osrm')}
              >
                OSRM
                <span className="block text-[10px] opacity-70">Açık kaynak</span>
              </ToggleButton>
              <ToggleButton
                active={settings.provider === 'haversine'}
                onClick={() => update(['provider'], 'haversine')}
              >
                Haversine
                <span className="block text-[10px] opacity-70">Offline</span>
              </ToggleButton>
              <ToggleButton
                active={settings.provider === 'google'}
                onClick={() => update(['provider'], 'google')}
              >
                Google
                <span className="block text-[10px] opacity-70">Ücretli</span>
              </ToggleButton>
            </div>

            {settings.provider === 'osrm' && (
              <p className="text-[10px] text-zinc-500 mt-2 leading-relaxed">
                OpenStreetMap yol verisi + OSRM rotalama motoru.
                Ücretsiz, anahtar gerekmez. Trafik verisi yok — süreler ideal koşullara göre.
              </p>
            )}

            {settings.provider === 'haversine' && (
              <div className="mt-3">
                <Label>Mock trafik saati ({String(settings.trafficHour).padStart(2,'0')}:00)</Label>
                <input
                  type="range"
                  min="0" max="23"
                  value={settings.trafficHour}
                  onChange={(e) => update(['trafficHour'], parseInt(e.target.value))}
                  className="w-full accent-brand-600"
                />
                <div className="flex justify-between text-[10px] font-mono text-zinc-400 mt-0.5">
                  <span>00</span><span>06</span><span>12</span><span>18</span><span>23</span>
                </div>
              </div>
            )}

            {settings.provider === 'google' && (
              <p className="text-[10px] text-amber-700 mt-2 leading-relaxed">
                ⚠ Google Distance Matrix API ücretli kullanım.
              </p>
            )}
          </Section>

          
          <Section title="Araç" icon="truck">
            <div className="grid grid-cols-2 gap-3">
              <NumberField
                label="Yük kapasitesi"
                suffix="kg"
                value={settings.vehicle.capacity}
                min={50} max={5000} step={50}
                onChange={(v) => update(['vehicle', 'capacity'], v)}
              />
              <NumberField
                label="Yakıt deposu"
                suffix="L"
                value={settings.vehicle.fuelTankCapacity ?? 60}
                min={20} max={300} step={5}
                onChange={(v) => update(['vehicle', 'fuelTankCapacity'], v)}
              />
            </div>

            
            <div className="mt-3">
              <div className="flex justify-between items-baseline mb-1">
                <Label noMargin>Anlık yakıt</Label>
                <span className="text-xs font-mono text-zinc-700 tabular-nums">
                  {settings.vehicle.currentFuelLevel ?? 50} / {settings.vehicle.fuelTankCapacity ?? 60} L
                </span>
              </div>
              <input
                type="range"
                min="0" max={settings.vehicle.fuelTankCapacity ?? 60}
                step="1"
                value={settings.vehicle.currentFuelLevel ?? 50}
                onChange={(e) => update(['vehicle', 'currentFuelLevel'], parseInt(e.target.value))}
                className={`w-full ${
                  (settings.vehicle.currentFuelLevel ?? 50) < (settings.vehicle.fuelTankCapacity ?? 60) * 0.2
                    ? 'accent-red-600'
                    : 'accent-brand-600'
                }`}
              />
              {(settings.vehicle.currentFuelLevel ?? 50) < (settings.vehicle.fuelTankCapacity ?? 60) * 0.2 && (
                <div className="text-[10px] text-red-600 mt-0.5">
                  ⚠ Düşük yakıt —  benzinciye sapmak gerekebilir
                </div>
              )}
            </div>
          </Section>

          
          <Section title="Yakıt tüketimi" icon="gauge">
            <div className="grid grid-cols-2 gap-3">
              <NumberField
                label="100 km tüketim"
                suffix="L"
                value={settings.vehicle.base_fuel_consumption}
                min={3} max={40} step={0.5}
                onChange={(v) => update(['vehicle', 'base_fuel_consumption'], v)}
              />
              <NumberField
                label="Yük etkisi"
                suffix="× /100kg"
                value={settings.vehicle.load_fuel_factor}
                min={0} max={0.5} step={0.01}
                onChange={(v) => update(['vehicle', 'load_fuel_factor'], v)}
              />
            </div>
            <p className="text-[10px] text-zinc-500 mt-2 leading-relaxed">
              Boş araç {settings.vehicle.base_fuel_consumption} L/100km;
              her 100 kg yük tüketimi %{(settings.vehicle.load_fuel_factor * 100).toFixed(0)} arttırır.
              Tabu Search yüklü ayakları kısa tutmaya yönelir.
            </p>
          </Section>

          
          <Section title="Benzinlik (yakıt sapması)" icon="fuel">
            <div className="grid grid-cols-2 gap-3">
              <NumberField
                label="Düşük yakıt eşiği"
                suffix="L"
                value={settings.vehicle.lowFuelThreshold ?? 10}
                min={1}
                max={settings.vehicle.fuelTankCapacity ?? 60}
                step={1}
                onChange={(v) => update(['vehicle', 'lowFuelThreshold'], v)}
              />
              <NumberField
                label="Yakıt fiyatı"
                suffix="TL/L"
                value={settings.vehicle.fuelPricePerLiter ?? 45}
                min={1} max={500} step={0.5}
                onChange={(v) => update(['vehicle', 'fuelPricePerLiter'], v)}
              />
            </div>
            <p className="text-[10px] text-zinc-500 mt-2 leading-relaxed">
              Yakıt seviyesi <span className="font-medium text-orange-700">
              {settings.vehicle.lowFuelThreshold ?? 10}L</span>'in altına düşünce sürücü
              en yakın benzinliğe sapar, tankı tam doldurur. Dolum ücreti{' '}
              <span className="font-medium text-orange-700">
              ₺{(settings.vehicle.fuelPricePerLiter ?? 45).toFixed(2)}/L
              </span>{' '}
              üzerinden hesaplanır. Yakıt eşiği aşılınca aracın 10km
              çevresindeki benzinlikler OpenStreetMap'ten otomatik çekilir,
              en yakını rotaya enjekte edilir.
            </p>
          </Section>

          
          <Section title="Maliyet ağırlıkları" icon="scales">
            
            <div className="grid grid-cols-4 gap-1 mb-3">
              <PresetButton onClick={() => applyProfile('balanced')}>
                Dengeli
              </PresetButton>
              <PresetButton onClick={() => applyProfile('economic')}>
                Ekonomik
              </PresetButton>
              <PresetButton onClick={() => applyProfile('fast')}>
                Hızlı
              </PresetButton>
              <PresetButton onClick={() => applyProfile('green')}>
                Yeşil
              </PresetButton>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <NumberField
                label="Mesafe"
                suffix="TL/km"
                value={settings.weights.distance}
                min={0} max={20} step={0.1}
                onChange={(v) => update(['weights', 'distance'], v)}
                compact
              />
              <NumberField
                label="Zaman"
                suffix="TL/dk"
                value={settings.weights.time}
                min={0} max={10} step={0.1}
                onChange={(v) => update(['weights', 'time'], v)}
                compact
              />
              <NumberField
                label="Yakıt"
                suffix="TL/L"
                value={settings.weights.fuel}
                min={0} max={200} step={1}
                onChange={(v) => update(['weights', 'fuel'], v)}
                compact
              />
            </div>
            <p className="text-[10px] text-zinc-500 mt-2 leading-relaxed">
              Tabu Search bu üçünün ağırlıklı toplamını minimize eder.
              "Yeşil" profilinde yakıt çok baskın, algoritma yüklü ayakları kısaltmaya yönelir.
            </p>
          </Section>

        </div>
      )}
    </section>
  )
}



function Section({ title, icon, children }) {
  return (
    <div className="card p-3">
      <div className="flex items-center gap-1.5 mb-2 pb-2 border-b border-zinc-100">
        <SectionIcon name={icon} />
        <h3 className="text-xs font-display font-semibold text-zinc-700">{title}</h3>
      </div>
      <div>{children}</div>
    </div>
  )
}

function SectionIcon({ name }) {
  const cls = "w-3.5 h-3.5 text-zinc-500"
  if (name === 'cloud')
    return <svg className={cls} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
    </svg>
  if (name === 'truck')
    return <svg className={cls} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
    </svg>
  if (name === 'gauge')
    return <svg className={cls} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
    </svg>
  if (name === 'fuel')
    return <svg className={cls} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round"
            d="M3 21V8a2 2 0 012-2h7a2 2 0 012 2v13M3 21h11M3 12h11M14 11l3-3m0 0l3 3m-3-3v9a2 2 0 002 2h0a2 2 0 002-2v-7" />
    </svg>
  if (name === 'scales')
    return <svg className={cls} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
    </svg>
  return null
}

function Label({ children, noMargin }) {
  return (
    <div className={`text-[10px] font-mono tracking-wider text-zinc-500 uppercase ${noMargin ? '' : 'mb-1.5'}`}>
      {children}
    </div>
  )
}

function ToggleButton({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
        active
          ? 'bg-white text-zinc-900 shadow-sm'
          : 'text-zinc-500 hover:text-zinc-700'
      }`}
    >
      {children}
    </button>
  )
}

function PresetButton({ onClick, children }) {
  return (
    <button
      onClick={onClick}
      className="px-2 py-1 text-[10px] font-medium border border-zinc-200 rounded
                 text-zinc-600 hover:bg-brand-50 hover:border-brand-300 hover:text-brand-700
                 transition-colors"
    >
      {children}
    </button>
  )
}

function NumberField({ label, suffix, value, min, max, step, onChange, compact }) {
  return (
    <div>
      <div className={`text-[10px] font-mono ${compact ? 'text-zinc-500' : 'tracking-wider text-zinc-500 uppercase'} mb-1`}>
        {label}{suffix && <span className="ml-1 opacity-60">({suffix})</span>}
      </div>
      <input
        type="number"
        value={value}
        min={min} max={max} step={step}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        className="w-full px-2 py-1.5 text-sm font-mono tabular-nums border border-zinc-200 rounded
                   focus:outline-none focus:border-brand-600 focus:ring-1 focus:ring-brand-600"
      />
    </div>
  )
}
