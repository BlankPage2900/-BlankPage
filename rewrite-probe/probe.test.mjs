import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash, createHmac, timingSafeEqual} from 'node:crypto'
import worker from './worker.mjs'
import {start} from './local.mjs'

const origin='https://synthetic.invalid'
const call=(path,init={},env={TEST_ORIGIN:origin})=>worker.fetch(new Request(origin+path,init),env)
const sha=value=>createHash('sha256').update(value).digest('hex')
test('missing configuration, missing or incorrect Origin, and unsupported methods fail closed',async()=>{
  assert.equal((await call('/api',{},{})).status,503)
  for (const method of ['POST','DELETE']) for(const headers of [{},{origin:'https://wrong.invalid'}]) {
    const r=await call('/api/session?actor=A',{method,headers})
    assert.equal(r.status,403)
    assert.equal(r.headers.get('set-cookie'),null)
    assert.equal(r.headers.get('access-control-allow-origin'),null)
  }
  assert.equal((await call('/api',{method:'PATCH'})).status,405)
})
test('API and SPA remain separate',async t=>{
  const {server,origin:site}=await start()
  t.after(()=>server.close())
  for(const path of ['/api','/api/nested/example']) assert.equal((await (await fetch(site+path)).json()).path,path)
  for(const [path,status] of [['/api/',404],['/api/missing',404],['/api/status/502',502],['/api/session',401]]) {
    const r=await fetch(site+path)
    assert.equal(r.status,status)
    assert.match(r.headers.get('content-type'),/application\/json/)
    assert.equal(r.headers.get('cache-control'),'private, no-store')
  }
  for(const path of ['/deep/link','/apix']) assert.match(await (await fetch(site+path)).text(),/name="probe-page"/)
})
const echo=async q=>(await call('/api/echo'+q)).json()
const semantic=async q=>(await echo(q)).semanticQueryHash
test('reordered keys and form spaces match while retaining both raw digests',async()=>{
  const original='?filename=test%20data%2B%26%E6%B5%8B.csv&tag=a&tag=b&empty=&id=123'
  const normalized='?empty=&filename=test+data%2B%26%E6%B5%8B.csv&id=123&tag=a&tag=b'
  for(const q of [original,normalized]) {
    const result=await echo(q)
    assert.equal(result.queryHash,sha(q))
    assert.equal(result.semanticQueryHash,sha(normalized.slice(1)))
  }
})
test('Unicode, escaped delimiters, literal plus, percent and single decoding',async()=>{
  const value='测+&=%'
  assert.equal(await semantic('?x='+encodeURIComponent(value)),sha('x=%E6%B5%8B%2B%26%3D%25'))
  assert.equal(await semantic('?x=%20'),await semantic('?x=+'))
  assert.notEqual(await semantic('?x=%2B'),await semantic('?x=+'))
  assert.notEqual(await semantic('?x=a%26y%3Db'),await semantic('?x=a&y=b'))
  assert.equal(await semantic('?x=%2520'),sha('x=%2520'))
  assert.notEqual(await semantic('?x=%2520'),await semantic('?x=%20'))
})
test('empty values remain distinct from missing parameters',async()=>{
  assert.equal(await semantic('?a'),await semantic('?a='))
  assert.notEqual(await semantic('?a='),await semantic(''))
  assert.notEqual(await semantic('?a=&b=1'),await semantic('?b=1'))
})
test('duplicate order and multiplicity survive stable key sorting',async()=>{
  const expected=await semantic('?tag=b&id=1&tag=a')
  assert.equal(expected,sha('id=1&tag=b&tag=a'))
  for(const q of ['?id=1&tag=a&tag=b','?id=1&tag=b','?id=1&tag=a','?id=1&tag=b&tag=a&tag=a'])
    assert.notEqual(await semantic(q),expected)
})
test('synthetic raw HMAC rejects reordered keys and changed space encoding',async()=>{
  const sign=q=>createHmac('sha256','public-test-fixture').update(q).digest()
  const original='?z=a%20b&a=1'
  const signature=sign(original)
  const verify=q=>timingSafeEqual(signature,sign(q))
  assert.ok(verify(original))
  for(const q of ['?a=1&z=a%20b','?z=a+b&a=1','?a=1&z=a+b']) {
    assert.equal(await semantic(q),await semantic(original))
    assert.equal(verify(q),false)
  }
})
test('upload query, UTF-8, empty and binary bodies, and size bound',async()=>{
  const q='?filename=a%20b%2B%26.csv&tag=a&tag=b&empty='
  for(const body of [Buffer.from('测试'),Buffer.alloc(0),Buffer.from(Array.from({length:262144},(_,i)=>i%256))]) {
    const r=await call('/api/upload'+q,{method:'POST',body,headers:{origin}})
    const b=await r.json()
    assert.equal(b.semanticQueryHash,sha('empty=&filename=a+b%2B%26.csv&tag=a&tag=b'))
    assert.equal(b.sha256,sha(body))
    assert.equal(b.size,body.length)
    assert.equal(b.method,'POST')
    assert.equal(b.originMatched,true)
  }
  assert.equal((await call('/api/upload',{method:'POST',headers:{origin},body:Buffer.alloc(262145)})).status,413)
})
test('cookie attributes, duplicates, identity isolation, logout and cache freshness',async()=>{
  const ids=new Set()
  for(const actor of ['A','B']) {
    const login=await call('/api/session?actor='+actor,{method:'POST',headers:{origin}})
    const cookie='rewrite_probe='+actor
    assert.equal(login.headers.get('set-cookie'),cookie+'; Path=/api; Secure; HttpOnly; SameSite=Lax; Max-Age=300')
    for(const value of [cookie,cookie,cookie+'; '+cookie,'unrelated=probe']) {
      const r=await call('/api/cache',{headers:{cookie:value}})
      assert.equal(r.headers.get('cache-control'),'private, no-store')
      const data=await r.json()
      assert.equal(data.actor,value===cookie?actor:'guest')
      assert.ok(data.id && !ids.has(data.id))
      ids.add(data.id)
    }
    const logout=await call('/api/session',{method:'DELETE',headers:{origin,cookie}})
    assert.equal((await logout.json()).actor,actor)
    assert.match(logout.headers.get('set-cookie'),/Max-Age=0$/)
  }
})
test('binary attachment GET and HEAD',async()=>{
  const r=await call('/api/download')
  const data=Buffer.from(await r.arrayBuffer())
  assert.equal(data.length,68)
  assert.equal(sha(data),'431ced6916a2a21a156e38701afe55bbd7f88969fbbfc56d7fe099d47f265460')
  const head=await call('/api/download',{method:'HEAD'})
  assert.equal(head.body,null)
  assert.equal(head.headers.get('content-type'),'image/png')
})
