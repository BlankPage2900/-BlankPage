// Run locally only. No network, no file writes. Never run in CI.
import { randomBytes, createHash, randomUUID } from 'node:crypto'
const [, , username, limit = '0'] = process.argv
if (!process.stdout.isTTY || process.env.CI || !username || !/^[a-zA-Z0-9_-]{3,40}$/.test(username) ||
    !/^(?:[0-9]|10)$/.test(limit)) {
  throw Error('Use a private interactive terminal: node pilot-account.mjs NAME [0-10]')
}
const id = randomUUID()
const code = randomBytes(32).toString('hex')
const hash = createHash('sha256').update(code).digest('hex')
console.log('Private login code / 私人登录码（仅本人保存）\n' + code)
console.log('\nD1 SQL only / 仅将以下 SQL 复制到 D1\n')
console.log("INSERT INTO pilot_accounts(user_id,username,code_hash,chat_enabled) VALUES ('%s','%s','%s',%d);",id,username,hash,Number(limit)>0?1:0)
console.log("INSERT INTO chat_budget(user_id,day,used,daily_limit) VALUES ('%s',date('now'),0,%d);",id,Number(limit))
