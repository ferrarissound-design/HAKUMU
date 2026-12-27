import {request,quest} from '../story/quests.js'
import {commands,jobs,talk,factions,topics,propose,vote,lead} from '../npc/index.js'
import {items,take} from '../story/items.js'
import {clock,day,dist} from '../core/util.js'
import {areaAt,visible} from '../world/index.js'

const name=(g,id)=>id==null?'―':(g.npcs[id]||g.p).name
const list=o=>Object.entries(o).map(([k,v])=>k+' '+(typeof v==='number'?Math.round(v):v)).join('　')
const status=n=>n.death?'死亡':n.missing?'行方不明':n.party?'同行':n.action
const free=g=>g.observer||g.debug
const known=(g,n)=>free(g)||n.met||dist(g.p,n)<190&&visible(g.p,n)
const orders=['ついてこい','待機','周囲を調べる','撤退','救助','防御優先','隠密優先']
const tint=['#9ab4b7','#75cabb','#e1c68f','#ec7764','#c69fe5']
function display(width,height,draw){
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=height;canvas.className='chart'
 const c=canvas.getContext('2d');c.imageSmoothingEnabled=false
 c.fillStyle='#152a32'
 for(let x=0;x<width;x+=24)c.fillRect(x,0,1,height)
 for(let y=0;y<height;y+=24)c.fillRect(0,y,width,1)
 c.font='18px Dot,monospace'
 c.textBaseline='middle'
 draw(c)
 return canvas
}
function network(ui,g,focus,others){
 const members=others.filter(n=>n!==focus).map(n=>({
  n,relation:focus.id<0?n.trust:focus.relations[n.id].信頼,
  mutual:focus.id<0?null:n.relations[focus.id].信頼,
  active:n.met||free(g)
 })).sort((a,b)=>(b.active-a.active)||Math.abs(b.relation-45)-Math.abs(a.relation-45)).slice(0,6)
 return display(864,312,c=>{
  const card=(n,x,y,center)=>{
   const accent=center?'#e1c68f':tint[factions.indexOf(n.faction)||0]
   c.fillStyle='#10252e';c.fillRect(x-100,y-35,200,70)
   c.fillStyle=accent;c.fillRect(x-100,y-35,200,2)
   c.drawImage(ui.pic(n.id),x-97,y-32,64,64)
   c.textAlign='left'
   c.fillText(n.name,x-24,y-11,116)
   c.fillStyle='#ecf3f3';c.fillText(n.id<0?'あなた':n.job,x-24,y+13,116)
  }
  for(const [i,{n,relation,mutual,active}] of members.entries()){
   const dx=i%2?1:-1,x=432+dx*310
   const y=156+100*(Math.floor(i/2)-Math.floor((members.length-1)/2)/2)
   const color=!active?'#729094':relation>59?'#72d0bb':relation<35?'#ea796b':'#a1b7c6'
   c.strokeStyle=color;c.lineWidth=2;c.beginPath()
   c.moveTo(432,156);c.lineTo(432+dx*140,y);c.lineTo(x-100*dx,y)
   c.stroke()
   c.textAlign='center';c.fillStyle=color
   const value=v=>free(g)?Math.round(v):v>59?'信頼':v<35?'警戒':'中立'
   c.fillText(active?value(relation):'未交流',432+dx*170,y-14)
   if(mutual!==null&&active)c.fillText(value(mutual),432+dx*175,y+16)
   card(n,x,y,false)
  }
  card(focus,432,156,true)
 })
}
function support(g){
 return display(864,204,c=>{
  const h=g.history,wide=Math.max(1,h.length-1)
  c.fillStyle='#a0b5bd';c.fillText('支持率',20,23);c.fillText('人数推移',550,23)
  for(const [i,key] of factions.entries()){
   const y=56+i*30,group=g.factions[key]
   c.fillStyle=tint[i]
   c.fillText(key,20,y)
   c.fillRect(115,y-8,group.support*3,16)
   c.fillText(group.support+'%',446,y)
   c.strokeStyle=tint[i];c.lineWidth=2;c.beginPath()
   h.forEach((point,index)=>c.lineTo(550+index*290/wide,182-point.counts[i]*4.5))
   c.stroke()
  }
  c.strokeStyle='#f4fafb';c.beginPath()
  h.forEach((point,index)=>c.lineTo(550+index*290/wide,182-point.alive*4.5))
  c.stroke()
 })
}

