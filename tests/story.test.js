import { test } from 'node:test'
import assert from 'node:assert/strict'
import { create } from '../src/core/game.js'
import { spots } from '../src/world/index.js'
import { evidence } from '../src/story/archive.js'
import {
 add, take, store, withdraw, use, wear, build, donate, craft, rest, search, choose, tickStory,
 recipes, items, facilities, scenes, incidents, archive, truth
} from '../src/story/index.js'

const game=()=>create({skip:true,seed:47})
function spot(a,i){
 const s=spots.find(x=>x.id===4*a+i)
 assert.equal(s.area,a)
 return s
}
// Interact at a real spot. Walking, navigation, frame timing and combat have separate tests.
function act(g,a,i=1,choice=0){
 const point=spot(a,i)
 Object.assign(g.p,{zone:point.zone,x:point.x,y:point.y})
 if(!g.visited.includes(a))g.visited.push(a)
 search(g,point)
 assert.ok(g.event?.choices[choice], '選択肢 '+point.name+' / '+choice)
 choose(g,choice)
}
function family(g){
 act(g,27,0);act(g,27)
 assert.equal(g.flags.family,true)
}
function radio(g){
 act(g,16,0)
 act(g,16,1,g.flags.signal?1:0)
 assert.equal(g.flags.verified,true)
 act(g,16,1,g.flags.signal?0:1)
 assert.ok(g.flags.sent>g.time)
 g.time=g.flags.sent
 act(g,16)
}
function clues(g,n){
 for(const a of evidence.slice(0,n))act(g,a,0)
 assert.equal(truth(g),Math.round(100*n/12))
}
function stay(g){act(g,1);act(g,1)}
const routes=[
 g=>{family(g);radio(g)},
 g=>radio(g),
 g=>{act(g,15);act(g,18)},
 g=>act(g,26),
 g=>{family(g);act(g,27)},
 g=>{g.base.morale=12;stay(g)},
 g=>{g.base.safety=3;stay(g)},
 g=>{family(g);act(g,26)},
 g=>{clues(g,6);act(g,28);act(g,30)},
 g=>stay(g),
 g=>act(g,30),
 g=>{
  for(const a of [1,2,3,4,5])act(g,a,0)
  clues(g,12);family(g)
  act(g,28);act(g,29);act(g,23);act(g,30)
 }
]
routes.forEach((walk,i)=>test('結末 '+(i+1)+' / 調査・選択から評価まで',()=>{
 const g=game()
 walk(g)
 assert.equal(g.ending,i+1)
}))

test('異変前の買い物、異変、持ち物なし・仲間死亡時の進行',()=>{
 const g=create()
 search(g,spot(1,1));search(g,spot(2,1))
 assert.equal(g.flags.paid,true)
 for(let i=1;i<=38;i++){
  g.seconds=i;tickStory(g,1,1.6)
  if(i===14)assert.equal(g.base.power,0)
 }
 assert.equal(g.started,true)
 assert.ok(g.base.power)
 for(const n of g.npcs)n.hp=0
 g.p.bag={}
 radio(g)
 assert.equal(g.ending,2)
})
test('同じシードの物資配置、物資が入りきらない場合の再調査',()=>{
 const g=game()
 assert.deepEqual(g.loot,game().loot)
 assert.notDeepEqual(g.loot,create({seed:92}).loot)
 const k=spot(4,2)
 add(g,'fuel',11);add(g,'cloth',6)
 assert.equal(search(g,k).includes('空き不足'),true)
 assert.equal(g.loot[k.id][0],'hammer')
 take(g,'fuel',10)
 search(g,k)
 assert.ok(g.searched[k.id])
 assert.equal(g.p.bag.hammer,1)
 use(g,'hammer');wear(g,'hammer')
 store(g,'hammer')
 assert.equal(g.p.weapon,'')
 withdraw(g,'hammer')
 assert.equal(g.p.dur.hammer,items.hammer.dur-1)
 use(g,'hammer')
 while(g.p.dur.hammer)wear(g,'hammer')
 assert.equal(g.p.weapon,'')
 assert.ok(!g.p.bag.hammer)
})
test('全レシピ・設備の材料消費、譲渡・休息',()=>{
 assert.ok(Object.keys(items).length>=60&&recipes.length>=25)
 for(const [i,r] of recipes.entries()){
  const g=game();g.p.bag={}
  craft(g,i);assert.deepEqual(g.p.bag,{})
  for(const [id,n] of Object.entries(r.needs))assert.equal(add(g,id,n),n)
  craft(g,i);assert.deepEqual(g.p.bag,{[r.id]:1})
  use(g,r.id)
 }
 for(const [name,f] of Object.entries(facilities)){
  const g=game();g.p.bag={}
  const level=g.base.facilities[name]
  for(const [id,n] of Object.entries(f.needs))assert.equal(add(g,id,n),n)
  build(g,name)
  assert.equal(g.base.facilities[name],level+1)
  assert.deepEqual(g.p.bag,{})
 }
 const g=game(), before=g.base.food
 donate(g,'bread');assert.ok(g.base.food>before)
 rest(g);assert.equal(g.sleep,120)
})
test('全調査記録、現場の決断、重複しない時間イベント、セーブ中の選択状態',()=>{
 const g=game()
 assert.ok(Object.keys(scenes).length+incidents.length+6>=40)
 for(let i=1;i<=30;i++){
  assert.ok(archive[i])
  act(g,i,0)
  search(g,spot(i,0));assert.equal(g.event,null)
 }
 assert.equal(truth(g),100)
 for(const a of Object.keys(scenes))for(const choice of [0,1])act(game(),+a,1,choice)
 g.p.zone=1
 const seen=new Set()
 while(g.incidents.length){
  g.time=g.nextAt
  tickStory(g,.1,.16)
  assert.ok(g.event)
  seen.add(g.event.title)
  const loaded=JSON.parse(JSON.stringify(g))
  assert.equal(choose(g,0),choose(loaded,0))
  assert.deepEqual(g.base,loaded.base)
 }
 assert.equal(seen.size,incidents.length)
})

test('配給の自動手動切り替え、手動配給の消費と生存条件',async()=>{
 const {ration}=await import('../src/story/items.js')
 const g=game(),n=g.npcs[0],r=g.base.food
 n.hunger=60
 ration(g,n,'food')
 assert.equal(g.base.food,r)
 g.autoFeed=false
 ration(g,n,'food')
 assert.equal(g.base.food,r-1)
 assert.equal(n.hunger,23)
 n.hp=0
 ration(g,n,'food')
 assert.equal(g.base.food,r-1)
})
