const button = document.querySelector('#run')
const summary = document.querySelector('#summary')
const list = document.querySelector('#results')
const bytes = text => new TextEncoder().encode(text)
async function hash(data) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),
    x=>x.toString(16).padStart(2,'0')).join('')
}
function expect(ok) { if (!ok) throw Error('mismatch') }

async function request(path, status=200, init={}) {
  const response = await fetch(path,{...init,signal:AbortSignal.timeout(15000),redirect:'error',credentials:'same-origin'})
  expect(!response.redirected && response.url === location.origin+path && response.status === status)
  if (path.startsWith('/api')) {
    const directives = response.headers.get('cache-control')?.toLowerCase().split(/\s*,\s*/)
    expect(directives?.includes('private') && directives.includes('no-store') && !directives.includes('public'))
  }
  return response
}
async function json(...args) {
  const r = await request(...args)
  expect(r.headers.get('content-type')?.startsWith('application/json'))
  return r.json()
}
button.onclick = async () => {
  button.disabled = true
  list.replaceChildren()
  summary.value = 'Running…'
  const initial = location.href
  let failed = 0
  async function check(label,fn) {
    const item = document.createElement('li')
    list.append(item)
    item.textContent = label
    try { await fn(); item.dataset.pass = 'true'; item.textContent = 'PASS · '+label }
    catch { failed++; item.dataset.pass = 'false'; item.textContent = 'FAIL · '+label }
  }
  for (const path of ['/api','/api/nested/example'])
    await check('GET '+path, async()=>expect((await json(path)).path===path))
  const query = '?filename=test%20data%2B%26%E6%B5%8B.csv&tag=a&tag=b&empty=&id=123'
  async function checkQuery(result) {
    const params = new URLSearchParams(query)
    params.sort()
    const sent = await hash(bytes(query))
    const received = result.queryHash
    console.info('Probe raw query SHA-256', {path:result.path,sent,received})
    expect(/^[a-f0-9]{64}$/.test(received))
    expect(result.semanticQueryHash===await hash(bytes(params.toString())))
  }
  await check('GET query and encoded filename',async()=>checkQuery(await json('/api/echo'+query)))
  let upload
  for (const binary of [false,true]) {
    const body = binary ? Uint8Array.from({length:262144},(_,i)=>i%256) : bytes(JSON.stringify({text:'Example 测试'}))
    await check(binary?'256 KiB upload and SHA-256':'UTF-8 JSON POST and Origin',async()=>{
      const result = await json(binary?'/api/upload'+query:'/api/echo',200,{method:'POST',body,
        headers:{'Content-Type':binary?'application/octet-stream':'application/json'}})
      if(binary) upload = result
      expect(result.originMatched && result.method==='POST' && result.type===(binary?'binary':'json'))
      expect(result.size===body.length && result.sha256===await hash(body))
    })
  }
  await check('Upload query and encoded filename',()=>checkQuery(upload))
  await check('PNG attachment and SHA-256',async()=>{
    const r=await request('/api/download')
    expect(r.headers.get('content-type')==='image/png' && r.headers.get('content-disposition')==='attachment; filename="probe.png"')
    const data = await r.arrayBuffer()
    expect(data.byteLength===68 && await hash(data)==='431ced6916a2a21a156e38701afe55bbd7f88969fbbfc56d7fe099d47f265460')
  })
  const seen = new Set()
  async function cache(actor) {
    for(let i=0;i<2;i++) {
      const r=await json('/api/cache')
      expect(r.actor===actor && r.id && !seen.has(r.id))
      seen.add(r.id)
    }
  }
  await check('Guest 401',async()=>expect((await json('/api/session',401)).actor==='guest'))
  for (const actor of ['A','B']) {
    await check('Set-Cookie and session '+actor, async()=>{
      expect((await json('/api/session?actor='+actor,200,{method:'POST'})).originMatched)
      expect((await json('/api/session')).actor===actor)
    })
    await check('Fresh private responses for '+actor,()=>cache(actor))
    await check('DELETE, Origin and logout '+actor,async()=>{
      const r=await json('/api/session',200,{method:'DELETE'})
      expect(r.method==='DELETE' && r.actor===actor && r.originMatched)
      expect((await json('/api/session',401)).actor==='guest')
    })
  }
  await check('No cached identity after logout',()=>cache('guest'))
  await check('API 404 JSON',async()=>expect((await json('/api/missing',404)).error==='unknown'))
  await check('API 502 JSON',async()=>expect((await json('/api/status/502',502)).error==='synthetic'))
  await check('SPA fallback',async()=>expect((await (await request('/deep/link')).text()).includes('name="probe-page"')))
  await check('Browser location unchanged',()=>expect(location.href===initial))
  summary.value = failed ? failed+' failed' : 'PASS · '+list.children.length+' checks'
  button.disabled = false
}
