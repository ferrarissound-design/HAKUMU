import {INK,NIGHT,CREAM,RED,hash,brush,tint,paper} from './worldPixels.js'
import {areaAt} from '../world/index.js'
const metal='#7d9095', oak='#aa7550', teal='#276860', gold='#daa349', silver='#b2bfbe', slate='#4a5966'
const goods=['#aa4440',gold,'#4b8d90','#c6bda5','#d67947','#729d72','#6077a7']
export function lettering(c,text,x,y,n=12,color=CREAM){
  c.fillStyle=color;c.textAlign='center';c.font='bold '+n+'px Dot,sans-serif';c.fillText(text,x,y)
}
const atlas=new Map()
export function furniture(c,p){
  if(!atlas.has(p)){
    const canvas=paper(p.w+16,p.h+96),ctx=canvas.getContext('2d')
    ctx.translate(8,p.h+86)
    paint(ctx,p)
    atlas.set(p,canvas)
  }
  c.drawImage(atlas.get(p),p.x-8,p.y-86)
}
function paint(c,p){
  const {type:k,w,h}=p,{line,box,oval,block}=brush(c),area=areaAt(p)
  const seed=p.x+p.y*161
  const dye=j=>goods[Math.floor(hash(seed+j)*7)]
  function label(text,x,y,width,color){
    block(x,y,width,17,color)
    lettering(c,text,x+width/2,y+13)
  }
  function monitor(x,y,on=true){
    block(x,y,23,18,metal);box(x+2,y+2,19,13)
    if(on){
      for(let j=0;j<5;j++)box(x+4,y+3+j*2,5+hash(j+x)*11,1,'#63cfa8')
    }
    box(x+4,y+17,4,1,'#ff986f')
  }
  function foliage(x,y,size=13){
    const shadow='#173337'
    oval(x-size,y-size,size*2,size*2,shadow)
    for(let j=0;j<38;j++){
      const dx=Math.sin(j*42)*size*hash(x+j),dy=Math.cos(j*42)*size*hash(j+x)
      const tone=dy<0?(j%2?'#497651':'#628557'):'#295445'
      oval(x+dx-4,y+dy-4,9,7,tone)
      line(x+dx-2,y+dy-4,x+dx+2,y+dy-4,dy<0?'#8ea35a':teal)
    }
  }
  switch(k){
    case 'lamp':
      block(2,-16,12,14,slate)
      block(5,-80,5,71,metal)
      block(-4,-71,24,3,slate)
      for(const x of [0,4,12,16])block(x,-74,2,4,silver)
      box(0,-60,16,6,slate);box(2,-58,12,4,'#eac383')
      box(4,-32,7,5,gold)
      for(let j=0;j<3;j++)box(5,-30+j*3,5,1,INK)
      return
    case 'pipe':
      for(let j=0;j<2;j++){
        block(0,-24+j*11,w,10,metal)
        for(let x=8;x<w;x+=27)block(x,-24+j*11,6,10,slate)
      }
      oval(21,-26,18,17,RED);oval(24,-23,12,11,NIGHT)
      box(29,-25,2,15,RED);box(23,-18,16,2,RED)
      return
    case 'fence':
      for(let x=0;x<w-8;x+=8){
        line(x,-17,x+8,-7,metal)
        line(x+8,-17,x,-7,metal)
      }
      for(let x=0;x<=w;x+=16)block(x-1,-22,3,21,slate)
      block(0,-20,w,3,metal)
      block(0,-6,w,4,slate)
      return
    case 'divider':
    case 'partition':
      block(0,-h-15,w,h+14,slate)
      box(0,-h-15,w,h,metal)
      box(0,-12,w,2,teal)
      for(let x=5;x<w;x+=32)box(x,-10,2,10,NIGHT)
      return
    case 'notice':
      for(const x of [6,w-10])block(x,-h-10,4,h+9,slate)
      block(0,-h-21,w,h+10,metal)
      box(2,-h-18,w-4,h+4,teal)
      for(let j=0;j<5;j++){
        const x=6+j*(w-8)/5,y=-h+4+hash(seed+j)*4
        box(x,y,11,16,CREAM);box(x+1,y+1,9,2,dye(j))
        for(let i=0;i<4;i++)box(x+2,y+5+2*i,5+hash(i+j)*3,1,slate)
      }
      label(area.id===1?'アサヒ':area.name.slice(0,6),0,-h-20,w,area.id===1?RED:teal)
      return
    case 'carts':
      for(let j=0;j<2;j++){
        for(let i=0;i<5;i++){
          const x=j*w/2+3+3*i,y=-18-i*4
          for(let d of [3,22]){box(x+d,y+11,5,6);box(x+d+1,y+12,3,3,slate)}
          block(x,y,28,11,teal)
          block(x-1,y-6,30,7,NIGHT)
          for(let u=0;u<7;u++)box(x+1+u*4,y+3,2,5,NIGHT)
          box(x-2,y+1,31,2,j?gold:'#e86c4b')
        }
      }
      return
    case 'plant':
    case 'tree':
      if(k==='plant')block(0,-h,w,h-1,oak)
      for(let x=9;x<w;x+=k==='tree'?34:21){
        block(x-4,-24,10,21,k==='tree'?oak:'#c67854')
        foliage(x,-30,k==='tree'?26:12)
        if(k==='plant')for(let j=0;j<5;j++)oval(x+Math.sin(j*31)*8,-34+6*Math.cos(j*67),4,4,j%2?gold:'#df5c58')
      }
      return
    case 'car':case 'truck':
      {
        const body=k==='truck'?silver:[slate,'#974138','#436276','#bbad92'][Math.floor(hash(seed)*4)]
        for(const x of [14,w-33]){
          oval(x,-22,20,22);oval(x+4,-18,12,14,slate);oval(x+7,-15,6,8,NIGHT)
        }
        block(0,-35,w,22,body)
        block(2,-41,w-5,11,body)
        block(18,-55,w-44,23,body)
        box(21,-51,w-50,18)
        for(let x=24;x<w-34;x+=6)line(x,-49,x-5,-36,slate)
        box(w/2-4,-52,3,20,body)
        for(const x of [29,w/2+3]){
          box(x,-30,7,2);box(x-3,-30,1,14,tint(body,-30))
        }
        for(let y=-33;y<=-21;y+=2)box(1,y,7,1,RED)
        line(w-54,-51,w-66,-41,'#7f97a3')
        line(w-50,-51,w-62,-41,'#60798a')
        line(w-46,-51,w-56,-43,'#697c87')
        line(w-54,-45,w-47,-34,metal)
        for(let i=0;i<7;i++)box(w-16-i,-42+i,8,1,tint(body,24))
        for(let i=0;i<3;i++)box(w-9,-24+i*2,9,1,INK)
        box(w-10,-32,10,6,CREAM);box(1,-17,w-2,2,slate)
        box(w-11,-18,11,5,metal);box(w-15,-30,3,4,gold)
        if(k==='truck'){
          block(0,-59,w/2-4,43,silver)
          for(let y=-54;y<-24;y+=5)box(2,y,w/2-9,2,metal)
        }
        return
      }
    case 'house':case 'gate':
      block(1,-62,w-2,61,'#ab9475')
      block(w/2-17,-42,34,41,'#614436')
      for(let j=-3;j<=3;j++)box(w/2+j*4,-41,1,39,'#3d3035')
      box(0,-6,w,5,slate)
      for(let j=0;j<3;j++)box(8,-16+j*3,18,1,'#715046')
      for(let x=7;x<w-15;x+=12){
        block(x,-38,9,19,slate);line(x,-26,x+7,-34,metal)
      }
      box(w/2,-41,2,41);box(w/2+3,-17,3,3,gold)
      for(let j=0;j<8;j++)block(-3,-75+j*4,w+6,4,j===7?teal:slate)
      for(let x=2;x<w;x+=7)box(x,-73,2,29,'#263249')
      if(k==='gate'||area.id===25)label(area.id===23?'体育館':area.id===25?'タカダ商店':'格納庫',w/2-34,-58,68,RED)
      return
    case 'lumber':case 'crate':
      if(k==='crate'){
        for(let j=0;j<3;j++){
          const x=j*w/3
          block(x,-30,w/3-2,29,oak);block(x,-45,w/3-2,15,'#c49365')
          box(x+w/6,-45,5,43,'#d4ae7e');box(x+4,-16,10,7,CREAM);box(x+6,-13,5,1)
        }
      }else for(let j=0;j<7;j++){
        const x=hash(j+seed)*6
        block(x,-7-6*j,w-8,5,j%2?'#b28460':oak)
        for(let a=0;a<4;a++)box(x+8+hash(a+j*7)*(w-28),-6-6*j,7,1,'#845634')
      }
      return
    case 'desk':case 'till':case 'radio':case 'screen':case 'basin':
      block(0,-25,w,24,k==='till'?teal:slate)
      block(0,-h-7,w,h-12,k==='desk'?oak:silver)
      for(let j=0;j<4;j++)box(6+j*w/4,-15,w/5,10,k==='till'?CREAM:metal)
      if(k==='basin'){
        for(let x=12;x<w;x+=21){oval(x-9,-33,18,11,slate);box(x-2,-36,3,6,CREAM)}
      }else{
        monitor(5,-h-16)
        block(9,-h+3,19,6,silver)
        for(let j=0;j<4;j++)box(11+j*4,-h+4,2,3,metal)
        if(k==='radio'||k==='screen'){
          monitor(32,-h-16);monitor(58,-h-16,false)
          line(71,-h-16,77,-h-34)
        }else{
          box(w-26,-h-3,17,12,CREAM);box(w-24,-h,11,1,slate);box(w-24,-h+3,13,1,slate)
          if(k==='till'){
            block(w-14,-56,3,29,slate)
            label('￥',w-22,-61,21,RED)
            box(3,-19,w-6,2,gold)
          }
        }
      }
      return
    case 'bed':
      block(1,-h,w-2,h-2,slate);block(2,-h-6,w-4,h-4,silver)
      block(5,-h-3,17,h-10,CREAM);block(25,-h-6,w-27,h-1,'#548384')
      box(27,-h-5,6,h-3,CREAM)
      return
    case 'pump': case 'tank': case 'clock':
      for(let x=2;x<w-30;x+=w/3){
        block(x,-h-12,w/3-3,h+10,k==='clock'?oak:slate)
        block(x+2,-h-8,w/3-8,19,k==='pump'?RED:teal)
        oval(x+w/6-6,-h-6,12,13,CREAM)
        line(x+w/6,-h-1,x+w/6+3,-h-5)
        for(let j=0;j<4;j++)box(x+6,-20+j*3,w/3-13,1,INK)
      }
      return
    case 'boat':case 'stone':
      oval(0,-h,w,h)
      oval(3,-h+1,w-6,h-10,metal)
      oval(8,-h+5,w-16,h-18,slate)
      if(k==='boat')for(let x=23;x<w-20;x+=22)block(x,-h,9,h-9,oak)
      return
  }
  // Steel shelf, products and hand-painted shelf strips
  block(0,-48,w,47,slate)
  box(3,-45,w-6,42,NIGHT)
  for(let j=0;j<3;j++){
    const y=-37+j*14
    if(k==='aquarium') box(3,y-8,w-6,11,'#306278')
    for(let x=4;x<w-8;x+=7){
      const color=dye(j*4+Math.floor(x/24))
      const size=5+hash(seed+x+j)*5
      if(k==='tools'){
        box(x+2,y-5,2,8,oak);box(x,y-7,6,3,x%2?gold:metal)
      }else if(k==='aquarium'){
        oval(x,y-4+hash(x+j)*3,4,2,color)
      }else if(k==='stall'||k==='cage')box(x,y-9,2,13,metal)
      else {
        box(x,y+3-size,6,size,color);box(x,y+3-size,4,1,tint(color,45))
        box(x+1,y-1,4,2,CREAM);box(x+1,y-5,3,2,color)
      }
    }
    block(1,y+3,w-2,3,j===2?teal:metal)
    for(let x=8;x<w-10;x+=21)box(x,y+4,8,3,j===2?gold:CREAM)
  }
  if(k==='fridge')for(let x=4;x<w;x+=17)box(x,-46,2,42,silver)
  block(0,-53,w,9,teal)
  if(area.id===1)label('特 売',w/2-21,-59,42,RED)
}
