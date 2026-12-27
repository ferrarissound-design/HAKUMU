import test from 'node:test'
import assert from 'node:assert/strict'
import {initNPC,killNPC,tickNPC,talk,propose,topics,vote,remember} from '../src/npc/index.js'
import {relay} from '../src/npc/social.js'
import {canMove,spawn} from '../src/world/index.js'
const setup=()=>{
 const g={rng:83140,time:840,difficulty:1,log:[],weather:0,monsters:[],started:true,
  p:{...spawn(1),negotiate:10,trust:50},base:{food:122,water:130,morale:70,safety:80,clean:80,power:100,facilities:{}}}
 initNPC(g)
 return g
}
function run(g,ticks){
 for(let i=0;i<ticks;i++){
  g.time+=4
  tickNPC(g,2.5,4)
  for(const n of g.npcs)assert(canMove(n,n.x,n.y))
 }
}
test('指示なしで移動、飲食、感情変化、派閥形成、議決',()=>{
 const g=setup(),n=g.npcs[0],before=structuredClone(n)
 assert.equal(g.npcs.length,30)
 for(const b of g.npcs){
  assert.equal(Object.keys(b.relations).length,29)
  assert.equal(Object.keys(b.traits).length,20)
  assert.equal(Object.keys(b.feel).length,13)
 }
 run(g,250)
 assert(g.stats.tasks>100)
 assert.notEqual(n.y,before.y)
 assert.notDeepEqual(n.feel,before.feel)
 assert(g.base.food<122&&g.base.water<130)
 assert(g.npcs.some(n=>n.faction!=='無所属'))
 assert.notDeepEqual(g.npcs.map(n=>n.relations),setup().npcs.map(n=>n.relations))
 assert(g.log.some(m=>m.kind==='vote'))
 assert.equal(g.stats.stuck,0)
})
test('重い記憶は残る。伝聞は本人が直接見た出来事に変わらない',()=>{
 const g=setup(),[a,b,c]=g.npcs
 const memory=remember(g,a,'携帯電話の持ち主に会った',[a.id],{希望:10},9)
 for(let i=0;i<80;i++)remember(g,a,'小休止',[],{},1)
 assert(a.memory.includes(memory)&&a.memory.length<=32)
 relay(g,a,b);relay(g,b,c)
 const copy=c.memory.at(-1)
 assert.equal(copy.id,memory.id)
 assert.deepEqual(copy.via,[a.id,b.id,c.id])
 assert(copy.confidence<100)
 assert.equal(relay(g,c,a),undefined)
})
test('信頼する人の死が目撃者に残る。死亡処理は冪等',()=>{
 const g=setup(),[a,b]=g.npcs
 Object.assign(a,spawn(1));Object.assign(b,spawn(1))
 killNPC(g,b,'事故')
 assert(a.feel.悲しみ>70)
 killNPC(g,b,'別の死因')
 run(g,12)
 assert.equal(b.hp,0);assert.equal(b.death,'事故')
})
test('会議の前に説得でき、投票が運営方針を変える',()=>{
 const g=setup()
 propose(g,topics[0])
 for(const n of g.npcs){n.trust=95;talk(g,n,'説得する')}
 vote(g,true)
 assert(g.laws[0])
 assert(!g.meeting)
})
test('経路途絶から別行動に復帰する',()=>{
 const g=setup(),n=g.npcs[0]
 n.stage='travel';n.timeout=g.time-1;n.path=[{x:n.x+100,y:n.y}]
 run(g,1);assert.equal(n.stage,'rest')
 run(g,20);assert(Object.keys(n.scores).length>20)
})
test('同じシードで再現できる',()=>{
 const a=setup(),b=setup()
 run(a,200);run(b,200)
 assert.deepEqual(a,b)
})
test('人物名や数字の置換なしで、状況への応答が千通り以上',()=>{
 const g=setup()
 const answers=new Set()
 g.base.power=0;g.base.food=12;g.base.safety=40
 g.meeting={topic:'外出禁止'}
 for(const n of g.npcs){
  n.hp=50;n.trust=75;n.hunger=n.thirst=42;n.feel.疲労=70;n.feel.悲しみ=42
  for(let i=0;i<450;i++){
   g.time=i%2?1350:240;g.weather=3+i%3
   const old=n.said
   const text=talk(g,n,'状況を聞く')
   assert.notEqual(text,old)
   answers.add(text.replace(/[0-9０-９]/g,''))
  }
 }
 assert(answers.size>=1000, String(answers.size))
})
test('入店位置の正面が空き、近くに声をかけられる店長がいる',()=>{
 const g=setup()
 const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 assert(d(g.npcs[0],g.p)<=31)
 for(const a of g.npcs){
  assert(canMove(a,a.x,a.y))
  for(const b of [g.p,...g.npcs])if(a!==b)assert(d(a,b)>=28)
 }
})
test('同行者の経路回復時も識別番号と職業を引き継ぐ',()=>{
 const g=setup(),n=g.npcs[0]
 Object.assign(g.p,{id:-1,job:'会社員',zone:18,x:20,y:20})
 n.party=true
 // 固定点のテスト用乱数で、周囲の候補がすべて場外になる状況を作る
 g.rng=0
 tickNPC(g,1/30,1/30*1.6)
 assert.equal(n.id,0);assert.equal(n.job,'店長')
 assert.equal(n.zone,18)
})
import {caucus,diplomacy,factions} from '../src/npc/social.js'
test('共同防衛の交渉で備蓄を融通し、小勢力が合流する',()=>{
 const g=setup(),[a,b,c,d,e,f]=g.npcs
 for(const n of [a,b,c,d,e,f]){
  n.faction=[a,b,c].includes(n)?factions[1]:factions[2]
  n.cache=0
  for(const r of Object.values(n.relations))r.信頼=85
 }
 a.cache=1;a.traits.協調性=90;g.base.food=7
 caucus(g);diplomacy(g)
 assert.equal(g.pact[a.faction],f.faction)
 assert.equal(g.base.food,8)
 for(const n of [e,f])n.faction=a.faction
 d.traits.支配欲=20;d.traits.協調性=80
 g.time+=370;caucus(g);diplomacy(g)
 assert.equal(d.faction,a.faction)
 assert(d.memory.some(m=>m.text.includes('合流')))
})
test('喉が渇き、共有の水がなければ先に物資を探す',()=>{
 const g=setup(),n=g.npcs[0]
 g.base.water=0;n.thirst=80;n.next=g.time
 tickNPC(g,.1)
 assert.deepEqual(n.plan,['物資の確保','給水'])
 assert.equal(n.action,'物資の確保')
})
