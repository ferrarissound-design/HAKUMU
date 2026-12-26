import {brush,INK,CREAM} from './worldPixels.js'

// Local origin between the feet. Bone caps & filaments travel with each joint.
export function beast(c,k,t,wind,attack) {
  const {box,oval,line}=brush(c), sine=Math.sin
  const bone='#d2c5ad', blood='#af3e45', light=wind?'#ffac6b':'#9ca6a5'
  function leg(x,y,j,h,a,b,col=bone){
    for(let i=-1;i<=1;i++){
      line(x,y+i,j,h+i)
      line(j+i,h,a+i,b)
    }
    line(x,y-1,j,h-1,col)
    line(j,h,a,b,col)
    box(j-1,h-1,3,3,blood)
  }
  function body(x,y,w,h,col='#453747'){
    oval(x,y,w,h); oval(x+1,y+1,w-2,h-4,col)
    line(x+3,y+1,x+w-4,y+1,light)
  }
  const a=attack?6:wind?-3:0, b=Math.round(sine(t*4)*2)
  switch(k) {
    case 0: // A listening organ, ribcage open to the wind
      for(let i=0;i<4;i++){
        const x=i%2?9:-8
        leg(x,-12+b,x-7,-6,x+5*sine(i*5+t*8),0)
      }
      body(-17,-22+b,30,15)
      for(let i=0;i<6;i++) leg(-12+i*3,-20+b,-14+i*3,-14+b,-11+i*3,-10+b)
      body(5+a,-23+b,15,14,blood)
      for(let j=0;j<3;j++) line(10+a,-13+b,5+j*4+a,-28+b+j,light)
      for(let j=0;j<6;j++) line(10+a+j,-12+b,10+a+j,-8+b+sine(j*8)*2,CREAM)
      break
    case 1:
      for(let i=-2;i<=2;i++){
        line(i,-11,i*13,-43+b,'#d5e4d88c')
        for(const d of [-1,1])leg(d*3,-12,i*4+d*13,-18+i*3,d*20+i*4,1+i+b,light)
      }
      body(-9,-21,18,18,'#b5b3aa')
      for(let i=0;i<4;i++) box(-5+i*3,-11,2,4,INK)
      break
    case 2:
      for(let d of [-1,1]){
        leg(d*4,-16,d*3,-9,d*5,d*b)
        leg(d*5,-27,d*10,-18,d*(15+a),-9+b)
      }
      body(-7,-31,14,21)
      body(-6+a,-42+b,14,17,bone)
      oval(-4+a,-36+b,10,9)
      line(-5+a,-35+b,4+a,-34+b,blood)
      for(let i=0;i<5;i++)line(i*2-4,-21,i*3-5,-10+sine(i+t)*6,light)
      break
    case 3:
      c.translate(0,b*2)
      for(let i=0;i<10;i++){
        for(const d of [-1,1])leg(0,-20,d*(17-i),-30+i*2+5*sine(t*18),d*(28-2*i),-25+i*3+8*sine(t*18),i%3?light:'#e0914b')
      }
      body(-5,-28,10,19,blood)
      oval(-2,-24,4,11,CREAM)
      break
    case 4:
      for(let i=0;i<9;i++){
        const x=i*5-20
        leg(x,-1,x/2,-12-a+b,x+6*sine(t+i),-20-a-6*sine(i),i%2?'#8b9767':bone)
      }
      body(-13,-15,26,13,'#55663f')
      for(let i=0;i<4;i++)box(-8+i*5,-13+b,3,7,blood)
      break
    case 5:
      for(const d of [-1,1]){
        leg(0,-12,d*15,-10,d*18,d*b)
        leg(0,-18,d*10,-10,d*8,d*b)
      }
      body(-13,-28,26,24,'#7196a4')
      for(let i=0;i<7;i++)line(-10+i*3,-20,-2+i*2,-26,i%2?light:CREAM)
      line(-9,-13,8,-16)
      box(b,-17,3,2,blood)
      break
    case 6:
      for(const d of [-1,1]){
        leg(d*9,-28,d*13,-15,d*12,d*b)
        leg(d*11,-35,d*23,-38+a,d*(29+a),-2+d*b)
        for(let j=0;j<5;j++)line(d*23,-31+j*3,d*(28+j),-24+j*3,bone)
      }
      body(-17,-43+b,34,23)
      body(-10,-46+b,20,22,blood)
      for(let i=-3;i<4;i++)leg(i*3,-31+b,i*4,-42+b,i*6,-53+b,light)
      break
    case 7:
      for(let i=-3;i<=3;i++)leg(i*6,-77,i*16,-45,i*12+b*4,-1+4*sine(i+t),INK)
      body(-32,-104,64,37,INK)
      for(let i=-3;i<=3;i++)line(i*7,-99,i*11,-123+b*2,INK)
      oval(-7,-96,14,6,blood)
      box(b,-96,2,6,CREAM)
  }
  if(wind) {
    box(-2,-52,3,7,CREAM); box(-2,-43,3,2,CREAM)
  }
}
