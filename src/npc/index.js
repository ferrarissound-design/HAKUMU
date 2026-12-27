import {cast} from './cast.js'
import {affect,bond,remember,relay,alive,factions,caucus,diplomacy,align,propose,topics,vote} from './social.js'
import {rand,clamp,log,pick,dist} from '../core/util.js'
import {spawn,path,canMove,move,spots,areaAt,visible} from '../world/index.js'
export {cast,factions,topics,propose,vote}
export {lead} from './social.js'
export {commands,talk} from './talk.js'

const without='無所属'
const origins=[1,3,1,2,2,1,4,8,3,5,4,9,6,7,1,3,8,7,9,7,7,6,6,7,15,5,4,8,1,9]
// Keep the middle lane clear on entry. The manager is within interaction range.
const arrivals=[[30,-6],[-61,-15],[141,21],[88,-20],[-127,14]]
function arrival(c){
 const section=origins[c.id],a=spawn(section)
 const ordinal=origins.slice(0,c.id).filter(id=>id===section).length
 const [dx,dy]=arrivals[ordinal]
 return {zone:a.zone,x:a.x+dx,y:a.y+dy}
}
const emotions='怒り 恐怖 悲しみ 絶望 希望 安心 不信感 罪悪感 嫉妬 孤独感 感謝 緊張 疲労'.split(' ')
const jobsAt={見張り:1,巡回:15,物資整理:10,物資の確保:8,修理:12,清掃:14,補強:1,治療:11}
export const jobs=Object.keys(jobsAt)
const aptitude=['護衛','巡回','整理','配給','修理','管理','補強','治療']
const social=['会話','情報交換','相談','説得','口論','勧誘']
const routine=['売り場の案内','伝票の確認','品出し','レジ打ち','会計','巡回']
function near(g,center){
 for(let i=0;i<10;i++){
  const x=center.x+Math.round((rand(g)-.5)*124),y=center.y+Math.round((rand(g)-.5)*55)
  if(canMove(center,x,y))return {zone:center.zone,x,y}
 }
 return {zone:center.zone,x:center.x,y:center.y}
}
export function initNPC(g){
 g.p.faction=without
 Object.assign(g,{incident:0,history:[],leader:0,laws:{},meeting:null,autoFeed:true,
  stats:{social:0,rumours:0,fail:0,stuck:0,tasks:0},survey:g.time+30,reserve:130-g.difficulty*22})
 g.npcs=cast.map(c=>{
  const relations={}
  for(const b of cast)if(c!==b){
   const friend=c.link===b.id
   const trust=Math.round(29+rand(g)*30+(friend?38:0))
   relations[b.id]={信頼:trust,好意:trust,尊敬:30+b.traits.カリスマ性/3,恐怖:2,敵意:4,恩義:0,疑念:10}
  }
  const feel=Object.fromEntries(emotions.map(k=>[k,Math.floor(rand(g)*12)]))
  feel.希望+=38;feel.安心+=36
  const stash=rand(g)<.1
  return {...c,traits:{...c.traits},secret:c.secret+(stash?'。…それと、予備の食事を持っています。':''),cache:+stash,
   ...arrival(c),dir:c.id===0?'left':c.id===14?'up':'down',hp:100,hurt:0,attack:0,party:false,missing:false,aidReady:0,order:'ついてこい',
   moving:false,action:routine[c.id]||'買い物',reason:'いつもの午後',memory:[],scores:{},path:[],stage:'rest',
   next:g.time+(c.id===0?33:4)+rand(g)*13,last:g.time,trust:Math.floor(35+rand(g)*22-g.difficulty*3),feel,relations,
   faction:without,personal:false,met:false,cool:{},hunger:rand(g)*24,thirst:rand(g)*20}
 })
 caucus(g)
}
export function killNPC(g,n,cause){
 if(n.death)return
 Object.assign(n,{hp:0,death:cause,deathTime:g.time,party:false,missing:false,moving:false,path:[],action:'死亡'})
 log(g,n.name+' 死亡（'+cause+'）','death')
 g.base.morale=clamp(g.base.morale-7)
 for(const b of g.npcs)if(alive(b)&&dist(n,b)<170&&visible(n,b)){
  const close=b.relations[n.id].信頼>65
  remember(g,b,n.name+'が亡くなった。'+cause,[n.id],{恐怖:20,悲しみ:close?72:22,絶望:close?40:5},10,'death')
  if(close)b.traits.楽観性=clamp(b.traits.楽観性-5)
 }
}
function pulse(g,n,dt,nearby){
 const t=n.traits,e=n.feel,b=g.base
 for(const m of n.memory)m.age=g.time-m.time
 n.memory=n.memory.filter(m=>m.importance>=7||m.age<m.importance*750)
 for(const key of emotions)if(key!=='疲労')e[key]*=Math.exp(-dt/(key==='悲しみ'?1100:450))
 const exert=n.party||['巡回','補強','逃走'].includes(n.action)?1.25:n.age<12?.82:1
 n.hunger=clamp(n.hunger+dt*.049*exert);n.thirst=clamp(n.thirst+dt*.053*exert)
 const loss=(n.hunger>93?.04:0)+(n.thirst>93?.055:0)
 if(loss){
  n.hp-=dt*loss*(1+g.difficulty*.1)
  if(n.hp<=0){killNPC(g,n,n.thirst>93?'脱水':'飢餓');return}
 }
 const friend=nearby.some(x=>n.relations[x.id].信頼>=64)
 const panic=nearby.reduce((max,x)=>Math.max(max,x.feel.恐怖),0)
 affect(n,{疲労:dt*.067*exert,孤独感:friend?-4:dt*.044,安心:friend?dt*.095:0,
  恐怖:dt*(Math.max(0,panic-e.恐怖)*.001+(t.恐怖心-t.勇気+g.weather*8+100-n.hp)*.0006),
  絶望:dt*((n.hunger+n.thirst>120?.08:0)+(100-b.morale)*.00035),
  不信感:dt*(b.food<18?.08:0),希望:dt*(b.morale+t.楽観性)*.0005,怒り:dt*(n.hunger>70?.1:0)})
}
function choose(g,n,nearby){
 const t=n.traits,e=n.feel,b=g.base
 const danger=g.monsters.some(m=>m.hp>0&&dist(m,n)<124&&visible(n,m))
 if(danger)affect(n,{恐怖:28,緊張:20})
 const peer=pick(g,nearby.length?nearby:g.npcs.filter(v=>alive(v)&&v!==n&&v.zone===n.zone&&!v.party))
 const r=peer&&n.relations[peer.id],medic=n.skill==='治療',scarce=Math.max(0,55-Math.min(b.food,b.water))
 const patient=g.npcs.find(x=>alive(x)&&x.hp<75&&x.zone===n.zone)
 const missing=g.npcs.find(x=>x.missing)
 const fears=e.恐怖+e.絶望*.3-t.勇気*.3,defend=n.faction==='籠城派'?18:0
 const canEat=n.cache||g.autoFeed&&b.food>=1
 const crisis=n.memory.filter(m=>m.importance>=7).length
 const scores={
  食事:canEat&&n.hunger>25?n.hunger*1.9:0,給水:g.autoFeed&&b.water>=1&&n.thirst>25?n.thirst*2:0,
  睡眠:e.疲労>45?e.疲労*1.32:0,休憩:e.疲労*.85+e.緊張*.25,
  見張り:t.責任感*.36+t.勇気*.24+defend,巡回:t.好奇心*.46+t.勇気*.18+defend,
  物資整理:t.忍耐力*.52+e.不信感*.2,物資の確保:g.reserve>0?scarce+t.協調性*.52:0,
  治療:patient&&(medic||g.laws[3])?100-patient.hp+t.共感性*.7:0,
  修理:b.power<85?(100-b.power)*.45+t.責任感*.4:0,清掃:(100-b.clean)*.5+t.協調性*.36,補強:(100-b.safety)*.72+defend+t.責任感*.34,
  会話:r?r.好意*.42+e.孤独感*.75:0,情報交換:r?t.好奇心*.47+n.memory.length:0,
  相談:r?e.悲しみ+e.恐怖*.52+t.依存性*.38:0,説得:r?t.カリスマ性*.36+peer.feel.悲しみ*.8:0,
  口論:r?r.疑念+r.敵意*.5+e.怒り+t.攻撃性*.26:0,勧誘:r&&n.faction!==without&&n.faction!==peer.faction?t.支配欲*.48+t.カリスマ性*.27:0,
  隠匿:b.food>=2&&!n.cache&&scarce>0?scarce+t.利己性*.72-t.倫理観*.5+e.不信感*.45:0,
  独断外出:(!g.laws[1]||n.faction==='脱出派'&&t.衝動性>60)&&scarce>12&&!missing&&n.age>15?scarce*.87+t.衝動性*.42+(n.faction==='脱出派'?16:0)-fears*.45:0,
  救助:missing&&n.age>15?t.正義感*.6+t.勇気*.38+(missing.id===n.link?56:0)+(g.laws[7]?30:0)-fears*.35:0,
  逃走:danger?fears+90:0,仲間の捜索:g.npcs[n.link].hp>0&&!nearby.some(x=>x.id===n.link)&&!g.npcs[n.link].party?t.依存性*.52+e.孤独感:0,
  投票の提案:!g.meeting&&g.time>=g.nextVote?t.支配欲*.45+crisis*4+t.正義感*.22:0,
  抗議:b.morale<45?t.正義感*.55+e.不信感+e.怒り:0
 }
 // Work backwards from the most urgent unmet need. The first feasible
 // prerequisite competes with other duties and is rechecked after arrival.
 const need=n.thirst>n.hunger?'給水':'食事'
 n.plan=[]
 if(g.autoFeed&&Math.max(n.thirst,n.hunger)>43){
  n.plan=[need]
  if(!scores[need]){
   const supply=g.reserve>0?'物資の確保':scores.独断外出>0?'独断外出':null
   if(supply){
    n.plan.unshift(supply)
    if(supply==='独断外出'&&e.疲労>65)n.plan.unshift('睡眠')
   }else if(scores.相談)n.plan.unshift('相談')
  }
 }else if(b.safety<50&&n.faction==='籠城派'){
  n.plan=['補強','見張り']
  if(n.action==='補強')n.plan.shift()
 }
 if(n.plan.length&&scores[n.plan[0]]>0)scores[n.plan[0]]+=26
 const pact=g.pact?.[n.faction]
 if(peer&&pact===peer.faction){scores.会話+=14;scores.口論*=.6}
 let best=-1,action='休憩'
 for(const key in scores){
  if(scores[key]<=0||g.time<n.cool[key]){scores[key]=0;continue}
  const bonus=n.skill===aptitude[jobs.indexOf(key)]?16:0
  const value=Math.round(scores[key]+bonus+rand(g)*(12+t.衝動性*.1)+(key===n.action?3:0)+(key===n.request?95:0))
  scores[key]=value
  if(value>best){best=value;action=key}
 }
 n.scores=scores
 n.reason=[n.request===action?'頼まれた仕事':danger?'危険を察知':scarce?'備蓄減少':n.value,action+' '+best,n.faction].join(' ／ ')
 if(n.plan.length)n.reason+='　計画 '+n.plan.join('→')
 n.request=''
 n.target=(social.includes(action)?peer:action==='治療'?patient:action==='仲間の捜索'?g.npcs[n.link]:action==='救助'?missing:null)?.id??-1
 n.action=action
 const dest=g.npcs[n.target]
 if(dest&&dest.zone===n.zone&&dest!==n)return near(g,dest)
 const area=jobsAt[action]||({食事:8,給水:8,睡眠:11,独断外出:1,救助:1,逃走:11,投票の提案:3,抗議:3,隠匿:8})[action]
 return area?pick(g,spots.filter(s=>s.area===area)):near(g,n)
}
function finish(g,n){
 const action=n.action,a=g.npcs[n.target],b=g.base
 const skilled=n.skill===aptitude[jobs.indexOf(action)],rate=skilled?2:1
 const dose=g.laws[0]?.7:1
 if(action==='食事'){
  if(n.cache){n.cache--;n.hunger=clamp(n.hunger-32)}
  else if(g.autoFeed&&b.food>=dose){b.food-=dose;n.hunger=clamp(n.hunger-dose*37)}
 }else if(action==='給水'&&g.autoFeed&&b.water>=1){b.water--;n.thirst=clamp(n.thirst-39)}
 if(social.includes(action)&&a&&alive(a)&&dist(a,n)<110){
  const fight=action==='口論'
  const words=relay(g,n,a)
  if(fight){
   remember(g,n,a.name+'と言い争った',[n.id,a.id],{怒り:-18,罪悪感:6},4)
   remember(g,a,n.name+'に責められた',[a.id,n.id],{不信感:14,怒り:9},5)
   log(g,n.name+'と'+a.name+'が口論。'+(words||'互いに譲らず'),'social')
   g.stats.social++;b.morale=clamp(b.morale-2)
  }else{
   affect(n,{孤独感:-22,怒り:-8,悲しみ:-8})
   affect(a,{安心:12,悲しみ:-8,感謝:4})
   b.morale=clamp(b.morale+.15)
   if(action==='勧誘')align(g,a,n)
  }
  bond(n,a,{信頼:fight?-9:4,敵意:fight?7:-5,好意:fight?-9:4,疑念:-6})
  bond(a,n,{信頼:fight?-6:3,尊敬:fight?-4:2,恐怖:fight?7:-1})
  if(dist(g.p,n)<118&&!g.observer)log(g,n.name+'「'+(words||n.line)+'」','speech')
 }
 if(action==='睡眠'||action==='休憩')affect(n,{疲労:action==='睡眠'?-60:-23,緊張:-18})
 if(action==='治療'&&a&&alive(a)&&dist(n,a)<110&&a.thirst<93&&a.hunger<93){
  a.hp=clamp(a.hp+rate*9)
  if(a!==n){bond(a,n,{恩義:20,信頼:13,尊敬:9});remember(g,a,n.name+'が手当てしてくれた',[a.id,n.id],{感謝:22},8)}
 }
 if(action==='補強'||action==='巡回'||action==='見張り')b.safety=clamp(b.safety+(action==='補強'?1:.14)*rate)
 if(action==='清掃')b.clean=clamp(b.clean+rate*1.4)
 if(action==='修理'&&b.fuel>0)b.power=clamp(b.power+rate)
 if(action==='物資整理')b.clean=clamp(b.clean+.2*rate)
 if(action==='物資の確保'&&g.reserve>0){
  g.reserve--;b.food+=1+(b.facilities.食料倉庫||0)*.25;b.water++
 }
 if(action==='隠匿'&&b.food>=2&&!n.cache){
  b.food-=2;n.cache=2;g.stats.social++
  remember(g,n,'食料を隠した',[n.id],{罪悪感:n.traits.倫理観/3},5)
  const w=g.npcs.find(x=>x!==n&&alive(x)&&dist(x,n)<105&&visible(n,x))
  if(w){
   remember(g,w,n.name+'が在庫を持ち出した',[n.id,w.id],{不信感:28,怒り:22},8,'theft')
   bond(w,n,{疑念:42,信頼:-23,敵意:12})
   log(g,w.name+'「棚から二つ減ってる」','social')
   if(!g.meeting)propose(g,topics[4],w.id)
  }
 }
 if(action==='独断外出'){
  n.missing=true;n.away=g.time+140
  log(g,n.name+'が単独で食料を探しに出た','social')
 }
 if(action==='救助'&&a?.missing){
  a.missing=false;bond(a,n,{信頼:45,恩義:70})
  remember(g,a,n.name+'が迎えに来た',[n.id,a.id],{感謝:60,安心:40},10)
  log(g,n.name+'が'+a.name+'を連れ戻した','social')
  g.stats.social++
 }
 if((action==='投票の提案'||action==='抗議')&&!g.meeting&&g.time>=g.nextVote){
  propose(g,action==='抗議'?topics[8]:b.food<25&&!g.laws[0]?topics[0]:pick(g,topics),n.id)
  g.nextVote=g.time+420
 }
 n.cool[action]=g.time+(['食事','給水','逃走'].includes(action)?6:82)
 n.stage='rest';n.next=g.time+(action==='睡眠'?230:14+rand(g)*28)
 n.moving=false
 g.stats.tasks++
}
export {remember}
function walk(n,budget){
 while(n.path.length&&budget>.001){
  const {x,y}=n.path[0],dx=x-n.x,dy=y-n.y,d=Math.hypot(dx,dy)
  if(!d){n.path.shift();continue}
  n.dir=Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up'
  const scale=Math.min(1,budget/d)
  if(!move(n,dx*scale,dy*scale))return false
  budget-=d;n.moving=true
  if(Math.hypot(x-n.x,y-n.y)<.001)n.path.shift()
 }
 return true
}
function accompany(g,n,dt){
 const p=g.p
 if(g.time>=n.last+35){
  pulse(g,n,g.time-n.last,g.npcs.filter(b=>b!==n&&alive(b)&&dist(b,n)<100));n.last=g.time
  if(!alive(n))return
  if(g.autoFeed&&n.hunger>35&&g.base.food>=1){n.hunger-=35;g.base.food--}
  if(g.autoFeed&&n.thirst>35&&g.base.water>=1){n.thirst-=35;g.base.water--}
 }
 if(n.order==='待機'){n.path=[];n.action=n.order;n.lastOrder=n.order;return}
 n.follow=(n.follow||0)-dt
 if(n.follow<=0||n.zone!==p.zone||n.order!==n.lastOrder){
  if(n.order==='撤退'){
   n.party=false;n.order='ついてこい';Object.assign(n,spawn(1));n.path=[];n.next=g.time;n.stage='rest'
   return
  }
  if(n.zone!==p.zone||dist(n,p)>400)Object.assign(n,near(g,p))
  n.follow=.42;n.lastOrder=n.order
  n.action=n.feel.恐怖>88?'逃走':n.order
  n.reason=n.action===n.order?'探索隊の指示':'恐怖で指示に従えない'
  let goal=p
  if(n.action==='周囲を調べる')goal=spots.find(s=>dist(p,s)<108)
  if(n.action==='救助')goal=g.npcs.find(b=>b!==n&&b.party&&b.zone===n.zone&&b.hp<75&&alive(b))||p
  if(n.action==='逃走')goal=spawn(areaAt(n).id)
  n.path=goal&&dist(n,goal)>27&&n.action!=='待機'?path(n,goal):[]
  if(n.action==='救助'&&dist(n,goal)<38&&goal.hp<86&&n.aidReady<=g.time&&g.base.food>=1){
   g.base.food--;goal.hp=clamp(goal.hp+(n.skill==='治療'?20:8));n.aidReady=g.time+180
  }
 }
 // Independent orders must be able to start even while standing beside the player.
 const target=['救助','逃走','周囲を調べる'].includes(n.action)?n.path.at(-1):p
 if(!target)return
 const remaining=Math.hypot(target.x-n.x,target.y-n.y)
 if(remaining>20)walk(n,Math.min(120*dt,remaining-18))
}
function step(g,n,dt){
 n.moving=false
 if(n.hp<=0||n.death)return
 if(n.missing){
  if(g.time>=n.away){
   n.missing=false
   if(rand(g)<(30+g.difficulty*8+g.weather*3-n.traits.判断力*.25-(g.laws[2]?10:0))/100){
    killNPC(g,n,'怪物（単独行動）');return
   }
   const supply=8+(g.laws[2]?7:0)+(n.traits.判断力>=60?3:0)
   g.base.food+=supply;g.base.water+=supply
   log(g,n.name+'が食料と水を持ち帰った　各＋'+supply,'social')
  }else return
 }
 if(n.party){accompany(g,n,dt);return}
 if(n.stage==='travel'){
  if(!walk(n,(n.action==='逃走'?69:32)*dt)||g.time>n.timeout){
   n.path=[];n.stage='rest';g.stats.stuck++;n.next=g.time+2;return
  }
  if(!n.path.length){
   if(g.started&&n.urgent)finish(g,n)
   else {n.stage='rest';n.next=g.time+4+rand(g)*8}
  }
 }
 if(n.stage!=='rest'||g.time<n.next)return
 let goal
 n.urgent=g.started
 if(!g.started){
  n.action=routine[n.id]||({19:'鬼ごっこ',20:'親子の会話'})[n.id]||'商品探し'
  goal=pick(g,spots.filter(s=>s.area===origins[n.id]&&(n.x>spawn(s.area).x)===(s.x>spawn(s.area).x)))
 }else{
  const nearby=g.npcs.filter(b=>b!==n&&alive(b)&&dist(b,n)<130)
  pulse(g,n,g.time-n.last,nearby);n.last=g.time
  if(!alive(n))return
  align(g,n)
  goal=choose(g,n,nearby)
 }
 if(goal.id!==undefined){
  const x=goal.x+(n.id%5-2)*14,y=goal.y+(n.id%2)*12
  if(canMove(n,x,y))goal={zone:n.zone,x,y}
 }
 n.path=path(n,goal)
 if(!n.path.length&&dist(n,goal)>2){
  g.stats.fail++;n.next=g.time+8;n.action='休憩';return
 }
 n.stage='travel';n.timeout=g.time+230
}
export function tickNPC(g,dt){
 if(g.started&&g.nextVote==null)g.nextVote=g.time+100
 if(g.meeting&&g.time>=g.meeting.until)vote(g,null)
 for(const n of g.npcs)step(g,n,dt)
 if(g.started&&g.time>=g.survey){
  const b=g.base
  if(g.history.at(-1).time+170<=g.time){
   caucus(g)
   diplomacy(g)
   g.history.pop()
   caucus(g)
  }
  // 雨脚が強い日には園芸・設備の担当が予備の受水槽を満たす。
  if((g.weather===2||g.weather===3)&&b.clean>30&&g.npcs.some(n=>alive(n)&&!n.party&&['栽培','修理'].includes(n.skill))){
   b.water=Math.max(b.water,Math.min(70,b.water+(g.weather===3?1.5:.7)))
  }
  if(b.food<10||b.water<10)b.morale=clamp(b.morale-1)
  if(!g.stats.depleted&&b.food<1)g.stats.depleted=g.time
  g.survey=g.time+30
 }
}
