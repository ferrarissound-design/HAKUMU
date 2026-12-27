import {areaAt,canMove} from '../world/index.js'
import {items,facilities} from '../story/items.js'
import {incidents} from '../story/events.js'
import {endings} from '../story/endings.js'
import {difficulty,weather} from './util.js'
import {factions,topics} from '../npc/social.js'
import {cast} from '../npc/cast.js'
const VERSION=2
let db
function database(){
 return db??=new Promise((resolve,reject)=>{
  const req=indexedDB.open('hakumu',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('slots')
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>resolve(req.result)
 })
}
export async function slots(){
 const tx=(await database()).transaction('slots','readonly')
 const result={}
 return new Promise((ok,no)=>{
  const req=tx.objectStore('slots').openCursor()
  req.onsuccess=()=>{
   const cur=req.result
   if(cur){result[cur.key]=cur.value;cur.continue()}else ok(result)
  }
  req.onerror=()=>no(req.error)
 })
}
export function pack(g,thumb=''){
 const data=JSON.stringify({...g,sounds:[]})
 return {version:VERSION,date:Date.now(),thumb,place:areaAt(g.p).name,seconds:g.seconds,alive:g.npcs.filter(n=>!n.missing&&n.hp>0).length+1,data}
}
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const finite=(o,fields)=>object(o)&&fields.every(k=>Number.isFinite(o[k]))
const between=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max
const points=a=>Array.isArray(a)&&a.every(v=>finite(v,['x','y']))
const relationKeys='信頼 好意 尊敬 恐怖 敵意 恩義 疑念'.split(' ')
const traits=Object.keys(cast[0].traits)
// An event with no usable choice would block every input on resume.
function validEvent(e){
 return object(e)&&between(e.id,0,123)&&typeof e.title==='string'&&typeof e.text==='string'&&
  Array.isArray(e.choices)&&e.choices.length>0&&e.choices.every(c=>typeof c==='string'&&c.length)&&
  Array.isArray(e.effects)&&e.effects.length===e.choices.length&&e.effects.every(fx=>
   object(fx)&&Object.entries(fx).every(([key,v])=>key==='end'
    ?['home','stay','rescue','car','boat','pump'].includes(v)
    :Number.isFinite(v)||typeof v==='boolean'))
}
export function restore(record){
 const fail=()=>{throw Error('未対応の形式または破損した記録です。バックアップを確認してください。')}
 if(!record||![1,VERSION].includes(record.version)||typeof record.data!=='string')fail()
 let g
 try{g=JSON.parse(record.data,(key,value)=>{
  if(['__proto__','constructor','prototype'].includes(key))fail()
  return value
 })}catch{fail()}
 if(!finite(g,['time','seconds'])||!object(g.p)||!object(g.base)||!object(g.flags)||
  !between(g.rng,1,0xffffffff)||!Array.isArray(g.npcs)||g.npcs.length!==30)fail()
 if(record.version===1){g.timeline??=[];g.saves??=0;g.seen??=[];g.raid??=g.time+240}
 g.base.storageDur??={}
 if(!between(g.difficulty,0,difficulty.length-1)||!between(g.weather,0,weather.length-1)||
  !between(g.ending,0,endings.length-1)||!between(g.stage,0,8)||!between(g.saves,0,Number.MAX_SAFE_INTEGER)||
  (g.sleep!=null&&(!Number.isFinite(g.sleep)||g.sleep<0||g.sleep>120))||
  !finite(g,['forecast','raid','migration','fog','nextAt','survey','rescued','abandoned'])||
  !finite(g.p,['stamina','food','water','mind','battery','negotiate','observe','fatigue','trust','wound'])||
  !finite(g.base,['food','water','power','fuel','morale','safety','clean'])||
  !g.stats||!g.laws||!g.base.facilities||!finite(g.base.facilities,Object.keys(facilities)))fail()
 for(const key of ['seen','monsters','sounds','log','history','docs','visited','timeline','incidents'])if(!Array.isArray(g[key]))fail()
 // Direct JSON exports from the old basement entry could put followers on a pipe.
 // Only repair the two known positions. All coordinates are still checked below.
 for(const n of g.npcs){
  if(n?.party===true&&n.zone===17&&n.y===176&&(n.x===262||n.x===314))
   Object.assign(n,{y:184,path:[],follow:0})
 }
 for(const a of [g.p,...g.npcs,...g.monsters]){
  if(!a||!finite(a,['hp','zone','x','y'])||!Number.isInteger(a.zone)||(a.zone!==1&&(a.zone<16||a.zone>30))||!canMove(a,a.x,a.y))fail()
 }
 if(!['up','down','left','right'].includes(g.p.dir)||!object(g.searched)||!object(g.loot)||!object(g.p.dur))fail()
 if(!object(g.factions)||factions.some(f=>!object(g.factions[f]?.stance)))fail()
 if(!g.history.length||g.history.some(h=>!finite(h,['time','alive'])||!Array.isArray(h.counts)||h.counts.length!==factions.length))fail()
 if([...g.log,...g.timeline].some(e=>!finite(e,['time'])||typeof e.text!=='string'))fail()
 if([...g.docs,...g.visited].some(id=>!between(id,1,30))||g.seen.some(id=>!between(id,0,7)))fail()
 if(g.monsters.some(m=>!between(m.type,0,7)||!finite(m.home,['zone','x','y'])||m.way!=null&&!points(m.way)))fail()
 if(g.incidents.some(i=>!between(i,0,incidents.length-1))||g.event!=null&&!validEvent(g.event))fail()
 if(g.meeting!=null&&(!topics.includes(g.meeting.topic)||!between(g.meeting.by,-1,29)||!Number.isFinite(g.meeting.until)))fail()
 for(const [i,n] of g.npcs.entries()){
  if(n.id!==i||!object(n.relations)||!finite(n.traits,traits)||!object(n.feel)||!Array.isArray(n.memory)||!points(n.path)||
   !object(n.cool)||!factions.includes(n.faction)||!g.npcs[n.link]||!finite(n,['hunger','thirst','trust'])||
   g.npcs.some(a=>a!==n&&!finite(n.relations[a.id],relationKeys)))fail()
  for(const m of n.memory)if(!m||typeof m.text!=='string'||!Array.isArray(m.via)||!Array.isArray(m.actors)||
   m.via.some(id=>!between(id,0,29))||m.actors.some(id=>!between(id,-1,29)))fail()
 }
 for(let i=1;i<=30;i++)for(const j of [2,3]){
  const group=g.loot[i*4+j]
  if(!Array.isArray(group)||group.some(id=>!Object.hasOwn(items,id)))fail()
 }
 for(const bag of [g.p.bag,g.base.storage])if(!object(bag)||Object.keys(bag).some(id=>!Object.hasOwn(items,id)||!Number.isSafeInteger(bag[id])||bag[id]<1))fail()
 if(Object.keys(g.p.bag).some(id=>g.p.bag[id]>items[id].max)||
  [g.p.weapon,g.p.armor].some(id=>id!==''&&!Object.hasOwn(g.p.bag,id))||
  g.npcs.filter(n=>n.party).length>3)fail()
 return g
}
export async function save(key,record){
 restore(record)
 const tx=(await database()).transaction('slots','readwrite')
 return new Promise((ok,no)=>{
  const store=tx.objectStore('slots'),req=store.get(key)
  req.onsuccess=()=>{
   if(req.result)store.put(req.result,'backup')
   store.put(record,key)
  }
  tx.oncomplete=ok;tx.onabort=()=>no(tx.error)
 })
}
export function download(record){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(record)],{type:'application/json'}))
 a.download='HAKUMU-'+record.date+'.json'
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
