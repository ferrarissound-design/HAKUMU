import {rand,clamp,sound,dist,pick,log} from './util.js'
import {move,canMove,visible,path,spawn,areaAt,exits} from '../world/index.js'
import {wear,items,take} from '../story/items.js'
import {killNPC,remember} from '../npc/index.js'

export const species=[
 ['反響獣','足音に耳骨を向ける。走らず、防御姿勢で足を運べ。',55,44,27,165,16],
 ['白糸','白い繊維が張られた巣で待ち伏せる。光を当て離れよう。',35,19,44,92,9],
 ['残響人','知人の声を真似て呼び、背後に回る。先にこちらから近づくと怯む。',50,38,28,160,13],
 ['灯喰い','光に群れる飛翔体。消灯してやり過ごせる。',24,65,24,225,11],
 ['這根','地表で通路を塞ぐ根。動きは鈍いが広範囲を薙ぐ。手斧が効く。',90,10,40,70,14],
 ['鏡殻','動かぬ間は風景を写す。光を当てると殻が割れやすい。',76,33,26,65,19],
 ['夜渡り','夜半に他の生物を狩る。夜明けを待て。',135,47,41,185,26],
 ['遠見','街の輪郭に重なる影。近くにいる生き物が逃げる。対抗手段はない。',999,7,0,256,0]
].map(([name,desc,hp,speed,range,sight,damage])=>({name,desc,hp,speed,range,sight,damage}))
const vectors={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}
const face=(x,y)=>Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'down':'up'
const cool=(a,keys,dt)=>{for(const k of keys)a[k]=Math.max(0,(a[k]||0)-dt)}
function free(g,id){
 const a=spawn(id),size=a.zone===1?105:141
 for(let i=0;i<35;i++){
  const x=a.x+Math.round((rand(g)-.5)*size*3),y=a.y+Math.round((rand(g)-.5)*size*2)
  if(canMove(a,x,y)&&Math.hypot(x-a.x,y-a.y)>74)return {zone:a.zone,x,y}
 }
 return a
}
export function monster(g,id,type){
 const a=free(g,id),m={...a,...species[type],type,home:a,temper:.8+rand(g)*.4,dir:'down',moving:false,wind:0,attack:0,hurt:0,cool:1}
 g.monsters.push(m)
 return m
}
export function initMonsters(g){
 g.seen=[];g.migration=g.time+240
 for(const [id,types] of Object.entries({16:[3],17:[1],18:[0,3],19:[5],20:[2,3],21:[0,5],22:[1],23:[2,1],24:[5],25:[0,2,6],26:[4,3,7],27:[2],28:[4,6,1],29:[5,6,3],30:[0,4,1]})){
  for(let i=0;i<types.length;i++){
   if(i&&rand(g)<.32-g.difficulty*.11)continue
   monster(g,+id,types[i])
  }
 }
}
function migrate(g,night){
 g.migration=g.time+240
 for(const m of g.monsters){
  if(m.hp<=0||m.zone===g.p.zone||m.zone===1)continue
  const neighbors=g.monsters.filter(b=>b.hp>0&&b.zone===m.zone&&m!==b)
  const food=neighbors.find(b=>[0,2,3].includes(b.type))
  if(m.type===6&&night&&food){
   food.hp-=24; m.hp=Math.min(m.hp+10,species[6].hp)
   continue
  }
  if([1,4,5].includes(m.type)||m.type===6&&!night)continue
  const crowded=neighbors.some(b=>b.type===7||b.type===6||b.type===m.type&&m.type!==3)
  if(!crowded&&rand(g)>.37)continue
  const doors=exits.filter(e=>e.zone===m.zone&&e.to>=18&&e.to!==g.p.zone)
  if(!doors.length)continue
  m.home=free(g,pick(g,doors).to)
  Object.assign(m,m.home,{wind:0,way:[],target:null,roam:null,alert:0})
 }
}
function strike(g,p){
 const w=items[p.weapon],r=w?.range||24
 if(r>45&&!take(g,'ammo')){log(g,'発光弾がない。');p.cool=.6;return}
 p.range=r;p.attack=.26;p.cool=w?.damage>30?.66:.45;p.stamina-=11
 p.noise=r>45?3:.7
 sound(g,r>45?'glass':'swing')
 const [x,y]=vectors[p.dir]
 p.shot=r>45?{x:p.x+x*r,y:p.y+y*r}:null
 const targets=p.shot?g.monsters.filter(m=>m.zone===p.zone).sort((a,b)=>dist(p,a)-dist(p,b)):g.monsters
 for(const m of targets){
  const d=dist(p,m)
  if(m.hp<=0||d>r+6||m.type===7||!visible(p,m))continue
  if(d>9&&((m.x-p.x)*x+(m.y-p.y)*y)<d*(r>45?.92:.1))continue
  if(p.shot)p.shot={x:m.x,y:m.y}
  m.hp-=(w?.damage||10)*(m.type===4&&p.weapon==='axe'||m.type===5&&p.light?2:1)
  m.hurt=.18;move(m,x*8,y*8);sound(g,'hit',m)
  if(m.type===2||m.hp<=0){m.wind=0;m.cool=.9}
  if(m.hp<=0){
   const msg=p.name+'が'+m.name+'を倒した'
   log(g,msg,'combat');p.observe=clamp(p.observe+1)
   for(const n of g.npcs)if(n.hp>0&&dist(n,p)<145&&visible(n,p)){
    remember(g,n,msg,[-1],{安心:12},6)
    n.trust=clamp(n.trust+3)
   }
  }
  if(p.shot)break
 }
 if(w)wear(g,p.weapon)
}
export function drive(g,input,dt,dm){
 const p=g.p
 cool(p,['attack','cool','dodge','hurt','immune','step','noise','slow','rollCD'],dt)
 let {x=0,y=0}=input
 const len=Math.hypot(x,y)||1
 x/=len;y/=len
 p.moving=false
 if((x||y)&&!p.dodge&&!p.attack)p.dir=face(x,y)
 p.guard=!!input.guard&&!p.dodge&&p.stamina>2
 if(input.dodge&&!p.rollCD&&!p.attack&&p.stamina>=21){
  p.stamina-=21;p.rollCD=.86;p.dodge=.21;p.immune=Math.max(p.immune,.29);p.noise=.5;sound(g,'swing')
 }
 if(input.attack&&g.started&&!p.cool&&!p.dodge&&p.stamina>=11)strike(g,p)
 if(p.dodge)[x,y]=vectors[p.dir]
 p.running=!!(input.run&&(x||y)&&p.stamina>3&&!p.guard&&!p.attack)
 const speed=p.dodge?192:(p.attack?28:p.guard?33:p.running?113:68)*(p.slow?.45:1)
 p.moving=move(p,x*dt*speed,y*dt*speed)
 if(p.moving&&!p.step){
  p.step=p.running?.23:p.guard?.6:.36
  const floor=areaAt(p)
  sound(g,p.running?'run':floor.outdoor?'gravel':[11,23,27].includes(floor.id)?'wood':'walk')
 }
 p.stamina=clamp(p.stamina+dt*(p.running?-14:p.dodge||p.attack?0:15-p.fatigue*.08))
 if(p.light){
  p.battery=clamp(p.battery-dm*.27)
  if(!p.battery){p.light=false;log(g,'電池が切れた。')}
 }
}
function impact(g,m,a){
 if(!a||dist(a,m)>m.range+6||!visible(a,m)||a.immune||a.hp<=0)return
 const p=g.p,def=a===p?a.guard:a.order==='防御優先'
 const hit=Math.ceil(m.damage*[.5,1,1.3,1.65][g.difficulty]*(def?.24:1)*(a===p?1-(items[p.armor]?.armor||0):.8))
 a.hp=clamp(a.hp-hit);a.immune=1.25;a.hurt=.29
 const d=dist(a,m)||1
 move(a,10*(a.x-m.x)/d,10*(a.y-m.y)/d)
 sound(g,'hit',a)
 if(a===p){
  if(def)p.stamina=clamp(p.stamina-9)
  if(p.armor)wear(g,p.armor)
  p.mind=clamp(p.mind-4)
  if(!def&&rand(g)<.2)p.wound=clamp(p.wound+1)
  if([1,4].includes(m.type))p.slow=2
  log(g,m.name+'　−'+hit+' HP','combat')
 }else if(!a.hp)killNPC(g,a,m.name)
}
function steer(m,a,dt,flee){
 let dx=a.x-m.x,dy=a.y-m.y
 if(m.type===2&&!flee&&dist(a,m)>64)dx+=Math.sign(dx||1)*20
 const f=m.speed*dt*m.temper*(flee?-1:1)/(Math.hypot(dx,dy)||1)
 m.dir=face(dx*f,dy*f)
 // Sliding along one axis counts as a move, even when the other is blocked.
 // Check the intended step before moving so a chase can detour around cover.
 if(flee)m.way=null
 if(!m.way?.length){
  if(flee||canMove(m,m.x+dx*f,m.y+dy*f)){m.moving=move(m,dx*f,dy*f);return}
  if(m.routeCD)return
  m.way=path(m,a).slice(0,6);m.routeCD=.6
 }
 const u=m.way?.[0]
 if(!u)return
 const l=Math.hypot(u.x-m.x,u.y-m.y),step=Math.min(1,m.speed*dt/(l||1))
 m.moving=move(m,(u.x-m.x)*step,(u.y-m.y)*step)
 if(step===1||!m.moving)m.way.shift()
}
export function combat(g,dt,dm){
 if(!g.started)return
 const p=g.p,h=g.time/60%24,night=h<5||h>=22
 if(g.time>=g.migration)migrate(g,night)
 const here=g.monsters.filter(m=>m.hp>0&&m.zone===p.zone)
 const team=g.npcs.filter(n=>n.zone===p.zone&&n.hp>0&&!n.missing)
 for(const n of team){
  cool(n,['immune','attack','combatCD','hurt'],dt)
  if(!n.combatCD&&n.order!=='隠密優先'&&n.age>13){
   const m=here.find(b=>b.hp>0&&b.type!==7&&dist(n,b)<30&&visible(n,b))
   if(m){n.attack=.3;n.combatCD=1.45;m.hp-=n.id===6?24:10;m.hurt=.15;sound(g,'swing',n)}
  }
 }
 const scout=team.some(n=>n.party&&['観察','巡回','探索','地理'].includes(n.skill))
 const giant=here.find(b=>b.type===7)
 for(const m of here){
  if(m.hp<=0)continue
  const k=m.type,d=dist(p,m)
  m.moving=false
  cool(m,['attack','hurt','cool','routeCD','voice','alert'],dt)
  if(!g.observer&&d<(scout?228:138)&&visible(p,m)&&!g.seen.includes(k)){
   g.seen.push(k);log(g,(scout?'仲間が察知　':'遭遇　')+m.name+'　'+m.desc,'combat');sound(g,'beast'+k,m)
  }
  if(k===7){
   if(d<210&&!g.observer)p.mind=clamp(p.mind-dm*.38)
   move(m,Math.sin(g.seconds*.13)*7*dt,0);continue
  }
  if(k===6&&!night)continue
  if(m.wind){
   m.wind=Math.max(0,m.wind-dt)
   if(!m.wind){m.attack=.32;m.cool=1.45;impact(g,m,m.target===-1?p:g.npcs[m.target])}
   continue
  }
  if(m.attack||m.hurt)continue
  let target=g.observer?null:p
  for(const n of team)if(!target||dist(m,n)<dist(m,target))target=n
  if(!target)continue
  const l=dist(target,m),reach=m.sight*m.temper*(.76+g.difficulty*.21)
  const decoy=k===0&&g.decoy&&g.decoy.until>g.time&&dist(m,g.decoy)<reach*1.6
  if(decoy&&!target.running&&!target.noise&&l>24){
   m.alert=0
   if(dist(m,g.decoy)>10)steer(m,g.decoy,dt,false)
   continue
  }
  const notice=k===0?(target.noise?reach*1.8:target.running?reach:target.guard?12:target.moving?50:20):
   k===3?(p.light||g.base.power>0&&m.zone===1?reach:20):
   reach*(target.guard?.6:1)*(g.weather===5?1.2:1)
  if(k===2&&!m.voice&&l<200){
   const n=pick(g,g.npcs)
   log(g,'霧の奥で'+n.name+'の声がした。「こっち、早く……」','combat');m.voice=35;sound(g,'beast2',m)
  }
  if(l<notice&&(k===0||visible(m,target)))m.alert=2.1
  const flee=giant&&dist(m,giant)<137?giant:k===1&&p.light&&d<88||k===3&&!p.light&&l>45||m.hp<12&&m.type!==4?target:null
  if(flee)steer(m,flee,dt,true)
  else if(m.alert&&l<=m.range&&visible(m,target)){
   if(!m.cool){
    m.wind=.84-g.difficulty*.1;m.target=target.id;m.dir=face(target.x-m.x,target.y-m.y)
    sound(g,'beast'+k,m)
   }
  }else if(m.alert&&k!==1)steer(m,target,dt,false)
  else if(k===6||k===3||k===2){
   if(m.roam?.zone!==m.zone||dist(m,m.roam)<12)m.roam=free(g,areaAt(m).id)
   steer(m,m.roam,dt*.4,false)
  }
  if(k===4&&d<18)p.slow=.4
 }
}
