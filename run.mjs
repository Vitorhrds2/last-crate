import {createEdgeModelGateway} from './harness/model/edge-model-gateway.js'
import fs from 'node:fs'
import {conversations} from './contract.mjs'
import assert from 'node:assert/strict'
const port=Number(process.argv[2])
const model='spark-dispatch:1.7b'
const input=JSON.parse(fs.readFileSync('cases.json'))
const tags=JSON.parse(fs.readFileSync('local-models.json'))
const installed=tags.models.find(m=>m.name===model)
assert(installed)
const instructions='Read Portuguese warehouse messages. For each order extract the latest definite request for boxes. Give a number, 0 for cancelled, -1 if a quantity change is only a question or conditional. Ignore times and dates. Give a JSON object mapping each order ID to its quantity. No prose.'
const text=JSON.stringify(conversations(input))
const req={model,messages:[{role:'system',content:instructions},{role:'user',content:text}],temperature:0,seed:42,max_tokens:210,stream:false,reasoning_effort:'none',response_format:{type:'json_object'}}
const gw=await createEdgeModelGateway({profile:{baseUrl:'http://127.0.0.1:'+port+'/v1'}})
try {
 const start=performance.now()
 const res=await fetch(gw.profile.baseUrl+'/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+gw.providerKey,'Content-Type':'application/json'},body:JSON.stringify(req),signal:AbortSignal.timeout(360000)})
 const data=await res.json()
 if(!res.ok) throw new Error(JSON.stringify(data.error).slice(0,180))
 const log={model:data.model,digest:installed.digest,timeMs:Math.floor(performance.now()-start),usage:data.usage,request:req,answer:data.choices[0].message.content,finish:data.choices[0].finish_reason}
 fs.writeFileSync('preflight.json',JSON.stringify(log,null,2))
 console.log(log.model,log.timeMs,log.finish,log.answer.slice(0,206))
}finally{await gw.close()}
