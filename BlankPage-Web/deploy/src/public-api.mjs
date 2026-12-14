// Coefficients from backend/varshin_use.csv. Checked against the Python implementation.
const rows = [
  ["AlN","Gamma",4.9,0.000593,600],
  ["AlN","L",9.3,0.000593,600],
  ["AlN","X",6,0.000593,600],
  ["GaN","Gamma",3.299,0.000593,600],
  ["GaN","L",5.59,0.000593,600],
  ["GaN","X",4.52,0.000593,600],
  ["InN","Gamma",1.94,0.000245,624],
  ["InN","L",5.82,0.000245,624],
  ["InN","X",2.51,0.000245,624],
  ["AlP","Gamma",3.63,0.0005771,372],
  ["AlP","L",3.57,0.000318,588],
  ["AlP","X",2.52,0.000318,588],
  ["GaP","Gamma",2.886,null,null],
  ["GaP","L",2.72,0.0005771,372],
  ["GaP","X",2.35,0.0005771,372],
  ["InP","Gamma",1.4236,0.000363,162],
  ["InP","L",2.014,0.000363,162],
  ["InP","X",2.384,0.00037,0],
  ["AlAs","Gamma",3.099,0.000885,530],
  ["AlAs","L",2.46,0.000605,204],
  ["AlAs","X",2.24,0.0007,530],
  ["GaAs","Gamma",1.519,0.0005405,204],
  ["GaAs","L",1.815,0.000605,204],
  ["GaAs","X",1.981,0.00046,204],
  ["InAs","Gamma",0.417,0.000276,93],
  ["InAs","L",1.133,0.000276,93],
  ["InAs","X",1.433,0.000276,93],
  ["AlSb","Gamma",2.386,0.00042,140],
  ["AlSb","L",2.329,0.00039,140],
  ["AlSb","X",1.696,0.00058,140],
  ["GaSb","Gamma",0.812,0.000417,140],
  ["GaSb","L",0.875,0.000597,140],
  ["GaSb","X",1.141,0.000475,94],
  ["InSb","Gamma",0.235,0.00032,170],
  ["InSb","L",0.991,0.00032,170],
  ["InSb","X",1.691,0.00032,170],
]
const materials = [...new Set(rows.map(r => r[0]))].sort().map(formula => ({
  formula, valleys: rows.filter(r => r[0] === formula).map(r => r[1])
}))

export function publicApi(url, method) {
  const reply = (body, status = 200) => new Response(method === 'HEAD' ? null : JSON.stringify(body), {
    status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
  })
  if (method !== 'GET' && method !== 'HEAD') return reply({error: 'Service unavailable.'}, 503)
  if (url.pathname === '/api/session') return reply({error: 'Sign in to continue.'}, 401)
  if (url.pathname === '/api/materials') return reply(materials)
  if (url.pathname !== '/api/bandgap') return reply({error: 'Service unavailable.'}, 503)

  const get = (key, fallback = '') => (url.searchParams.get(key) ?? fallback).trim()
  const formula = get('formula')
  const valley = get('valley', 'Gamma')
  const value = get('temperature')
  const temperature = Number(value)
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value) ||
      !Number.isFinite(temperature) || temperature < 0)
    return reply({error: 'Enter a finite, non-negative temperature in kelvin.'}, 422)
  const row = rows.find(([f,v]) => f.toLowerCase() === formula.toLowerCase() &&
    v.toLowerCase() === valley.toLowerCase())
  if (!row || row.slice(2).some(n => n === null))
    return reply({error: 'No Varshni parameters for this material and valley.'}, 422)
  const [, , eg, alpha, beta] = row
  const bandgapEv = eg - alpha * temperature ** 2 / (temperature + beta)
  if (!Number.isFinite(bandgapEv))
    return reply({error: 'The calculation did not produce a finite value.'}, 422)
  return reply({formula, valley, temperature, bandgapEv})
}
