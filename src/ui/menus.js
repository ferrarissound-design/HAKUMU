import {keymap,standard,short} from './keymap.js'
import {el,ui,$,panel,field,close,toast,btn,row,p,h,grid,sub} from './shell.js'
import {library,records,recent,timeline,persist} from './archive.js'
import {create,enter} from '../core/game.js'
import {slots,restore} from '../core/save.js'
import {difficulty,weather,clock,day} from '../core/util.js'
import {items,add,choose,checkEnding,incidents} from '../story/index.js'
import {areas,spawn} from '../world/index.js'
import {map} from './map.js'
import {goods} from './goods.js'
import {people} from './people.js'
const prologue=['物資が豊富で怪物の攻撃は控えめです。','探索と拠点維持を両立しましょう。','物資が減り、怪物も人も敏感になります。','手動セーブは3回まで。自動記録はありません。']
const debug=new URL(location.href).searchParams.has('debug')
export function newGame(app,observer=false){
 const k=a=>short((app.settings.keys||standard)[a])
 const [name,n]=field('名前','ユウゴ')
 n.maxLength=8;n.autocomplete='off'
 const [diff,d]=field('難易度',1,difficulty)
 const [skip,s]=field('序章を省略',false)
 const [seed,v]=field('乱数シード','')
 const help=sub(prologue[1])
 panel(observer?'観察モード':'はじめから',[
  h('一九九八年 十月　霧ヶ瀬市'),
  observer?p('三十人の行く末を見届ける。移動で自由視点、人物を選ぶと追跡。'):p('休日の午後。妻と子供たちを家に残して、家の柱時計の電池を買いにきた。'),
  !observer&&name,diff,help,debug&&seed,!observer&&(app.book.skip||debug)&&skip,
  h('操作'),p(observer?'一覧から一時停止、速度と追跡対象を変更できます。':app.mobile?'左で移動、右の「調査」で会話・探索。光る場所に近づこう。':'矢印　移動　／　'+k('interact')+'　会話・調査\n'+k('menu')+'　メニュー　／　'+k('map')+'　地図　／　'+k('run')+'　走る'),
  btn(observer?'観察開始':'店に入る',()=>{
   const rng=debug&&v.value?Number(v.value)>>>0:crypto.getRandomValues(new Uint32Array(1))[0]
   app.begin(create({name:n.value.trim()||'ユウゴ',seed:rng||1,difficulty:+d.value,skip:s.checked,observer,debug}))
  },'accent')
 ],close,'small')
 d.onchange=()=>help.textContent=prologue[d.value]
}
function settings(app){
 const s=app.settings
 const inputs=[
 ['master','マスター音量'],['ambient','環境音'],['fx','効果音'],['shake','画面揺れ'],['flash','点滅'],['horror','恐怖演出'],['low','低画質'],['active','メニュー中も時間を進める'],['touch','タッチ操作'],['size','ボタンの大きさ'],['alpha','ボタンの濃さ'],['rate','時間の速さ',['×0.5','×1','×1.5','×2']]
 ].map(([key,label,options])=>{
  const [line,input]=field(label,options?[.5,1,1.5,2].indexOf(s[key]):s[key],options)
  if(!options&&input.type!=='checkbox'){
   input.type='range';input.min=key==='size'?.75:key==='alpha'?.2:0;input.max=key==='size'?1.24:1;input.step=.01;input.value=s[key]
  }
  input.oninput=()=>{
   s[key]=options?[.5,1,1.5,2][input.value]:input.type==='checkbox'?input.checked:+input.value
   app.resize();persist(app)
  }
  return line
 })
 panel('設定',[btn('キー設定',()=>keymap(app,()=>settings(app))),...inputs,sub('音楽は使用していません。音量は最初の操作後に反映されます。')],app.g?ui.menu:close,'small')
}
export function startMenu(app){
 const cont=btn('つづきから',async()=>{
  const record=recent(await slots());if(record)app.begin(restore(record))
 })
 const list=[
  btn('はじめから',()=>newGame(app),'picked'),cont,btn('ロード',()=>records(app,false,close)),
  btn('観察モード',()=>app.book.ends.length||debug?newGame(app,true):toast('いずれかのエンディング到達で解放')),
  btn('記録室',()=>library(app)),btn('設定',()=>settings(app))
 ]
 cont.disabled=true
 slots().then(s=>{cont.disabled=!recent(s)}).catch(()=>{})
 for(const b of list)b.onpointerenter=e=>{
  if(b.disabled||e.pointerType==='touch')return
  list.forEach(a=>a.classList.toggle('picked',a===b))
 }
 $('start').replaceChildren(...list)
}
export function eventPanel(g){
 const e=g.event
 panel(e.title,[p(e.text),grid(1,e.choices.map((label,i)=>btn(label,()=>{
  const result=choose(g,i);close()
  if(!g.ending&&result!==label)toast(result)
 },i===0?'accent':'')))],null,'small')
}
function debugMenu(app){
 const {g}=app
 const select=(label,options,fn,value=0)=>{
  const [line,i]=field(label,value,options)
  return row(line,btn('実行',()=>{fn(+i.value);close()}))
 }
 const ids=Object.keys(items)
 panel('開発モード',[sub('シード '+g.seed+'　　達成記録対象外'),
  select('区画',areas.slice(1).map(a=>a.name),i=>{g.started=true;enter(g,i+1);app.cam=spawn(i+1);app.watch=null}),
  select('天候',weather,i=>{g.weather=i;g.fog=[.22,.78,.52,.69,.37,.89][i]},g.weather),
  select('時刻',Array.from({length:24},(_,i)=>i+' 時'),i=>{g.time+=(i*60-g.time%1440+1440)%1440}),
  select('物資',ids.map(k=>items[k].name),i=>toast('入手 '+add(g,ids[i]))),
  select('事件',incidents.map(x=>x[0]),i=>{g.incidents=[i];g.nextAt=0;enter(g,1);g.started=true}),
  h('結末の予測'),p(['rescue','boat','car','pump','home','stay'].map(r=>r+' '+checkEnding(g,r)).join('　')),
  btn('当たり判定・経路を切替',()=>{app.drawDebug=!app.drawDebug;close()})])
}
export function watchMenu(app){
 const g=app.g
 panel('観察モード',[sub(day(g.time)+'日目　'+clock(g.time)+'　生存 '+g.npcs.filter(n=>n.hp>0).length+' ／ 30　食料 '+Math.floor(g.base.food)+'　水 '+Math.floor(g.base.water)),
  row(...[0,1,5,10,30].map(x=>btn(x?'×'+x:'停止',()=>{app.speed=x;close()},x===app.speed?'accent':''))),
  grid(3,...['生存者一覧','人物相関図','派閥勢力図','拠点管理','会議','事件記録','設定',g.debug&&'デバッグ'].filter(Boolean).map(n=>btn(n,()=>ui.go(n)))),
  row(btn('自由カメラ',()=>{app.watch=null;close()}),btn('タイトルへ',app.title)),
  h('人物を追跡'),grid(3,g.npcs.map(n=>btn(n.name,()=>ui.follow(n),'',sub(n.action))))],close)
}
export function setup(app){
 function go(page){
  const {g}=app
  if(page==='地図')map(g)
  else if(page==='設定')settings(app)
  else if(page==='デバッグ'&&g.debug)debugMenu(app)
  else if(page==='セーブ')records(app,true)
  else if(page==='事件記録')timeline(g)
  else if(['生存者一覧','人物相関図','派閥勢力図','会議','探索隊編成'].includes(page))people(ui,g,page)
  else goods(ui,g,page)
 }
 const quit=()=>panel('タイトルへ',[p('最後の記録以降の行動は失われます。'),btn('タイトルへ戻る',app.title,'accent')],menu,'small')
 function menu(){
  const {g}=app
  const keys=app.settings.keys||standard
  const k=a=>short(keys[a])
  if(g.observer)return watchMenu(app)
  const pages='所持品 装備 工作 ステータス 地図 目的一覧 生存者一覧 人物相関図 派閥勢力図 拠点管理 探索隊編成 会議 事件記録 収集資料 セーブ 設定'.split(' ')
  if(g.debug)pages.push('デバッグ')
  panel('行動メニュー',[sub(day(g.time)+'日目　'+clock(g.time)+'　'+weather[g.weather]+'　 '+difficulty[g.difficulty]+(app.settings.active?'　進行中':'　停止中')),
   g.meeting&&h('議題「'+g.meeting.topic+'」採決待ち'),
   grid(4,pages.map(page=>btn(page,()=>go(page),page==='会議'&&g.meeting?'accent':''))),
   sub('移動　矢印　　 調査　'+k('interact')+'　　 地図　'+k('map')+'　　 所持品　'+k('bag')),
   p('攻撃　'+k('attack')+'　 回避　'+k('dodge')+'　 防御・静歩　'+k('guard')+'　 走る　'+k('run')+'　 灯り　'+k('light')),
   row(btn('再開',close,'accent'),btn('タイトルへ',quit))],close)
 }
 Object.assign(ui,{menu,go,follow:n=>{app.watch=n;close()}})
}
