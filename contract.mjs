// One manifest line per order. Detect collisions before creating a JSON object.
const idPattern=/^[A-Z]{2,8}-[0-9]{1,12}$/
export function conversations(input){
 if(!Array.isArray(input)||!input.length)throw Error('Lote vazio')
 const ids=new Set()
 for (const {id,notes} of input){
  if(typeof id!=='string'||!idPattern.test(id)||ids.has(id))throw Error('ID inválido ou repetido')
  ids.add(id)
  if(!Array.isArray(notes)||!notes.length||!notes.every(note=>typeof note==='string'&&note.trim()))
   throw Error('Conversas ausentes ou inválidas')
 }
 return Object.fromEntries(input.map(({id,notes})=>[id,notes]))
}

export function decode(input,raw){
 const expected=conversations(input)
 if(typeof raw!=='string')throw Error('Saída inválida')
 const obj=JSON.parse(raw)
 // Strict flat JSON contract. JSON.parse alone silently keeps the last
 // occurrence of a repeated key. Decode each literal before comparing.
 if(!obj||Array.isArray(obj)||typeof obj!=='object')throw Error('Objeto esperado')
 const seen=new Set()
 for(const pair of raw.matchAll(/("(?:[^"\\]|\\.)*")\s*:/g)){
  const key=JSON.parse(pair[1])
  if(seen.has(key)||!Object.hasOwn(expected,key))throw Error('ID inesperado ou repetido na resposta')
  seen.add(key)
 }
 if(seen.size!==input.length||Object.keys(obj).length!==input.length)throw Error('Resposta incompleta')
 return obj
}
