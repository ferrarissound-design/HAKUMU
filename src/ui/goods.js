import {activeQuests} from '../story/quests.js'
import {
 items,recipes,facilities,weight,capacity,drop,store,withdraw,use,take,donate,craft,build,
 rest,objectives,archive,truth,ration
} from '../story/index.js'
import {areas} from '../world/index.js'
import {day,clock,weather,clamp} from '../core/util.js'

export function goods(ui,g,page){
 const {panel,btn,p,row,grid,h,sub,pic,go,toast,close,el}=ui
 const {p:hero,base:b}=g
 const living=g.npcs.filter(n=>n.hp>0&&!n.missing)
 const atBase=hero.zone<=17
 const reload=()=>goods(ui,g,page)
 const action=(title,fn,back=reload,css='')=>btn(title,()=>{
  if(g.observer)return
  const feedback=fn()
  back()
  toast(feedback)
 },css)
 function meter(label,value,max=100,color='#81b5ac'){
  const bar=el('div')
  const ink=el('div')
  bar.style.cssText='height:.4em;background:#293a40;margin:.18em .6em .6em 0'
  ink.style.cssText='height:100%;background:'+color+';width:'+clamp(100*value/max)+'%'
  bar.append(ink)
  return el('div','',label+'　'+Math.round(value*10)/10,bar)
 }
 const load=()=>meter('携行重量　上限 '+capacity(g)+' kg　／　現在',weight(g),capacity(g),'#cca674')
 const needs=materials=>Object.entries(materials).map(([id,n])=>{
  const amount=hero.bag[id]||0
  const label=row(pic(id),items[id].name,sub(amount+' ／ '+n))
  if(amount<n)label.style.color='var(--red)'
  return label
 })
 const equipment=id=>id===hero.weapon||id===hero.armor
 const equipLabel=(name,id,fallback)=>id
   ?btn('',()=>detail(id),'',pic(id),name+'　'+items[id].name,sub('耐久 '+hero.dur[id]))
   :sub(name+'　'+fallback)
 const overview=()=>grid(2,equipLabel('武器',hero.weapon,'素手'),equipLabel('防具',hero.armor,'なし'))
 function detail(id,stored=false,back=reload){
  const count=(stored?b.storage:hero.bag)[id]
  if(!count)return back()
  const it=items[id]
  const status=it.dur>1?'　耐久 '+(stored?b.storageDur?.[id]?.at(-1):hero.dur[id])+'／'+it.dur:''
  const amount=el('select','')
  for(let i=1;i<=count;i++)amount.append(new Option(i+'個',i))
  const qty=()=>Number(amount.value)
  const discard=()=>panel('廃棄',[p(it.name+'を'+qty()+'個、捨てますか？　物音で反響獣を誘導できます。'),
    row(action('捨てる',()=>drop(g,id,qty()),back,'accent'),btn('やめる',()=>detail(id,false,back)))
   ],()=>detail(id,false,back),'small')
  const equip=it.damage||it.armor
  const usable=Object.keys(it.fx).length>0
  const transferable=(it.fx.water||it.fx.food)&&atBase&&!stored
  panel(it.name,[
   row(pic(id),it.kind+'　×'+count,sub(it.weight+' kg'+status)),
   p(it.desc),
   it.damage?sub('攻撃 '+it.damage+'　間合い '+it.range+(it.range>45?'　発光弾 '+(hero.bag.ammo||0):'')):null,
   sub('主な入手先　'+areas[it.area].name+'　希少度 '+it.rarity),
   !stored&&usable?action(equip?(equipment(id)?'装備を外す':'装備する'):'一つ使う',()=>use(g,id),back,'accent'):null,
   count>1?row('分ける数',amount):null,
   stored?atBase?action('取り出す',()=>withdraw(g,id,qty()),back):sub('拠点で取り出せる。'):
    row(atBase?action('預ける',()=>store(g,id,qty()),back):null,
     transferable?action('備蓄に寄付',()=>donate(g,id,qty()),back):null,btn('捨てる',discard))
  ],back,'small')
 }
 function stock(label,bag,stored=false,equipOnly=false,back=reload){
  const list=Object.keys(bag).filter(id=>bag[id]&&(!equipOnly||items[id].dur>1))
  return [h(label+'　'+list.length+'種'),
   list.length?grid(3,...list.map(id=>btn('',()=>detail(id,stored,back),'',
      pic(id),items[id].name,sub(equipment(id)&&!stored?'装備':'×'+bag[id])))):sub('該当なし')]
 }
 const depot=()=>panel('拠点の倉庫',[
  load(),...stock('収納品',b.storage,true,false,depot),
  ...stock('預ける物を選択',hero.bag,false,false,depot)
 ],reload)
 function recipe(i){
  const {id,needs:materials}=recipes[i],it=items[id]
  panel('工作',[row(pic(id),it.name,sub(it.weight+' kg')),p(it.desc),h('材料　所持 ／ 必要'),...needs(materials),
   action('作る',()=>craft(g,i),reload,'accent')],reload,'small')
 }
 function facility(name){
  const {desc,needs:materials}=facilities[name]
  panel(name,[h('設備段階　'+b.facilities[name]+' ／ 3'),p(desc),h('材料　所持 ／ 必要'),...needs(materials),
   g.observer||b.facilities[name]>=3?null:atBase?action('整備する',()=>build(g,name),reload,'accent'):sub('拠点で整備できる。')],reload,'small')
 }
 function feed(){
  const targets=living.filter(n=>n.zone<=17).sort((a,b)=>b.thirst+b.hunger-a.thirst-a.hunger)
  panel('手動配給',[
   p('食料 '+Math.floor(b.food)+'　飲料水 '+Math.floor(b.water)),
   sub('不足が大きい順。空腹・渇きが10以上の時に渡せる。'),
   ...targets.map(n=>row(pic(n.id),n.name,sub('空腹 '+Math.floor(n.hunger)+'　渇き '+Math.floor(n.thirst)),
    action('食事',()=>ration(g,n,'food'),feed),action('給水',()=>ration(g,n,'water'),feed)))
  ],reload)
 }
 const pause=()=>action('休息　2時間',()=>rest(g),()=>{if(g.sleep)close()})
 const nav=(...pages)=>row(...pages.map(name=>btn(name,()=>go(name))))
 switch(page){
 case '所持品':
 case '装備':
  return panel(page,[load(),overview(),...stock(page==='所持品'?'携行品':'武器と防具',hero.bag,false,page==='装備'),
   row(btn(page==='装備'?'所持品':'装備',()=>go(page==='装備'?'所持品':'装備')),
     btn('工作',()=>go('工作')),atBase?btn('拠点の倉庫',depot):null),
   sub('品物を選んで使用・装備・収納・廃棄。譲渡は会話から。')])
 case '工作':{
  const ranked=recipes.map(({id,needs},i)=>({i,id,ready:Object.entries(needs).every(([k,v])=>hero.bag[k]>=v)}))
  return panel(page,[load(),sub('作れる物を先に表示。品物を選んで材料を確認。'),
   grid(3,...ranked.sort((a,b)=>b.ready-a.ready).map(({id,i,ready})=>
    btn('',()=>recipe(i),ready?'accent':'',pic(id),items[id].name,sub(ready?'可':'－'))))])
 }
 case '拠点管理':{
  const injured=living.filter(n=>n.hp<100).length
  return panel(page,[
   row('生存 '+(living.length+(g.observer?0:1))+'人　負傷 '+(injured+(!g.observer&&hero.wound?1:0))+'人',
    sub('配給　'+(g.autoFeed?'自動':'手動')+(g.laws[0]?'・節約中':''))),
   grid(4,meter('食料',b.food,150),meter('飲料水',b.water,150),meter('電力',b.power),meter('燃料',b.fuel),
    meter('安全',b.safety),meter('清潔',b.clean),meter('士気',b.morale)),
   g.observer?null:atBase?row(pause(),btn('倉庫',depot),
    action(g.autoFeed?'手動配給へ':'自動配給へ',()=>{g.autoFeed=!g.autoFeed;return '配給方法を変更した。'}),
    g.autoFeed?null:btn('配給する',feed,'accent')):sub('拠点に戻ると休息・収納・配給ができる。'),
   h('設備　／　強化段階'),
   grid(3,...Object.keys(facilities).map(name=>btn('',()=>facility(name),'',name,sub(b.facilities[name]+'／3')))),
   h('派閥'),sub(Object.entries(g.factions).map(([name,f])=>name+' '+f.count).join('　'))])
 }
 case 'ステータス':
  return panel(page,[row(pic(-1),el('div','',h(hero.name+'　38歳'),sub('家電量販店の販売員　／　'+hero.faction))),
    grid(3,meter('体力',hero.hp,100,'#c35a56'),meter('スタミナ',hero.stamina),meter('精神力',hero.mind,100,'#a5afdd'),
     meter('満腹度',hero.food),meter('水分',hero.water),meter('疲労',hero.fatigue,100,'#d79769'),
     meter('観察力',hero.observe),meter('交渉力',hero.negotiate),meter('評判',hero.trust)),
    p('負傷　'+(hero.wound?'要手当':'なし')+'　電池 '+Math.round(hero.battery)+'％'),
    load(),overview(),nav('装備','拠点管理')])
 case '目的一覧':
  return panel(page,[sub('第'+day(g.time)+'日　'+clock(g.time)+'　'+weather[g.weather]+'　／　踏破 '+g.visited.length+'区画'),
   ...objectives(g).map((line,i)=>el('p','',sub('0'+(i+1)+'　'),line)),
   h('生存者の依頼'),activeQuests(g).length?activeQuests(g).map(p):sub('会話で「個人の依頼」を選んでください。'),nav('地図','収集資料')])
 case '収集資料':
  return panel(page,[meter('真相解明率 ％',truth(g)),sub('入手順　'+g.docs.length+' ／ 30'),
   g.docs.length?grid(2,...g.docs.map(a=>btn('',()=>panel(archive[a][0],[h(areas[a].name),p(archive[a][1])],reload),'',archive[a][0],sub('No.'+a)))):p('掲示板や書類を調べて記録しよう。')])
 }
}
