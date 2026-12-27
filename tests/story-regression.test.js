import test from 'node:test'
import assert from 'node:assert/strict'
import {create,enter} from '../src/core/game.js'
import {pack,restore} from '../src/core/save.js'
import {add,choose,craft,donate,items,recipes,rest,search,use} from '../src/story/index.js'
import {spots} from '../src/world/index.js'
import {goods} from '../src/ui/goods.js'

for(const zone of [1,18])test((zone===1?'拠点':'屋外')+'で携行食と飲料を使うと主人公だけが回復する',()=>{
 for(const [id,it] of Object.entries(items)){
  if(!['食品','飲料'].includes(it.kind))continue
  const g=create({skip:true})
  if(zone!==1)enter(g,zone)
  Object.assign(g.p,{food:0,water:0,stamina:10,mind:10,fatigue:60})
  const base=structuredClone(g.base)
  assert.equal(add(g,id),1)
  const count=g.p.bag[id]
  const before={...g.p}
  use(g,id)
  for(const [stat,delta] of Object.entries(it.fx)){
   assert.equal(g.p[stat],before[stat]+delta,id+' '+stat)
  }
  assert.equal(g.p.bag[id]||0,count-1,id)
  assert.deepEqual(g.base,base,id)
 }
})

test('飲食後は休める。寄付と拠点設備の効果は引き続き共用',()=>{
 const g=create({skip:true})
 g.p.food=g.p.water=0
 rest(g)
 assert.ok(!g.sleep)
 use(g,'bread');use(g,'water')
 rest(g)
 assert.equal(g.sleep,120)
 const stock=g.base.food
 add(g,'bread')
 donate(g,'bread')
 assert.ok(g.base.food>stock)
 assert.equal(g.p.food,30)
 const safety=g.base.safety
 add(g,'fence')
 enter(g,18)
 use(g,'fence')
 assert.equal(g.base.safety,safety)
 assert.equal(g.p.bag.fence,1)
 enter(g,1)
 use(g,'fence')
 assert.equal(g.base.safety,safety+20)
 assert.ok(!g.p.bag.fence)
})

function scene(g,area){
 const s=spots.find(s=>s.id===4*area+1)
 Object.assign(g.p,{zone:s.zone,x:s.x,y:s.y})
 search(g,s)
 assert.ok(g.event)
 return g.event
}

test('通気弁と集音機で観察力を繰り返し稼げず、再訪しても本筋に進める',()=>{
 for(const [area,flag,amount] of [[28,'vent',2],[29,'silent',5]]){
  const g=create({skip:true})
  const before=g.p.observe
  scene(g,area);choose(g,1)
  assert.equal(g.p.observe,before+amount)
  const resumed=restore(pack(g))
  scene(resumed,area);choose(resumed,1)
  assert.equal(resumed.p.observe,before+amount)
  scene(resumed,area);choose(resumed,0)
  assert.equal(resumed.flags[flag],true)
  assert.equal(resumed.searched[4*area+1],true)
 }
})

test('床下から全員を助ける際、備えが十分でも被害が負数にならない',()=>{
 const g=create({skip:true})
 for(const area of [1,10,17,28]){scene(g,area);choose(g,0)}
 g.base.facilities.バリケード=3
 const safety=g.base.safety
 const inlet=scene(g,1)
 assert.equal(inlet.title,'床下の点呼')
 assert.doesNotMatch(inlet.choices[0],/−-/)
 choose(g,0)
 assert.equal(g.rescued,12)
 assert.equal(g.base.safety,safety)
})

test('買い物中の休息で異変の演出や時計が飛ばない',()=>{
 const g=create()
 const before=structuredClone(g)
 assert.match(rest(g),/買い物/)
 assert.deepEqual(g,before)
})

test('工作の可否表示は完成品の重量と所持数上限も考慮する',()=>{
 const ui={
  panel:(_,content)=>content,grid:(_, ...buttons)=>buttons,
  el:()=>({style:{},append(){}}),pic:id=>id,sub:s=>s,
  btn:(_label,_run,_style,id,_name,status)=>({id,status})
 }
 const index=recipes.findIndex(r=>r.id==='hook')
 for(const reason of ['max','weight','ready']){
  const g=create({skip:true})
  for(const id of ['pipe','tape','wire'])add(g,id)
  if(reason==='max')add(g,'hook')
  if(reason==='weight'){add(g,'fuel',10);add(g,'cloth')}
  const list=goods(ui,g,'工作').at(-1)
  const label=list.find(r=>r.id==='hook').status
  assert.equal(label,reason==='ready'?'可':'－',reason)
  const before={...g.p.bag}
  craft(g,index)
  if(reason==='ready')assert.equal(g.p.bag.hook,1)
  else assert.deepEqual(g.p.bag,before)
 }
})
