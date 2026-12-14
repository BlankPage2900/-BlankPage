// Run with Node 22 --experimental-strip-types. No Cloudflare connection.
import assert from 'node:assert/strict'
import worker from '../../deploy/src/worker.ts'

let forwarded = 0
globalThis.fetch = async () => {
  forwarded++
  return new Response(null, { status: 204 })
}
const env = { API_ORIGIN: 'https://api.example.invalid' }
const post = path => new Request('https://example.invalid/api/' + path, { method: 'POST' })
for (const config of [{}, env]) {
  const response = await worker.fetch(post('accounts'), config)
  assert.equal(response.status, 403)
  assert.equal((await response.json()).code, 'registration_closed')
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(response.headers.has('set-cookie'), false)
}
assert.equal(forwarded, 0)
assert.equal((await worker.fetch(post('session'), env)).status, 204)
assert.equal(forwarded, 1)
console.log('PASS Worker rejects registration locally, login reaches simulated upstream')
