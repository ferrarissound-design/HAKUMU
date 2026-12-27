import {remember} from '../npc/social.js'
import { rand,pick,clamp,log,sound } from '../core/util.js'
import { archive } from './archive.js'
import { scenes,incidents } from './events.js'
import { truth,tally,checkEnding } from './endings.js'
import { items,add,facilities,recipes } from './items.js'
export { archive } from './archive.js'
export * from './endings.js'
export * from './items.js'
export { icon } from './icons.js'
export { scenes,incidents }

const mandatory=new Set(['gun','ammo',...[...recipes,...Object.values(facilities)].flatMap(r=>Object.keys(r.needs))])
const intro=[
 [0,'家の柱時計に使う電池を買おう。入口の買い物かごを調べる。'],
 [7,'店内放送「本日、園芸コーナーの苗が二割引です」'],
 [14,'蛍光灯が一瞬、消えた。','hit'],
 [19,'ラジオ「……一番、います。二番、いま……」','radio'],
 [24,'空が陰った。駐車場の側溝から、白い帯が伸びていく。'],
 [30,'店員「お客様、窓から離れてください！」','thunder'],
 [35,'車の警報が七つ重なる。床の下からも同じ音がした。','radio'],
 [38,'排水溝が破裂し、駐車場が白く沈んだ。電話が繋がらない。','glass']
]

export function initStory(g){
 Object.assign(g,{searched:{},docs:[],loot:{},rescued:0,abandoned:0,announcement:'',stage:0,
  started:!!(g.observer||g.skip||g.started),incidents:incidents.map((_,i)=>i),nextAt:g.time+180+rand(g)*120})
 Object.assign(g.flags,{signal:rand(g)>.5,road:rand(g)>.45})
 Object.assign(g.p,{bag:{},dur:{},weapon:'',armor:''})
 g.base.storage={}
 g.base.storageDur={}
 for(const name in facilities)g.base.facilities[name]=0
 g.base.facilities.休憩所=1
 for(const id of ['water','bread','cell','med'])add(g,id,g.difficulty===0?2:1)
 for(let a=1;a<=30;a++){
  const local=Object.keys(items).filter(id=>items[id].area===a)
  const pool=local.length?local:['tape','wire','cell','water','bread']
  for(let i=2;i<4;i++){
   const common=pick(g,['rag','wire','tape','cloth','bread','water','cell','timber','nail','soap'])
   const id=a===4&&i===2?'hammer':pick(g,pool)
   const list=[id]
   if(rand(g)<[1,.88,.55,.32][g.difficulty])list.push(common)
   if(g.difficulty===0)list.push(pick(g,['med','water','rice','cell']))
   g.loot[a*4+i]=list
  }
  // Required raw materials and matching ammunition must be obtainable on every seed.
  for(const id of local){
   if(!mandatory.has(id)||[...g.loot[a*4+2],...g.loot[a*4+3]].includes(id))continue
   const slot=a*4+(g.loot[a*4+2].length<=g.loot[a*4+3].length?2:3)
   g.loot[slot].push(id)
  }
 }
}
function announce(g,message,effect){
 g.announcement=message
 g.until=g.seconds+6
 log(g,message,'story')
 if(effect)sound(g,effect)
}

