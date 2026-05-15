import L from 'leaflet'

const BRAND = '#059669'        // emerald-600
const DEPOT_COLOR = '#0f766e'  // teal-700


export function depotIcon() {
  const html = `
    <svg xmlns="http://www.w3.org/2000/svg" width="36" height="42" viewBox="0 0 36 42">
      <defs>
        <filter id="dshadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1" stdDeviation="1.5" flood-opacity="0.25"/>
        </filter>
      </defs>
      <path d="M18 41 L8 28 A12 12 0 1 1 28 28 Z" fill="${DEPOT_COLOR}" filter="url(#dshadow)"/>
      <circle cx="18" cy="16" r="11" fill="${DEPOT_COLOR}"/>
      <path d="M12 17 L18 11 L24 17 L24 22 L20 22 L20 18 L16 18 L16 22 L12 22 Z"
            fill="white" stroke="white" stroke-width="0.5" stroke-linejoin="round"/>
    </svg>
  `
  return L.divIcon({
    html,
    className: 'cargo-depot-marker',  
    iconSize: [36, 42],
    iconAnchor: [18, 41],   
  })
}

export function deliveryIcon(number) {
  const fontSize = number < 10 ? 14 : 12
  const html = `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="38" viewBox="0 0 32 38">
      <defs>
        <filter id="ds${number}" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1" stdDeviation="1.5" flood-opacity="0.25"/>
        </filter>
      </defs>
      <path d="M16 37 L7 25 A10 10 0 1 1 25 25 Z" fill="${BRAND}" filter="url(#ds${number})"/>
      <circle cx="16" cy="14" r="9" fill="${BRAND}"/>
      <text x="16" y="14" text-anchor="middle" dominant-baseline="central"
            font-family="Geist, system-ui, sans-serif"
            font-weight="600" font-size="${fontSize}" fill="white">${number}</text>
    </svg>
  `
  return L.divIcon({
    html,
    className: 'cargo-delivery-marker',
    iconSize: [32, 38],
    iconAnchor: [16, 37],
  })
}

export function truckIcon() {
  const html = `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">
      <defs>
        <filter id="ts" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="1" stdDeviation="2" flood-opacity="0.35"/>
        </filter>
      </defs>
      <circle cx="16" cy="16" r="13" fill="white" stroke="#18181b" stroke-width="2" filter="url(#ts)"/>
      <g fill="#18181b" transform="translate(7 11)">
        <rect x="0" y="0" width="11" height="7" rx="0.5"/>
        <path d="M11 1.5 L15 1.5 L17 4.5 L17 7 L11 7 Z"/>
        <circle cx="3.5" cy="8" r="1.8" fill="white" stroke="#18181b" stroke-width="1"/>
        <circle cx="13.5" cy="8" r="1.8" fill="white" stroke="#18181b" stroke-width="1"/>
      </g>
    </svg>
  `
  return L.divIcon({
    html,
    className: 'cargo-truck-marker',
    iconSize: [32, 32],
    iconAnchor: [16, 16],   
  })
}

const GAS_COLOR = '#f97316'      // orange-500
const GAS_DARK = '#c2410c'       // orange-700

export function gasStationIcon({ pending = false } = {}) {
  const ringStyle = pending
    ? `<circle cx="16" cy="14" r="13" fill="${GAS_COLOR}" opacity="0.25">
         <animate attributeName="r" from="9" to="16" dur="1.2s" repeatCount="indefinite"/>
         <animate attributeName="opacity" from="0.5" to="0" dur="1.2s" repeatCount="indefinite"/>
       </circle>`
    : ''
  const html = `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="38" viewBox="0 0 32 38">
      <defs>
        <filter id="gs" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1" stdDeviation="1.5" flood-opacity="0.25"/>
        </filter>
      </defs>
      ${ringStyle}
      <path d="M16 37 L7 25 A10 10 0 1 1 25 25 Z" fill="${GAS_COLOR}" filter="url(#gs)"/>
      <circle cx="16" cy="14" r="9" fill="${GAS_COLOR}" stroke="${GAS_DARK}" stroke-width="0.5"/>
      <!-- Yakıt pompası simgesi -->
      <g fill="white" stroke="white" stroke-width="0.4" stroke-linejoin="round" transform="translate(11 9)">
        <rect x="0" y="0.5" width="6" height="9" rx="0.5"/>
        <rect x="1" y="2" width="4" height="3" fill="${GAS_DARK}"/>
        <path d="M6 3 L8 3 L8 7.5 A0.8 0.8 0 0 0 9.5 7.5 L9.5 5" stroke="white" stroke-width="0.8" fill="none"/>
      </g>
    </svg>
  `
  return L.divIcon({
    html,
    className: 'cargo-gas-marker',
    iconSize: [32, 38],
    iconAnchor: [16, 37],
  })
}