export function people(ui,g,page){
 const {panel,btn,p,row,grid,h,sub,pic,go,toast,menu}=ui
 const back=()=>go(page)
 const knownNPCs=g.npcs.filter(n=>known(g,n))
 const team=g.npcs.filter(n=>n.party&&n.hp>0)
 const leader=name(g,g.leader)
 const detail=n=>{
  const info=[row(pic(n.id),p(n.age+'歳　'+n.job+'　'+n.outfit+'\n'+n.faction+'　'+areaAt(n).name+' ／ '+status(n))),
   h('状態'),p('HP '+Math.ceil(n.hp)+'　信頼 '+Math.round(n.trust)+'　得意 '+n.skill+'　苦手 '+n.weak),
   p(n.bio+'。'+n.aim+'。'),sub('家族　'+n.family+'　趣味　'+n.hobby+'　価値観　'+n.value),
   n.personal||free(g)?p(n.secret+'。'):null]
  if(free(g))info.push(
   h('行動理由'),p(n.death||n.reason),sub('位置 '+Math.round(n.x)+' / '+Math.round(n.y)+'　空腹 '+Math.round(n.hunger)+'　渇き '+Math.round(n.thirst)),
   h('行動の効用値'),p(list(n.scores)),h('人格'),p(list(n.traits)),h('感情'),p(list(n.feel)),
   h('記憶と伝達経路'),...n.memory.slice().reverse().map(m=>p(
    day(m.time)+'日 '+clock(m.time)+'　'+m.text+'　確度 '+m.confidence+'%\n'+m.via.map(i=>name(g,i)).join(' → '))),
   h('対人評価（本人から相手へ）'),...g.npcs.filter(v=>v!==n).map(v=>p(v.name+'　'+list(n.relations[v.id]))))
  panel(n.name,[g.observer?btn('追跡する',()=>ui.follow(n),'accent'):null,...info],back)
 }
 const tile=(n,fn)=>btn('',fn,'',pic(n.id),p(n.name+'\n'+status(n)))
 if(page==='生存者一覧'){
  panel(page,[sub('確認済み '+knownNPCs.length+' ／ 30　　食料 '+Math.floor(g.base.food)+'　飲料水 '+Math.floor(g.base.water)),
   grid(3,...g.npcs.map(n=>known(g,n)?tile(n,()=>detail(n)):p('　未確認')))],menu)
 }else if(page==='人物相関図'){
  function draw(center){
   panel(page,[network(ui,g,center,knownNPCs),
    sub('中心からの評価が上段、相手からが下段。関係の強い６人まで表示。'),
    h('中心人物の変更'),grid(3,...[g.p,...knownNPCs].map(n=>btn(n.id<0?'あなた':n.name,()=>draw(n),center===n?'accent':'')))],menu)
  }
  draw(g.observer?g.npcs[0]:g.p)
 }else if(page==='派閥勢力図'){
  const sections=factions.map(f=>{
   const s=g.factions[f]
   return [h(f+'　'+s.count+'人　代表 '+name(g,s.leader)),p(s.goal+'　結束 '+s.unity+'　影響力 '+s.influence+(free(g)?'　個人備蓄 '+s.food:'')),
    sub(list(s.stance)),p(knownNPCs.filter(n=>n.faction===f&&n.hp&&!n.missing).map(n=>n.name).join('　'))]
  })
  panel(page,[support(g),sub('白線は拠点人数。直近の集計を表示。　全体代表 '+leader),
   !g.observer?[h('支持する派閥を選び、代表選を提案'),grid(3,...factions.map(f=>btn(f,()=>{const s=lead(g,f);back();toast(s)},g.p.faction===f?'accent':'')))]:null,
   ...sections],menu)
 }else if(page==='会議'){
  const m=g.meeting
  const laws=topics.filter((_,i)=>g.laws[i])
  const cast=yes=>{
   if(g.meeting!==m)return back()
   const result=vote(g,yes);back();toast(result)
  }
  panel(page,[h('代表　'+leader),p('実施中　'+(laws.join(' ／ ')||'なし')),
   m?[h(m.topic),p('提案者　'+name(g,m.by)+'　　採決 '+day(m.until)+'日 '+clock(m.until)),sub('採決前に一人ずつ話し、説得できる。'),
    g.observer?null:grid(2,btn('賛成して採決',()=>cast(true),'accent'),btn('反対して採決',()=>cast(false)))]:g.observer?p('提案なし'):
    [h('新しい議題'),sub('提案から２時間で自動採決。可決済みの方針を再提案すると解除。'),
     grid(2,...topics.map((topic,i)=>btn((g.laws[i]?'解除　':'')+topic,()=>{const s=propose(g,topic);back();toast(s)})))]],menu)
 }else{
  panel(page,[h('探索隊　'+(team.length+1)+' ／ 4'),sub('同行者は会話で勧誘。拠点に戻るか、撤退を指示して解散。'),
   ...team.map(n=>[row(pic(n.id),p(n.name+'　HP '+Math.ceil(n.hp)+'\n'+n.skill+'　'+n.order)),
    g.observer?null:grid(4,...orders.map(o=>btn(o,()=>{n.order=o;n.follow=0;back()},n.order===o?'accent':'')))])],menu)
 }
}

