import {brush,hash,NIGHT,RED,CREAM} from './worldPixels.js'
import {lettering} from './worldProps.js'
const stone='#596a70',lamp='#b29462',pine='#224044'
export function street(c,id){
  const {box,block,line,oval}=brush(c)
  // Facades along the north edge of the street.
  if([20,21,25,29].includes(id)){
    for(const x of [0,338]){
      box(x,0,238,54,'#334348')
      block(x,-31,238,78,id===20?'#6d6558':'#51666b')
      for(let j=0;j<10;j++){
        const u=x+2+j*24
        block(u,5,18,28,stone)
        box(u+2,7,14,22,hash(id+x+j)>.88?'#c6854f':NIGHT)
        box(u+8,6,2,25,stone);box(u,15,18,2,stone)
        if(j===4&&id===29)line(u+2,12,u+13,21,CREAM)
      }
      block(x-2,1,242,10,id===25?RED:stone)
      for(let j=0;j<29;j++)box(x+j*8,2,3,8,id===25?'#e8cf9a':NIGHT)
      if(id===21||id===29)box(x,34,238,5,id===21?RED:lamp)
    }
  }
  if(id===26||id===16){
    box(0,0,576,118,id===16?'#354958':'#336477')
    for(let j=0;j<273;j++){
      const x=hash(j+634)*576,y=hash(j*13)*101
      if(id===16){
        box(x,y-45,26,51,NIGHT)
        for(let k=0;k<5;k++)box(x+4*k,y-30,2,4,lamp)
      }else box(x,y,9+hash(j)*24,1,j%3?'#51707e':'#72909c')
    }
    block(0,92,576,14,stone)
    box(262,0,52,140,stone)
  }
  if(id===28){
    for(let j=0;j<370;j++){
      const x=hash(j)*558,y=hash(j*13)*351
      if(Math.abs(x-288)<24||Math.abs(y-176)<20)continue
      oval(x-12,y,28,12,'#2b4840')
      for(let k=0;k<5;k++)line(x+k*3,y+4,x+k*3+2,y-3*hash(k+j),'#587642')
    }
  }
  for(let d of [1,-1]){
    const y=d===1?111:214
    for(let i=0;i<576;i+=24){
      if(i>221&&i<338)continue
      if(id!==28){
        block(i,y,23,6,stone)
        if(i%7===0)for(let k=0;k<5;k++)box(i+2+4*k,y+1,2,4,NIGHT)
      }
      if([20,26,28,29].includes(id)){
        for(let j=0;j<11;j++)line(i+j*2,y,i+j*2+1,y-8*hash(i+j),j%3?pine:'#647652')
      }
    }
  }
  if(id===18){
    for(let i=0;i<8;i++){
      box(22+i*65,123,44,2,'#c3b686')
      lettering(c,String(18+i),46+i*65,150,14,'#899088')
    }
  }
  if([18,20,21,25,29].includes(id)){
    // Broken glass, skid marks and rain grates
    for(let i=0;i<22;i++){
      const x=143+hash(id+i)*73,y=119+hash(i)*31
      line(x,y,x+2,y-2,'#93babc')
    }
    for(let x of [263,450]){
      for(let j=0;j<54;j++){
        const xx=x+j*2,yy=239-j*1.6
        box(xx,yy,6,3,'#0d161931')
        box(xx+32,yy,6,3,'#0d161931')
      }
    }
    for(let i=0;i<26;i++){
      const y=200+i
      const x=78+5*Math.sin(i*136)
      box(x,y,54+hash(i)*31,1,i%3?'#3c5567':'#486373')
      box(x+18,y,6+hash(i)*3,1,i%4?'#866955':'#9b946c')
    }
  }
}
