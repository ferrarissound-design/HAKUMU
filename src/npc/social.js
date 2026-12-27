import {rand,clamp,log,pick} from '../core/util.js'

export const alive=n=>n.hp>0&&!n.missing
export const factions=['無所属','籠城派','脱出派','排他派','信仰派']
const goals=['各自の判断','防壁の維持','出口の確保','備蓄の囲い込み','集団の祈り']
export const topics=['節約配給','外出禁止','探索隊の支援','負傷者優先','隠匿物資の回収','代表者の選出','撤退路の確保','行方不明者の捜索','代表者の不信任']
export function affect(n,effects){
 for(const key in effects)n.feel[key]=clamp(n.feel[key]+effects[key])
}
export function bond(n,other,values){
 const r=n.relations[other.id]
 if(!r)return
 for(const key in values)r[key]=clamp(r[key]+values[key])
}
export function remember(g,n,text,actors,effect={},importance=4,type='direct'){
 const m={id:++g.incident,time:g.time,text,actors,effect,importance,via:[n.id],confidence:100,type,age:0}
 receive(n,m)
 return m
}
function receive(n,m){
 affect(n,m.effect)
 n.memory.push(m)
 if(n.memory.length>32){
  let index=0,min=Infinity
  n.memory.forEach((v,i)=>{
   const weight=v.importance*Math.exp(-v.age/(600*v.importance))
   if(weight<min){index=i;min=weight}
  })
  n.memory.splice(index,1)
 }
}
export function relay(g,a,b){
 // Each rumour carries the root event id. One telling per listener, no echoes.
 const m=a.memory.findLast(m=>m.importance>=4&&!m.via.includes(b.id)&&!b.memory.some(x=>x.id===m.id))
 if(!m)return
 let confidence=Math.round(m.confidence*(50+b.relations[a.id].信頼/2)/100)
 let text=m.text,actors=m.actors,type=confidence>=65?'testimony':'rumour'
 if(m.type==='theft'&&(a.traits.倫理観<50||a.feel.恐怖>60||m.age>900)){
  const target=g.npcs.filter(n=>alive(n)&&n!==a&&n!==b&&n.id!==actors[0])
   .sort((x,y)=>a.relations[x.id].信頼-a.relations[y.id].信頼)[0]
  if(target&&rand(g)<(a.traits.利己性+a.feel.恐怖)/200){
   text=target.name+'も在庫を持ち出したらしい'
   actors=[target.id];type=a.traits.倫理観<50?'lie':'guess';confidence=Math.min(55,confidence)
  }
 }
 // The report type changes at each retelling. Keep its subject separate from free text.
 const theft=m.type==='theft'||m.theft===true
 const target=g.npcs[actors[0]]
 if(target&&(theft||m.type==='death')){
  if(m.type==='death'&&b.relations[target.id]?.信頼>=65)affect(b,{悲しみ:36,絶望:25})
  else if(m.type!=='death')bond(b,target,{疑念:confidence/4,信頼:-confidence/7,敵意:confidence/8})
 }
 receive(b,{...m,via:[...m.via,b.id],actors,text,type,theft,confidence,effect:{緊張:4}})
 g.stats.rumours++
 return text
}

