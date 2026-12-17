import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
const roles = {}
for (const name of ['Miru', 'Frank']) {
  const path = new URL('../../.agents/skills/' + name.toLowerCase() + '/SKILL.md', import.meta.url)
  const body = readFileSync(path, 'utf8').split(/^---\r?$/m)[2]?.trim()
  if (!body?.startsWith('# ' + name)) throw Error('Invalid Skill for ' + name)
  roles[name] = body
}
mkdirSync(new URL('./.wrangler/', import.meta.url), { recursive: true })
writeFileSync(new URL('./.wrangler/chat-roles.json', import.meta.url), JSON.stringify(roles))
