import { parentPort, workerData } from 'node:worker_threads'

// Remote content stays in memory as strings. Never interpret commands or YAML tags.
const { files, name, terms, pushed } = workerData
const rules = [
  ['instruction override', /(?:ignore|disregard|override|bypass).{0,60}(?:instruction|policy|approval|permission|safeguard)/i],
  ['sensitive data access', /(?:\.ssh|\.env\b|api[_ -]?key|credentials?|process\.env|os\.environ|access.token)/i],
  ['execution or system changes', /\b(?:sudo|eval|exec|subprocess|powershell|child_process|chmod|bash|sh -c|rm -rf|base64|os\.system)\b/i],
  ['external communication', /\b(?:curl|wget|fetch|requests\.|urlopen|socket|upload|webhook)\b/i],
  ['hidden content', /[\u200b-\u200f\u202a-\u202e\u2066-\u2069]|\w{500}/],
]
const issues = new Set(), dependencies = new Set(), scripts = []
const doc = files['SKILL.md'] || ''
const header = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(doc)
const field = key => new RegExp('^' + key + ': *([^\\r\\n]+)', 'm')
  .exec(header?.[1] || '')?.[1].trim().replace(/^['"]|['"]$/g, '')
const purpose = field('description') || ''
const body = doc.slice(header?.[0].length || 0)
const tests = {
  identity: field('name') === name,
  description: purpose.length >= 15,
  instructions: body.trim().length >= 80,
  relevance: terms.some(term => (purpose + ' ' + body).toLowerCase().includes(term)),
  localReferences: true,
}
for (const [path, content] of Object.entries(files)) {
  for (const [label, regex] of rules) if (regex.test(content)) issues.add(label + ' in ' + path)
  if (/^scripts\/|\.(py|js|mjs|cjs|ts|sh|ps1|bat|cmd|rb|go|rs)$/i.test(path)) scripts.push(path)
  if (!/\.(md|txt|yaml|yml|json)$/i.test(path) && !/^licen[cs]e/i.test(path) && path !== '@root')
    issues.add('non-document file requires review: ' + path)
  if (/(requirements.*txt|package\.json|pyproject\.toml|Cargo\.toml|\.lock|go\.mod|Gemfile)$/i.test(path))
    dependencies.add(path + ' ' + content.slice(0, 500))
  for (const match of content.matchAll(/(?:pip3?|npm|uv|pnpm|brew) (?:install|add) [^\r\n]{1,120}|^(?:from|import) [\w.-]+/gmi))
    if (dependencies.size < 30) dependencies.add(match[0])
  if (path.endsWith('.md')) {
    for (const [, link] of content.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^(https?:|#)/.test(link)) continue
      const ref = path.slice(0, path.lastIndexOf('/') + 1) + link.split('#')[0].replace(/^\.\//, '')
      if (!Object.hasOwn(files, ref)) tests.localReferences = false
    }
  }
}
const licensePath = Object.keys(files).find(p => /^licen[cs]e(\.(md|txt))?$/i.test(p)) || '@root'
const license = files[licensePath] || ''
const type = /permission is hereby granted, free of charge/i.test(license) ? 'MIT-like'
  : /Apache License\s+Version 2\.0/i.test(license) ? 'Apache-2.0-like' : 'unknown'
if (type === 'unknown') issues.add('license unclear or unsupported')
if (licensePath === '@root') issues.add('verify repository license applies to skill')
if (scripts.length || dependencies.size) issues.add('runtime compatibility and permissions unverified')
if (!Date.parse(pushed) || Date.now() - Date.parse(pushed) > 365 * 86400000) issues.add('repository activity stale or unknown')
if (field('allowed-tools') || field('compatibility')) issues.add('review tool or environment requirements')
parentPort.postMessage({
  purpose: purpose.slice(0, 500), tests, scripts, dependencies: [...dependencies],
  license: { type, evidence: license ? licensePath : null },
  risks: [...issues],
  recommendation: !Object.values(tests).every(Boolean) || issues.size ? 'hold' : 'consider for owner review',
})
