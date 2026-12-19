// Local model of route order only. No external HTTP requests.
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import worker from './worker.mjs'

export function start() {
  const html = readFileSync(new URL('public/index.html',import.meta.url))
  const js = readFileSync(new URL('public/run.js',import.meta.url))
  const server = createServer(async (req,res)=>{
    try {
      const origin = 'http://localhost:'+server.address().port
      if ('http://'+req.headers.host!==origin) { res.writeHead(400).end(); return }
      const url = new URL(req.url,origin)
      if (url.pathname==='/api' || url.pathname.startsWith('/api/')) {
        const init = {method:req.method, headers:req.headers}
        if (!['GET','HEAD'].includes(req.method)) Object.assign(init,{body:req,duplex:'half'})
        const reply = await worker.fetch(new Request(url,init),{TEST_ORIGIN:origin})
        res.writeHead(reply.status,Object.fromEntries(reply.headers))
        res.end(Buffer.from(await reply.arrayBuffer()))
      } else {
        const script=url.pathname==='/run.js'
        res.writeHead(200,{'Content-Type':script?'text/javascript':'text/html; charset=utf-8'})
        res.end(script?js:html)
      }
    } catch { res.writeHead(500).end() }
  })
  return new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',()=>{
    ok({server,origin:'http://localhost:'+server.address().port})
  }))
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url))
  console.log((await start()).origin)
