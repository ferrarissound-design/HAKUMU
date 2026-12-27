import {street} from './worldStreet.js'
import {areas,exits,props} from '../world/index.js'
import {brush,paper,hash,tint,INK,NIGHT,RED,CREAM} from './worldPixels.js'
import {lettering} from './worldProps.js'

const grounds=new Map()
export function ground(zone) {
  if(grounds.has(zone))return grounds.get(zone)
  const W=zone===1?1760:576,H=zone===1?720:352
  const layer=paper(W,H),c=layer.getContext('2d'),{box,line,block,oval}=brush(c)
  const outside=areas[zone].outdoor
  const colors=['','#899696','#8a9797','#83979a','#8d9997','#9e9382','#829988','#8ba199','#a29f94','#999f95','#69767a','#897c6d','#716f64','#525e69','#849e9d','#627478','#606d79','#42535f','#394957','#8b8877','#384958','#4c5556','#9aaaa8','#a28a6f','#586f75','#475959','#4f615e','#99785b','#405844','#414f56','#4e6264']
  for(const a of areas.slice(1).filter(a=>a.zone===zone)){
    const {x,y,w,h,id}=a
    const wood=[11,23,27].includes(id)
    c.save();c.translate(x,y)
    const color=colors[id],side=tint(color,-18)
    box(0,0,w,h,side)
    for(let j=0;j<h;j+=16)for(let i=0;i<w;i+=16){
      const r=hash((i+x)*37827+j+y)
      box(i,j,outside?16:15,16,tint(color,Math.round(7*r)-4))
      if(!outside){
        box(i,j,16,1,side)
        box(i,j+1,15,1,tint(color,12))
        if(wood){
          box(i,j+4,16,1,tint(color,-7));box(i,j+7,16,1,side);box(i,j+r*15,13,1,tint(color,-12))
        }else box(i+2,j+3,4,1,tint(color,11))
      }
      for(let u=0;u<6;u++)box(i+hash(j*67+u+i)*15,j+hash(i*71+j-u)*15,1+(u%2),1,u%2?'#080a1619':'#d0e1de18')
    }
    if(id<=15){
      box(5,0,6,h,side);box(0,4,w,6,side)
      box(7,0,2,h,'#c6b980');box(0,6,w,2,'#c6b980')
      for(let j=0;j<2;j++){
        const rx=80+j*192
        for(let i=0;i<16;i++)box(rx+i*2,102,i%2?1:2,3+hash(i)*4,'#eefbe32a')
      }
      for(let j=0;j<2;j++){
        const rx=45+j*157
        box(rx,36,100,2,'#e2ba61')
        for(let i=0;i<7;i++)box(rx+16*i,140,5,2,side)
      }
      if(id===1){
        block(112,178,128,36,'#206056',side)
        box(118,182,116,1,'#99ba93')
        box(118,207,116,1,'#719c85')
        lettering(c,'A S A H I',176,201,17)
        for(const rx of [125,216])box(rx,192,10,5,RED)
      }
    }
    if(outside){
      if(id===26){
        box(0,0,65,h,'#2c434f')
        for(let j=0;j<50;j++)box(hash(j)*50,hash(j*9)*h,14,1,'#506f78')
      }
      if(id===28){
        for(let j=0;j<200;j++){
          const xx=hash(j)*w,yy=hash(j*2)*h
          line(xx,yy,xx+2,yy-4,'#698054')
          line(xx+2,yy,xx+1,yy-3,'#2c4436')
        }
      }else{
        for(let j=0;j<w;j+=65){
          box(j,171,37,2,'#b9be9c99');box(j+1,172,35,2,'#b9be9c55')
          if(id===18){box(j+22,14,2,117,'#b9be9caa');box(j+22,220,2,117,'#b9be9caa')}
        }
        if(id===18){
          for(let i=0;i<12;i++)box(247,22+i*26,82,12,'#d8dfcb44')
          box(22,129,521,2,'#b9be9c99');box(22,219,521,2,'#b9be9c99')
        }
        for(let i=0;i<10;i++){
          const xx=hash(i*11)*w,yy=hash(i*37)*h
          for(let j=0;j<15;j++)box(xx+Math.sin(j*4)*10,yy+j,24+hash(j)*22,1,j%3?'#263a4e88':'#7295a184')
        }
      }
      for(let i=0;i<18;i++){
        const xx=hash(i*34)*w,yy=hash(i*99)*h
        for(let j=1;j<7;j++)line(xx+Math.sin(j)*7,yy-3*j,xx+Math.sin(j+1)*7,yy-3*j-3,'#0e1a2777')
      }
    }
    if(outside)street(c,id);c.restore()
  }
  if(!outside){
    for(let i=0;i<W;i+=32){
      block(i,-13,31,27,NIGHT)
      block(i,H-18,31,24,'#495c66')
      if(zone===1){
        box(i+2,H-15,26,14,'#749099')
        line(i+16,H-15,i+5,H-2,'#95b7bb')
        line(i+21,H-15,i+10,H-2,'#acc6cc')
        box(i,H-12,32,1,'#506c77')
      }
    }
    box(0,0,16,H,NIGHT);box(W-16,0,16,H,NIGHT)
  }
  for(const e of exits.filter(e=>e.zone===zone)){
    const {x,y,dir}=e
    const fy=dir==='N'?-12:dir==='S'?H-18:null
    if(fy!=null){
      block(x-32,fy,64,31,NIGHT)
      for(let s=0;s<2;s++){
        block(x-30+s*31,fy+1,29,27,'#608688')
        box(x-28+s*31,fy+12,25,3,RED)
      }
    }
    for(let i=0;i<5;i++)box(x-14+6*i,y,4,2,'#e9ce85')
  }
  for(const p of props.filter(p=>p.zone===zone)){
    const {x,y,w,h}=p
    box(x+3,y,w+2,h+7,'#0f182b56')
    box(x,y+8,w,h-4,'#0f182b72')
    box(x,y+h-6,w+1,8,'#0f182b9e')
  }
  grounds.set(zone,layer)
  return layer
}
