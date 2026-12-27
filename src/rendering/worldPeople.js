import {INK,CREAM,NIGHT,RED,tint,brush,paper} from './worldPixels.js'

const outfits='c25738 3a8b66 3d4d67 d64b42 41865f aa342e 41609a 626c4a e6f5ed cdb287 956443 3973ab 314769 842d45 e2ebee e0a737 354054 765295 39446d 77b9d2 ecbc3a d98580 9d6d44 b299bf 459174 465b9b bb913c c43d34 808892 3e6058 bf9873'.split(' ')
function style(id){
  const i=id+1
  const woman=[3,5,8,11,14,15,19,21,23,24,27,28,30].includes(i)
  const coat='#'+outfits[i]
  const hair=i===22||i===23?'#c3c4bb':[6,9,13,26].includes(i)?'#79808b':
    ['#302e37','#432e30','#282731','#773e2d','#3a3844','#694641','#202839'][i%7]
  const hat=[6,10,12,20,25,26,27,29].includes(i)
  const skin=['#e6ac81','#d79a76','#ecb891','#f2be90','#c38461'][i%5]
  return {i,skin,coat,hair,hat,woman,glasses:[1,4,9,13,14,18,22,30].includes(i),big:[1,7,10,12,16,25].includes(i)}
}
export function portrait(ctx,id){
  const {i,skin,coat,hair,hat,woman,glasses,big}=style(id)
  const {box,oval,line}=brush(ctx)
  ctx.save()
  ctx.scale(2,2)
  box(0,0,32,32,NIGHT)
  for(let j=0;j<15;j++)line(0,12+j*2,31,-5+j*2,'#31444b')
  const dark=tint(skin,-51),m=big?1:0,brow=i%3
  if(woman)oval(i%2?4:7,4,22,23+i%6,hair)
  oval(1-m,24,30+2*m,22)
  oval(2-m,25,28+2*m,20,coat)
  box(11,20,10,10)
  box(12,21,8,8,dark)
  box(13,25,5,5,skin)
  for(const s of [-1,1]){
    for(let j=0;j<4;j++)line(16+s*6,23+j,16+s*2,29+j,j===0?INK:CREAM)
  }
  oval(6-m,4,20+2*m,21)
  oval(7-m,5,18+2*m,19,dark)
  oval(7-m,6,16+m,17,skin)
  oval(9,8,11,8,tint(skin,16))
  box(6-m,14,2,4,dark)
  box(24+m,14,2,4,dark)
  for(let j of [10,17]){
    const y=13+(i%2)
    box(j,y,4,2,'#f4d8b1');box(j+1,y,2,2,INK)
    line(j-1,y-1,j+3,y-1)
    line(j-1,y-(j===10?4:brow+2),j+3,y-(j===10?brow+2:4),tint(hair,-13))
    if(glasses){
      box(j-1,y-2,6,1); box(j-1,y+2,6,1); box(j-1,y-1,1,3); box(j+4,y-1,1,3); box(15,y-1,2,1)
    }
    if(woman) box(j,y+3,3,1,'#d78773')
    if([6,9,13,22,23,26].includes(i))line(j+1,y+3,j-1,y+2,dark)
  }
  line(14,15,13,17,dark); box(13,17,3,1,dark)
  box(13,19,5,1,woman?'#9b4649':NIGHT)
  box(14,20,3,1,dark)
  if([9,10,16,26,29].includes(i))box(12,18,7,2,hair)
  // Sculpted fringe, sideburns and crown highlights
  oval(5-m,1,22+2*m,10)
  oval(6-m,2,20+2*m,9,hair)
  box(6-m,6,3,8,hair); box(21+m,6,5,8,hair)
  for(let j=0;j<6;j++){
    const d=((j+i)*(i+3))%5
    for(let z=0;z<3;z++)line(8+j*2+z,6,7+j*2+d,6+d,hair)
    line(9+j*2,4+d,10+j*2,3+d,tint(hair,34))
  }
  if(hat){
    oval(5,0,22,9,coat); box(2,7,24,2);box(2,7,22,1,tint(coat,37));box(11,3,4,3,CREAM)
  }
  if(i===0){ box(21,25,4,7,'#503837');box(22,27,2,1,CREAM) }
  ctx.restore()
}

