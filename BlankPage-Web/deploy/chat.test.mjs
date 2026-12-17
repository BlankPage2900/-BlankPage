import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chat } from './src/chat.mjs'

test('pilot gates, role isolation, quota and redaction', async t => {
  const roles = JSON.parse(readFileSync(new URL('./.wrangler/chat-roles.json', import.meta.url)))
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec(readFileSync(new URL('./chat.sql', import.meta.url), 'utf8'))
  db.exec("INSERT INTO chat_budget VALUES ('u',date('now'),0,2)")
  const env = { API_ORIGIN:'https://session.invalid', GEMINI_API_KEY_MAIN:'fixture',
    CHAT_DB:{ prepare: sql => ({bind: id => ({first: () => db.prepare(sql).get(id)})}) } }
  const calls = []
  let status = 200
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({url,init})
    if (url.startsWith(env.API_ORIGIN)) return Response.json({user_id:'u',chat:true},{status})
    return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:'ok'}]}}]})
  })
  const origin = 'https://pilot.invalid'
  const send = (data={}, headers={}, config=env) => chat(new Request(origin+'/api/chat',{
    method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Cookie:'other=private; blankpage_session=abc',...headers},
    body:JSON.stringify({agent:'Frank',owner:'u',text:'hello',confirm:true,...data})
  }), config, roles)
  assert.equal((await send({}, {Cookie:''})).status,401)
  assert.equal((await send({}, {Origin:'https://other.invalid'})).status,403)
  assert.equal((await send({confirm:false})).status,422)
  assert.equal((await send({agent:'Komori'})).status,422)
  assert.equal((await send({file:'x'})).status,422)
  assert.equal((await send({text:'a'.repeat(8193)})).status,422)
  assert.equal((await send({}, {}, {})).status,503)
  assert.equal(calls.length,0)
  for(status of [401,403]) assert.equal((await send()).status,status)
  status=200
  assert.equal((await send({owner:'other'})).status,403)
  assert.equal(calls.length,3)
  for(const agent of ['Frank','Miru']){
    const res=await send({agent})
    assert.deepEqual(await res.json(),{agent,reply:'ok'})
    assert.equal(res.headers.get('cache-control'),'no-store')
    assert.equal(calls.at(-2).init.headers.Cookie,'blankpage_session=abc')
    const {init}=calls.at(-1)
    assert.equal(init.headers.Cookie,undefined)
    const body=JSON.parse(init.body)
    assert.deepEqual(body.contents,[{role:'user',parts:[{text:'hello'}]}])
    assert.ok(body.system_instruction.parts[0].text.startsWith('# '+agent))
  }
  assert.equal((await send()).status,429)
  assert.equal(calls.length,8)
  db.exec("UPDATE chat_budget SET day=date('now','-1 day')")
  assert.deepEqual((await Promise.all([send(),send(),send()])).map(r=>r.status).sort(),[200,200,429])
  db.exec("UPDATE chat_budget SET used=0")
  const pilot = user => chat(new Request(origin+'/api/chat', {
    method:'POST', headers:{Origin:origin, 'Content-Type':'application/json'},
    body:JSON.stringify({agent:'Frank', owner:'u', text:'hello', confirm:true})
  }), env, roles, async () => user)
  const before = calls.length
  assert.equal((await pilot({user_id:'other', chat_enabled:1})).status,403)
  assert.equal((await pilot({user_id:'u', chat_enabled:0})).status,403)
  assert.equal((await pilot({user_id:'u', chat_enabled:1})).status,200)
  assert.equal(calls.length, before + 1)
  assert.equal(db.prepare("SELECT used FROM chat_budget WHERE user_id='u'").get().used,1)
})
