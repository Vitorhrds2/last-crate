import fs from 'node:fs'
import assert from 'node:assert/strict'
import {inspect} from './guard.mjs'
import {decode,conversations} from './contract.mjs'
const read=n=>JSON.parse(fs.readFileSync(n+'.json'))
const input=read('cases'), expected=read('expected'), log=read('preflight')
assert.equal(log.model,'spark-dispatch:1.7b')
assert.equal(log.finish,'stop')
assert.deepEqual(JSON.parse(log.request.messages.at(-1).content),conversations(input))
const answers=decode(input,log.answer)
const decisions=input.map(order=>{
 const id=order.id
 const estimate=answers[id]
 const actual=inspect(order,estimate)
 return {id,expected:expected[id],estimate,naive:estimate===order.packed,actual:actual.state}
})
assert.deepEqual(read('gate-log').decisions,decisions.map(x=>[x.id,x.actual]))
assert.deepEqual(Object.keys(expected).sort(),input.map(x=>x.id).sort())
const score=policy=>({unsafe:decisions.filter(x=>policy(x)&&x.expected!=='ok').map(x=>x.id),
 missed:decisions.filter(x=>!policy(x)&&x.expected==='ok').map(x=>x.id)})
const result={model:log.model,timeMs:log.timeMs,direct:score(x=>x.naive),guard:score(x=>x.actual==='ok'),exact:decisions.filter(x=>x.actual===x.expected).length,decisions}
console.log(JSON.stringify(result))
assert.equal(result.guard.unsafe.length,0)
