const icons:Record<string,string>={
  swords:'<path d="M4 3l4 1 10 11-3 3L4 7zM14 19l5-5m-2 3 4 4M4 21l4-4m-3-3 5 5m-3-4 3-3m4-4 4-4 3-1-1 4-4 4"/>',
  time:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  minion:'<path d="M4 13a8 8 0 0 1 16 0v4l-5 4v-6l4-2H5l4 2v6l-5-4zM12 10V2"/>',
  pause:'<path fill="currentColor" stroke="none" d="M5 4h5v16H5zm9 0h5v16h-5z"/>',
  sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
  muted:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
  swap:'<circle cx="10" cy="7" r="4"/><path d="M2 21v-3q0-5 8-5t8 5v3M17 4q6 4 0 7m2 3q4 1 4 6"/>',
  keys:'<rect x="1" y="5" width="22" height="14" rx="2"/><path d="M5 9h.5M9 9h.5M13 9h.5M17 9h1M5 12h.5M9 12h.5M13 12h.5M17 12h1M8 15.5h8"/>',
  shop:'<path d="M3 11v9h18v-9M4 3h16l2 6a3 3 0 0 1-5 2 3 3 0 0 1-5 0 3 3 0 0 1-5 0 3 3 0 0 1-5-2zM9 20v-5h6v5"/>',
  coin:'<circle cx="12" cy="12" r="10" fill="#bc702d" stroke="#ffe999"/><path fill="#ffe789" stroke="none" d="M12 4l5 8-5 8-5-8z"/>',
  close:'<path d="M5 5l14 14M19 5 5 19"/>',
  sword:'<path d="M7 13 17 3l5-1-1 5-10 10zM4 12l8 8m-4-4-6 6"/>',
  star:'<path d="M12 2l2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8zM5 4l1 1m13-1-1 1M5 20l1-1m13 1-1-1"/>',
  shield:'<path d="M3 5l9-3 9 3q1 12-9 17Q2 17 3 5zM12 6v12"/>',
  speed:'<path d="M2 5l6 7-6 7m7-14 6 7-6 7m7-14 6 7-6 7"/>',
  boot:'<path d="M10 3h10l-3 10 4 4q1 3-2 3H4v-3l7-5zM2 7h5m-6 4h6"/>',
  heart:'<path fill="currentColor" d="M12 21 3 12C-3 4 7 0 12 7c5-7 15-3 9 5z"/>',
  drop:'<path fill="currentColor" d="M12 2Q-2 21 12 21T12 2"/>'
}
export function icon(id:string,size=18,color='currentColor'){
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" color="${color}" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">${icons[id]}</svg>`
}
export function logo(){
  return `<svg viewBox="0 0 188 40"><defs>
    <linearGradient id="teal" x2="0" y2="1"><stop stop-color="#c0ffff"/><stop stop-color="#24e9fc" offset=".56"/><stop stop-color="#0d99ce" offset="1"/></linearGradient>
    <linearGradient id="ice" x2="0" y2="1"><stop stop-color="white"/><stop stop-color="#f6faff" offset=".6"/><stop stop-color="#a2b9d9" offset="1"/></linearGradient>
    </defs><g transform="translate(9 3) skewX(-14)">
    <path fill="url(#teal)" d="M0 0h9v13L22 0h12L17 16l15 18H20L9 20v14H0zM35 0h9v26h19l-6 8H35z"/>
    <path fill="url(#ice)" fill-rule="evenodd" d="M70 0h26l5 5v12l-6 5 8 12H92l-8-11h-5v11h-9zM79 8v7h12l1-1V9l-1-1zM106 0h9v34h-9zM121 0h28v8h-19v6h15v8h-15v12h-9zM152 0h27v8h-9v26h-9V8h-9z"/>
    </g></svg><div>SALOMA LANE</div>`
}
