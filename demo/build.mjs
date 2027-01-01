import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { decode } from '../contract.mjs'
import { inspect } from '../guard.mjs'

const read = path => readFileSync(new URL('../'+path, import.meta.url),'utf8')
const json = path => JSON.parse(read(path+'.json'))
for(const line of read('frozen.sha256').trim().split('\n')){
  const [hash,path] = line.split('  ')
  assert.equal(createHash('sha256').update(read(path)).digest('hex'),hash,path)
}
const orders = json('cases')
const answers = decode(orders,json('preflight').answer)
const expected = json('expected')
const report = json('outcome')
assert.equal(orders.length,12)
assert.equal(report.exact,12)
assert.equal(report.direct.unsafe.length,6)
for(const o of orders){
  assert.equal(inspect(o,answers[o.id]).state,expected[o.id])
  assert.equal(report.decisions.find(d=>d.id===o.id).estimate,answers[o.id])
}
const data=JSON.stringify({orders,answers,expected}).replaceAll('<','\\u003c')
const script=read('guard.mjs').replace('export function inspect','function inspect')+
  '\nconst {orders,answers,expected}='+data+';\n'+read('demo/desk.js')
assert(!/<\/script/i.test(script))
const page=read('demo/desk.html').replace('/* DESK */',()=>script)
writeFileSync(new URL('../docs/index.html',import.meta.url),page)
