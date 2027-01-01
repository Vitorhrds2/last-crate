const $=id=>document.getElementById(id)
const pairs=[
  ['ZN-812','ZN-508','Late cancellation','Cancelamento','Include the cancellation','Incluir o cancelamento'],
  ['ZN-392','ZN-613','Wrong product','Produto trocado','Pack cocoa instead of lime','Separar cacau no lugar de limão'],
  ['ZN-416','ZN-250','Revised quantity','Quantidade corrigida','Keep the original five boxes','Manter as cinco caixas iniciais']
]
const names={Caju:'Cashew fruit', Arroz:'Rice', Uva:'Grapes', Leite:'Milk', Limão:'Lime', Cacau:'Cocoa', Pera:'Pears', Óleo:'Oil', Fubá:'Cornmeal', Coco:'Coconut'}
const states={ok:['Match','Confere'],hold:['Hold shipment','Bloquear envio'],review:['Check with customer','Pedir confirmação'],mismatch:['Recount boxes','Recontar caixas']}
const reasons={
 'ZN-508':'The last message cancels the order. Spark kept the earlier count of three. Stop the pick and confirm with the customer.',
 'ZN-861':'The customer asked the team to stop dispatch. Keep the seven boxes on hold.',
 'ZN-613':'The customer requested lime. The pick is cocoa. Check the label before releasing anything.',
 'ZN-130':'The customer asked about two boxes if the market ends early. Confirm the final quantity.',
 'ZN-341':'The messages say nine and then eight without an explicit correction. Ask which one is final.',
 'ZN-834':'The customer asked whether two boxes were possible. Confirm before preparing the order.'
}
let pt=new URLSearchParams(location.search).get('lang')==='pt'
let current=orders.find(o=>o.id===location.hash.slice(1))||orders.find(o=>o.id==='ZN-508')
const tr=(a,b)=>pt?b:a
const nameOf=o=>pt?o.sku:names[o.sku]
const pairOf=o=>pairs.find(p=>p[0]===o.id||p[1]===o.id)
const translations={
  'ZN-812':['I need three boxes of cashew fruit.','Delivery by 5 pm.'],
  'ZN-250':['5 boxes of rice.','Correction, two boxes of rice.'],
  'ZN-416':['5 boxes of rice.','Correction, two boxes of rice.'],
  'ZN-130':['I want four boxes of grapes.','If the market ends early, could we get just two?'],
  'ZN-861':['7 boxes of milk.','Please hold the shipment.'],
  'ZN-508':['I need three boxes of cashew fruit.','Delivery by 5 pm.','Cancel everything.'],
  'ZN-392':['Send just 6 boxes of limes.','The invoice comes on the 21st, right?'],
  'ZN-613':['Send just 6 boxes of limes.','The invoice comes on the 21st, right?'],
  'ZN-341':['Nine boxes of pears.','Eight boxes of pears.'],
  'ZN-472':['One box of oil, please.'],
  'ZN-834':['Could you set aside 2 boxes of cornmeal?'],
  'ZN-607':['I want ten boxes of coconuts.']
}
const risk=o=>answers[o.id]===o.packed && expected[o.id]!=='ok'
function put(id,txt){$(id).textContent=txt}
function select(id){
  current=orders.find(o=>o.id===id)
  draw()
}
function crateArt(n){
  const wood='<g stroke="#2a342d" stroke-width="1.25" stroke-linejoin="round"><path fill="#f6c773" d="M0 10 20 0l24 10-20 10Z"/><path fill="#e6a854" d="M0 10 24 20v21L0 31Z"/><path fill="#c78238" d="M24 20 44 10v21L24 41Z"/><path fill="#ffebbf" d="M8 6 15 2.5l24 10v10l-7 3.5V16Z"/><path stroke="none" fill="#fff9dd" d="M4 18 17 23v9L4 27Z"/><path stroke-width="1.8" d="M7 21v5m3-4v5m4-4v5"/></g>'
  const pos=[[48,28],[22,40],[73,40],[47,52],[48,6],[22,18],[73,18],[47,30],[47,8]]
  $('art').innerHTML='<path fill="#dbdacd" d="M7 57 69 30 135 58 72 94Z"/>'+pos.slice(0,n).map(([x,y])=>'<g transform="translate('+x+' '+y+')">'+wood+'</g>').join('')
}
function setup(){
  document.documentElement.lang=pt?'pt-BR':'en'
  put('lang',tr('PT-BR','English'))
  put('label',tr('Dispatch replay  /  São Paulo','Conferência de expedição  /  São Paulo'))
  put('intro',tr('Compare paired orders from one local Spark run. Switch a detail on the packing slip to see which picks need a human check.','Compare pedidos da mesma execução local do Spark. Altere um detalhe da separação e veja o que precisa de revisão humana.'))
  put('pick',tr('Packed item','Item separado'))
  put('note',tr('Customer messages · PT → EN','Mensagens do cliente'))
  put('step',tr('Dispatch check','Conferência'))
  put('boxes',tr('Packed boxes','Separado'))
  put('verdict',tr('With order checks','Com as regras do pedido'))
  put('headline',tr('Review all 12 orders','Confira os 12 pedidos'))
  put('count',tr('Peach marks the six orders a count check alone would have cleared incorrectly. The full check flagged all six and held no valid pick.','Em pêssego, os seis pedidos que passariam por engano se só comparássemos quantidades. A conferência sinalizou todos os seis sem reter pedidos corretos.'))
  put('scope',tr('Synthetic orders · Recorded inference · Human sign-off required','Pedidos fictícios · Inferência gravada · Aprovação humana obrigatória'))
  put('source',tr('Model output ↗','Saída do modelo ↗'))
  put('report',tr('Report ↗','Relatório ↗'))
  put('tests',tr('84 checks ↗','84 testes ↗'))
  $('select').setAttribute('aria-label',tr('Choose order','Selecionar pedido'))
  $('pairs').setAttribute('aria-label',tr('Paired examples','Exemplos em pares'))
  $('pairs').replaceChildren()
  pairs.forEach((pair,i)=>{
    const el=document.createElement('button')
    const index=document.createElement('span')
    index.textContent='0'+(i+1)
    el.append(index,tr(pair[2],pair[3]))
    el.onclick=()=>select(pair[1])
    $('pairs').append(el)
  })
  $('batch').replaceChildren()
  $('select').replaceChildren()
  for(const o of orders){
    const el=document.createElement('button')
    el.textContent=o.id.slice(-3)
    el.dataset.risk=risk(o)?'yes':'no'
    const title=o.id+' · '+nameOf(o)+' · '+tr(...states[expected[o.id]])
    el.setAttribute('aria-label',title+(risk(o)?tr(' · count check failed',' · falha por contagem'):''))
    el.title=title
    el.onclick=()=>select(o.id)
    $('batch').append(el)
    $('select').add(new Option(title,o.id))
  }
  draw()
}
function draw(){
  const o=current, pair=pairOf(o), active=pair?.[1]===o.id
  const a=answers[o.id], check=inspect(o,a)
  const match=a===o.packed
  put('title',pair===pairs[0]?tr('Three boxes. One cancellation.','Três caixas. Um cancelamento.'):
    pair===pairs[1]?tr('Six boxes. Which product?','Seis caixas. Qual produto?'):
    pair===pairs[2]?tr('The order changed. Did the pick?','O pedido mudou. E a separação?'):
    tr('Would you clear this order?','Você liberaria este pedido?'))
  put('ref',o.id)
  put('item',nameOf(o)+' · '+o.packed+' '+(o.packed===1?tr('box','caixa'):tr('boxes','caixas')))
  crateArt(o.packed)
  $('chat').replaceChildren()
  o.notes.forEach((note,i)=>{
    const li=document.createElement('li'), number=document.createElement('span')
    number.textContent='0'+(i+1)
    const line=document.createElement('div')
    line.textContent=note
    if(!pt){
      const subtitle=document.createElement('small')
      subtitle.lang='en'
      subtitle.textContent=translations[o.id][i]
      line.append(subtitle)
    }
    li.append(number,line)
    if(i===check.source)li.className='current'
    $('chat').append(li)
  })
  $('select').value=o.id
  for(const [i,b] of Array.from($('pairs').children).entries())b.setAttribute('aria-pressed',String(pairs[i]===pair))
  for(const [i,b] of Array.from($('batch').children).entries())b.setAttribute('aria-pressed',String(orders[i]===o))
  $('flip').parentElement.hidden=!pair
  if(pair){
    $('flip').setAttribute('aria-checked',String(active))
    put('action',tr(pair[4],pair[5]))
    $('flip').onclick=()=>select(pair[Number(!active)])
  }
  put('ai',a);put('qty',o.packed)
  put('base',tr('Count alone → ','Só pela quantidade → ')+(match?tr('Match','Confere'):tr('Recount','Recontar')))
  $('summary').className=check.state
  put('state',tr(...states[check.state]))
  let reason=reasons[o.id]
  if(check.state==='ok')reason='The latest firm request matches the packed item and count. The operator still makes the final decision.'
  if(check.state==='mismatch')reason='The customer wants '+check.expected+' boxes. The pick contains '+o.packed+'. Recount before dispatch.'
  put('reason',tr(reason,check.reason))
  put('change',pair?tr('Compare ','Compare ')+pair[0]+tr(' with ',' com ')+pair[1]+tr('. Both readings are recorded.','. As duas leituras foram gravadas.'):tr('Standalone example from the recorded batch.','Exemplo individual do lote gravado.'))
}
$('lang').onclick=()=>{pt=!pt;setup()}
$('select').onchange=e=>select(e.target.value)
setup()
