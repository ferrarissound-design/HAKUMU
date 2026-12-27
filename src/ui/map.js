import {areas,areaAt,exits,spots,shortcuts} from '../world/index.js'
import {panel,btn,sub,row,el,p} from './shell.js'
export function map(g,inside=g.p.zone<18){
 const cv=el('canvas','chart')
 cv.width=800;cv.height=330
 const c=cv.getContext('2d')
 const a=areaAt(g.p)
 const nodes=inside?[0,17,0,16,0,15,10,11,12,13,5,4,9,8,14,6,7,2,1,3,0,0,0,18,0]:[0,1,15,19,18,21,22,20,24,23,25,26,27,28,29,0,0,30]
 const cols=inside?5:3,step=inside?156:256
 function xy(i){return [400+(i%cols-Math.floor(cols/2))*step,inside?39+Math.floor(i/5)*63:30+Math.floor(i/3)*54]}
 c.strokeStyle='#58868c';c.lineWidth=2
 for(let i=0;i<nodes.length;i++){
  const id=nodes[i]
  if(!id)continue
  for(let j=i+1;j<nodes.length;j++){
   const to=nodes[j]
   if(!to)continue
   const open=inside&&id<=15&&to<=15&&(j===i+cols||j===i+1&&i%cols!==4)
   if(!open&&!exits.some(e=>areaAt(e).id===id&&e.to===to))continue
   c.beginPath();c.moveTo(...xy(i));c.lineTo(...xy(j));c.stroke()
  }
 }
 nodes.forEach((id,i)=>{
  if(!id)return
  const [x,y]=xy(i),here=a.id===id,seen=g.visited.includes(id)
  c.fillStyle=here?'#943932':seen?'#215157':'#142832'
  c.fillRect(x-71,y-20,142,40);c.strokeStyle=here?'#f7b39a':'#53727a';c.strokeRect(x-71,y-20,142,40)
  c.fillStyle=seen?'white':'#a5baba';c.font=(areas[id].name.length>=7?16:19)+'px Dot';c.textAlign='center'
  c.fillText(areas[id].name,x,y+6)
 })
 const passage=shortcuts(g).find(x=>x.area===a.id)
 const remain=spots.filter(o=>o.area===a.id&&!g.searched[o.id])
 panel('地図',[row(btn('店内案内図',()=>map(g,true),inside?'accent':''),btn('霧ヶ瀬市',()=>map(g,false),inside?'':'accent'),sub('赤　現在地　／　青緑　探索済み')),cv,
  p('現在地　'+a.name+'　　危険度 '+a.danger+' ／ 5'),
  passage?hatch(passage):sub('区画の資料を読むと、近道の格子が金色に光る。'),el('br',''),sub('探索地点　'+(remain.map(o=>o.name).join('・')||'探索済み')+'　　◆ 印で調べる。出入口は矢印の近くで決定。')])
}
function hatch(e){
 const a=areas[e.area]
 const dx=e.x-a.x-a.w/2,dy=e.y-a.y-a.h/2
 const dir=(Math.abs(dy)<28?'':dy<0?'北':'南')+(Math.abs(dx)<28?'':dx<0?'西':'東')
 return p('近道　'+e.name+'（区画の'+(dir||'中央')+'） → '+areas[e.to].name+'　疲労 ＋3')
}
