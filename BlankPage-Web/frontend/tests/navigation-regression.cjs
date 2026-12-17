// Requires playwright-core and local Chrome. Pass the path to the built frontend.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const path = require('node:path')

async function checkTargetDevices(page, origin) {
  const sizes = [[1440,900], [1366,768], [1280,720], [1194,834], [1180,820],
    [1024,768], [1024,545], [1024,540], [1280,500]]
  for (const reducedMotion of ['reduce', 'no-preference']) {
    await page.emulateMedia({reducedMotion})
    await page.goto(origin + '/?preview=1&matrix=' + reducedMotion + '#conversation')
    const bar = page.locator('.preview-bar')
    await bar.waitFor()
    await page.evaluate(() => document.fonts.ready)
    for (const [width,height] of sizes) {
      await page.setViewportSize({width,height})
      const result = await bar.evaluate(el => {
        const bounds = el.getBoundingClientRect()
        const controls = [...el.querySelectorAll('select,button,a')].map(node => node.getBoundingClientRect())
        const visible = [...el.querySelectorAll('p,label span,select,button,a')].every(node => {
          const r = node.getBoundingClientRect()
          return r.width > 1 && r.height > 1 && r.bottom <= bounds.bottom && r.top >= bounds.top &&
            node.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2))
        })
        return {visible, fits: el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth,
          row: Math.max(...controls.map(r => r.top)) < Math.min(...controls.map(r => r.bottom)),
          targets: controls.length === 5 && controls.every(r => r.height >= 44 && r.width >= 44)}
      })
      assert.deepEqual(result, {visible:true, fits:true, row:true, targets:true}, JSON.stringify({width,height,reducedMotion,result}))
      const play = bar.getByRole('button', {name:'Play'})
      assert.equal(await play.isDisabled(), reducedMotion === 'reduce')
      if (reducedMotion === 'reduce') assert.match(await bar.locator('#preview-instructions').innerText(), /Reduced motion.*Previous or Next/)
    }
    console.log('PASS target toolbar', reducedMotion, sizes.length)
  }
}