export function tickStory(g,dt,dm){
 const {p,base:b,difficulty:d}=g
 if(g.announcement&&g.seconds>g.until)g.announcement=''
 if(!g.started){
  while(g.stage<intro.length&&g.seconds>=intro[g.stage][0]){
   const [,text,sfx]=intro[g.stage++]
   announce(g,text,sfx)
  }
  if(g.stage<3) return
  if(g.stage===3&&g.seconds<14.5)b.power=0
  else b.power=100
  if(g.stage<intro.length)return
  g.started=true
 }
 const lv=b.facilities, h=dm/60, risk=[.55,1,1.25,1.6][d]*h
 b.clean=clamp(b.clean-.85*risk)
 b.safety=clamp(b.safety-(.56+g.weather*.09+(b.clean<30?.5:0))*risk/(1+lv.バリケード))
 const generating=b.fuel>0?lv.発電機:0
 b.fuel=clamp(b.fuel-generating*h*1.25)
 b.power=clamp(b.power+(generating*5-2)*h)
 if(g.observer)return
 if(!g.event&&g.time>=g.nextAt&&p.zone===1&&g.incidents.length&&!g.sleep){
  const i=g.incidents.splice(Math.floor(rand(g)*g.incidents.length),1)[0]
  present(g,0,incidents[i])
  if(i===2)sound(g,'shelf')
  g.nextAt=g.time+240+rand(g)*210
 }
 p.food=clamp(p.food-risk*2.4)
 p.water=clamp(p.water-risk*(p.running?5:3.1))
 p.fatigue=clamp(p.fatigue+(g.sleep?0:risk*(p.running?4:1.7)))
 p.mind=clamp(p.mind+risk*((p.zone>17?-1-g.weather*.3:(b.power||lv.非常灯)? .7 : -2)-(p.fatigue>85?2:0)))
 const drain=(!p.food?4:0)+(!p.water?7:0)+(p.wound?1:0)
 p.hp=clamp(p.hp-risk*drain)
}
export function rest(g){
 if(!g.started)return '買い物中は店内で休息できません。'
 if(g.p.zone>17)return '拠点内で休めます。'
 const {p,base:b}=g
 if(g.sleep)return '休息中です。'
 if(!p.water||!p.food)return '先に食事と給水が必要です。'
 g.sleep=120
 p.mind=clamp(p.mind+12)
 p.hp=clamp(p.hp+8+8*b.facilities.医務室)
 p.fatigue=clamp(p.fatigue-20-12*b.facilities.休憩所)
 return '二時間の休息をとる。'
}

function present(g,id,[title,text,...options]){
 g.event={id,title,text,choices:options.map(([name])=>name),effects:options.map(([,fx])=>fx)}
}
const cancel=['今は離れる',{cancel:true}]
function route(g,a){
 const f=g.flags, b=g.base
 switch(a){
  case 1:
   if(f.gap&&f.pumping&&!f.inlet){
    const protectedBy=b.facilities.バリケード*20+(f.vent?28:0)
    const cost=Math.max(0,86-protectedBy)
    return ['床下の点呼','倉庫の隙間から声がする。地下で予備回路につないだポンプが、水と一緒に十二人をここまで押し流してきた。入口の床板を外せば引き上げられる。けれど、そのあと水をどう止める？',
     ['全員を引き上げる　'+(cost?'安全 −'+cost:'安全度の低下なし'),{inlet:true,rescued:12,safety:-cost,water:-12,trust:9}],
     ['床板を固定する　見捨てる',{inlet:true,abandoned:12,morale:-58,trust:-29,safety:8}],
     ['電源を落とし、応援を待つ',{inlet:true,power:-100,fuel:-100,morale:-10}]]
   }
   return ['明日の当番','店を生活の場と決めるなら、ここで旅は終わる。',['ここに残る〈結末〉',{end:'stay'}],cancel]
  case 3:return ['屋内放送','この街にはまだ、返事をしてほしい人がいる。',['屋上の無線に周波数を送る',{verified:true}],cancel]
  case 16:{
   if(f.sent){
    if(g.time<f.sent)return ['沖からの返信','接岸まで、あと約'+Math.ceil(f.sent-g.time)+'分。家族を捜すなら今だ。',cancel]
    return ['船の灯り','海から本物の声が届く。皆を連れて屋上の印の下へ。',['救助を受ける〈結末〉',{end:'rescue'}],cancel]
   }
   const sure=f.verified||b.facilities.無線設備||g.docs.includes(16)
   const channel=f.signal?'Ａ':'Ｂ'
   return ['沖への呼出','二つの信号。'+(sure?'識別音は周波数'+channel+'にだけある。':'屋上の安全標識に記録があるはずだ。'),
    ...['Ａ','Ｂ'].map(c=>[c+'に救助要請',c===channel?{sent:g.time+180,morale:8}:{verified:true,mind:-8}]),cancel]
  }
  case 18:{
   if(!f.road&&!f.convoy&&!f.fuelReady)return ['路肩の崩落','市外へ出る道が切れている。搬入口か給油所で車を整えるか、時間をかけて迂回路を探そう。',['迂回路を探す',{road:true,fatigue:25}],cancel]
   if(!f.convoy&&!f.fuelReady&&g.visited.length<6)return ['動かない車','まだ近道を知らない。合計六区画を調べるか、搬入口のリフトで車列を整えよう。',cancel]
   return ['市境へ','車列が動く。座席は約'+tally(g).seats+'人分。同行者を優先する。',['車で脱出する〈結末〉',{end:'car'}],cancel]
  }
  case 26:return ['岸を離れる','定員は探索隊の人数ぎりぎりだ。拠点にはもう戻れない。',['船を出す〈結末〉',{end:'boat'}],cancel]
  case 27:{
   if(f.family)return ['夕餉','皆でここに残るか、店の仲間と合流するか。',['家族と留まる〈結末〉',{end:'home'}],cancel]
   const known=f.school||f.call||g.docs.includes(23)||g.docs.includes(27)
   return ['四つ目の音',known?'三つの音。妻との約束を思い出す。':'時計の向こうの足音は三人分。留守電を聴けば、合図が分かるかもしれない。',
    ...(known?[['最後の一打を一緒に鳴らす',{family:true,mind:55,trust:5}]]:[]),cancel]
  }
  case 30:{
   const warning=!f.vent?'逆流の恐れ。山間部で通気弁を開く必要がある。':!f.silent?'点呼が続く。施設の集音機を調べたい。':'点呼は止んだ。残るのは、皆を守る準備だ。'
   return ['最後の測点',warning+'　真相 '+truth(g)+'％',['主ポンプを停止する〈結末〉',{end:'pump'}],cancel]
  }
 }
}

