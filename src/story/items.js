import { clamp, sound } from '../core/util.js'

// id / 図鑑名 / 目安重量kg / 主な入手区画 / 絵柄 / 効果 / 説明
const catalogue = {
 食品:[
 ['bread','あんパン',.2,8,0,{food:30},'まだ柔らかい。空腹を30回復。'],
 ['rice','梅のおにぎり',.2,19,0,{food:40},'潮の匂いがする。空腹を40回復。'],
 ['can','鯖の缶詰',.3,8,1,{food:50},'持ち運びに向く一食。空腹を50回復。'],
 ['sweet','黒糖飴',.1,2,2,{food:12,mind:8},'舌の上で溶ける。精神も少し回復。'],
 ['meal','野外弁当',.4,8,3,{food:80,fatigue:-10},'しっかり食べて疲れを取る。'],
 ],
 飲料:[
 ['water','天然水',.5,8,4,{water:40},'水分を40回復。'],
 ['tea','麦茶',.4,11,4,{water:35,mind:7},'喉を潤す懐かしい味。'],
 ['soda','ラムネ',.3,19,4,{water:25,stamina:50},'喉とスタミナを回復。'],
 ['salt','経口補水液',.5,22,4,{water:75,fatigue:-15},'水分を75回復し疲労を軽減。'],
 ],
 医療品:[
 ['med','救急箱',.6,22,5,{hp:60,wound:-100},'傷を治し体力を60回復。'],
 ['cloth','ガーゼ',.1,14,2,{hp:10},'体力を10回復。応急処置の素材。'],
 ['drug','消毒液',.2,9,4,{wound:-100},'傷の手当てに使う。'],
 ['pad','当て布',.2,11,5,{wound:-40,hp:30},'傷と体力を回復。'],
 ['balm','芳香袋',.1,6,0,{mind:50},'木の香り。精神を50回復。'],
 ],
 工具:[
 ['pipe','鉄パイプ',1,17,6,{damage:20,range:34},'短い間合いで振る打撃武器。'],
 ['hammer','金槌',.8,4,7,{damage:26,range:28},'軽くて強力。間合いは狭い。'],
 ['axe','手斧',1.4,5,7,{damage:40,range:32},'刃の重い近接武器。'],
 ['hook','長柄の鉤',1.6,15,7,{damage:32,range:44},'先端で遠くまで届く。'],
 ['gun','救難信号筒',.9,24,8,{damage:54,range:142},'発光弾を一発使う遠距離装備。'],
 ['ammo','発光弾',.1,24,1,{},'救難信号筒用の交換カートリッジ。'],
 ['kit','補修セット',.4,4,3,{fix:1},'装備中の武器と防具の耐久を全回復。'],
 ],
 建築資材:[
 ['timber','角材',.8,5,6,{},'バリケードや簡易ベッドの素材。'],
 ['nail','釘箱',.3,4,3,{},'木材をつなぐ工作素材。'],
 ['sheet','波板',.6,10,2,{},'防護具や建材に。'],
 ['tape','布テープ',.2,9,9,{},'多くの工作に使える。'],
 ['fence','可動柵',1,15,2,{safety:20},'拠点で広げて安全度を20上げる。'],
 ['bed','簡易ベッド',1.3,11,3,{fatigue:-65,hp:15},'横になって疲労と体力を回復。'],
 ],
 照明器具:[
 ['cell','乾電池',.1,1,1,{battery:60},'ライトを60％充電。'],
 ['lamp','簡易照明',.3,3,4,{power:20},'拠点の電力を補う。'],
 ['bulb','替え電球',.1,9,0,{},'照明の補修に。'],
 ['torch','手回し灯',.4,13,8,{battery:100,mind:15},'ライトを全充電し、不安を和らげる。'],
 ],
 電気部品:[
 ['wire','導線',.2,17,9,{},'配線や簡易工具に。'],
 ['chip','基板',.1,12,2,{},'主に通信機器の材料。'],
 ['fuse','ヒューズ',.1,21,1,{},'電源回路の修理に。'],
 ['fuel','発電機用燃料',.9,21,4,{fuel:45},'拠点の燃料を45補給。'],
 ['unit','交換電源',.5,17,3,{power:70},'拠点電力を70回復。'],
 ],
 衣類:[
 ['rag','端切れ',.1,20,2,{},'軽い縫製素材。'],
 ['coat','作業着',.7,11,10,{armor:.15},'ダメージを15％軽減。'],
 ['pack','背負い袋',.4,20,5,{pack:5},'初回使用で所持上限が5kg増える。'],
 ['quilt','敷布',.3,27,2,{fatigue:-30},'くるまって疲労を軽減。'],
 ],
 防護用品:[
 ['glove','革手袋',.2,5,10,{armor:.1},'ダメージを10％軽減。'],
 ['vest','補強ベスト',.9,10,10,{armor:.35},'ダメージを35％軽減。'],
 ['guard','防護前掛け',1.2,15,10,{armor:.5},'ダメージを半減。'],
 ['mask','防塵布',.1,14,2,{mind:25},'呼吸を整え、精神を回復。'],
 ],
 探索用品:[
 ['rope','ロープ',.3,28,9,{},'荷造りや工作の素材。'],
 ['soap','石鹸',.1,14,0,{clean:15},'拠点の清潔度を15上げる。'],
 ['herb','香草',.1,6,0,{},'薬や飲料の風味付けに。'],
 ['lens','双眼鏡',.4,16,8,{observe:5},'観察力が5上がる。'],
 ['flare','目印灯',.3,26,4,{observe:3,mind:12},'観察力が3上がり精神も回復。'],
 ['wash','清掃箱',.6,14,5,{clean:50},'拠点の清潔度を50上げる。'],
 ['alarm','警報装置',.4,13,3,{safety:35},'拠点の安全度を35上げる。'],
 ['tool','作業工具箱',.5,10,5,{safety:15,clean:25},'拠点の安全と衛生を改善。'],
 ['pouch','小物入れ',.1,7,5,{pouch:2},'初回使用で所持上限が2kg増える。'],
 ],
 通信機器:[
 ['radio','壊れた無線機',.5,13,8,{},'基板と導線で再生できる。'],
 ['receiver','携帯受信機',.5,29,8,{receive:1},'受信して救助情報の真偽を判定する。'],
 ['bell','呼び鈴',.2,3,0,{morale:10},'拠点の食事時を告げ、士気を上げる。'],
 ['mic','伝声器',.3,23,8,{negotiate:5},'交渉力が5上がる。'],
 ],
 重要品:[
 ['watch','銀の腕時計',.1,27,9,{mind:100},'裏蓋に結婚記念日の刻印。精神全回復。'],
 ['map','避難経路図',.1,25,2,{observe:8},'地形を覚え観察力が8上がる。'],
 ['badge','夜警章',.1,24,0,{trust:8},'夜警の申し出で評判が8上がる。'],
 ],
 収集資料:[
 ['memo','聞き書き',.1,12,2,{negotiate:3},'町の言い回しを知り、交渉力を上げる。'],
 ['film','写真の束',.1,25,2,{mind:30},'晴れた日の町並み。精神を30回復。'],
 ]
}
export const items = {}
for(const [kind,rows] of Object.entries(catalogue)) for(const [id,name,weight,area,shape,fx,desc] of rows){
 const equip = fx.damage || fx.armor
 const index = Object.keys(items).length
 items[id]={name,weight,area,kind,shape,fx,desc,index,max:equip?1:12,
   dur:equip?(fx.damage?28:42):1,rarity:equip||kind==='重要品'?3:weight>=.4?2:1,...fx}
}
export const recipes = [
 ['meal',{rice:1,can:1}],['salt',{water:1,sweet:1}],['pad',{cloth:1,tape:1}],
 ['med',{pad:1,drug:1}],['balm',{herb:1,rag:1}],['hook',{pipe:1,wire:1,tape:1}],
 ['kit',{wire:1,tape:1}],['fence',{timber:1,nail:1}],['bed',{timber:1,quilt:1}],
 ['lamp',{cell:1,bulb:1}],['torch',{lamp:1,wire:1}],['unit',{cell:1,fuse:1,wire:1}],
 ['pack',{rag:2,rope:1}],['quilt',{rag:2}],['vest',{coat:1,sheet:1}],
 ['guard',{vest:1,tape:1,sheet:1}],['mask',{cloth:1,rag:1}],['flare',{lamp:1,tape:1}],
 ['wash',{soap:1,rag:1}],['alarm',{bell:1,wire:1}],['tool',{kit:1,nail:1}],
 ['pouch',{rag:1,tape:1}],['receiver',{radio:1,wire:1,chip:1}],['mic',{radio:1,cell:1}],
 ['tea',{water:1,herb:1}],['rope',{rag:2,tape:1}],['cloth',{rag:1,soap:1}],
 ['bell',{can:1,nail:1}],['coat',{quilt:1,tape:1}]
].map(([id,needs])=>({id,needs}))

