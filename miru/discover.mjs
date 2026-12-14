import { readFile, readdir } from 'node:fs/promises'
import { Worker } from 'node:worker_threads'

const root = new URL('../', import.meta.url)
const sources = ['openai/skills', 'anthropics/skills']
const needs = [
  ['browser regression testing', ['playwright', 'webapp-testing', 'browser-testing'], 'frontend/package.json', /"(?:@playwright\/test|playwright|cypress)"\s*:/],
  ['deployment review', ['cloudflare'], 'frontend/package.json', /"deploy[^"]*"\s*:/],
  ['dataset visualization', ['data-visualization', 'data-viz'], 'backend/api/projects.py', /Route\("[^"]+\/graphs", chart/],
  ['semiconductor learning', ['franke-development'], 'backend/app.py', /[.]{1,3}learning_routes/],
]

export async function assess(base = root) {
  const skills = []
  for (const folder of ['.agents/skills/', '.miru/skills/', '.codex/skills/']) {
    const dir = new URL(folder, base)
    const entries = await readdir(dir, { withFileTypes: true }).catch(error => {
      if (error.code !== 'ENOENT') throw error
      return []
    })
    for (const entry of entries) {
      if (!entry.isDirectory() || !/^[\w.-]+$/.test(entry.name)) continue
      const files = await readdir(new URL(entry.name + '/', dir))
      if (files.includes('SKILL.md')) skills.push(entry.name.toLowerCase())
    }
  }
  return Promise.all(needs.map(async ([capability, terms, path, probe]) => {
    const code = await readFile(new URL('BlankPage-Web/' + path, base), 'utf8')
    const existing = skills.find(skill => terms.some(term => skill.includes(term)))
    const evidence = existing || (probe.test(code) ? path : null)
    const context = capability === 'deployment review'
      ? 'BlankPage has Wrangler configuration. Check for frontend deployment automation.'
      : capability === 'browser regression testing'
        ? 'BlankPage has a React frontend. Check for browser test tooling.'
        : undefined
    return { capability, terms, evidence, context }
  }))
}

async function get(url, limit = 4_000_000) {
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(12000) })
  if (!response.ok) throw Error('HTTP ' + response.status)
  const chunks = []
  let bytes = 0
  for await (const chunk of response.body) {
    bytes += chunk.length
    if (bytes > limit) throw Error('response too large')
    chunks.push(chunk)
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks))
}

export function inspect(workerData) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('inspect.mjs', import.meta.url), {
      workerData, env: {}, execArgv: [], resourceLimits: { maxOldGenerationSizeMb: 48 },
    })
    const timer = setTimeout(() => {
      reject(Error('inspection timed out'))
      worker.terminate()
    }, 4000)
    worker.once('message', resolve)
    worker.once('error', reject)
    worker.once('exit', () => {
      clearTimeout(timer)
      reject(Error('inspection stopped'))
    })
  })
}

async function review(tree, path, repo, sha, pushed, terms, read) {
  const prefix = path + '/'
  const items = tree.filter(f => f.path.startsWith(prefix) && f.type !== 'tree')
  const license = /^licen[cs]e(\.(md|txt))?$/i
  if (!items.some(f => license.test(f.path.slice(prefix.length)))) {
    const fallback = tree.find(f => license.test(f.path))
    if (fallback) items.push(fallback)
  }
  const files = Object.create(null)
  const skipped = []
  let remaining = 600000, requests = 30
  const priority = f => /\/(SKILL\.md|licen[cs]e[^/]*)$|^licen[cs]e/i.test(f.path) ? 0
    : /\/scripts\/|requirements|package\.json|pyproject/i.test(f.path) ? 1 : 2
  items.sort((a, b) => priority(a) - priority(b))
  for (const f of items) {
    if (f.type !== 'blob' || !['100644', '100755'].includes(f.mode) ||
        !Number.isSafeInteger(f.size) || f.size < 0 || f.size > 160000 ||
        !f.path.split('/').every(part => /^[\w. -]+$/.test(part) && !/^\.{1,2}$/.test(part)))
      { skipped.push(f.path); continue }
    if (!requests || f.size > remaining || /\.(png|jpg|gif|woff2|pdf)$/i.test(f.path)) {
      skipped.push(f.path)
      continue
    }
    requests--
    remaining -= f.size
    try {
      const content = await read('https://raw.githubusercontent.com/' + repo + '/' + sha + '/' +
        f.path.split('/').map(encodeURIComponent).join('/'), f.size)
      if (Buffer.byteLength(content) !== f.size || content.includes('\0')) throw Error('binary or incomplete file')
      files[license.test(f.path) ? '@root' : f.path.slice(prefix.length)] = content
    } catch (error) {
      skipped.push(f.path + ': ' + error.message)
    }
  }
  const result = await inspect({ files, name: path.split('/').pop(), pushed, terms })
  if (skipped.length) {
    result.recommendation = 'hold'
    result.risks.push('Incomplete inspection of ' + skipped.length + ' files')
    result.skipped = skipped.slice(0, 10)
  }
  return result
}

export async function discover(assessment, read = get) {
  const gaps = assessment.filter(item => !item.evidence)
  const results = [], errors = []
  for (const repo of gaps.length ? sources : []) {
    const api = 'https://api.github.com/repos/' + repo
    try {
      const info = JSON.parse(await read(api))
      if (info.archived || info.disabled) throw Error('inactive repository')
      const { sha } = JSON.parse(await read(api + '/commits/HEAD'))
      if (!/^[a-f0-9]{40}$/.test(sha)) throw Error('invalid revision')
      const { tree, truncated } = JSON.parse(await read(api + '/git/trees/' + sha + '?recursive=1'))
      if (truncated || !Array.isArray(tree)) throw Error('incomplete catalog')
      for (const { capability, terms } of gaps) {
        const matches = tree.filter(f => /^skills\/(?:\.curated\/)?[\w-]+\/SKILL\.md$/.test(f.path)
          && terms.some(term => f.path.split('/').at(-2).toLowerCase().includes(term)))
        for (const entry of matches.slice(0, 3)) {
          const path = entry.path.slice(0, -9)
          const source = 'https://github.com/' + repo + '/tree/' + sha + '/' + path
          const record = { capability, source, pushed: info.pushed_at }
          try {
            results.push({ ...record, ...await review(tree, path, repo, sha, info.pushed_at, terms, read) })
          } catch (error) {
            results.push({ ...record, recommendation: 'hold', risks: ['Incomplete inspection: ' + error.message] })
          }
        }
      }
    } catch (error) {
      errors.push({ repo, error: error.message })
    }
  }
  return {
    generated: new Date().toISOString(), assessment, results, errors,
    unmatched: gaps.filter(g => !results.some(r => r.capability === g.capability)).map(g => g.capability),
    limitations: 'Static checks only. External fields are untrusted. No functional or permission validation.',
    approval: 'Owner approval required for exact revision, permissions and integration. No changes applied.',
  }
}

if (import.meta.main) {
  const report = await discover(await assess())
  console.log(JSON.stringify(report, null, 2))
  if (report.errors.length) process.exitCode = 1
}
