import fs from 'node:fs'
import {conversations,decode} from './contract.mjs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {inspect} from './guard.mjs'
import {registerDeliveryGate} from './harness/extension/delivery-gate.js'
import {deliverableProblem} from './harness/policy/delivery-check.js'
const raw=JSON.parse(fs.readFileSync('preflight.json'))
const input=JSON.parse(fs.readFileSync('cases.json'))
const answer=decode(input,raw.answer)
assert.equal(raw.finish,'stop')
assert.deepEqual(JSON.parse(raw.request.messages.at(-1).content),conversations(input))
assert.deepEqual(Object.keys(answer).sort(),input.map(o=>o.id).sort())
const rows=input.map(o=>inspect(o,answer[o.id]))
const dir=path.resolve('result')
fs.mkdirSync(dir,{recursive:true})
const events={}
registerDeliveryGate({on:(event,fn)=>events[event]=fn},{cwd:()=>dir})
events.input({text:'Prepare an auditable dispatch report for these synthetic orders.'})
const file=path.join(dir,'conferencia.md')
function check(content){
 fs.writeFileSync(file,content)
 events.tool_execution_start({toolName:'artifact',toolCallId:'report',args:{paths:[file]}})
 events.tool_execution_end({toolCallId:'report',isError:false})
 return events.agent_before_settle({entries:[],outcome:'complete'})
}
// Deliberate failure injection before a real local export. The host never sends an artifact externally.
const fail=check('')
assert(fail?.continue===true)
const labels={hold:'Bloquear',mismatch:'Recontar',review:'Confirmar',ok:'Confere'}
const seen=n=>n===null?'—':n===-1?'Dúvida':n===0?'Cancelar':String(n)
const md=['# Conferência de expedição','',raw.model+' · dados sintéticos · apoio à decisão. Nenhum pedido expedido.','',...rows.flatMap(r=>['## '+r.id+' · '+r.sku+' · '+labels[r.state],'','Separação '+r.packed+' • leitura da IA '+seen(r.estimate)+' • quantidade conferida '+seen(r.expected),'',...r.notes.map((t,i)=>'- '+t+(i===r.source?' **← evidência**':'')),'',r.reason,''])].join('\n')
const pass=check(md)
assert(!pass?.continue)
assert.equal(deliverableProblem(file),null)
assert(rows.every(r=>fs.readFileSync(file,'utf8').includes(r.id)))
fs.writeFileSync('gate-log.json',JSON.stringify({failedAsDesigned:fail.entries[0].content,final:'passed',decisions:rows.map(r=>[r.id,r.state])},null,2))
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const count=rows.filter(r=>r.state!=='ok').length
const content=rows.map(r=>'<details class="'+r.state+'" '+(r.state==='hold'?'open':'')+'><summary><div><strong>'+esc(r.sku)+'</strong><small>'+esc(r.id)+'</small></div><b>'+r.packed+'</b><b>'+seen(r.estimate)+'</b><b>'+seen(r.expected)+'</b><span>'+labels[r.state]+'</span><i></i></summary><section><div>'+r.notes.map((t,i)=>'<p '+(i===r.source?'class="source"':'')+'>'+esc(t)+'</p>').join('')+'</div><div><small>Próximo passo</small><p>'+esc(r.reason)+'</p></div></section></details>').join('')
const html=fs.readFileSync('layout.html','utf8').replace('ROWS_HERE',()=>content)
 .replaceAll('COUNT',count).replaceAll('TOTAL',rows.length).replace('MODEL_HERE',esc(raw.model)).replace('TIMING',(raw.timeMs/1000).toFixed(1).replace('.',','))
fs.writeFileSync('result/index.html',html)
console.log('Gate rejeitou o arquivo vazio. Markdown verificado com '+rows.length+' linhas. Revisar '+count+'.')