export function dialogue(ui,g,n){
 const {panel,btn,p,row,grid,sub,pic,close,el}=ui
 if(g.observer)return
 const render=(text,choices)=>{
  const response=p('「'+text+'」')
  response.style.flex='1'
  panel(n.name,[row(pic(n.id),response),sub(n.job+'　'+n.faction+'　信頼 '+Math.round(n.trust)+'　得意 '+n.skill),choices||grid(4,...commands.map(c=>btn(c,()=>choose(c))),g.started&&btn(n.quest==='active'?'依頼を報告':'個人の依頼',errand,'accent'),
   g.p.mind<32&&btn('声を確かめる',()=>{g.p.mind=Math.min(40,g.p.mind+6);render('大丈夫。私の声、聞こえる？　ゆっくり息をして。')}))],close,'dialogue')
 }
 function errand(){
  if(n.quest==='done'||n.quest==='refused')return render(request(g,n))
  const resolve=i=>render(quest(g,n,i))
  const refuse=()=>render('この依頼は二度と受けられない。',row(btn('依頼を断る',()=>resolve(1),'accent'),btn('戻る',errand)))
  render(request(g,n),row(btn(n.quest==='active'?'資料を見せる・品物を渡す':'引き受ける',()=>resolve(0),'accent'),btn('断る',refuse),btn('戻る',cancel)))
 }
 const reply=(c,arg)=>{
  if(n.hp<=0||n.missing)return close()
  if(c==='物資を渡す'&&!take(g,arg))return render('手元にないようだ。')
  render(talk(g,n,c,arg))
 }
 const cancel=()=>render(n.said)
 function choose(c){
  if(c==='物資を渡す'){
   const ids=Object.keys(g.p.bag).filter(id=>items[id]&&items[id].kind!=='重要品')
   return render('一つ分けると、信頼が深まる。',grid(3,btn('戻る',cancel),...ids.map(id=>btn('',()=>reply(c,id),'',pic(id),items[id].name))))
  }
  if(c==='仕事を頼む')return render('何を頼みますか。',grid(3,btn('戻る',cancel),...jobs.map(j=>btn(j,()=>reply(c,j)))))
  if(c==='取引する')return render(g.p.bag.tape?'布テープを天然水と交換する？':'天然水を布テープと交換する？',
    grid(2,btn('交換する',()=>reply(c),'accent'),btn('戻る',cancel)))
  if(c==='同行を依頼する'&&n.party)return render('ここで別行動にする？',grid(2,btn('別れる',()=>reply(c)),btn('戻る',cancel)))
  reply(c)
 }
 render(talk(g,n,commands[0]))
}
