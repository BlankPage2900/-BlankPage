export type Material = { formula: string; valleys: string[] }
export type Bandgap = { formula: string; valley: string; temperature: number; bandgapEv: number }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isMaterial(value: unknown): value is Material {
  return isRecord(value) && typeof value.formula === 'string' && value.formula.length > 0 &&
    Array.isArray(value.valleys) && value.valleys.length > 0 &&
    value.valleys.every((valley: unknown) => typeof valley === 'string' && valley.length > 0)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isBandgap(value: unknown): value is Bandgap {
  return isRecord(value) && typeof value.formula === 'string' && typeof value.valley === 'string' &&
    isFiniteNumber(value.temperature) && isFiniteNumber(value.bandgapEv)
}

async function getJson(path: string, signal?: AbortSignal): Promise<unknown> {
  const timeout = AbortSignal.timeout(8000)
  const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout
  let response: Response
  try {
    response = await fetch(path, { cache: 'no-store', signal: requestSignal })
  } catch {
    throw new Error(timeout.aborted
      ? 'The analyzer API timed out. Try again.'
      : 'Could not connect to the analyzer API. Try again.')
  }
  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new Error('The analyzer API did not return a readable response.')
  }
  if (!response.ok) {
    throw new Error(isRecord(payload) && typeof payload.error === 'string'
      ? payload.error : 'The analyzer API is unavailable. Try again.')
  }
  return payload
}

export async function getMaterials(signal?: AbortSignal): Promise<Material[]> {
  const payload = await getJson('/api/materials', signal)
  if (!Array.isArray(payload) || !payload.every(isMaterial)) {
    throw new Error('The analyzer API returned an invalid material list.')
  }
  if (!payload.length) throw new Error('No materials are available.')
  return payload
}

export async function getBandgap(inputs: { formula: string; valley: string; temperature: string }): Promise<Bandgap> {
  const payload = await getJson(`/api/bandgap?${new URLSearchParams(inputs)}`)
  if (!isBandgap(payload)) throw new Error('The analyzer API returned an invalid result.')
  return payload
}
