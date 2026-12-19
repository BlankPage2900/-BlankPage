// Launched by test_gateway.py. Both tunnel transports use the isolated Uvicorn port.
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
const vpc = {
  GATEWAY_SECRET: env.GATEWAY_SECRET,
  BLANKPAGE_BACKEND: {
    fetch(input, init) {
      const url = new URL(input)
      assert.equal(url.origin, 'http://127.0.0.1:8000')
      assert.equal(init.redirect, 'manual')
      assert.equal(init.cache, 'no-store')
      assert.ok(init.headers.get('x-blankpage-gateway') === env.GATEWAY_SECRET)
      for (const key of ['cf-access-client-id', 'cf-access-client-secret', 'authorization']) {
        assert.ok(!init.headers.has(key))
      }
      return send(local + url.pathname + url.search, {...init, duplex: 'half'})
    },
  },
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
await call('session', 503, 'GET', undefined, origin, {GATEWAY_SECRET: env.GATEWAY_SECRET})
await call('session', 503, 'GET', undefined, origin, {BLANKPAGE_BACKEND: vpc.BLANKPAGE_BACKEND})
await call('session', 401, 'GET', undefined, origin, vpc)
await call('session', 403, 'POST', {}, 'https://wrong.invalid', vpc)
await call('accounts', 403, 'POST', {}, origin, vpc)
await call('session/chat', 404, 'GET', undefined, origin, vpc)
await call('projects', 405, 'DELETE', undefined, origin, vpc)
let publicRequests = 0
globalThis.fetch = () => { publicRequests++; throw Error('Unexpected public fetch') }
try {
  for (const fetch of [
    async () => { throw Error('offline') },
    async () => Response.redirect('https://invalid.test'),
    async () => new Response('unexpected', {headers:{'content-type':'text/html'}}),
  ]) {
    await call('session', 502, 'GET', undefined, origin, {...env, BLANKPAGE_BACKEND: {fetch}})
  }
  assert.equal(publicRequests, 0)
} finally {
  globalThis.fetch = transport
}
console.log('PASS private service binding, gateway authentication, origin checks and no public retry')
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
const owner = (await (await call('session', 200)).json()).user_id
const chat = {owner, agent:'Frank', text:'hello', confirm:true}
await call('chat', 403, 'POST', chat)
await call('chat/permission', 200, 'POST', {owner, allowed:true, confirm:true})
for (const agent of ['Frank','Miru'])
  assert.equal((await (await call('chat', 200, 'POST', {...chat, agent})).json()).reply,'fixture reply')
await call('chat/permission', 200, 'POST', {owner, allowed:false, confirm:true})
await call('chat', 403, 'POST', chat)
const publications = await (await call('magazine', 200)).json()
assert.deepEqual(publications.magazines.map(m=>m.title),['published magazine'])
assert.deepEqual(publications.fun_facts.map(m=>m.title),['approved fact'])
assert.ok(!JSON.stringify(publications).includes('fixture-owner'))
const chapters = (await (await call('learning/curriculum', 200)).json()).chapters
await call('learning/chapter',403,'POST',{chapter:chapters[1].id})
for (let index=0;index<chapters[0].topics.length;index++) {
  const topic = {chapter:'prologue',index}
  await call('learning/understood',200,'POST',topic)
  await call('learning/understood',409,'POST',topic)
}
await call('learning/chapter',200,'POST',{chapter:chapters[1].id})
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
await call(base + '/datasets?filename=bad.exe', 422, 'POST', 'hello')
await call(base + '/datasets?filename=bad.csv', 422, 'POST', 'x,y\n')
await call(base + '/datasets?filename=bad.csv', 403, 'POST', 'x,y\n1,2', 'https://wrong.invalid')
const upload = await call(base + '/datasets?filename=sample.csv', 201, 'POST', 'x,y\n1,2\n2,4\n')
const {dataset_id} = await upload.json()
const view = {screen:'dataset',dataset:dataset_id}
await call(base+'/view',200,'POST',view)
await call(base+'/view',422,'POST',{...view,screen:'administration'})
assert.deepEqual((await (await call(base+'/open',200,'POST')).json()).workspace_view,view)
assert.match(await (await call(base+'/datasets/'+dataset_id+'/markdown',200)).text(),/\| x \| y \|/)
const plans = base + '/plans'
const messy = (await (await call(base+'/datasets?filename=messy.csv',201,'POST','x,y\n1,3\n1,3\n2,\n3,9\n')).json()).dataset_id
for (const [action,length] of [['missing',3],['duplicates',3],['median',4]]) {
  const task = (await (await call(plans,201,'POST',{dataset:messy,action})).json()).id
  const copy = (await (await call(plans,200,'POST',{task,decision:'approve'})).json()).dataset
  const result = await (await call(base+'/datasets/'+copy,200)).json()
  assert.equal(result.preview.length,length)
  if (action==='median') assert.equal(result.preview[2].y,3)
}
assert.equal((await (await call(base+'/datasets/'+messy,200)).json()).preview[2].y,null)
const training = 'x,expt_gap\n' + Array.from({length:30},(_,i)=>[i,i*2].join(',')).join('\n')
const dataset = (await (await call(base+'/datasets?filename=fit.csv',201,'POST',training)).json()).dataset_id
async function run(action, model, decision='approve') {
  const task = (await (await call(plans,201,'POST',{dataset,action,model,target:'expt_gap',features:['x']})).json()).id
  const result = await (await call(plans,200,'POST',{task,decision})).json()
  await call(plans,409,'POST',{task,decision})
  return result
}
assert.ok((await run('duplicates', undefined, 'reject')).rejected)
const pending = (await (await call(plans,201,'POST',{dataset,action:'duplicates'})).json()).id
for (const decision of ['pause','approve','resume','cancel','approve','withdraw','cancel','confirm-cancel']) {
  await call(plans, decision==='approve'?409:200, 'POST', {task:pending,decision})
}
for (const action of ['duplicates','median','missing']) assert.ok((await run(action)).dataset)
const fit = await run('train')
assert.ok(fit.mae < 1e-8)
assert.ok(Math.abs((await run('predict',fit.model)).predictions[2]-4)<1e-8)
if ((await (await call(plans,200)).json()).compare) assert.ok((await run('compare')).best_model)
else {
  await call(plans,409,'POST',{dataset,action:'compare',features:['x']})
  console.log('Comparison unavailable on host, verified explicit refusal')
}
assert.equal((await (await call(plans,200)).json()).models.length,1)
await call(base + '/datasets/' + dataset_id, 200)
const graph = await call(base + '/graphs', 201, 'POST', {dataset_id, x:'x', y:'y', kind:'Line'})
const path = (await graph.json()).download_url.slice('/api/'.length)
const png = await call(path, 200)
assert.equal((await (await call(base+'/graphs',200)).json())[0].id, path.split('/').at(-1))
assert.equal(png.headers.get('content-type'), 'image/png')
assert.equal(Buffer.from(await png.arrayBuffer()).subarray(0,8).toString('hex'), '89504e470d0a1a0a')
const logout = await call('session', 200, 'DELETE')
assert.match(logout.headers.get('set-cookie'), /Max-Age=0/)
await call('session', 401)
cookie = ''
await login('Beta')
await call(base+'/view',404,'POST',view)
await call(base+'/graphs',404)
await call(plans, 404)
await call(base+'/datasets/'+dataset_id+'/markdown',404)
await call('chat',403,'POST',chat)
assert.deepEqual((await (await call('learning/progress',200)).json()).positions,{})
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
  await browserCheck(worker, vpc, origin, process.argv[3])
}
await login('Alpha')
writeFileSync(join(process.env.BLANKPAGE_DATA_ROOT, 'restart.cookie'), cookie, {flag: 'wx'})
console.log('Gateway, sessions, dataset, PNG, isolation and outage checks passed')
