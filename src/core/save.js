import {areaAt,canMove} from '../world/index.js'
import {items,facilities} from '../story/items.js'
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
export function restore(record){
 const fail=()=>{throw Error('未対応の形式または破損した記録です。バックアップを確認してください。')}
 if(!record||![1,VERSION].includes(record.version)||typeof record.data!=='string')fail()
 let g
 try{g=JSON.parse(record.data,(key,value)=>{
  if(['__proto__','constructor','prototype'].includes(key))fail()
  return value
 })}catch{fail()}
 if(!g||!g.p||!g.base||!g.flags||!g.rng||!Number.isFinite(g.time)||!Number.isFinite(g.seconds)||!Array.isArray(g.npcs)||g.npcs.length!==30)fail()
 if(record.version===1){g.timeline??=[];g.saves??=0;g.seen??=[];g.raid??=g.time+240}
 g.base.storageDur??={}
 const finite=(o,fields)=>fields.every(k=>Number.isFinite(o[k]))
 if(!finite(g,['forecast','raid','rng','difficulty','weather','migration','fog','stage','ending'])||
  !finite(g.p,['stamina','food','water','mind','battery','negotiate','observe','fatigue','trust'])||
  !finite(g.base,['food','water','power','fuel','morale','safety','clean'])||
  !g.stats||!g.laws||!g.base.facilities||!finite(g.base.facilities,Object.keys(facilities)))fail()
 for(const key of ['seen','monsters','sounds','log','history','docs','visited','timeline','incidents'])if(!Array.isArray(g[key]))fail()
 for(const a of [g.p,...g.npcs,...g.monsters]){
  if(!a||!finite(a,['hp','zone','x','y'])||!Number.isInteger(a.zone)||(a.zone!==1&&(a.zone<16||a.zone>30))||!canMove(a,a.x,a.y))fail()
 }
 if(!g.searched||!g.loot||!g.base.facilities||!g.p.dur||!g.factions||g.npcs.some((n,i)=>n.id!==i||!n.relations||!n.traits||!n.feel||!Array.isArray(n.memory)||!Array.isArray(n.path)))fail()
 if(!g.history.length||g.monsters.some(m=>!Number.isInteger(m.type)||m.type<0||m.type>7))fail()
 if(g.event&&(!Array.isArray(g.event.choices)||!Array.isArray(g.event.effects)||g.event.effects.length!==g.event.choices.length))fail()
 for(const n of g.npcs){
  if(!n.cool||!g.factions[n.faction]||!g.npcs[n.link]||!finite(n,['hunger','thirst','trust'])||g.npcs.some(a=>a!==n&&!n.relations[a.id]))fail()
  for(const m of n.memory)if(!m||!Array.isArray(m.via)||!Array.isArray(m.actors))fail()
 }
 for(let i=1;i<=30;i++)for(const j of [2,3]){
  const group=g.loot[i*4+j]
  if(!Array.isArray(group)||group.some(id=>!Object.hasOwn(items,id)))fail()
 }
 for(const bag of [g.p.bag,g.base.storage])if(!bag||Object.keys(bag).some(id=>!Object.hasOwn(items,id)||!(bag[id]>0)))fail()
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
