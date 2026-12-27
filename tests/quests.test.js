import {test} from 'node:test'
import assert from 'node:assert/strict'
import {create} from '../src/core/game.js'
import {add,choose,search} from '../src/story/index.js'
import {spots} from '../src/world/index.js'
import {request,quest,activeQuests,errands} from '../src/story/quests.js'

test('30人の頼みを該当資料で達成。約束、見届けた仲間、再報告',()=>{
 const g=create({skip:true})
 assert.equal(errands.length,30)
 for(const n of g.npcs){
  n.trust=44
  const peer=g.npcs[n.link]
  Object.assign(peer,{x:n.x,y:n.y,zone:n.zone})
  assert.ok(request(g,n))
  quest(g,n,0)
  assert.equal(n.quest,'active')
  assert.equal(activeQuests(g).length,1)
  const area=errands[n.id][1]
  if(!g.docs.includes(area)){
   search(g,spots.find(s=>s.id===area*4))
   choose(g,0)
  }
  const before=peer.trust
  quest(g,n,0)
  assert.equal(n.personal,true)
  assert.equal(n.quest,'done')
  assert.equal(peer.trust,Math.min(100,before+7))
  assert.ok(peer.memory.at(-1).actors.includes(n.id))
  assert.equal(activeQuests(g).length,0)
  const old=JSON.stringify(g)
  quest(g,n,0)
  assert.equal(JSON.stringify(g),old)
 }
})

test('信頼不足、材料の消費、断った記録、同行者の死亡後',()=>{
 const g=create({skip:true})
 const n=g.npcs[2]
 n.trust=30
 quest(g,n,0)
 assert.ok(!n.quest)
 n.trust=55
 quest(g,n,0)
 quest(g,n,0)
 assert.equal(n.quest,'active')
 add(g,'tape')
 g.npcs[n.link].hp=0
 quest(g,n,0)
 assert.ok(!g.p.bag.tape)
 assert.ok(n.personal)
 const b=g.npcs[4]
 b.trust=60
 quest(g,b,0);quest(g,b,1)
 assert.equal(b.quest,'refused')
 assert.ok(b.trust<60)
 assert.ok(b.memory.at(-1).text.includes('断った'))
})
