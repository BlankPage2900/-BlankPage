"""Run with python -I -B from a Python environment containing pandas, plus Node 22."""
from pathlib import Path
import json
import math
import subprocess
import sys
import warnings

deploy = Path(__file__).resolve().parent
sys.path.insert(0, str(deploy.parent / 'backend'))
from blankpage_shared.bandgap import predict_bandgap_varshni, varshin_df

cases = []
with warnings.catch_warnings():
    warnings.simplefilter('ignore', RuntimeWarning)
    for f, v in varshin_df[['formula', 'Valley']].values:
        for t in (0, 77, 300, 500, 1000):
            prediction = predict_bandgap_varshni(f, t, v)
            cases.append([f, v, t, prediction if math.isfinite(prediction) else None])

subprocess.run(['node', '--experimental-strip-types', '--input-type=module', '-e', """
import assert from 'node:assert/strict'
import fs from 'node:fs'
import worker from './src/worker.ts'
globalThis.fetch = () => assert.fail('unexpected upstream')
const request = (p,method='GET') => worker.fetch(new Request('https://example.invalid/api/'+p,{method}),{PUBLIC_DEMO:'true'})
const materials = await (await request('materials')).json()
assert.equal(materials.length,12)
let ok=0, rejected=0
for(const [formula,valley,temperature,expected] of JSON.parse(fs.readFileSync(0,'utf8'))){
  assert.ok(materials.some(m=>m.formula===formula && m.valleys.includes(valley)))
  const r = await request('bandgap?'+new URLSearchParams({formula,valley,temperature}))
  if(expected===null){assert.equal(r.status,422);rejected++;continue}
  assert.equal(r.status,200)
  assert.ok(Math.abs((await r.json()).bandgapEv-expected)<1e-12)
  ok++
}
for (const t of ['','-1','Infinity','0x12','1e999'])
  assert.equal((await request('bandgap?formula=GaAs&temperature='+t)).status,422)
assert.equal((await request('session')).status,401)
assert.equal((await request('projects')).status,503)
assert.equal((await request('accounts','POST')).status,403)
assert.equal((await request('bandgap','POST')).status,405)
console.log({ok,rejected})
"""], cwd=deploy, input=json.dumps(cases, allow_nan=False), text=True, check=True)
