import test from 'node:test'
import assert from 'node:assert/strict'
import {remember,relay} from '../src/npc/social.js'
import {create} from '../src/core/game.js'
import {dist} from '../src/core/util.js'
import {talk,propose,topics,vote,tickNPC} from '../src/npc/index.js'
import {add,weight,capacity,take} from '../src/story/items.js'
import {spawn} from '../src/world/index.js'

const setup=()=>create({skip:true,seed:123})
function recruit(g,n){
 n.trust=90
 talk(g,n,'同行を依頼する')
 assert(n.party)
}
test('同行者と別れて重量超過中の交換は品物を失わない。荷物を減らせば再試行できる',()=>{
 const g=setup(),n=g.npcs[0]
 recruit(g,n)
 add(g,'tape')
 add(g,'timber',12)
 add(g,'sheet',4)
 talk(g,n,'同行を依頼する')
 assert(weight(g)>capacity(g))
 const bag={...g.p.bag}
 assert.match(talk(g,n,'取引する'),/空き/)
 assert.deepEqual(g.p.bag,bag)
 take(g,'sheet',4)
 assert.match(talk(g,n,'取引する'),/天然水/)
 assert.equal(g.p.bag.water,bag.water+1)
 assert.equal(g.p.bag.tape,undefined)
 assert.match(talk(g,n,'取引する'),/品切れ/)
})
test('同行解除後は拠点でも隠密の指示が解除される',()=>{
 const g=setup(),n=g.npcs[0]
 recruit(g,n)
 n.order='隠密優先'
 tickNPC(g,1/30)
 talk(g,n,'同行を依頼する')
 assert(!n.party)
 assert.notEqual(n.order,'隠密優先')
})
test('救助担当は主人公のそばにいても負傷して待機中の隊員へ向かう',()=>{
 const g=setup(),[n,patient]=g.npcs
 for(const member of [n,patient])recruit(g,member)
 Object.assign(n,{x:g.p.x+4,y:g.p.y,order:'救助'})
 Object.assign(patient,{x:g.p.x+90,y:g.p.y,order:'待機',hp:35})
 const food=g.base.food
 for(let i=0;i<90;i++){
  g.time+=1.6/30
  tickNPC(g,1/30)
 }
 assert(dist(n,patient)<38)
 assert(patient.hp>35)
 assert.equal(g.base.food,food-1)
})
test('別区画で待機中の負傷者がいても、目の前の対象を救助する',()=>{
 const g=setup(),[n,remote,local]=g.npcs
 for(const member of [n,remote,local])recruit(g,member)
 n.order='救助'
 Object.assign(remote,spawn(18),{order:'待機',hp:35})
 Object.assign(local,{x:n.x+12,y:n.y,order:'待機',hp:35})
 tickNPC(g,1/30)
 assert.equal(remote.hp,35)
 assert(local.hp>35)
})
test('食料が一食未満なら救助で備蓄が負にならない',()=>{
 const g=setup(),n=g.npcs[0]
 recruit(g,n)
 n.order='救助'
 g.p.hp=60
 g.base.food=.25
 tickNPC(g,1/30)
 assert.equal(g.base.food,.25)
 assert.equal(g.p.hp,60)
})
test('説得後に同行者となった人の賛成の約束は次の議題に持ち越さない',()=>{
 const g=setup(),n=g.npcs[0]
 propose(g,topics[0])
 n.trust=90
 talk(g,n,'説得する')
 assert(n.convinced)
 recruit(g,n)
 vote(g,true)
 assert(!n.convinced)
})
test('撤退路確保の可決は整備した避難経路を格下げしない',()=>{
 for(const level of [0,3]){
  const g=setup()
  g.base.facilities.避難経路=level
  propose(g,topics[6])
  for(const n of g.npcs){
   n.trust=90
   talk(g,n,'説得する')
  }
  assert.match(vote(g,true),/可決/)
  assert.equal(g.base.facilities.避難経路,Math.max(1,level))
 }
})

test('主人公の名前を含む目撃談は、盗難の噂と取り違えない',()=>{
 const g=create({name:'持ち出し',skip:true}),[a,b,c]=g.npcs
 const text=g.p.name+'が反響獣を倒した'
 remember(g,a,text,[-1],{安心:12},6)
 assert.equal(relay(g,a,b),text)
 assert.equal(relay(g,b,c),text)
})

test('盗難の証言は人づてになっても関係者への疑念を生む',()=>{
 const g=setup(),[a,b,c,suspect]=g.npcs
 a.traits.倫理観=80
 remember(g,a,'在庫の件',[suspect.id],{},7,'theft')
 relay(g,a,b);relay(g,b,c)
 assert(b.relations[suspect.id].疑念>10)
 assert(c.relations[suspect.id].疑念>10)
})
