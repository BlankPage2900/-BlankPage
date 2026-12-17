import { spawnSync } from 'node:child_process'
import { randomBytes, createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import './pilot.mjs'

process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const config = '.wrangler/local.json'
writeFileSync(config, JSON.stringify({
  name: 'blankpage-local', main: '../src/pilot.ts', compatibility_date: '2026-06-01',
  workers_dev: false,
  assets: { directory: './chat-assets', not_found_handling: 'single-page-application',
    run_worker_first: ['/api/*'] },
  d1_databases: [{ binding: 'CHAT_DB', database_name: 'blankpage-local',
    database_id: '00000000-0000-0000-0000-000000000001' }]
}))
function local(...args) {
  const bin = '../artifacts/tools/node_modules/wrangler/bin/wrangler.js'
  const cli = existsSync(bin) ? [bin] : [process.env.npm_execpath, 'exec', '--yes',
    '--package=wrangler@4.173.1', '--', 'wrangler']
  const result = spawnSync(process.execPath, [...cli, ...args, '--local', '--config', config],
    { stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}
const code = randomBytes(32).toString('hex')
const hash = createHash('sha256').update(code).digest('hex')
const schema = ['chat.sql', 'pilot-auth.sql'].map(file => readFileSync(file, 'utf8')).join('\n')
const sql = schema + `
DELETE FROM pilot_sessions WHERE user_id='local-demo';
INSERT INTO pilot_accounts(user_id,username,code_hash,chat_enabled)
VALUES ('local-demo','OwnerDemo','${hash}',0)
ON CONFLICT(user_id) DO UPDATE SET code_hash=excluded.code_hash,enabled=1,chat_enabled=0;
`
if (process.argv.includes('--sqlite')) {
  const { start } = await import('../frontend/local-login.mjs')
  await start(sql)
  console.log('SQLite local login only')
} else {
  writeFileSync('.wrangler/local.sql', sql)
  local('d1', 'execute', 'CHAT_DB', '--file', '.wrangler/local.sql')
}
console.log('http://localhost:8787/#conversation  OwnerDemo\n' + code)
if (!process.argv.includes('--sqlite')) local('dev', '--ip', '127.0.0.1', '--port', '8787')