async function checkPreview(page, origin) {
  const click = name => page.getByRole('button', { name, exact: true }).click()
  const jump = page.locator('.preview-bar select')
  await page.setViewportSize({width: 1440, height: 900})
  await page.goto(origin + '/?preview=1#conversation')
  await jump.waitFor()
  const address = page.url()
  const historyLength = await page.evaluate(() => history.length)
  await page.keyboard.press('Tab')
  await page.locator('.skip-link:focus').waitFor()
  assert.ok((await page.locator('.skip-link').boundingBox()).y >= 0)
  await page.keyboard.press('Enter')
  await page.locator('main:focus').waitFor()
  assert.equal(page.url(), address)
  assert.equal(await page.evaluate(() => history.length), historyLength)
  await page.keyboard.press('Tab')
  assert.ok(await page.evaluate(() => !!document.activeElement.closest('main')))

  await click('Play')
  await page.getByText('Pause', {exact: true}).waitFor()
  await jump.focus()
  await page.getByText('Play', {exact: true}).waitFor()
  await page.waitForTimeout(5200)
  assert.equal(await jump.inputValue(), 'conversation')
  await click('Play')
  await jump.hover()
  await page.getByText('Play', {exact: true}).waitFor()
  await click('Play')
  await page.locator('main').hover()
  await page.getByText('Play', {exact: true}).waitFor()
  await click('Play')
  await page.waitForURL(/#course-prologue$/, {timeout: 8000})
  await page.emulateMedia({reducedMotion: 'reduce'})
  await page.locator('.preview-bar button:disabled').waitFor()
  assert.equal(await page.locator('.preview-bar button:disabled').innerText(), 'Play')
  await click('Previous')
  assert.equal(await jump.inputValue(), 'conversation')
  await click('Next')
  assert.equal(await jump.inputValue(), 'course-prologue')
  await page.emulateMedia({reducedMotion: 'no-preference'})
  await page.locator('.preview-bar button:disabled').waitFor({state: 'detached'})
  assert.equal(await page.getByText('Play', {exact: true}).count(), 1)
  console.log('PASS skip, history, playback, selector, hover and reduced motion')
}

async function checkFonts(page, origin) {
  const session = await page.context().newCDPSession(page)
  await session.send('DOM.enable')
  await session.send('CSS.enable')
  for (const [width, height] of [[1440, 900], [768, 800], [390, 844], [640, 320], [320, 568]]) {
    await page.setViewportSize({width, height})
    await page.goto(origin + '/?width=' + width + '#conversation')
    await page.locator('.brand-home').waitFor()
    await page.evaluate(() => document.fonts.ready)
    const {root} = await session.send('DOM.getDocument')
    const {nodeId} = await session.send('DOM.querySelector', {nodeId: root.nodeId, selector: '.brand-home'})
    const {fonts} = await session.send('CSS.getPlatformFontsForNode', {nodeId})
    console.log(width, fonts.map(f => [f.familyName, f.isCustomFont, f.glyphCount]))
    assert.ok(fonts.some(f => f.isCustomFont && f.familyName.includes('Inter') && f.glyphCount > 0))
    assert.ok(fonts.some(f => !f.isCustomFont && f.glyphCount >= 2))
    assert.ok(await page.locator('.brand-home').evaluate(el => el.scrollWidth <= el.clientWidth + 1))
  }
  await session.detach()
}

async function checkProjectDraft(page, origin) {
  const click = name => page.getByRole('button', { name, exact: true }).click()
  const project = page.getByLabel('Project name', { exact: true })
  const description = page.getByRole('textbox', { name: 'Description', exact: true })
  const title = 'GaAs draft 073'
  const notes = '材料分析\nSecond line 058'
  const verify = async (name, text) => {
    assert.equal(await project.inputValue(), name)
    assert.equal(await description.inputValue(), text)
    assert.equal(await project.getAttribute('maxlength'), '100')
    assert.equal(await page.getByRole('button', {name: 'Create Project', exact: true}).isDisabled(), !name.trim())
  }
  for (const [width, height] of [[1440, 900], [1024, 768]]) {
    await page.setViewportSize({width, height})
    await page.goto(origin + '/?test=workspace#workspace')
    await page.getByText('No projects yet. Start a new project to get started.').waitFor()
    await click('Start a new project')
    await verify('', '')
    await page.getByText('Unsaved drafts stay in this tab until you refresh or sign out.', {exact: true}).waitFor()
    await project.fill(title)
    await description.fill(notes)
    await click('Back to Workspace')
    await click('Workspace History')
    await page.waitForURL(/#workspace-history$/)
    await page.getByText('No recently opened projects.').waitFor()
    await click('Back to Projects')
    await page.waitForURL(/#workspace$/)
    await page.locator('#main-content:focus').waitFor()
    await page.goBack()
    await page.waitForURL(/#workspace-history$/)
    await page.goForward()
    await page.waitForURL(/#workspace$/)
    await click('Start a new project')
    await verify(title, notes)
    await page.goBack()
    await page.waitForURL(/#workspace$/)
    await page.goForward()
    await verify(title, notes)
    await click('Settings')
    await page.goBack()
    await verify(title, notes)
    await page.goForward()
    await page.waitForURL(/#settings$/)
    await page.goBack()
    await verify(title, notes)
    const persisted = await page.evaluate(() => JSON.stringify([location.href, history.state, localStorage, sessionStorage]))
    assert.ok(!persisted.includes(title) && !persisted.includes('Second line 058'))
    await project.clear()
    await click('Back to Workspace')
    await click('Start a new project')
    await verify('', notes)
    await project.fill(title)
    await page.reload()
    await verify('', '')
    console.log('PASS project draft, clearing, history and reload', width)
  }
}

async function checkEngineeringDrafts(page, origin) {
  const click = name => page.getByRole('button', {name, exact: true}).click()
  const task = page.getByRole('textbox', {name: 'Engineering task', exact: true})
  const revision = page.getByRole('textbox', {name: 'Requested changes', exact: true})
  const toggle = page.getByText('Plan revision', {exact: true})
  const taskText = 'draft-task-573\n材料分析'
  const revisionText = 'draft-revision-849\n更新参数'
  const checkMemoryOnly = async () => {
    const saved = await page.evaluate(() => JSON.stringify([location.href, history.state, localStorage, sessionStorage]))
    assert.doesNotMatch(saved, /draft-task-573|draft-revision-849/)
  }
  for (const [width, height] of [[1440, 900], [1024, 768]]) {
    await page.setViewportSize({width, height})
    await page.goto(origin + '/?test=engineering-' + width + '#planning')
    assert.equal(await task.inputValue(), '')
    await task.fill(taskText)
    await click('Plan review')
    await click('Back to task planning')
    assert.equal(await task.inputValue(), taskText)
    await click('Settings')
    await page.goBack()
    assert.equal(await task.inputValue(), taskText)
    await checkMemoryOnly()
    await click('Plan status')
    await toggle.click()
    assert.equal(await revision.inputValue(), '')
    await revision.fill(revisionText)
    await toggle.click()
    await toggle.click()
    assert.equal(await revision.inputValue(), revisionText)
    await click('Settings')
    await checkMemoryOnly()
    await page.goBack()
    await toggle.click()
    assert.equal(await revision.inputValue(), revisionText)
    await checkMemoryOnly()
    await revision.fill(revisionText + ' v2')
    await page.goBack()
    assert.equal(await task.inputValue(), taskText)
    await task.clear()
    await page.goForward()
    await toggle.click()
    assert.equal(await revision.inputValue(), revisionText + ' v2')
    await revision.clear()
    await click('Back')
    assert.equal(await task.inputValue(), '')
    await task.fill(taskText)
    await click('Plan status')
    await toggle.click()
    assert.equal(await revision.inputValue(), '')
    await revision.fill(revisionText)
    await page.reload()
    await toggle.click()
    assert.equal(await revision.inputValue(), '')
    await page.goBack()
    assert.equal(await task.inputValue(), '')
    console.log('PASS engineering drafts, independent edits, clearing and reload', width)
  }
}

async function checkGraphSettings(page, origin) {
  const source = page.getByLabel('Graph source')
  const type = page.getByLabel('Chart type')
  const tool = name => page.locator('.project-tools').getByRole('button', {name, exact: true}).click()
  const verify = async (expectedSource, expectedType) => {
    assert.equal(await source.inputValue(), expectedSource)
    assert.equal(await type.inputValue(), expectedType)
    assert.ok(await page.getByRole('button', {name: 'Generate and save graph'}).isDisabled())
  }
  for (const [width, height] of [[1440, 900], [1024, 768]]) {
    await page.setViewportSize({width, height})
    await page.goto(origin + '/?test=graphs-' + width + '#graphs')
    await verify('Dataset', 'Scatter')
    await source.selectOption('Latest prediction')
    await type.selectOption('Bar')
    await page.getByRole('button', {name: 'Settings', exact: true}).click()
    await page.waitForURL(/#settings$/)
    await page.goBack()
    await verify('Latest prediction', 'Bar')
    await page.goForward()
    await page.waitForURL(/#settings$/)
    await page.goBack()
    await source.selectOption('Model evaluation')
    await verify('Model evaluation', 'Bar')
    await type.selectOption('Line')
    const summary = page.getByText('Chart settings', {exact: true})
    await summary.click()
    await summary.click()
    await verify('Model evaluation', 'Line')
    await tool('Models')
    await tool('Graphs')
    await verify('Model evaluation', 'Line')
    const saved = await page.evaluate(() => JSON.stringify([location.href, history.state, localStorage, sessionStorage]))
    assert.doesNotMatch(saved, /Model evaluation|chartType/)
    await page.reload()
    await verify('Dataset', 'Scatter')
    console.log('PASS graph settings, navigation and reload', width)
  }
}

async function checkTaskEmptyStates(page, origin) {
  // Freeze the existing five-second poll so a reset request cannot hide among timer requests.
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'))
  const records = ['Zinc', 'Aluminium'].map((title, i) => ({
    task_id: 'task_' + i, title, status: 'Completed', approval_status: 'Approved',
    project_id: 'demo', module: 'Models', created_at: '2026-01-01', updated_at: '2026-01-01'
  }))
  const requests = []
  let data = []
  let code = 200
  await page.route('**/api/tasks', route => {
    requests.push(route.request().method())
    return route.fulfill({status: code, json: data})
  })
  const filter = page.locator('.task-filter select')
  const reset = page.getByRole('button', {name: 'Show all tasks', exact: true})
  const initial = page.getByRole('heading', {name: 'No tasks yet', exact: true})
  const empty = page.getByRole('heading', {name: 'No tasks match this filter.', exact: true})
  const rows = page.locator('main tbody tr')
  for (const [width, height] of [[1440, 900], [1024, 768]]) {
    await page.setViewportSize({width, height})
    data = []
    code = 200
    await page.goto(origin + '/?empty=' + width + '#task-panel')
    await initial.waitFor()
    await page.getByText('Open Task Planning to draft your first engineering task.', {exact: true}).waitFor()
    await filter.selectOption('active')
    assert.ok(await initial.isVisible())
    assert.equal(await reset.count(), 0)
    data = records
    const refresh = page.getByRole('button', {name: 'Refresh tasks'})
    await refresh.click()
    await empty.waitFor()
    await page.getByText('Try another status or show all tasks.', {exact: true}).waitFor()
    await filter.selectOption('completed')
    await rows.first().waitFor()
    assert.equal(await reset.count(), 0)
    const original = await rows.allInnerTexts()
    assert.deepEqual(await rows.locator('button').allTextContents(), ['Zinc', 'Aluminium'])
    const url = page.url()
    const count = requests.length
    for (const action of ['click', 'Enter', 'Space']) {
      await filter.selectOption('incomplete')
      await empty.waitFor()
      if (action === 'click') await reset.click()
      else await reset.press(action)
      await rows.first().waitFor()
      assert.equal(await filter.inputValue(), 'all')
      assert.ok(await filter.evaluate(n => n === document.activeElement))
      assert.deepEqual(await rows.allInnerTexts(), original)
      assert.equal(await reset.count(), 0)
      assert.equal(page.url(), url)
    }
    assert.equal(requests.length, count)
    await filter.selectOption('active')
    for (code of [503, 403, 401]) {
      await refresh.click()
      await page.locator('main [role=alert]').waitFor()
      assert.equal(await reset.count() + await initial.count() + await empty.count(), 0)
    }
    console.log('PASS task empty states, reset, order, focus and errors', width)
  }
  assert.ok(requests.every(method => method === 'GET'))
}

async function checkDatasetGuidance(page, origin) {
  const input = page.getByLabel('Choose a local file', {exact: true})
  const panel = page.locator('main details').filter({has: input})
  const summary = panel.locator('summary')
  const feedback = panel.locator('output')
  const click = name => page.getByRole('button', {name, exact: true}).click()
  const unexpected = []
  const audit = request => {
    const url = new URL(request.url())
    if (request.method() !== 'GET' || url.origin !== origin ||
        !(url.pathname === '/' || url.pathname.startsWith('/assets/') || ['/api/tasks', '/api/session'].includes(url.pathname))) {
      unexpected.push([request.method(), url.pathname])
    }
  }
  page.on('request', audit)
  async function verify(screen, filename) {
    await page.waitForURL(url => url.hash === '#' + screen)
    await input.waitFor()
    assert.equal(await input.evaluate(n => n.files[0]?.name), filename)
    assert.equal(await page.locator('.empty-dataset').count(), screen === 'dataset' ? 1 : 0)
    if (screen === 'dataset') {
      assert.equal(await page.locator('.empty-dataset strong').innerText(), 'No project dataset loaded')
      assert.match(await page.locator('.empty-dataset p').innerText(), /Open a project to import files/)
    }
    assert.equal(await panel.locator('button:disabled').count(), 2)
    assert.equal(await feedback.count(), filename ? 1 : 0)
    if (filename) {
      assert.equal(await feedback.locator('bdi').textContent(), filename)
      assert.match(await feedback.innerText(), /Local file selected/)
      assert.match(await feedback.innerText(), /This file has not been uploaded or imported\./)
      assert.ok(await feedback.evaluate(n => n.scrollWidth <= n.clientWidth + 1))
      assert.ok(await page.locator('main').evaluate(n => n.scrollWidth <= n.clientWidth + 1))
    }
  }
  const pick = name => input.setInputFiles({name, mimeType: 'text/csv', buffer: Buffer.from('sample')})
  for (const [width, height] of [[1440, 900], [1024, 768]]) {
    await page.setViewportSize({width, height})
    for (const screen of ['dataset', 'project-files']) {
      const other = screen === 'dataset' ? 'project-files' : 'dataset'
      await page.goto(origin + '/?dataset-test=' + width + screen + '#' + screen)
      await verify(screen)
      for (const name of ['sample.csv', 'x'.repeat(220) + '.csv', '半导体材料数据.csv']) {
        await pick(name)
        await verify(screen, name)
      }
      for (const open of [false, true]) {
        await summary.press('Enter')
        await summary.evaluate(n => Promise.all(n.getAnimations({subtree:true}).map(a => a.finished)))
        const marker = await summary.evaluate(n => {
          const style = getComputedStyle(n, '::before')
          return [n.parentElement.open, style.transform, style.transitionDuration, style.transitionTimingFunction]
        })
        assert.deepEqual(marker, [open, open ? 'matrix(0, 1, -1, 0, 0, 0)' : 'matrix(1, 0, 0, 1, 0, 0)', '0.15s', 'ease-out'])
        assert.equal(await feedback.isVisible(), open)
      }
      await verify(screen, '半导体材料数据.csv')
      await input.setInputFiles([])
      await verify(screen)
      await pick('navigation.csv')
      await click(screen === 'dataset' ? 'Project datasets' : 'Back to Dataset')
      await verify(other, 'navigation.csv')
      await click('Settings')
      await page.waitForURL(/#settings$/)
      await page.goBack()
      await verify(other)
      console.log('PASS dataset guidance, lifecycle and indicator', screen, width)
    }
  }
  page.off('request', audit)
  assert.deepEqual(unexpected, [])
}

async function checkAnalyzerGuidance(page, origin) {
  const api = /\/api\/(materials|bandgap)(\?|$)/
  const calls = []
  let held
  const intercept = route => {
    const request = route.request()
    const url = new URL(request.url())
    calls.push([request.method(), url.pathname + url.search])
    held = route
  }
  // Hold each response until its intermediate state has been inspected.
  await page.route(api, intercept)
  const panel = page.locator('.analysis-layout')
  const result = panel.locator('output')
  const alert = panel.getByRole('alert')
  const retry = panel.getByRole('button', {name: 'Retry loading materials'})
  const calculate = panel.getByRole('button', {name: 'Calculate', exact: true})
  const temperature = panel.getByRole('spinbutton')
  const inputs = () => panel.locator('select, input').evaluateAll(nodes => nodes.map(n => n.value))
  const respond = async (status, json) => {
    assert.ok(held, 'Expected an analyzer request')
    const route = held
    held = undefined
    await route.fulfill({status, json})
  }
  const verify = async (message, live, reason) => {
    await result.getByText(message, {exact: true}).waitFor()
    assert.equal(await result.getAttribute('aria-live'), live)
    assert.equal(await alert.count(), reason ? 1 : 0)
    if (reason) {
      assert.equal(await panel.locator('form [role=alert]').innerText(), reason)
      assert.equal(await result.locator('strong').count(), 0)
      assert.ok(!(await result.innerText()).includes(reason))
    }
    assert.ok(await panel.evaluate(n => {
      const main = n.closest('main')
      const a = n.querySelector('form').getBoundingClientRect()
      const b = n.querySelector('.analysis-result').getBoundingClientRect()
      return main.scrollWidth <= main.clientWidth + 1 && (a.right <= b.left || a.bottom <= b.top)
    }))
  }
  for (const [width, height] of [[1440, 900], [1024, 768]]) {
    calls.length = 0
    await page.setViewportSize({width, height})
    await page.goto(origin + '/?test=analyzer-' + width + '#analyzer')
    await verify('Waiting for available materials…', 'off')
    assert.ok(await calculate.isDisabled())
    await respond(200, [])
    await verify('Materials are required before calculation.', 'off', 'No materials are available.')
    await retry.click()
    await verify('Waiting for available materials…', 'off')
    await respond(503, {error: 'Materials service unavailable'})
    await verify('Materials are required before calculation.', 'off', 'Materials service unavailable')
    await retry.click()
    await verify('Waiting for available materials…', 'off')
    await respond(200, [{formula: 'GaAs', valleys: ['Gamma', 'X']}])
    await verify('Run the analysis to see the estimated band gap.', 'polite')
    assert.equal(await retry.count(), 0)
    await panel.getByLabel('Valley').selectOption('X')
    await temperature.fill('322')
    await calculate.click()
    await verify('Calculating…', 'polite')
    await respond(503, {error: 'Calculation service unavailable'})
    await verify('No result is available. Review the error and try again.', 'off', 'Calculation service unavailable')
    assert.deepEqual(await inputs(), ['GaAs', 'X', '322'])
    assert.equal(await retry.count(), 0)
    await panel.getByLabel('Valley').selectOption('Gamma')
    await temperature.fill('300')
    await calculate.click()
    await verify('Calculating…', 'polite')
    await respond(200, {formula: 'GaAs', valley: 'Gamma', temperature: 300, bandgapEv: 1.4224821428571428})
    await verify('1.4225 eV', 'polite')
    assert.equal(await result.locator('span').innerText(), 'GaAs · Gamma valley · 300 K')
    await temperature.fill('320')
    await verify('Inputs changed. Calculate again to update the result.', 'polite')
    assert.equal(await panel.locator('#result-title').innerText(), 'Previous result')
    assert.ok(await result.getByText('1.4225 eV', {exact: true}).isVisible())
    assert.deepEqual(calls, [
      ['GET', '/api/materials'], ['GET', '/api/materials'], ['GET', '/api/materials'],
      ['GET', '/api/bandgap?formula=GaAs&valley=X&temperature=322'],
      ['GET', '/api/bandgap?formula=GaAs&valley=Gamma&temperature=300'],
    ])
    console.log('PASS eight analyzer states, retries, alerts, layout and request counts', width)
  }
  await page.unroute(api, intercept)
}

async function checkTermsTouch(page, origin) {
  for (const [width, height] of [[1024, 768], [390, 844], [320, 568]]) {
    await page.setViewportSize({width, height})
    await page.goto(origin + '/?touch=' + width + '#register')
    const label = page.locator('#open-terms + label.check-field')
    await label.waitFor()
    await page.evaluate(() => document.fonts.ready)
    await label.evaluate(el => el.scrollIntoView({block: 'center'}))
    const box = await label.boundingBox()
    assert.ok(box.height >= 44 && box.x >= 0 && box.x + box.width <= width)
    assert.ok(await label.evaluate(el => {
      const rect = el.getBoundingClientRect()
      return el.previousElementSibling.getBoundingClientRect().bottom <= rect.top &&
        el.nextElementSibling.getBoundingClientRect().top >= rect.bottom
    }), 'Terms label overlaps another control at ' + width)
    const checkbox = label.locator('input')
    assert.ok(await checkbox.isDisabled())
    for (const top of [true, false]) {
      await page.touchscreen.tap(box.x + 8, box.y + (top ? 3 : box.height - 3))
      assert.equal(await checkbox.isChecked(), false)
    }
    console.log('PASS terms touch', width, box.height)
  }
}

async function checkSidebarTouch(page, origin, baseline) {
  for (const [width, height] of [[1024,768], [1194,834]]) {
    await page.setViewportSize({width, height})
    for (const screen of ['conversation', 'miru-chat']) {
      await page.goto(origin + '/?tablet=' + width + '#' + screen)
      const toggle = page.locator('.sidebar-toggle')
      await toggle.waitFor()
      await page.evaluate(() => document.fonts.ready)
      if (screen === 'conversation') {
        const folder = page.locator('.learning-folder')
        if (!await folder.evaluate(el => el.open)) await folder.locator('summary').tap()
        await folder.locator('button').first().waitFor()
      }
      const stats = await page.locator('.app-sidebar').evaluate(side => {
        const bounds = side.getBoundingClientRect()
        const rows = [...side.querySelectorAll('.platform-nav button, summary')]
          .map(el => el.getBoundingClientRect()).filter(r => r.height)
        const targets = [...document.querySelectorAll('.app-sidebar button, summary, .masthead .platform-nav button')]
          .map(el => el.getBoundingClientRect()).filter(r => r.height)
        return {
          total: rows.length,
          visible: rows.filter(r => r.top >= bounds.top && r.bottom <= bounds.bottom).length,
          scroll: side.scrollHeight - side.clientHeight,
          min: Math.min(...targets.map(r => Math.min(r.width, r.height))),
          overflow: side.scrollWidth - side.clientWidth
        }
      })
      console.log(baseline ? 'Baseline' : 'Trial', width, screen, stats)
      if (!baseline) assert.ok(stats.min >= 44, JSON.stringify(stats))
      assert.equal(stats.overflow, 0)
      const tracker = page.locator('.app-sidebar .task-tracker')
      const initialTracker = await tracker.count() ? await tracker.boundingBox() : null
      await toggle.tap()
      await page.locator('.sidebar-toggle[aria-expanded="false"]').waitFor()
      assert.equal(await page.locator('.app-sidebar').isVisible(), false)
      assert.equal(await page.locator('.masthead h1:visible, .workspace-name:visible').count(), 2)
      assert.equal(await page.locator('.task-tracker').isVisible(), false)
      assert.equal(await page.locator('.app-workspace').evaluate(el => el.getBoundingClientRect().left), 0)
      assert.equal(await toggle.innerText(), '')
      if (screen === 'miru-chat') {
        assert.ok(initialTracker && initialTracker.width === initialTracker.height)
        const chat = await page.locator('.conversation-screen').boundingBox()
        assert.ok(Math.abs(2 * chat.x + chat.width - width) < 2)
      } else assert.equal(initialTracker, null)
      await toggle.tap()
      await page.locator('.sidebar-toggle[aria-expanded="true"]').waitFor()
      if (screen === 'miru-chat') await tracker.waitFor()
      await page.locator('.brand-home').waitFor()
      await page.locator('.app-sidebar').waitFor()
      await page.locator('.masthead .platform-nav button[aria-label]').tap()
      await page.locator('main').getByRole('button', {name:'Mode Changer', exact:true}).tap()
      await page.waitForURL('**#mode')
    }
  }
}

async function check(page, touch = false, baseline = false) {
  const root = path.resolve(baseline ? process.argv[3] : process.argv[2] || 'dist')
  const origin = 'http://localhost:45834'
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) return route.abort()
    if (url.pathname === '/api/session') return route.fulfill({ json: { user_id: 'user_test', username: 'Sample' } })
    if (url.pathname === '/api/tasks') return route.fulfill({ json: [] })
    if (url.pathname === '/api/projects' && route.request().method() === 'GET') return route.fulfill({ json: [] })
    if (url.pathname === '/' || /^\/assets\/[\w.-]+$/.test(url.pathname)) {
      return route.fulfill({ path: path.join(root, url.pathname === '/' ? 'index.html' : url.pathname) })
    }
    return route.abort()
  })
  page.setDefaultTimeout(5000)
  if (touch) {
    await checkSidebarTouch(page, origin, baseline)
    if (!baseline) await checkTermsTouch(page, origin)
    return
  }
  const click = name => page.getByRole('button', { name, exact: true }).click()
  const draft = page.locator('.composer textarea')
  const focus = id => page.locator('#' + id + ':focus').waitFor()
  const open = async screen => {
    await page.goto(origin + '/?test=' + screen + '#' + screen)
    await page.locator('main h2:visible').waitFor()
  }
  await checkAnalyzerGuidance(page, origin)
  await checkDatasetGuidance(page, origin)
  await checkGraphSettings(page, origin)
  await checkEngineeringDrafts(page, origin)
  await checkProjectDraft(page, origin)
  await checkTargetDevices(page, origin)
  await checkPreview(page, origin)
  await checkFonts(page, origin)
  await page.setViewportSize({width: 1280, height: 720})
  await open('conversation')
  await draft.fill('Frank draft')
  await click('Settings')
  await click('Open Miru')
  await click('Cancel')
  await focus('open-creator-dialog')
  await click('Back')
  assert.equal(await draft.inputValue(), 'Frank draft')
  for (const dismiss of ['Cancel', 'Escape', 'Back']) {
    await click('Open Creator Mode')
    await page.getByRole('dialog').waitFor()
    if (dismiss === 'Back') await page.goBack()
    else if (dismiss === 'Escape') await page.keyboard.press('Escape')
    else await click('Cancel')
    await focus('header-creator-dialog')
    assert.equal(await draft.inputValue(), 'Frank draft')
  }
  await click('Open Creator Mode')
  await click('Confirm')
  await click('Enable local draft')
  assert.equal(await draft.inputValue(), '')
  await draft.fill('Miru draft')
  await page.goBack()
  assert.equal(await draft.inputValue(), 'Frank draft')
  await page.goForward()
  await click('Enable local draft')
  assert.equal(await draft.inputValue(), 'Miru draft')
  await click('Back to Learning Mode')
  assert.equal(await draft.inputValue(), '')
  await draft.fill('Lesson draft')
  await page.locator('.nested-tool').nth(1).click()
  assert.equal(await draft.inputValue(), '')
  await page.locator('.nested-tool').first().click()
  assert.equal(await draft.inputValue(), 'Lesson draft')
  await click('Conversation Mode')
  assert.equal(await draft.inputValue(), 'Frank draft')
  await page.reload()
  assert.equal(await draft.inputValue(), '')
  await open('mode')
  // Preferences use the in-page launcher. The header was exercised on Conversation.
  assert.equal(await page.locator('#header-creator-dialog').count(), 0)
  await page.locator('#open-creator-dialog').click()
  await click('Cancel')
  await focus('open-creator-dialog')
  await open('register')
  await click('Terms & Conditions')
  await click('Close')
  await focus('open-terms')
  console.log('PASS draft separation, temporary navigation, modal focus, history and reload')

  for (const [width, height] of [[390, 844], [640, 320], [320, 568]]) {
    await page.setViewportSize({ width, height })
    await open('dataset')
    await click('Navigation')
    for (const control of await page.locator('.masthead .platform-nav button:visible:enabled').all()) {
      await page.keyboard.press('Tab')
      assert.ok(await control.evaluate(el => el === document.activeElement))
    }
    const count = await page.locator('.sidebar-destinations button:enabled').count()
    assert.ok(count >= 9)
    for (const key of ['Tab', 'Shift+Tab']) {
      for (let i = 0; i < count; i++) {
        await page.keyboard.press(key)
        const result = await page.evaluate(() => {
          const item = document.activeElement
          const rect = item.getBoundingClientRect()
          const top = document.querySelector('.navigation-toggle').getBoundingClientRect().bottom
          const bottom = document.querySelector('.app-sidebar').getBoundingClientRect().bottom
          const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
          return { name: item.innerText, visible: !!item.closest('.sidebar-destinations') &&
            rect.top >= top - 1 && rect.bottom <= bottom + 1 && item.contains(hit) }
        })
        assert.ok(result.visible, width + ' ' + key + ' ' + result.name)
        if (key === 'Shift+Tab' && result.name === 'Prediction' && process.env.FOCUS_SHOTS) {
          await page.screenshot({ path: path.join(process.env.FOCUS_SHOTS, 'focus-' + width + '.png') })
        }
      }
      if (key === 'Tab') await page.keyboard.press('Tab')
    }
    console.log('PASS', width, height, count, 'items in both directions')
  }
  await checkTaskEmptyStates(page, origin)
}

async function run() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    if (process.argv[3]) await check(await browser.newPage({hasTouch: true}), true, true)
    await check(await browser.newPage({hasTouch: true}), true)
    await check(await browser.newPage())
  } finally {
    await browser.close()
  }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
