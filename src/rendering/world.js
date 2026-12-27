import {areas,props,spots,exits,visible,grates,shortcuts} from '../world/index.js'
import {ground} from './worldFloor.js'
import {brush,INK,NIGHT,CREAM,RED,hash,paper} from './worldPixels.js'
import {furniture,lettering} from './worldProps.js'
import {person} from './worldPeople.js'
import {beast} from './worldBestiary.js'
import * as opening from './title.js'
export {portrait} from './worldPeople.js'

const angles={up:-Math.PI/2,down:Math.PI/2,left:Math.PI,right:0}
const station={バリケード:1,発電機:17,医務室:14,休憩所:11,食料倉庫:8,監視所:13,無線設備:16,作業台:4,非常灯:2,避難経路:15}
const tracks=[]
let mask,last
function halo(c,x,y,r,color,opacity){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,'transparent')
  c.globalAlpha=opacity;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.globalAlpha=1
}
function edge(c,r,start,span,color) {
  const {box}=brush(c)
  for(let j=0;j<r*span;j++){
    const a=start+j/r
    box(Math.cos(a)*r,Math.sin(a)*r,2,2,color)
  }
}
function actor(c,a,t) {
  const {box,oval,line}=brush(c)
  const mob=a.type!=null, dead=a.hp<=0
  c.save()
  c.translate(Math.round(a.x),Math.round(a.y))
  oval(-10,-5,21,7,'#0c122281')
  if(dead||a.hurt>0)oval(-14,-5,28,6,'#741d2ad1')
  if(mob){
    if(!dead){
      const hiding=a.type===5&&!a.moving&&!a.wind&&!a.attack&&!a.hurt
      c.save()
      if(a.type===7)c.globalAlpha=.37
      if(hiding)c.globalAlpha=.15
      if(a.dir==='left')c.scale(-1,1)
      beast(c,a.type,t*(a.moving?1:.38),a.wind,a.attack)
      c.restore()
      if(hiding&&t%2.1<.4)line(-10,-1,7,-23,CREAM)
    }
  }else person(c,a,t)
  if(a.slow>0)for(let j=-4;j<5;j++)line(j*4,0,-2*j,-9+j,CREAM)
  if(a.hurt>0&&!dead){
    for(let j=0;j<12;j++){
      const r=27-a.hurt*49
      line(Math.sin(j)*r,Math.cos(j)*r-14,Math.sin(j)*(r+4),Math.cos(j)*(r+4)-14,j%2?CREAM:RED)
    }
  }
  c.translate(0,-9)
  const angle=angles[a.dir]??0
  if(a.wind>0&&!dead){
    const blink=Math.sin(t*15)>0
    edge(c,a.range,0,Math.PI*2,blink?'#fb7558':'#ffb887')
  }
  if(a.attack>0&&!dead){
    if(a.shot)line(0,-4,a.shot.x-a.x,a.shot.y-a.y-5,'#ffdc79')
    else {
      const span=angle+1.5-a.attack*10,r=a.range||25
      edge(c,r,span-.9,1,mob?'#ff826b':'#f9f8ee')
      edge(c,r-3,span-.6,.7,mob?RED:'#b3ced3')
      line(0,0,Math.cos(span)*r,Math.sin(span)*r,CREAM)
    }
  }
  if(a.guard)edge(c,14,angle-1,2,'#91eefe')
  c.restore()
}
function lights(c,g,cam,t,s,night,lit) {
  if(!mask)mask=paper(480,270)
  const {zone,x,y}=cam, m=mask.getContext('2d'),p=g.observer?cam:g.p
  const px=p.x-x+240,py=p.y-y+135
  const out=areas[zone].outdoor
  const coming=!g.started&&g.stage>=5
  const dim=lit?(g.started||coming?.45:.21):out?night?.82:.51:.84
  m.clearRect(0,0,480,270)
  m.fillStyle='rgba(3,12,32,'+dim+')';m.fillRect(0,0,480,270)
  m.globalCompositeOperation='destination-out'
  const flashing=t%8.4<.15?s.flash:0
  if(lit){
    for(let j=0;j<2;j++)for(let i=0;i<3;i++){
      const u=Math.floor(x/224)*224+i*224-x+12,v=Math.floor(y/176)*176+j*176-y+52
      halo(m,u,v,161,'white',.85-.74*flashing)
    }
  }
  halo(m,px,py,lit?94:71,'white',lit?.8:.63)
  if(p.light){
    m.save();m.translate(px,py-11);m.rotate(angles[p.dir])
    m.beginPath();m.moveTo(0,0);m.arc(0,0,173,-.5,.5);m.clip()
    halo(m,60,0,122,'white',.96)
    m.restore()
    halo(c,px+45*Math.cos(angles[p.dir]),py+45*Math.sin(angles[p.dir])-10,60,'#fff1b1',.14)
  }
  m.globalCompositeOperation='source-over'
  c.drawImage(mask,0,0)
  if(!out&&lit&&zone===1){
    const sweep=652-x+Math.floor(x/480)*480
    for(let j=0;j<18;j++){
      const u=(sweep%480)-156+j*8
      c.fillStyle='rgba(236,242,208,'+(.004*(18-j))+')'
      c.beginPath();c.moveTo(u,0);c.lineTo(u+16,0);c.lineTo(u-44,270);c.lineTo(u-60,270);c.fill()
    }
  }
  if(!night&&!out)halo(c,121,218,270,'#fff2bd',.07)
  if(g.time/60%24>=16&&g.time/60%24<19)halo(c,81,16,340,'#ffa668',.21)
  if(!out&&!lit){
    for(let i=0;i<3;i++){
      const u=Math.floor(x/224)*224+i*224-x+12,v=Math.floor(y/176)*176-y+172
      halo(c,u,v,91,'#ff4930',g.base.facilities.非常灯?.41:.18)
    }
  }
  if(s.horror&&p.mind<48){
    const r=Math.max(36,p.mind*3)
    const v=c.createRadialGradient(px,py,r,px,py,231)
    v.addColorStop(0,'transparent');v.addColorStop(1,'#160717')
    c.globalAlpha=s.horror;c.fillStyle=v;c.fillRect(0,0,480,270);c.globalAlpha=1
    if((t%12)<1.1&&p.mind<27){
      c.save();c.globalAlpha=.37*s.horror;c.translate(px+(Math.sin(t*3)>0?90:-90),py-35)
      beast(c,2,t,0,0);c.restore()
    }
  }
}
function weather(c,g,cam,t,s) {
  const out=areas[cam.zone].outdoor,mist=opening.getMist?.()
  const intensity=g.started?out?.43+g.fog*.65:.09+g.fog*.13:0
  if(cam.zone===1&&(g.started||g.stage>=5)){
    // Light through the entrance turns milky before the first glass breaks.
    const y=135+702-cam.y
    if(y<380){
      const opacity=g.started?.8:Math.min(.8,(g.seconds-24)*.057)
      const haze=c.createLinearGradient(0,y-61,0,y+15)
      haze.addColorStop(0,'transparent');haze.addColorStop(1,'#deeff0')
      c.globalAlpha=Math.max(0,opacity)
      c.fillStyle=haze;c.fillRect(0,y-61,480,86)
      c.globalAlpha=1
    }
  }
  const wind=g.weather===4?-28:9
  if(intensity>0&&mist){
    const p=g.observer?cam:g.p
    const x=p.x-cam.x+240,y=p.y-cam.y+135
    const fog=c.createRadialGradient(x,y,34,x,y,221)
    fog.addColorStop(0,'transparent');fog.addColorStop(1,'#b9d1db')
    c.globalAlpha=intensity*.44;c.fillStyle=fog;c.fillRect(0,0,480,270)
    for(let j=0;j<(s.low?1:2);j++){
      const dx=Math.floor(t*wind*(j?1.7:1)-cam.x*.63)
      c.globalAlpha=intensity*(j?.38:.49)
      const start=((dx%520+520)%520)-520
      for(let u=start;u<480;u+=520)c.drawImage(mist,u,j?-77:-6)
    }
    c.globalAlpha=1
  }
  if(out&&[2,3].includes(g.weather)){
    const {line}=brush(c)
    for(let i=0;i<(s.low?34:g.weather===2?86:215);i++){
      const x=((hash(i)*520+5200-t*77)%520+520)%520,y=(hash(i*13)*285+t*270)%285
      line(x,y,x-2,y+8,'#daeafc67')
    }
  }
}
function markers(c,g,t,inView,cam) {
  const {box,line,block}=brush(c)
  for(const e of exits.filter(inView)){
    c.save();c.translate(e.x,e.y+Math.round(Math.sin(t*3)*2));c.rotate(({W:2,E:0,N:-1,S:1})[e.dir]*Math.PI/2)
    for(let i=0;i<6;i++)box(i-3,-6+i,2,13-i*2,i===5?'#85fcdd':INK)
    c.restore()
    const x=e.dir==='W'?e.x+24:e.dir==='E'?e.x-24:e.x
    const y=e.dir==='N'?e.y+20:e.y-15,name=areas[e.to].name
    if(e.zone===1&&e.to===18&&e.dir==='S')continue
    const onActor=a=>a.zone===e.zone&&Math.abs(a.x-x)<name.length*6+10&&a.y>=y-11&&a.y<y+34
    if(Math.abs(x-cam.x)+name.length*6>235||y-cam.y< -103||y-cam.y>110||
      !g.observer&&onActor(g.p)||g.npcs.some(onActor))continue
    box(x-name.length*6-4,y-12,name.length*12+8,16,'#0c1924ce')
    lettering(c,name,x,y,12,'#baffef')
  }
  for(const e of shortcuts(g).filter(inView)){
    const {x,y}=e, hero=g.observer?cam:g.p
    const distance=Math.hypot(x-hero.x,y-hero.y)
    const glow=Math.sin(t*3)>0?'#efd587':'#c49349'
    for(const d of [-1,1]){
      box(x-13,y+8*d,26,1,glow)
      for(const j of [-1,1])box(x+13*j,y+6*d,1,5,glow)
    }
    if(distance>107||distance<36||Math.abs(x-cam.x)>201||Math.abs(y-cam.y)>93)continue
    if(g.npcs.some(a=>a.zone===e.zone&&Math.abs(a.x-x)<38&&Math.abs(a.y-y)<27))continue
    box(x-34,y-27,68,16,'#271f18ef')
    lettering(c,e.name,x,y-15,12,'#f9d58b')
  }
  for(const item of spots.filter(inView)){
    if(g.searched?.[item.id]||(!g.observer&&Math.abs(item.x-g.p.x)<9&&Math.abs(item.y-g.p.y)<15))continue
    const x=item.x,y=item.y-16,r=2+Math.sin(t*3+x)
    if(!g.started&&item.id===5&&x>cam.x-203&&x<cam.x+203&&Math.abs(y-cam.y)<102){
      box(x-37,y-48,74,16,'#122329ea')
      lettering(c,'買い物かご',x,y-36,12,'#ffde87')
    }
    box(x-2,y-2,5,5,'#806742')
    box(x-1,y-3,3,7,'#fcc265')
    line(x,y-r-2,x,y+r+2,'white')
    line(x-r-1,y,x+r+1,y,'white')
  }
  for(const [name,level] of Object.entries(g.base.facilities)){
    const a=areas[station[name]]
    if(!a||!level)continue
    const x=a.x+a.w/2+50,y=a.y+19
    if(!inView({x,y,zone:a.zone}))continue
    if(name==='バリケード'){
      for(let j=0;j<3;j++)for(const d of [-1,1])
        block(a.x+154+d*60,a.y+210+j*6,44,4,'#916642')
    }
    block(x,y,65,16,'#196453')
    lettering(c,name+' '+level,x+32,y+12,11)
  }
}
export function drawWorld(ctx,g,cam,t,s) {
  const {x,y,zone}=cam,{box,line,oval}=brush(ctx),me=g.observer?cam:g.p
  const inView=a=>a.zone===zone&&Math.abs(a.x-x)<302&&Math.abs(a.y-y)<265
  const night=g.time/60%24<6||g.time/60%24>=19
  const lit=!areas[zone].outdoor&&(zone===1?g.base.power>0||(!g.started&&!s.flash):!night&&zone!==17&&zone!==30)
  ctx.save();ctx.imageSmoothingEnabled=false
  ctx.fillStyle=INK;ctx.fillRect(0,0,480,270)
  ctx.save();ctx.translate(240-x,135-y)
  ctx.drawImage(ground(zone),0,0)
  for(const hatch of grates.filter(inView)){
    const {x,y}=hatch
    box(x-13,y-8,26,16,'#14242f82')
    box(x-12,y-7,24,13,'#647478')
    box(x-11,y-6,22,11,'#404c53')
    for(let j=-9;j<=9;j+=3)box(x+j,y-6,1,11,'#819094')
    for(const side of [-1,1])box(x+side*10,y-6,2,2,'#c1bc97')
    box(x-4,y+3,8,2,NIGHT)
  }
  if(last!==g){tracks.length=0;last=g}
  if(me.moving&&(!tracks.length||tracks.at(-1).zone!==zone||Math.hypot(me.x-tracks.at(-1).x,me.y-tracks.at(-1).y)>10)){
    tracks.push({x:me.x,y:me.y,t,zone,side:tracks.length%2*4-2})
    if(tracks.length>42)tracks.shift()
  }
  for(const f of tracks)if(f.zone===zone&&t-f.t<7)box(f.x+f.side,f.y-1,3,4,'#101f3836')
  if(g.started&&zone===1&&Math.abs(x-1232)<286&&y>501){
    box(1202,704,60,16,NIGHT)
    for(let i=0;i<24;i++){
      const u=1200+hash(i)*64,v=687+hash(i*31)*32
      line(u,v,u+hash(i)*6,v-3,i%2?'#8da3b0':'#d4e7ee')
    }
  }
  if(g.started){
    for(let j=0;j<(zone===1?225:27);j++){
      const xx=hash(j*61+zone)*(zone===1?1742:563),yy=hash(j*38+zone)*(zone===1?692:332)
      box(xx,yy,3+hash(j)*5,4,j%2?'#9f5842':'#baba9a')
      line(xx,yy+3,xx+5,yy+3,NIGHT)
    }
    if([18,22,23,24,27,30].includes(zone)){
      for(let j=0;j<24;j++)oval(196-j*4,193+Math.sin(j)*3,6+hash(j)*6,3,'#592839aa')
    }
  }
  const rows=props.filter(p=>p.zone===zone&&Math.abs(p.x+p.w/2-x)<330&&Math.abs(p.y-y)<230)
  const mobs=g.started?g.monsters.filter(a=>inView(a)&&(!a.hp||g.observer||visible(a,me)||a.type===7)): []
  const actors=[...g.npcs.filter(a=>inView(a)&&!a.missing),...mobs]
  if(!g.observer)actors.push(me)
  rows.push(...actors)
  rows.sort((a,b)=>a.y+(a.h||0)-b.y-(b.h||0))
  for(const a of rows){
    if(!a.w){
      if(a!==me&&a.type==null&&Math.abs(me.x-a.x)<14&&Math.abs(me.y-a.y)<26)ctx.globalAlpha=.55
      actor(ctx,a,t)
      ctx.globalAlpha=1
    }
    else {
      if(me.x>=a.x-7&&me.x<=a.x+a.w+7&&me.y>=a.y-36&&me.y<a.y+a.h)ctx.globalAlpha=.46
      furniture(ctx,a);ctx.globalAlpha=1
    }
  }
  if(zone===1){
    for(const a of areas.slice(1,16)){
      const xx=a.x+176,yy=a.y+11
      const width=a.name.length*12+30
      if(Math.abs(xx-x)+width/2>237||Math.abs(yy-y)>121||a.y===0)continue
      if(actors.some(b=>Math.abs(b.x-xx)<width/2+8&&b.y>yy-9&&b.y<yy+43))continue
      const skew=Math.round(Math.sin(t*1.3+a.id)*1.4)
      for(let d of [-1,1])line(xx+23*d,yy-22,xx+23*d+skew,yy-3,NIGHT)
      box(xx-width/2+skew,yy-6,width,19,INK)
      box(xx-width/2+skew+1,yy-5,width-2,16,a.id===1?RED:'#28605a')
      lettering(ctx,a.name,xx+skew,yy+7)
    }
  }
  if([18,20,21,25,29].includes(zone)){
    // Sagging aerial lines
    for(let j=0;j<3;j++){
      for(let i=0;i<59;i++){
        const f=u=>u*.12+51+Math.sin(u/182)*20+j*4+Math.sin(t+j)*2
        line(i*10,f(i*10),i*10+10,f(i*10+10),'#04111886')
      }
    }
    for(const p of rows.filter(a=>a.type==='lamp')){
      const u=p.x+8,v=p.y-41
      if(!s.low){
        box(u-11,v+62,22,1,'#ba9476')
        for(let i=0;i<19;i++)box(u-6+hash(i)*9,v+64+i,5,1,i%2?'#ce994b':'#956646')
      }
    }
  }
  ctx.restore()
  lights(ctx,g,cam,t,s,night,lit)
  for(const a of rows){
    if(a.type==='lamp'){
      const u=a.x+8-x+240,v=a.y-40-y+135
      const alpha=t%4.8<.11?.5:.78
      halo(ctx,u,v,87,'#e1ac5c',alpha*.67)
      halo(ctx,u,v,28,'#ffcb6b',alpha)
      halo(ctx,u,v+39,39,'#fab766',.36)
    }else if(a.type==='car'||a.type==='truck'){
      const u=a.x-x+243,v=a.y+a.h-y+111
      halo(ctx,u,v,24,'#f43030',.66)
      halo(ctx,u+a.w-7,v,26,'#f5dba4',.5)
    }else if(lit&&(a.type==='radio'||a.type==='screen'||a.type==='till')){
      halo(ctx,a.x-x+257,a.y-y+131,27,'#80dbbe',.24)
    }else if(lit&&a.type==='notice'){
      halo(ctx,a.x-x+240+a.w/2,a.y-y+110,64,'#e1c984',.24)
    }
  }
  weather(ctx,g,cam,t,s)
  ctx.translate(240-x,135-y)
  markers(ctx,g,t,inView,cam)
  ctx.restore()
}
