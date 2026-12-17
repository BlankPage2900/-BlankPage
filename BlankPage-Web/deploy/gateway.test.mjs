// Launched by test_gateway.py. Replace only the HTTPS tunnel transport.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import worker from './src/worker.ts'

const local = 'http://127.0.0.1:' + Number(process.argv[2])
const origin = 'https://frontend.invalid'
const env = { API_ORIGIN: 'https://tunnel.invalid', GATEWAY_SECRET: process.env.GATEWAY_SECRET,
  ACCESS_CLIENT_ID: 'fixture-id', ACCESS_CLIENT_SECRET: 'fixture-secret' }
const send = globalThis.fetch
for (const headers of [{}, {'X-BlankPage-Gateway': 'wrong'}]) {
  assert.equal((await send(local + '/api/materials', { headers })).status, 403)
}
const transport = globalThis.fetch = (url, init) => {
  assert.equal(url.origin, env.API_ORIGIN)
  assert.equal(init.cache, 'no-store')
  assert.equal(init.redirect, 'manual')
  assert.equal(init.headers.get('CF-Access-Client-Id'), 'fixture-id')
  assert.equal(init.headers.get('CF-Access-Client-Secret'), 'fixture-secret')
  assert.ok(!init.headers.get('cookie')?.includes('unrelated'))
  return send(local + url.pathname + url.search, {...init, duplex: 'half'})
}
let cookie = ''
async function call(path, status, method = 'GET', data, source = origin, config = env) {
  const raw = typeof data === 'string'
  const request = new Request(origin + '/api/' + path, {method,
    headers: {cookie: 'unrelated=ignore; ' + cookie, origin: source, 'X-BlankPage-Gateway': 'client-value',
      'Content-Type': raw ? 'application/octet-stream' : 'application/json'},
    body: raw ? data : JSON.stringify(data)})
  const result = await worker.fetch(request, config)
  assert.equal(result.status, status, method + ' ' + path + ' returned ' + result.status)
  assert.equal(result.headers.get('cache-control'), 'private, no-store')
  return result
}
async function login(username) {
  const response = await call('session', 200, 'POST', {username, password: process.env.TEST_PASSWORD})
  const value = response.headers.get('set-cookie')
  for (const flag of ['Secure', 'HttpOnly', 'Path=/api', 'SameSite=lax']) assert.ok(value.includes(flag))
  cookie = value.split(';')[0]
}
await call('session', 503, 'GET', undefined, origin, {})
await call('session', 503, 'GET', undefined, origin, {...env, ACCESS_CLIENT_SECRET: ''})
for (const API_ORIGIN of [origin, 'http://invalid.test', 'https://test.trycloudflare.com', 'https://bad.test/path']) {
  await call('session', 503, 'GET', undefined, origin, {...env, API_ORIGIN})
}
await call('session', 401)
cookie = 'blankpage_session=expired'
await call('session', 401)
cookie = ''
await call('session', 403, 'POST', {}, 'https://wrong.invalid')
await call('session', 401, 'POST', {username:'Alpha', password:'invalid'})
await call('session/chat', 404)
await call('projects', 405, 'DELETE')
await login('Alpha')
await call('session', 200)
const project = (await (await call('projects', 201, 'POST', {name:'Sample'})).json()).project_id
const base = 'projects/' + project
const restore = process.env.RESTORE_PATH
await call(restore, 409)
await call(restore + '/restore-working', 200, 'POST')
assert.equal((await (await call(restore, 200)).json()).archive, 'verified')
await call(restore + '/restore-working', 409, 'POST')
const important = await call(base + '/datasets/important?filename=private%20data.csv', 201, 'POST', 'x,y\n2,3\n')
const saved = base + '/datasets/' + (await important.json()).dataset_id
assert.equal((await (await call(saved, 200)).json()).archive, 'verified')
await call(base + '/datasets?filename=bad.csv', 415, 'POST', {})
await call(base + '/datasets?filename=bad.csv', 403, 'POST', 'x,y\n1,2', 'https://wrong.invalid')
const upload = await call(base + '/datasets?filename=sample.csv', 201, 'POST', 'x,y\n1,2\n2,4\n')
const {dataset_id} = await upload.json()
await call(base + '/datasets/' + dataset_id, 200)
const graph = await call(base + '/graphs', 201, 'POST', {dataset_id, x:'x', y:'y', kind:'Line'})
const path = (await graph.json()).download_url.slice('/api/'.length)
const png = await call(path, 200)
assert.equal(png.headers.get('content-type'), 'image/png')
assert.equal(Buffer.from(await png.arrayBuffer()).subarray(0,8).toString('hex'), '89504e470d0a1a0a')
const logout = await call('session', 200, 'DELETE')
assert.match(logout.headers.get('set-cookie'), /Max-Age=0/)
await call('session', 401)
cookie = ''
await login('Beta')
for (const p of [base, base + '/datasets/' + dataset_id, path, saved, restore]) await call(p, 404)
await call(restore + '/restore-working', 404, 'POST')
globalThis.fetch = async () => { throw new Error('offline') }
await call('session', 502)
globalThis.fetch = async () => new Response('tunnel error', {status: 530})
await call('projects', 502)
globalThis.fetch = async () => Response.redirect('https://access.invalid')
await call('session', 502)
globalThis.fetch = async () => new Response('{}', {headers:{'Set-Cookie':'CF_Authorization=fixture'}})
assert.equal((await call('session', 200)).headers.get('set-cookie'), null)
globalThis.fetch = transport
await call('session', 200)
if (process.argv[3]) {
  const { browserCheck } = await import('./gateway-browser.mjs')
  await browserCheck(worker, env, origin, process.argv[3])
}
await login('Alpha')
writeFileSync(join(process.env.BLANKPAGE_DATA_ROOT, 'restart.cookie'), cookie, {flag: 'wx'})
console.log('Gateway, sessions, dataset, PNG, isolation and outage checks passed')
