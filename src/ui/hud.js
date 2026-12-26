import {standard,short} from './keymap.js'
import {el,$,btn,ui} from './shell.js'
import {day,clock,weather} from '../core/util.js'
import {areas,areaAt,props} from '../world/index.js'
import {items} from '../story/index.js'
import {targets} from '../core/game.js'

const hud=$('hud')
function part(id){
 const a=el('div','');a.id=id;hud.append(a);return a
}
const vitals=part('vitals'),where=part('where'),prompt=part('prompt'),caption=part('caption'),watch=part('watch')
const bars=['HP','持久','精神'].map((name,i)=>{
 const bar=el('b','')
 bar.style.background=['#e16656','#8fd9ad','#7cb6e2'][i]
 vitals.append(el('section','',el('i','',bar),name))
 return bar
})
where.style.whiteSpace=watch.style.whiteSpace='pre-line'
const info=el('span','')
watch.append(info,btn('観察メニュー',()=>ui.menu()))
export const titleOf=a=>a.to?(a.secret?a.name+'　':'移動　')+areas[a.to].name:a.job?'話す　'+a.name:'調べる　'+a.name
const update=(element,value)=>{if(element.textContent!==value)element.textContent=value}
export function hudUpdate(app){
 const {g,mobile}=app,p=g.p
 const k=a=>short((app.settings.keys||standard)[a])
 vitals.hidden=g.observer;watch.hidden=!g.observer;where.hidden=g.observer
 if(g.observer){
  const focus=app.watch
  update(info,day(g.time)+'日　'+clock(g.time)+'　×'+app.speed+'　生存 '+g.npcs.filter(n=>n.hp>0&&!n.missing).length+'　食料 '+Math.floor(g.base.food)+'\n'+(focus?focus.name+'　'+focus.action+'　'+focus.reason:'自由視点'))
  update(prompt,'')
 }else{
  ;[p.hp,p.stamina,p.mind].forEach((v,i)=>bars[i].style.width=Math.ceil(v)+'%')
  update(where,day(g.time)+'日目　'+clock(g.time)+'　'+(g.started?weather[g.weather]:'曇り')+'\n'+areaAt(p).name+'\n'+(items[p.weapon]?.name||'素手')+'　'+(p.light?'点灯':'電池')+' '+Math.ceil(p.battery)+'%')
  const list=targets(g)
  update(prompt,list.length?(mobile?'調査　':'[ '+k('interact')+' ]　')+titleOf(list[0])+(list.length>1?'　＋':''):'')
 }
 const recent=g.log.at(-1)
 const fallback=g.observer?'':g.meeting?'会議　'+g.meeting.topic+'　'+clock(g.meeting.until)+'まで':g.seconds<65?(mobile?'光る場所で「調査」　「一覧」で目的を確認':k('interact')+'　調査・会話　　'+k('menu')+'　メニュー　　'+k('map')+'　地図'):''
 update(caption,g.announcement||(recent&&g.time-recent.time<5?recent.text:fallback))
}
export function debugOverlay(c,g,cam,fps,detail){
 c.save()
 if(detail){
  c.translate(240-cam.x,135-cam.y)
  c.strokeStyle='#f3d57a'
  for(const b of props)if(b.zone===cam.zone)c.strokeRect(b.x,b.y,b.w,b.h)
  for(const m of g.monsters)if(m.zone===cam.zone){
   c.beginPath();c.arc(m.x,m.y,m.sight,0,2*Math.PI);c.stroke()
   c.strokeRect(m.x-5,m.y-5,10,10)
  }
  c.strokeStyle='#69d9a9'
  for(const n of g.npcs)if(n.zone===cam.zone){
   c.beginPath();c.moveTo(n.x,n.y);for(const pt of n.path)c.lineTo(pt.x,pt.y)
   c.stroke()
  }
 }
 c.restore()
 c.fillStyle='#051012';c.fillRect(139,4,202,12)
 c.fillStyle='#79e793';c.font='10px monospace'
 c.fillText(fps+'FPS '+g.p.zone+' / '+Math.round(g.p.x)+','+Math.round(g.p.y)+' #'+g.seed,142,13)
}
