// Optional Wrangler toolchain check. Outbound networking is replaced by a fixture.
const {Miniflare, Response, convertV4MiniflareOptions} = require('miniflare')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const config = JSON.parse(fs.readFileSync(path.join(__dirname, 'wrangler.jsonc'), 'utf8')
  .replace(/^\s*\/\/.*$/gm, ''))
const approvedService = process.argv[3]
assert.equal(config.workers_dev, Boolean(approvedService))
assert.deepEqual(config.vpc_services ?? [], approvedService
  ? [{binding: 'BLANKPAGE_BACKEND', service_id: approvedService}] : [])
assert.ok(!config.vpc_networks)
assert.equal(config.preview_urls, false)
assert.ok(!config.assets && !config.vars?.PUBLIC_DEMO)
const upstream = 'https://tunnel.invalid'
const bindings = {API_ORIGIN: upstream, GATEWAY_SECRET: '1'.repeat(64),
  ACCESS_CLIENT_ID: 'fixture', ACCESS_CLIENT_SECRET: 'fixture'}
let count = 0
const mf = new Miniflare(convertV4MiniflareOptions({
  host: '127.0.0.1', port: 0, cf: false,
  name: config.name, modules: true, compatibilityDate: config.compatibility_date,
  script: fs.readFileSync(process.argv[2], 'utf8'), bindings,
  async outboundService(req) {
    count++
    assert.equal(req.url, upstream + '/api/session')
    assert.equal(req.headers.get('x-blankpage-gateway'), bindings.GATEWAY_SECRET)
    assert.equal(req.headers.get('cf-access-client-secret'), 'fixture')
    assert.equal(req.headers.get('authorization'), null)
    assert.equal(req.headers.get('cookie'), 'blankpage_session=fixture')
    assert.equal(await req.text(), '{}')
    return new Response('{}', {headers: [
      ['Content-Type', 'application/json'], ['CDN-Cache-Control', 'public'],
      ['X-BlankPage-Gateway','fixture'], ['Set-Cookie','CF_Authorization=private'],
      ['Set-Cookie','blankpage_session=updated; Secure; HttpOnly; SameSite=Lax; Path=/api']
    ]})
  }
}))
async function run() {
  try {
    const origin = 'https://frontend.invalid'
    assert.equal((await mf.dispatchFetch(origin + '/')).status, 404)
    const result = await mf.dispatchFetch(origin + '/api/session', {method:'POST', body:'{}',
      headers: {origin, authorization:'unused', cookie:'unrelated=private; blankpage_session=fixture',
        'x-blankpage-gateway':'spoofed', 'cf-access-client-secret':'spoofed', 'content-type':'application/json'}})
    assert.equal(result.status, 200)
    assert.equal(count, 1)
    assert.equal(result.headers.get('cache-control'), 'private, no-store')
    assert.equal(result.headers.get('cdn-cache-control'), null)
    assert.equal(result.headers.get('x-blankpage-gateway'), null)
    assert.match(result.headers.get('set-cookie'), /^blankpage_session=updated;/)
    assert.ok(!result.headers.get('set-cookie').includes('CF_Authorization'))
    console.log('PASS bundled Worker on local workerd with simulated upstream')
  } finally {
    await mf.dispose()
  }
}
run().catch(error => {console.error(error); process.exitCode = 1})
