// Optional local Chrome check. Fulfill static files and API traffic in process.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import path from 'node:path'

export async function browserCheck(worker, env, origin, dist) {
  const {chromium} = createRequire(import.meta.url)('playwright-core')
  const browser = await chromium.launch({channel: 'chrome'})
  try {
    const context = await browser.newContext({locale: 'en-US', serviceWorkers: 'block'})
    const page = await context.newPage()
    page.setDefaultTimeout(12000)
    await context.route('**/*', async route => {
      const req = route.request()
      const url = new URL(req.url())
      if (url.origin !== origin) return route.abort()
      if (url.pathname.startsWith('/api/')) {
        const response = await worker.fetch(new Request(url, {
          method: req.method(), headers: await req.allHeaders(), body: req.postDataBuffer(),
        }), env)
        return route.fulfill({status: response.status, headers: Object.fromEntries(response.headers),
          body: Buffer.from(await response.arrayBuffer())})
      }
      if (/^\/assets\/[\w.-]+$/.test(url.pathname)) {
        return route.fulfill({path: path.join(dist, url.pathname)})
      }
      if (req.isNavigationRequest()) return route.fulfill({path: path.join(dist, 'index.html')})
      return route.abort()
    })
    await page.goto(origin + '/workspace')
    const session = () => page.evaluate(async () => (await fetch('/api/session')).status)
    assert.equal(await session(), 401)
    await page.goto(origin + '/')
    const login = page.getByRole('button', {name:'Login', exact:true})
    await login.click()
    await page.getByLabel('Username', {exact:true}).fill('Alpha')
    await page.getByLabel('Password', {exact:true}).fill(process.env.TEST_PASSWORD)
    const signedIn = page.waitForResponse(r => r.url() === origin + '/api/session' && r.request().method() === 'POST')
    await login.click()
    assert.equal((await signedIn).status(), 200)
    assert.equal(await session(), 200)
    const [cookie] = await context.cookies()
    assert.ok(cookie.secure && cookie.httpOnly && cookie.sameSite === 'Lax' && cookie.path === '/api')
    assert.equal((await context.cookies(origin + '/')).length, 0)
    await page.reload()
    assert.equal(await session(), 200)
    assert.equal(await page.evaluate(async () => (await fetch('/api/session', {method:'DELETE'})).status), 200)
    assert.equal(await session(), 401)
    assert.equal((await context.cookies(origin + '/api/session')).length, 0)
    console.log('PASS Chrome SPA fallback, login, secure cookie scope, refresh and logout')
  } finally {
    await browser.close()
  }
}