export const facilities = {
 バリケード:{desc:'侵入に備え、安全度の低下を抑制',needs:{timber:1,nail:1}},
 発電機:{desc:'燃料を消費し電力を供給',needs:{wire:1,fuse:1}},
 医務室:{desc:'休息時の回復量を増加',needs:{cloth:1,drug:1}},
 休憩所:{desc:'休息時の疲労回復を強化',needs:{quilt:1}},
 食料倉庫:{desc:'食料を保管すると備蓄量が増加',needs:{sheet:1,timber:1}},
 監視所:{desc:'屋外探索時に観察力を補う',needs:{lens:1}},
 無線設備:{desc:'救助信号の発信に利用',needs:{chip:1,wire:1}},
 作業台:{desc:'工作ごとに装備を少し修復',needs:{timber:1,tape:1}},
 非常灯:{desc:'停電中の不安を軽減',needs:{bulb:1,cell:1}},
 避難経路:{desc:'撤退時の救助枠を増加',needs:{rope:1,map:1}}
}

export function weight(g){
 return Math.round(Object.entries(g.p.bag).reduce((w,[id,n])=>w+n*items[id].weight,0)*10)/10
}
export const capacity=g=>12+(g.p.pack||0)+(g.p.pouch||0)+4*g.npcs.filter(n=>n.party&&n.hp>0).length
export function add(g,id,count=1){
 const p=g.p,item=items[id],cur=p.bag[id]||0
 if(!item||!Number.isInteger(count)||count<=0)return 0
 const n=Math.min(item.max-cur,count,Math.floor((capacity(g)-weight(g)+1e-6)/item.weight))
 if(n<=0)return 0
 p.bag[id]=cur+n
 if(item.dur>1)p.dur[id]??=item.dur
 return n
}
export function take(g,id,count=1){
 const p=g.p
 if(!Number.isInteger(count)||count<=0||!(p.bag[id]>=count))return false
 p.bag[id]-=count
 if(!p.bag[id]){
  delete p.bag[id]
  delete p.dur[id]
  if(p.weapon===id)p.weapon=''
  if(p.armor===id)p.armor=''
 }
 return true
}
export function wear(g,id){
 if(g.p.bag[id]&&--g.p.dur[id]<=0){take(g,id);delete g.p.dur[id]}
}

