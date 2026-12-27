import {initNPC,tickNPC,remember,killNPC} from '../npc/index.js'
import {initStory,tickStory,search} from '../story/index.js'
import {areas,areaAt,spawn,spots,exits,visible,shortcuts,canMove} from '../world/index.js'
import {combat,drive,initMonsters,monster} from './combat.js'
import {rand,clamp,sound,pick,dist,log,weather} from './util.js'

export function create({name='ユウゴ',seed=1,difficulty=1,skip=false,observer=false,debug=false}={}){
 const p={id:-1,name,age:38,...spawn(1),dir:'down',hp:100,stamina:100,mind:100,food:100,water:100,fatigue:0,wound:0,battery:100,light:false,observe:10,negotiate:10,trust:50,moving:false,running:false,guard:false,attack:0,dodge:0,hurt:0}
 const base={food:150-28*difficulty,water:160-30*difficulty,power:100,fuel:100,safety:80,clean:80,morale:70,facilities:{}}
 const g={seed,rng:seed>>>0||1,time:840,seconds:0,difficulty,weather:0,fog:.6,observer,skip:skip||observer,started:false,debug,log:[],sounds:[],p,base,npcs:[],monsters:[],visited:[1],flags:{},ending:0,forecast:995,raid:1090,timeline:[],saves:0}
 initNPC(g);initStory(g);initMonsters(g)
 if(observer)g.started=true
 return g
}
export function enter(g,id){
 const p=g.p
 if(id>17&&!g.started)return '買い物を済ませよう。'
 if(p.zone<=17&&id>17&&g.laws[1]){
  p.trust=clamp(p.trust-8);log(g,'外出禁止の決議を破った。評判 −8')
 }
 Object.assign(p,spawn(id),{immune:2,attack:0,dodge:0})
 let i=0
 for(const n of g.npcs)if(n.party&&n.order!=='待機'){
  const dx=[-26,26,0][i++]
  // The pipes beside the basement entrance extend to the player's feet.
  const dy=dx===0?26:canMove(p,p.x+dx,p.y)?0:8
  Object.assign(n,{zone:p.zone,x:p.x+dx,y:p.y+dy,path:[],immune:2})
 }
 visit(g);sound(g,'door')
 return areas[id].name
}
function visit(g){
 const a=areaAt(g.p)
 if(!g.visited.includes(a.id)){g.visited.push(a.id);log(g,a.name+'に到着。','explore')}
}
export function targets(g){
 const p=g.p
 return [...exits,...shortcuts(g),...spots,...g.npcs.filter(n=>n.hp>0&&!n.missing)].filter(a=>dist(p,a)<(a.to?36:33)&&visible(p,a)).sort((a,b)=>dist(p,a)-dist(p,b))
}
export function interact(g,target){
 if(target.to){
  const result=enter(g,target.to)
  if(target.secret){
   g.p.fatigue=clamp(g.p.fatigue+3)
   log(g,target.name+'を抜けた。疲労 ＋3','explore')
  }
  return result
 }
 return search(g,target)
}
function raid(g){
 g.raid=g.time+240+rand(g)*160
 const b=g.base
 const guards=g.npcs.filter(n=>n.hp>0&&n.zone===1&&!n.missing&&['見張り','補強','巡回'].includes(n.action))
 const strength=rand(g)*85+g.weather*4+g.difficulty*6
 const defense=b.safety*.84+guards.length*5+(b.facilities.バリケード||0)*5
 if(strength<defense)return
 const area=pick(g,[1,15])
 const msg=areas[area].name+'の戸が外れ、怪物が侵入した。'
 log(g,msg,'combat');sound(g,'glass',spawn(area))
 b.safety=clamp(b.safety-6)
 if(g.p.zone===1&&!g.observer){
  g.monsters=g.monsters.filter(m=>m.zone!==1||m.hp>0)
  if(g.monsters.filter(m=>m.zone===1).length<4)monster(g,area,pick(g,[0,2,3]))
  return
 }
 const people=g.npcs.filter(n=>n.hp>0&&n.zone===1&&!n.missing)
 const guard=pick(g,guards.length?guards:people)
 if(!guard)return
 const holds=guard.traits.勇気+defense>strength+30
 const text=guard.name+(holds?'が戸口を守った。':'が襲われた。')
 log(g,text,'combat')
 if(!holds){
  guard.hp-=24+10*g.difficulty
  if(guard.hp<=0)killNPC(g,guard,'拠点に侵入した怪物')
 }
 for(const n of people)if(n!==guard&&dist(n,guard)<280){
  remember(g,n,text,[guard.id],holds?{安心:18}:{恐怖:28},8)
  if(holds)n.relations[guard.id].信頼=clamp(n.relations[guard.id].信頼+16)
 }
}
export function advance(g,input={},dt=1/30,rate=1){
 if(g.p.hp<=0||g.ending)return
 const dm=dt*1.6*rate
 g.time+=dm;g.seconds+=dt
 if(!g.observer){drive(g,input,dt,dm);visit(g)}
 if(g.started&&g.time>=g.forecast){
  g.forecast=g.time+120+rand(g)*160
  g.weather=Math.floor(rand(g)*6)
  g.fog=clamp([.22,.74,.52,.69,.37,.89][g.weather]+rand(g)*.12,0,1)
  log(g,'天候　'+weather[g.weather],'weather')
  if(g.weather===3)sound(g,'thunder')
 }
 const last=g.log.at(-1)
 tickNPC(g,dt,dm)
 tickStory(g,dt,dm)
 if(g.started&&g.time>=g.raid)raid(g)
 if(!g.observer)combat(g,dt,dm)
 if(last!==g.log.at(-1)){
  for(let i=g.log.length-1;i>=0&&g.log[i]!==last;i--){
   if(!['info','social','weather'].includes(g.log[i].kind))g.timeline.push(g.log[i])
  }
  if(g.timeline.length>200)g.timeline.splice(0,g.timeline.length-200)
 }
}