export function search(g,spot){
 const {id,area:a}=spot, p=g.p
 if(g.event)return '選択を終えてください。'
 if(!g.started){
  if(id===5&&!g.flags.shopping){g.flags.shopping=true;add(g,'cell');return '乾電池をかごに入れた。隣のレジで会計しよう。'}
  if(id===9&&g.flags.shopping){g.flags.paid=true;return '「二本で二百円です。ありがとうございました」'}
  return '買い物が済んだら、家の時計を直そう。'
 }
 if(g.searched[id])return 'ここは調べた。'
 if(id%4===0){
  g.docs.push(a)
  g.searched[id]=true
  p.observe=clamp(p.observe+1)
  present(g,id,[...archive[a],['資料に記録する',{}]])
  log(g,'資料「'+archive[a][0]+'」','story')
  sound(g,'item')
  return archive[a][0]
 }
 if(id%4===1){
  const scene=(id===5&&g.flags.basketDone?null:scenes[a])||route(g,a)
  // A false search marker here means the optional observation was taken.
  // Reopen the main choice without granting the same reward again.
  if((a===28||a===29)&&g.searched[id]===false)present(g,id,[...scene.slice(0,3),cancel])
  else if(scene)present(g,id,scene)
  return scene?.[0]||'異変はない。'
 }
 const pool=g.loot[id]
 if(!pool.length)return '何も残っていない。'
 if(!g.flags['inspect'+id]){
  const party=g.npcs.filter(n=>n.party&&n.hp>0)
  const extra=p.observe+party.reduce((sum,n)=>sum+(['探索','分析','隙間探し'].includes(n.skill)?24:7),0)+g.base.facilities.監視所*5
  if(rand(g)*125<extra)pool.push(pick(g,['med','wire','cell','water','can','rag']))
  g.flags['inspect'+id]=true
 }
 const got=[]
 g.loot[id]=pool.filter(item=>{
  if(!add(g,item))return true
  got.push(items[item].name)
  return false
 })
 g.searched[id]=!g.loot[id].length
 if(got.length)sound(g,'item')
 const message=(got.length?'入手　'+got.join('・'):'')+(g.searched[id]?'':'　空き不足。残りは後で拾える。')
 log(g,message,'item')
 return message
}