const blocked='拠点に戻ってください。'
export function drop(g,id,n){
 if(!take(g,id,n))return '所持数が足りません。'
 const {zone,x,y}=g.p
 g.decoy={zone,x,y,until:g.time+10}
 sound(g,'knock',g.decoy)
 return '物を落とした。反響獣は物音を追う。'
}
export function store(g,id,count=1){
 if(g.p.zone>17)return blocked
 const dur=g.p.dur[id]
 if(!take(g,id,count))return '所持数が足りません。'
 if(dur)(g.base.storageDur[id]??=[]).push(dur)
 g.base.storage[id]=(g.base.storage[id]||0)+count
 return items[id].name+'を'+count+'個預けた。'
}
export function withdraw(g,id,count=1){
 if(g.p.zone>17)return blocked
 const n=add(g,id,Math.min(g.base.storage[id]||0,count))
 if(!n)return '取り出せません。空き容量を確認してください。'
 if(items[id].dur>1)g.p.dur[id]=g.base.storageDur[id]?.pop()||items[id].dur
 if(!(g.base.storage[id]-=n))delete g.base.storage[id]
 return items[id].name+'を'+n+'個取り出した。'
}
export function donate(g,id,count=1){
 if(g.p.zone>17)return blocked
 const {water,food}=items[id].fx
 if(!water&&!food)return '食料か飲料を選んでください。'
 if(!take(g,id,count))return '所持数が足りません。'
 const key=food?'food':'water'
 const n=Math.ceil((food||water)*count*(.12+.03*g.base.facilities.食料倉庫))
 g.base[key]+=n
 g.p.trust=clamp(g.p.trust+count)
 return '拠点に寄付した。'+(food?'食料':'水')+' ＋'+n
}
function repair(g,amount){
 if(g.npcs.some(n=>n.party&&n.skill==='修理'))amount+=4
 for(const id of [g.p.weapon,g.p.armor])if(id)g.p.dur[id]=Math.min(items[id].dur,g.p.dur[id]+amount)
}
// Food and water also exist on the base, but only donate() adds them to the stockpile.
const baseEffects=new Set(['power','fuel','clean','safety','morale'])
export function use(g,id){
 const p=g.p
 if(!p.bag[id])return '持っていません。'
 const {damage,armor,fx,name}=items[id]
 if(damage||armor){
  const slot=damage?'weapon':'armor'
  p[slot]=p[slot]===id?'':id
  return name+(p[slot]?'を装備した。':'を外した。')
 }
 if(fx.receive){
  g.flags.verified=true
  sound(g,'radio')
  return g.flags.signal?'海上保安の識別音だ。屋上の受信機で呼び返せる。':'同じ息継ぎの繰り返しだ。屋上から別の周波数を試そう。'
 }
 if(fx.fix){
  if(![p.weapon,p.armor].some(k=>k&&p.dur[k]<items[k].dur))return '修理の必要な装備がありません。'
  repair(g,100)
 }else{
  if(!Object.keys(fx).length)return '工作・設備用の素材です。'
  if(p.zone>17&&Object.keys(fx).some(key=>baseEffects.has(key)))return blocked
  if((fx.pack&&p.pack)||(fx.pouch&&p.pouch))return 'すでに使用中です。'
  for(const [key,n] of Object.entries(fx)){
   const t=baseEffects.has(key)?g.base:p
   t[key]=clamp((t[key]||0)+n)
  }
 }
 take(g,id)
 sound(g,'item')
 return name+'を使用した。'
}
export function supplyError(g,needs,result){
 let remaining=weight(g)
 for(const [id,n] of Object.entries(needs)){
  if(!(g.p.bag[id]>=n))return items[id].name+'が不足しています。'
  remaining-=n*items[id].weight
 }
 if(result&&(remaining+items[result].weight>capacity(g)+1e-6||g.p.bag[result]>=items[result].max))return 'これ以上持てません。'
}
function supplies(g,needs,result){
 const error=supplyError(g,needs,result)
 if(error)return error
 for(const [id,n] of Object.entries(needs))take(g,id,n)
 sound(g,'item')
}
export function craft(g,index){
 const {id,needs}=recipes[index]
 const error=supplies(g,needs,id)
 if(error)return error
 add(g,id)
 if(g.p.zone<=17)repair(g,g.base.facilities.作業台)
 return items[id].name+'を作った。'
}
export function build(g,name){
 if(g.p.zone>17)return blocked
 const levels=g.base.facilities
 if(levels[name]>=3)return '最大強化済みです。'
 const error=supplies(g,facilities[name].needs)
 if(error)return error
 levels[name]++
 g.base.safety=clamp(g.base.safety+5)
 if(name==='発電機')g.base.power=clamp(g.base.power+25)
 return name+'を強化した。'
}

// Manual rations use the same units and ration policy as autonomous meals.
export function ration(g,n,resource){
 if(g.autoFeed||g.observer||g.p.zone>17||n.hp<=0||n.missing||n.zone>17)return '今は配給できません。'
 const food=resource==='food'
 if(!food&&resource!=='water')return '備蓄を選んでください。'
 const cost=food&&g.laws[0]? .7 : 1
 const need=food?'hunger':'thirst'
 if(g.base[resource]<cost)return '備蓄が足りません。'
 if(n[need]<10)return '今は必要ないようだ。'
 g.base[resource]-=cost
 n[need]=clamp(n[need]-(food?37:39)*cost)
 n.feel.安心=clamp(n.feel.安心+4)
 return n.name+'に'+(food?'一食':'水')+'を渡した。'
}