export function caucus(g){
 const living=g.npcs.filter(alive)
 g.factions=Object.fromEntries(factions.map((f,i)=>{
  const members=living.filter(n=>n.faction===f)
  const count=members.length,support=Math.round(count*100/(living.length||1))
  let sum=0,best=0,leader=null,food=0
  const opinions=Object.fromEntries(factions.map(x=>[x,[]]))
  for(const n of members){
   food+=n.cache
   const others=members.filter(t=>t!==n)
   const respect=others.reduce((s,t)=>s+t.relations[n.id].尊敬,0)/(others.length||1)
   sum+=others.length?others.reduce((s,t)=>s+t.relations[n.id].信頼,0)/others.length:50
   const power=n.traits.カリスマ性+respect+n.feel.希望*.2
   if(power>best){leader=n.id;best=power}
   for(const t of living)if(t!==n){
    const r=n.relations[t.id]
    opinions[t.faction].push(r.信頼-r.敵意)
   }
  }
  if(i&&count&&g.p.faction===f&&g.leader===-1)leader=-1
  const unity=Math.round(sum/(count||1)),influence=Math.round(support*(unity+best/3)/80)
  const stance=Object.fromEntries(factions.filter(x=>x!==f).map(x=>{
   const rel=opinions[x],v=rel.reduce((a,b)=>a+b,0)/(rel.length||1)
   return [x,!rel.length?'中立':v<29?'対立':v>53?'同盟':v>44?'協力':'交渉']
  }))
  if(i&&g.factions?.[f].leader!=null&&leader!==g.factions[f].leader&&leader!=null)
   log(g,f+'の代表は'+(g.npcs[leader]||g.p).name+'に交代','social')
  return [f,{leader:i?leader:null,count,unity,support,influence,food,stance,goal:goals[i]}]
 }))
 if(g.leader!==-1&&!g.npcs[g.leader]?.hp)g.leader=living.sort((a,b)=>b.traits.カリスマ性-a.traits.カリスマ性)[0]?.id??0
 g.history.push({time:g.time,alive:living.length,counts:factions.map(f=>g.factions[f].count)})
 if(g.history.length>256)g.history.shift()
}
export function align(g,n,sponsor){
 if(g.time<960||g.time<n.loyal)return
 const t=n.traits,e=n.feel
 const drives=[115+t.判断力*.4,t.責任感+t.協調性*.65+e.恐怖*.65+e.安心*.4,
 t.好奇心+t.勇気*.7+e.絶望+e.孤独感*.6,
 t.利己性+t.支配欲*.6+e.不信感+e.怒り*.6+(g.base.food<30?32:0),
 t.依存性+t.執着心*.6+e.悲しみ+e.絶望*.4+(n.id===27?80:0)]
 for(const b of g.npcs)if(alive(b)&&b!==n&&b.faction!==factions[0]){
  const r=n.relations[b.id]
  drives[factions.indexOf(b.faction)]+=(r.信頼-r.敵意-44)*(b===sponsor?1.2:.08)
 }
 const f=factions[drives.indexOf(Math.max(...drives))]
 if(f!==n.faction){
  const old=n.faction;n.faction=f;n.loyal=g.time+180
  remember(g,n,old+'から'+f+'へ',[n.id],{安心:4},3)
  if(old!==factions[0])log(g,n.name+'が'+old+'を離れ、'+f+'へ','social')
 }
}
export function propose(g,topic,by=-1){
 if(!topics.includes(topic))return '議題を選んでください。'
 if(!g.started)return 'まだ会議は必要ない。'
 if(g.meeting)return '先に今の議題を採決しよう。'
 if(by===-1&&g.time<g.nextMotion)return '次の議題は前の採決から１時間後に。'
 g.meeting={topic,by,until:g.time+120}
 log(g,(g.npcs[by]||g.p).name+'が提案「'+topic+'」。２時間以内に会議で投票を','vote')
 return '議題を提出した。採決前に個別の説得ができる。'
}
export function lead(g,f){
 if(!factions.includes(f))return '派閥を選ぼう。'
 g.p.faction=f
 caucus(g)
 if(g.leader===-1)return f==='無所属'?'独立して代表を務める。':f+'の代表に就いた。'
 return f+'を支持する。'+propose(g,topics[5])
}
export function vote(g,yes){
 if(!g.meeting)return '議題なし'
 const {by,topic}=g.meeting
 if(by!==-1&&!alive(g.npcs[by])){
  g.meeting=null
  for(const n of g.npcs)n.convinced=false
  log(g,'提案者不在のため議案を取り下げた','vote')
  return '提案者不在のため議案を取り下げた'
 }
 const k=topics.indexOf(topic),voters=g.npcs.filter(n=>alive(n)&&!n.party)
 let count=yes?1:0
 for(const n of voters){
  const t=n.traits,e=n.feel,f=factions.indexOf(n.faction)
  const policy=[g.base.food<40?85:30,e.恐怖+20,t.勇気,t.共感性,t.正義感,t.協調性,
   110-g.base.safety,t.倫理観,100-g.base.morale][k]
  const personal=[-n.hunger*.3,30-t.好奇心*.6,t.好奇心*.25,n.hp<80?40:0,
   -n.cache*35,e.不信感*-.3,t.衝動性*.3,n.link===g.npcs.find(b=>b.missing)?.id?50:0,e.怒り*.6][k]
  const trust=by===n.id?100:by===-1?n.trust*.7+g.p.trust*.3:n.relations[by].信頼
  const ties=g.npcs.filter(b=>b.ballot!==undefined&&b!==n&&n.relations[b.id].信頼>70)
   .reduce((s,b)=>s+(b.ballot?4:-4),0)
  const pressure=[3,1,2,4,1,0,2,4,3][k]===f?15:0
  const bloc=(g.npcs[by]||g.p).faction
  const stance=g.factions[n.faction].stance[bloc]
  const coalition=k===8&&g.leader===-1?0:!f?0:g.pact?.[n.faction]===bloc?18:stance==='対立'?-22:stance==='協力'?7:0
  const incumbent=g.npcs[g.leader]
  const loyalty=k!==8?0:incumbent===n?-100:40-(incumbent?n.relations[incumbent.id].信頼:n.trust)
  n.ballot=n.convinced||(policy+trust+personal+pressure+ties+coalition+loyalty-e.恐怖*.2+rand(g)*20>109)
  if(n.ballot)count++
  else if(by===-1)n.trust=clamp(n.trust-2)
  remember(g,n,topic+'に'+(n.ballot?'賛成':'反対'),[n.id,by],{},2)
 }
 for(const n of g.npcs){
  delete n.ballot
  n.convinced=false
 }
 const total=voters.length+(yes==null?0:1),passed=count*2>total
 if(passed){
  if(k===4)for(const n of voters){g.base.food+=n.cache;n.cache=0}
  else if(k===5)g.leader=by
  else if(k===8)g.leader=voters.filter(n=>n.id!==g.leader).sort((a,b)=>b.traits.カリスマ性-a.traits.カリスマ性)[0]?.id??g.leader
  else if(k===6)g.base.facilities.避難経路=Math.max(1,g.base.facilities.避難経路||0)
  else g.laws[k]=!g.laws[k]
 }
 const result=topic+'　賛成 '+count+'／'+total+(passed?'　可決'+(k in g.laws&&!g.laws[k]?'（解除）':''):'　否決')
 log(g,result,'vote')
 g.nextMotion=g.time+60;g.meeting=null
 caucus(g)
 return result
}

