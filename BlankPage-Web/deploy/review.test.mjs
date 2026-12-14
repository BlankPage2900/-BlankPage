// Run with Node 22.22+ against the isolated Worker, without cloud credentials.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import worker from './src/review.ts'

const call = (path, method = 'GET') => worker.fetch(
  new Request(new URL(path, 'https://review.invalid'), { method }),
  { ASSETS: { fetch: () => new Response('fixture') } }
)

test('review status distinguishes preview from model availability', async () => {
  const response = await call('/api/review/status')
  assert.deepEqual(await response.json(), { stage: 'preview', inference: false, registration: false })
  assert.equal(response.headers.get('cache-control'), 'no-store')
})

test('review redirects to preview and serves only static content', async () => {
  assert.equal((await call('/')).headers.get('location'), '/?preview=1')
  assert.equal(await (await call('/?preview=1')).text(), 'fixture')
  assert.equal((await call('/', 'POST')).status, 405)
})

test('review does not forward business requests or run inference', async () => {
  for (const path of ['/api/session', '/api/accounts', '/api/tasks', '/api/projects/p/datasets', '/api/chat']) {
    for (const method of ['GET', 'POST', 'DELETE']) {
      assert.equal((await call(path, method)).status, 403)
    }
  }
})
