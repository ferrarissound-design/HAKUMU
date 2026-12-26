import {brush,hash} from './worldPixels.js'

// Silent closing tableaux. The art clock and decorative noise never touch the game RNG.
export function epilogue(ctx,g,t=0){
 const id=g.ending
 ctx.save()
 ctx.scale(2,2)
 const {box,line,oval,block}=brush(ctx)
 const black='#090f19',ink='#142332',blue='#284355',mist='#7297a1',snow='#c3dfd8'
 const gold='#ffd183',red='#f45647',white='#fff2cd',rust='#955247'
 const warm=[1,3,5,10,12].includes(id)
 const sky=()=>{
  const colors=warm?['#4d4762','#876374','#bc796b','#de926b','#f7b677','#ffd990']:
    ['#17273b','#21384b','#315066','#42627a','#537a8a','#70999d']
  box(0,0,320,90,ink)
  for(let i=0;i<6;i++){
   box(0,i*9,320,10,colors[i])
   for(let x=0;x<320;x+=4)box(x,9*i+8,4,hash(x*i)*4,colors[i+1]||colors[i])
  }
  if(warm)oval(193,16,34,34,white)
  else for(let i=0;i<48;i++)box(hash(i)*320,hash(i*34)*28,1,1,mist)
  for(let i=0;i<62;i++)
   box((hash(i)*440+t*1.5)%440-80,hash(i+51)*41,4+hash(i+2)*74,1+hash(i)*2,'#ffeac128')
  for(let j=0;j<2;j++)for(let x=0;x<320;x++){
   const h=11+Math.sin(x*.05+j*3)*4+Math.sin(x*.14)*2+hash(x+j)*3
   const y=44+j*5-h*Math.min(1,Math.abs(x-193)/75)
   box(x,y,1,55-y,j?(warm?'#573e4c':blue):(warm?'#aa6e6b':'#567585'))
  }
 }
 function town(y){
  for(let i=0;i<44;i++){
   const x=i*8,h=hash(i+22)*13+4
   box(x,y-h,10,h,ink);box(x+3,y-h-4,1,6,ink)
   for(let j=0;j<4;j++)if(hash(i*4+j)>.55)box(x+j%2*4,y-h+2+Math.floor(j/2)*4,2,1,hash(i+j)>.5?gold:mist)
  }
 }
 function sea(y){
  box(0,y,320,90-y,warm?'#806174':blue)
  for(let i=0;i<210;i++){
   const x=hash(i*12)*320+Math.sin(t*.8+i)*2
   box(x,y+hash(i+71)*(89-y),hash(i+21)*11+2,1,Math.abs(x-210)<22&&warm?gold:i%3?ink+'65':snow+'50')
  }
 }
 function person(x,y,z=1,color=black){
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(z,z)
  oval(-2,-17,5,6,color)
  box(-2,-12,5,7,color);box(-3,-11,7,5,color)
  box(-2,-5,2,5,color);box(1,-5,2,5,color)
  box(2,-11,1,4,warm?'#bf7851':mist)
  ctx.restore()
 }
 function pole(x,y){
  box(x,y,4,100,black);box(x-9,y+3,22,2,black)
  for(let i=0;i<3;i++){
   box(x-7+i*8,y-1,2,5,black)
   for(let a=0;a<320;a++)box(a,y+i*4+Math.sin((a-x)/64)*15,1,1,black)
  }
 }
 function plant(x,y,z){
  for(let j=0;j<3;j++){
   const d=j%2?1:-1, dx=x+d*8*z,dy=y-(j+1)*6*z
   line(x,y-j*6*z,dx,dy,'#46725a')
   oval(dx-6*z,dy-2*z,12*z,5*z,j===0?'#26484a':'#52805d')
   line(dx-4*z,dy-z,dx+4*z,dy-z,'#c7bf68')
  }
  line(x,y-17*z,x,y,'#86a664')
 }
 function frame(x,y,w,h){
  block(x,y,w,h,'#344452',black)
  block(x+4,y+4,w-8,h-8,black)
 }
 sky()
 switch(id){
 case 1:{
  sea(50)
  // Vessel, gangplank, and the count at the end of the pier.
  const y=45+Math.round(Math.sin(t))
  box(211,y,100,17,black)
  for(let j=0;j<12;j++)box(305,y+j,17-j,1,black)
  block(224,y-14,77,14,'#e0b481')
  block(249,y-25,35,11,'#9d6a52')
  box(256,y-40,2,15,ink);box(256,y-38,12,4,red)
  for(let i=0;i<9;i++)box(228+i*8,y-10,5,5,ink)
  for(let j=0;j<3;j++)line(158,67+j,230,y+j,black)
  box(0,67,167,5,black)
  for(let i=0;i<9;i++)box(i*20,70,4,20,black)
  for(let i=0;i<31;i++){
   const x=2+i*7
   person(x,67-Math.max(x-158,0)*.30,.55+hash(i)*.45)
  }
  break
 }
 case 2:{
  const end=39+Math.sin(t*.7)*14
  for(let x=58;x<320;x++)box(x,20+(end-40)*(x-58)/262,1,(x-58)*.16,'#e0fff13e')
  town(64);box(0,64,320,25,black)
  for(let i=0;i<34;i++)box(41-i/5,25+i,19+i*.39,1,i%15<5?rust:snow)
  block(37,12,26,13,ink);box(40,14,20,8,white);box(49,7,2,5,black)
  box(0,60,105,30,black)
  box(180,59,140,31,ink);box(178,57,142,3,black)
  for(let x=187;x<=320;x+=16)box(x,60,12,14,blue)
  for(let i=0;i<8;i++)person(195+i*10,57,.8+hash(i)*.3)
  break
 }
 case 3:{
  town(55);box(0,55,320,35,blue)
  for(let i=0;i<7;i++)person(125+i*12,61,.8)
  box(114,1,92,4,black);box(157,3,6,10,black)
  frame(119,11,82,20)
  for(let i=0;i<4;i++){oval(129+i*17,16,11,9,rust);box(131+i*17,17,7,3,black)}
  for(const x of [15,213]){
   oval(x+17,7,61,44,black);oval(x+19,10,55,35,ink)
   box(x+32,41,25,13,black);oval(x,46,94,47,black);box(x,70,94,20,black)
   box(x+15,52,63,2,blue)
   for(let j=0;j<10;j++)box(x+14+j*7,57,1,35,ink)
  }
  break
 }
 case 4:{
  for(let i=0;i<50;i++){
   const w=6+i*3.9
   box(180-w,43+i,w*2,1,'#344655')
   box(180-w,43+i,1+i*.1,1,mist)
   if((Math.sqrt(i+1)*3+t)%4<2)box(180-i*.08,43+i,1+i*.14,1,gold)
  }
  pole(34,5);pole(91,26)
  box(220,7,4,80,black);box(187,9,33,2,black)
  block(178,6,29,12,ink);oval(180,8,8,8,red)
  block(132,51,25,9,black);block(128,60,33,10,black)
  box(131,62,5,2,red);box(154,62,5,2,red)
  for(let i=0;i<130;i++){
   const y=(hash(i)*100+t*29)%100
   line(i*3,y,i*3-2,y+5,'#a6c9de60')
  }
  break
 }
 case 5:{
  for(let i=0;i<5;i++)box(i*70,0,5,90,black)
  box(0,29,320,4,black);box(0,65,320,28,black)
  for(const x of [0,254])for(let i=0;i<10;i++)box(x+i*7,0,7,79-i%3, i%2?'#472936':'#6a3941')
  block(82,4,42,85,'#6a3941')
  oval(86,8,34,34,black);oval(88,10,30,30,white)
  line(103,25,103,14);line(103,25,111,24)
  const dx=Math.sin(t*3)*6
  line(103,43,103+dx,70,gold);oval(98+dx,64,10,10,gold)
  for(const [x,z] of [[153,2.4],[169,1.6],[182,1.3],[196,2.2]])person(x,65,z)
  break
 }
 case 6:
 case 7:{
  box(0,0,320,90,ink)
  for(let i=0;i<6;i++){
   const x=i*60
   box(x,0,2,90,black)
   box(x+5,5,42,2,id===6?red:snow)
   for(let j=0;j<4;j++){
    const y=22+j*16
    box(x,y,60,3,black)
    for(let k=0;k<7;k++)if(hash(i*j*7+k)>.35){
     const h=hash(i+k+j)*7+4
     box(x+k*7+4,y-h,6,h,id===6?rust:blue);box(x+k*7+4,y-h+3,6,1,mist)
    }
   }
  }
  if(id===6){
   for(let i=0;i<8;i++)person(15+i*40,80,1+hash(i)*1.4)
   for(let x=36;x<320;x+=80)box(x,0,20,90,black)
   box(0,80,320,10,black)
  }else{
   sea(40)
   for(let i=0;i<12;i++)box(186+i*11,72-i*6,14,40,black)
   line(180,46,311,-18,snow)
   for(let i=0;i<14;i++)box(hash(i)*320,41+i*3,15,2,'#e7ffff63')
  }
  break
 }
 case 8:{
  town(49);sea(49)
  block(187,32,102,18,blue);box(188,34,100,3,red)
  for(let i=0;i<7;i++)box(192+13*i,39,8,9,Math.sin(i+t)>0?gold:ink)
  const y=73+Math.round(Math.sin(t))
  person(91,y-1,.9)
  for(let i=0;i<6;i++)box(62+i,y+i,59-2*i,1,black)
  line(91,y-8,107,y+10,snow)
  break
 }
 case 9:{
  for(let i=0;i<7;i++){
   const w=165-24*i
   box(160-w,i*6,w*2,90-i*11,i===6?mist:i%2?blue:black)
   for(let j=0;j<23;j++)box(160-w+hash(i*23+j)*2*w,i*6,3,hash(j)*7,ink)
  }
  for(let i=1;i<38;i++){
   const w=i*2
   box(160-w,53+i,w*2,1,ink)
   if(i%6===0)box(160-w,53+i,w*2,2,rust)
   box(160-i,53+i,2,1,mist);box(160+i,53+i,2,1,mist)
  }
  for(let i=0;i<7;i++){line(26+i*12,0,26+i*12,28+i*4);oval(24+i*12,28+i*4,5,4,gold)}
  person(159,58,.9)
  break
 }
 case 10:{
  town(51)
  for(let i=0;i<6;i++){
   const x=i*64
   box(x,0,5,70,ink)
   line(x,0,x+60,33,ink)
   box(x,33,64,3,ink)
  }
  box(0,50,320,40,ink)
  for(let i=0;i<8;i++){
   const x=i*41
   block(x+6,68,29,20,rust)
   block(x+3,63,35,6,'#b76a4c')
   plant(x+20,63,.7+hash(i)*1.6)
  }
  break
 }
 case 11:{
  box(0,0,320,90,black)
  frame(33,5,253,80)
  box(42,13,181,64,'#162f35')
  for(let i=0;i<18;i++)box(42+i*10,13,1,64,'#224848')
  for(let i=0;i<8;i++){
   box(42,17+i*8,181,1,'#285051')
   for(let j=0;j<180;j++){
    const amp=Math.sin((j+t*17-i*9)*.11)**18
    box(42+j,17+i*8+Math.sin(j*2+i)*amp*5,1,1,i===7?red:'#87d693')
   }
  }
  for(let i=0;i<3;i++)block(234,16+i*12,37,7,i===0?red:blue)
  oval(240,50,23,23,mist);oval(242,52,19,19,ink);line(251,61,257,55,white)
  break
 }
 case 12:{
  sea(50)
  for(let x=0;x<320;x++)box(x,67+x*.075+Math.sin(x*.1)*2,1,26,'#efd3a8')
  for(let i=0;i<65;i++)box(hash(i)*320,83+hash(i+9)*7,3,1,rust)
  for(const [x,z] of [[84,1.55],[95,1],[103,.9],[113,1.4]])person(x,74,z)
  for(let i=0;i<6;i++){
   const x=(i*16+t*3)%320,y=8+hash(i)*14
   line(x-3,y-1,x,y);line(x,y,x+3,y-1)
  }
 }
 }
 box(0,0,320,2,black);box(0,88,320,2,black)
 ctx.restore()
}