const sprites=new Map()
function sprite(id,dir,step,pose,wound,talk) {
  const key=[id,dir,step,pose,wound,talk].join()
  if(sprites.has(key))return sprites.get(key)
  const pic=paper(40,40), c=pic.getContext('2d'),{box,line,oval,block}=brush(c)
  c.translate(20,39)
  const {i,skin,coat,hair,hat,woman,glasses,big}=style(id)
  const side=dir==='left'||dir==='right',back=dir==='up'
  if(dir==='left')c.scale(-1,1)
  const pants=i%2?'#3a465a':'#424452', boot=[CREAM,'#6c483b',NIGHT][i%3]
  for(const d of [-1,1]){
    let x=side?d*step*3:-1+d*3,y=step===d?-1:0
    box(x-2,-11,6,11+y)
    box(x-1,-10,4,8+y,pants)
    box(x-1,-8,1,4,tint(pants,30))
    box(x-1+(side?1:0),-3+y,4,2,boot)
  }
  if(step)c.translate(0,-1)
  const size=side?4:big?7:woman?5:6
  block(-size,-19,size*2,10,coat)
  box(-size,-11,size*2,1,INK)
  if(!back&&!side){
    box(-2,-19,4,3,CREAM)
    box(-1,-17,2,5,NIGHT)
    box(2,-16,2,2,CREAM)
    if(i>0&&i<=5)box(-size,-15,size*2,5,coat)
  }
  if(!i||[7,15,20,29].includes(i)){
    for(let j=0;j<3;j++)line(-4+j,-10,3+j,-19,'#553d38')
    if(back||side)block(-4,-18,7,8,'#7d583a')
  }
  for(const d of side?[1]:[-1,1]){
    const reach=pose==='attack'?6:pose==='guard'?3:0
    const x=side?step*2+reach:d*(size+1), y=reach?-18:-13+(side?0:d*step*2)
    block(x-2,y-4,4,6,coat)
    block(x-1,y+1,3,3,skin)
    if(i===15||i===2||i===4)box(x-1,y-1,4,3,CREAM)
  }
  if(wound)box(2,-13,4,3,RED)
  if(woman)oval(-7,-28,14,i%2?14:12,hair)
  oval(-7,-31,14,13)
  oval(-6,-30,12,11,back?hair:skin)
  if(!back){
    box(-4,-20,8,1,tint(skin,-32))
    for(const x of side?[4]:[-3,2]){
      box(x,-24,2,1,CREAM)
      box(x+1,-24,1,2)
      box(x,-25,2,1,hair)
      if(glasses){box(x-1,-22,4,1);box(x-1,-24,1,2)}
    }
    if(side)box(5,-22,2,1,skin)
    if(talk)box(side?4:-1,-21,2,2)
  }
  oval(-7,-32,14,7)
  oval(-6,-31,12,6,hair)
  for(let j=0;j<5;j++){
    box(-5+j*2,-28,2,(i+j*2)%3+2,hair)
    if(j<4)box(-5+j*2,-29-(i+j)%2,2,1,tint(hair,39))
  }
  box(-6,-27,side?6:2,6,hair)
  if(!side)box(4,-27,2,5,hair)
  if(hat){oval(-7,-33,14,6,coat);box(-5,-28,side?14:11,1,tint(coat,45));box(-1,-31,2,2,CREAM)}
  if(i===8){box(-5,-32,10,4,CREAM);box(-1,-32,2,4,RED);box(-2,-31,4,2,RED)}
  if(sprites.size>850)sprites.clear()
  sprites.set(key,pic)
  return pic
}
export function person(c,a,t){
  const {oval,box,line}=brush(c)
  const dead=a.hp<=0,asleep=a.action==='睡眠',p=a.id===-1
  const step=a.moving?Math.round(Math.sin(t*(a.running?20:13))):0
  const pose=a.attack>0?'attack':a.guard?'guard':''
  const talk=/会話|口論|説得|勧誘/.test(a.action)&&Math.sin(t*13)>0
  const pic=sprite(a.id,a.dir,step,pose,!!a.wound||a.hp<50,talk)
  c.save()
  if(dead||asleep){c.translate(-12,0); c.rotate(Math.PI/2)}
  if(a.id===19)c.scale(.76,.76)
  if(a.dodge>0)c.rotate(a.dodge*18)
  if(a.hurt>0)c.translate(-2,1)
  if((a.feel?.恐怖||0)>70)c.translate(Math.round(Math.sin(t*45)),0)
  if(!a.moving)c.translate(0,Math.round(Math.sin(t*2+a.id)*.62))
  c.drawImage(pic,-20,-39)
  c.restore()
  if(p&&!dead){
    for(let j=0;j<3;j++)box(-3+j,-40+j+Math.sin(t*4),6-2*j,1,CREAM)
  }
  if(a.party&&!dead)box(-1,-37,3,2,'#78ffe2')
  if(asleep){box(16,-18,4,1,CREAM);line(19,-17,16,-14,CREAM);box(16,-13,4,1,CREAM)}
}
