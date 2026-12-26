import {btn,field,grid,h,p,panel,pic,row,sub,el,toast,ui} from './shell.js'
import {slots,download,pack,restore,save} from '../core/save.js'
import {archive,endings,truth} from '../story/index.js'
import {species} from '../core/combat.js'
import {cast} from '../npc/index.js'
import {day,clock} from '../core/util.js'
import {beast} from '../rendering/worldBestiary.js'
const pad=n=>String(n).padStart(2,'0')
export const elapsed=s=>Math.floor(s/3600)+':'+pad(Math.floor(s/60)%60)+':'+pad(Math.floor(s)%60)
export const readPrefs=(key,fallback)=>{
 try{return JSON.parse(localStorage.getItem('hk.'+key))??fallback}catch{return fallback}
}
export function persist(app){
 try{
  localStorage.setItem('hk.settings',JSON.stringify(app.settings))
  localStorage.setItem('hk.book',JSON.stringify(app.book))
 }catch{toast('図鑑と設定を保存できません。')}
}
export function register(app){
 const {g,book}=app
 if(!g||g.debug||g.observer)return
 for(const [key,ids] of [['seen',g.seen],['docs',g.docs],['met',g.npcs.filter(n=>n.met).map(n=>n.id)],['ends',g.ending?[g.ending]:[]]])
  book[key]=[...new Set([...book[key],...ids])]
 if(g.started)book.skip=true
 persist(app)
}
export function library(app,page='記録室'){
 const {book}=app,back=()=>library(app)
 const pages=['生存者図鑑','怪物図鑑','収集資料','エンディング一覧','クレジット']
 if(page==='記録室'){
  panel(page,[grid(1,pages.map(n=>btn(n,()=>library(app,n))))],ui.close,'small')
  return
 }
 const i=pages.indexOf(page)
 const entries=[cast,species,Object.entries(archive),endings.slice(1)][i]
 if(!entries){panel(page,[h('白霧 − HAKUMU −'),p('企画原案　ferrarissound-design\n設計・実装・ドット絵・音響　Codex\n\n1998年10月　霧ヶ瀬市\n本作の人物・地名・団体はすべて架空です。'),h('書体'),p('DotGothic16　Fontworks ／ SIL OFL 1.1\nNoto Serif CJK・Noto Sans CJK（看板・題字）')],back,'small');return}
 const found=[book.met,book.seen,book.docs,book.ends][i]
 const hint=['会話する','遭遇する','各区画で資料を読む','物語を終える'][i]
 panel(page,[sub(found.length+' ／ '+entries.length+'　　解放条件　'+hint),
 grid(i===0?3:2,entries.map((e,j)=>{
  const index=i>=2?j+1:j
  if(!found.includes(index))return btn(pad(j+1)+'　未解放',null)
  const title=e.name||e[1][0]
  const open=()=>{
   let img
   if(i===1){
    img=el('canvas','head');img.width=img.height=80
    const c=img.getContext('2d');c.translate(40,63);beast(c,j,0,0,0)
   }
   panel(title,[i===0?row(pic(j),e.job+'　'+e.age+'歳'):img,p([e.bio+'。'+e.line+'。',e.desc,e[1]?.[1],e.text][i])],()=>library(app,page),'small')
  }
  return btn('',open,'',i===0?pic(j):pad(j+1),title)
 }))],back)
}
export function timeline(g,back=ui.menu){
 const list=[...new Map([...g.timeline,...g.log].map(x=>[x.time+x.text,x])).values()].sort((a,b)=>b.time-a.time)
 panel('事件記録',[sub('新しい順　／　'+list.length+' 件'),list.map(x=>row(sub(day(x.time)+'日　'+clock(x.time)),x.text))],back)
}
export function outcome(app){
 const {g,book}=app,back=()=>outcome(app)
 if(!g.ending){
  panel('途絶えた記録',[p('白い息が、もう見えない。'),sub(day(g.time)+'日目　'+clock(g.time)),row(btn('ロード',()=>records(app,false,back)),btn('タイトルへ',app.title))],null,'small')
  return
 }
 const e=endings[g.ending]
 const art=el('canvas','chart')
 art.width=640;art.height=180;art.id='epilogue'
 const alive=g.npcs.filter(n=>n.hp>0&&!n.missing),dead=g.npcs.filter(n=>n.hp<=0),lost=g.npcs.filter(n=>n.missing)
 const names=ns=>ns.map(n=>n.name).join('、')||'なし'
 const people=()=>{
  panel('生存者のその後',[h('生存　'+(alive.length+1)+' 名'),p(g.p.name+'、'+names(alive)),h('死亡'),p(names(dead)),h('行方不明'),p(names(lost)),
  alive.map(n=>[h(n.name),p(g.ending===7?'沈む階段で最後に目撃された。':n.personal||[1,2,5,10,12].includes(g.ending)?n.after+'。':n.faction+'の仲間を捜し、'+n.aim+'と日記に残した。')])],back)
 }
 panel('END '+pad(g.ending)+'　'+e.name,[
  sub((g.debug?'開発記録　':'')+day(g.time)+'日目　'+clock(g.time)+'　　プレイ時間 '+elapsed(g.seconds)),art,p(e.text),
  p('生存 '+(alive.length+1)+'　 救助 '+g.rescued+'　 探索 '+Math.round(g.visited.length/30*100)+'％　 真相 '+truth(g)+'％　 評判 '+Math.round(g.p.trust)),
  row(btn('生存者のその後',people),btn('年表',()=>timeline(g,back)),btn('タイトルへ',app.title,'accent')),
  sub('結末記録　'+book.ends.length+' ／ 12　　'+(g.debug?'達成記録には含まれません':'観察モード解放'))],null)
}
export async function write(app,key){
 const g=app.g
 if(!g||g.observer||g.ending||!g.p.hp)return
 if(g.difficulty===3&&(key==='auto'||g.saves>=3))return toast('NIGHTMARE の記録は3回までです。')
 const img=document.createElement('canvas')
 img.width=160;img.height=90;img.getContext('2d').drawImage(app.canvas,0,0,160,90)
 if(key!=='auto')g.saves++
 try{await save(key,pack(g,img.toDataURL('image/jpeg',.72)));register(app)}
 catch(e){if(key!=='auto')g.saves--;toast('保存失敗　'+e.message);return}
 if(key!=='auto')toast('記録しました。')
}
export const recent=s=>Object.entries(s).filter(([k])=>k!=='backup').sort((a,b)=>b[1].date-a[1].date)[0]?.[1]
export async function records(app,saving=false,back=app.g?ui.menu:ui.close){
 let all={}
 try{all=await slots()}catch{toast('端末の記録領域を利用できません。')}
 const again=()=>records(app,saving,back)
 const list=(saving?[1,2,3,4,5]:['auto',1,2,3,4,5,'backup']).map(k=>{
  const r=all[k]
  const title=k==='auto'?'自動':k==='backup'?'予備':'記録 '+k
  const run=async()=>{
   if(saving){await write(app,String(k));again()}
   else app.begin(restore(r))
  }
  const img=el('img','')
  if(r?.thumb?.startsWith('data:image/jpeg;base64,'))img.src=r.thumb
  const confirm=()=>panel(title,[p(saving?'現在の記録で上書きしますか？':'現在の進行を終了して読み込みますか？'),btn('決定',run,'accent')],again,'small')
  return row(btn(title,saving||r?(r&&(saving||app.g)?confirm:run):null,'',r?[img,el('div','',r.place+'　'+r.alive+'名　'+elapsed(r.seconds),el('br',''),sub(new Date(r.date).toLocaleString('ja-JP')))]:sub('空き')),r&&btn('書出',()=>download(r)))
 })
 const upload=el('input','');upload.type='file';upload.accept='.json'
 upload.onchange=async()=>{
  try{
   const f=upload.files[0];if(!f)return
   if(f.size>6000000)throw Error()
   const loaded=restore(JSON.parse(await f.text()))
   panel('JSON 読込',[p('記録を読み込み、現在の進行を終了します。'),btn('読み込む',()=>app.begin(loaded),'accent')],again,'small')
  }catch{toast('この記録は読み込めません。')}
 }
 panel(saving?'セーブ':'ロード',[...list,row(btn('JSON 読込',()=>upload.click()),saving&&app.g.difficulty!==3&&btn('現在の状態を書出',()=>download(pack(app.g))),saving&&btn('ロードへ',()=>records(app,false,again)))],back)
}