export function choose(g,i){
 const e=g.event,fx=e?.effects[i]
 if(!fx)return ''
 g.event=null
 if(fx.cancel)return 'その場を離れた。'
 if(fx.end){
  g.route=fx.end
  g.ending=checkEnding(g,fx.end)
 }else if(e.id===5)g.flags.basketDone=true
 else if(e.id&&e.id%4===1){
  const area=Math.floor(e.id/4)
  g.searched[e.id]=![16,18,26,27,30].includes(area)&&
   !(area===28&&!fx.vent)&&!(area===29&&!fx.silent)
 }
 for(const [key,n] of Object.entries(fx)){
  const b=g.base,p=g.p
  if(key==='end')continue
  if(key==='drink')p.water=clamp(p.water+n)
  else if(key==='rescued'||key==='abandoned')g[key]+=n
  else if(key in facilities)b.facilities[key]=clamp(b.facilities[key]+n,0,3)
  else if(key in b)b[key]=Math.max(0,Math.min(['food','water'].includes(key)?Infinity:100,b[key]+n))
  else if(key in p&&typeof p[key]==='number')p[key]=clamp(p[key]+n)
  else g.flags[key]=n
 }
 if(fx.inlet){
  sound(g,fx.rescued?'glass':'knock')
  for(const n of g.npcs)if(n.hp>0&&!n.missing&&n.zone===1&&Math.hypot(n.x-g.p.x,n.y-g.p.y)<158){
   const impact=fx.abandoned?Math.round((n.traits.利己性-n.traits.共感性)/4):fx.rescued?Math.round((n.traits.共感性-n.feel.恐怖)/6):0
   n.trust=clamp(n.trust+impact)
   remember(g,n,e.title+'　'+e.choices[i],[-1,n.id],impact>=0?{安心:6}:{不信感:12,悲しみ:15},9)
  }
 }
 const result=fx.sent?'船と連絡がついた。三時間後、屋上の受信機へ。':fx.family?'三人が抱きついてきた。もう一度時計を調べるか、皆を救いに戻ろう。':
 fx.verified?'信号を照合。屋上では周波数'+(g.flags.signal?'Ａ':'Ｂ')+'が本物だ。':e.choices[i]
 if(e.id%4||e.id===0)log(g,e.title+'　'+result,'story')
 return result
}

export function objectives(g){
 const f=g.flags
 if(!g.started)return [f.paid?'買い物を終えた。店内を歩いてみよう。':f.shopping?'西隣のレジで精算する。':'入口の買い物かごを調べ、乾電池を買う。']
 return [
  ...(f.gap&&f.pumping&&!f.inlet?['正面入口の床下で水音がする。かごを再調査する前にバリケードで備えよう。']:[]),
  f.sent?(g.time<f.sent?'救助まであと約'+Math.ceil(f.sent-g.time)+'分。':'屋上の受信機で救助を受ける。'):'事務所か搬入口から屋上へ上がり、受信機で救助要請。',
  f.family?'家族は無事だ。自宅の柱時計で一緒に残ることもできる。':'駐車場から住宅街・診療所・小学校を経て自宅へ。留守電と柱時計を調べる。',
  !f.vent?'商店街の南、山間部で通気弁を開く。':!f.silent?'山間部の東、旧観測施設で集音機を切る。':'施設の南、地下研究区画の主ポンプを調べる。',
  '資料を集めて白潮計画を追う。真相 '+truth(g)+'％。各地で人を助けよう。',
  '早期脱出は駐車場の車列か河川敷の船。籠城を決めるなら入口のかごを再調査。'
 ]
}
