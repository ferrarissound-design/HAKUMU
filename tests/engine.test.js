import test from 'node:test'
import assert from 'node:assert/strict'
import {create,enter,advance,interact,targets} from '../src/core/game.js'
import {species,monster,combat,drive} from '../src/core/combat.js'
import {choose,add,use,take,drop,items} from '../src/story/index.js'
import {dist} from '../src/core/util.js'
import {path,spots,areaAt,exits,shortcuts} from '../src/world/index.js'
import {killNPC,talk} from '../src/npc/index.js'
import {restore,pack} from '../src/core/save.js'
const game=()=>create({seed:762,skip:true})
function duel(k){
 const g=game()
 enter(g,18);g.p.immune=0;g.monsters=[]
 const m=monster(g,18,k)
 Object.assign(m,{x:309,y:176,cool:0})
 return [g,g.p,m]
}
test('感知・予兆・回避・ガード・無敵・死亡・再開',()=>{
 assert.equal(species.length,8)
 const [g,p,m]=duel(0)
 const tick=keys=>advance(g,keys)
 p.guard=true
 tick({guard:true})
 assert.equal(m.wind,0)
 tick({run:true,x:1})
 assert(m.wind>0)
 assert.equal(p.hp,100)
 m.wind=.02;tick({dodge:true,x:-1})
 assert.equal(p.hp,100)
 Object.assign(p,{x:288,dodge:0,immune:0})
 m.wind=.02;tick({guard:true})
 const hp=p.hp
 assert(hp<100&&hp>93)
 m.wind=.02;tick({})
 assert.equal(p.hp,hp)
 const data=pack(g)
 p.hp=1;p.immune=0;m.wind=.01;tick({})
 assert.equal(p.hp,0)
 const t=g.time;tick({});assert.equal(g.time,t)
 assert.equal(restore(data).p.hp,hp)
})
test('近接の向きと硬直、弾薬消費、耐久度、倒せない遠見',()=>{
 const [g,p,m]=duel(5)
 add(g,'axe');use(g,'axe')
 drive(g,{x:-1,attack:true},.03,.05)
 assert.equal(m.hp,76)
 drive(g,{x:1,attack:true},.03,.05)
 assert.equal(m.hp,76)
 p.cool=p.attack=0;p.x=288
 drive(g,{x:1,attack:true},.03,.05)
 assert.equal(m.hp,36);assert.equal(p.dur.axe,items.axe.dur-2)
 add(g,'gun');add(g,'ammo',2);use(g,'gun')
 p.cool=p.attack=0;m.x=388
 const giant=monster(g,18,7);giant.x=336;giant.y=p.y
 drive(g,{x:1,attack:true},.03,.05)
 assert(m.hp<=0);assert.equal(p.bag.ammo,1);assert.equal(giant.hp,999)
})
test('灯喰いの感光性と、足元の投棄音に向かう反響獣',()=>{
 const [g,p,m]=duel(3)
 m.x=399
 combat(g,.03,.05);assert.equal(m.alert,0)
 p.light=true;combat(g,.03,.05);assert(m.alert>0)
 const [h,q,b]=duel(0)
 q.x=361;drop(h,'water',1);q.x=231
 const old=b.x;combat(h,.03,.05)
 assert(b.x>old);assert.equal(q.bag.water,undefined)
})
test('完全保存、死亡と消費の維持、乱数復元、破損と将来版の拒否',()=>{
 const g=game()
 for(let i=0;i<300;i++)advance(g,{x:1})
 killNPC(g,g.npcs[9],'負傷');take(g,'water');talk(g,g.npcs[0],'励ます')
 interact(g,spots[0])
 const record=pack(g),b=restore(record)
 assert.equal(b.p.bag.water,undefined)
 assert.equal(b.npcs[9].hp,0)
 assert.equal(b.npcs[0].memory.at(-1).text,'励ましてくれた')
 for(const a of [b,g]){
  choose(a,0)
  for(let j=0;j<120;j++)advance(a,{y:-1})
 }
 assert.deepEqual(JSON.parse(pack(g).data),JSON.parse(pack(b).data))
 assert.throws(()=>restore({...record,data:'{}'}))
 assert.throws(()=>restore({...record,data:'{'}))
 assert.throws(()=>restore({...record,version:88}))
 assert.equal(restore({...record,version:1}).seed,g.seed)
})
test('資料を読むと隠し通路を移動操作で利用できる',()=>{
 const g=game()
 interact(g,spots[0]);choose(g,0)
 const a=shortcuts(g).find(s=>s.area===1)
 assert(a)
 Object.assign(g.p,{x:a.x,y:a.y})
 assert(targets(g).some(t=>t.secret))
 interact(g,a)
 assert.equal(areaAt(g.p).id,a.to)
})
// Only issue fixed-step movement and interaction commands. No party or teleport.
test('入店から家族との再会まで通常の歩行、探索、戦闘回避で進む',()=>{
 const g=create({seed:162,difficulty:0})
 const p=g.p
 function walkTo(goal){
  const route=path(p,goal)
  assert(route.length)
  for(const pt of route){
   for(let n=0;n<40;n++){
    const dx=pt.x-p.x,dy=pt.y-p.y
    if(Math.hypot(dx,dy)<1.7)break
    advance(g,{x:dx,y:dy})
    assert.ok(p.hp>0)
   }
   if(targets(g).includes(goal))break
  }
  assert(targets(g).includes(goal),goal.name+' '+dist(p,goal))
  interact(g,goal)
  if(g.event)choose(g,0)
 }
 for(let i=0;i<1150;i++)advance(g)
 assert(g.started)
 for(const id of [18,20,22,23,27]){
  const gate=exits.find(e=>areaAt(e).id===areaAt(p).id&&e.to===id)
  walkTo(gate);assert.equal(p.zone,id)
 }
 for(const id of [108,109,109])walkTo(spots.find(s=>s.id===id))
 assert.equal(g.ending,5)
})