// A pact requires a willing counterpart. Measured affinity remains directional.
export function diplomacy(g){
 if(g.time<(g.parleyAt||0))return
 g.parleyAt=g.time+360
 const eligible=g.npcs.filter(n=>alive(n)&&!n.party)
 const pact={}
 for(const f of factions.slice(1)){
  const group=g.factions[f]
  const members=eligible.filter(n=>n.faction===f)
  if(!members.length)continue
  if(group.unity<39&&members.length>=3){
   const rebel=members.find(n=>n.id!==group.leader&&n.relations[group.leader]?.信頼<38)
   if(rebel){
    const text=f+'が分裂。'+rebel.name+'が代表に反発し離脱'
    rebel.faction=factions[0];rebel.loyal=g.time+480
    remember(g,rebel,text,[rebel.id,group.leader],{怒り:10},6)
    log(g,text,'social');g.stats.social++
    continue
   }
  }
  for(const other of factions.slice(1)){
   const counter=g.factions[other]
   if(f===other||!counter.count)continue
   const stance=group.stance[other],answer=counter.stance[f]
   const opposite=eligible.filter(n=>n.faction===other)
   if(!opposite.length)continue
   const delegate=members.find(n=>n.id===group.leader)||members[0]
   const peer=opposite.find(n=>n.id===counter.leader)||opposite[0]
   if(stance==='対立'){
    bond(delegate,peer,{敵意:5,疑念:3})
    affect(delegate,{不信感:6})
    if((g.lastConflict?.[f]||0)<g.time){
     g.lastConflict??={};g.lastConflict[f]=g.time+720
     log(g,f+'と'+other+'の交渉が決裂。代表間の疑念が深まる','social')
     g.stats.social++
    }
   }else if(['協力','同盟'].includes(stance)&&answer!=='対立'){
    bond(delegate,peer,{信頼:6,尊敬:3})
    if(stance==='同盟'&&['協力','同盟'].includes(answer)&&!pact[f]&&!pact[other]){
     pact[f]=other;pact[other]=f
     if(g.pact?.[f]!==other){
      log(g,f+'と'+other+'が同盟。共同投票と備蓄の融通を決定','social')
      g.stats.social++
     }
     const donor=[...members,...opposite].find(n=>n.cache&&n.traits.協調性>45)
     if(donor&&g.base.food<30){
      donor.cache--;g.base.food++;g.base.morale=clamp(g.base.morale+2)
      remember(g,donor,'両派の備蓄を融通した',[donor.id],{希望:12},4)
     }
     // Equal partners stay independent. A tiny partner can dissolve by consent.
     const small=members.length<opposite.length?members:opposite
     if(small.length<=2&&Math.max(members.length,opposite.length)>=small.length*3&&
       small.every(n=>n.traits.協調性>n.traits.支配欲&&n.feel.不信感<35)){
      const from=small[0].faction,to=from===f?other:f
      const msg=from+'が共同防衛のため、'+to+'に合流'
      for(const n of small){
       n.faction=to;n.loyal=g.time+720
       remember(g,n,msg,[n.id],{安心:12},6)
      }
      delete pact[f];delete pact[other]
      log(g,msg,'social');g.stats.social++
      g.pact=pact
      return
     }
    }
   }
  }
 }
 g.pact=pact
}
