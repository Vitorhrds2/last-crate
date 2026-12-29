const amounts = {uma:1,um:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,sete:7,oito:8,nove:9,dez:10}
function normalize(text){return text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()}
export function inspect(order, estimate){
 const {id,sku,packed,notes}=order
 const row=(state,reason,source,expected=null)=>({id,sku,packed,notes,state,reason,source,expected,estimate:Number.isSafeInteger(estimate)?estimate:null})
 if(!Array.isArray(notes)||!notes.every(t=>typeof t==='string'))return row('review','Mensagens inválidas.',null)
 let cited=null,qty=null
 for (const [index,text] of notes.entries()){
  const t=normalize(text)
  if(/\b(cancel\w*|suspend\w*|segura\w*|desist\w*|nao|pare)\b/.test(t))
   return row('hold','Possível cancelamento ou bloqueio. Confirmar antes de separar.',index)
 }
 if(typeof sku!=='string'||!normalize(sku)||!Number.isSafeInteger(packed)||packed<0||!notes.length)return row('review','Dados incompletos',null)
 for(const [index,text] of notes.entries()){
  const t=normalize(text)
  if(/^(urgente, )?entrega ate as (?:[01]?\d|2[0-3]) horas\.?$|^a nota sai no dia (?:0?[1-9]|[12]\d|3[01]), certo\?$/.test(t))continue
  // Restrict green results to explicit, single-SKU requests in a small supported grammar.
  if(/\?|\b(se|talvez|caso|trocar|mais|menos|ou)\b/.test(t))
   return row('review','Alteração sem confirmação. Perguntar a quantidade final.',index)
  const fact=t.match(/^(corrigindo, )?(?:(?:sao|preciso de|manda so|quero) )?([a-z]+|\d+) caixas?(?: de ([a-z]+))?(?:, por favor)?[.!]?$/)
  if(!fact || (fact[3]&&fact[3]!==normalize(sku))) return row('review','Conferir item e unidade na conversa.',index)
  const n=amounts[fact[2]]??Number(fact[2])
  if(!Number.isSafeInteger(n)||n<1||qty!==null&&!fact[1]&&n!==qty)return row('review','Conferir quantidades conflitantes ou inválidas.',index)
  qty=n;cited=index
 }
 if(qty===null||estimate!==qty)return row('review','A IA e a mensagem não confirmam a mesma quantidade.',cited,qty)
 if(qty!==packed)return row('mismatch','Separação divergente. Recontar antes de expedir.',cited,qty)
 return row('ok','Quantidade e separação coincidem.',cited,qty)
}
