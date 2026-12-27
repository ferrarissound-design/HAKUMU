// Original HAKUMU pixel art. Run at the project root with Playwright Chromium.
import {mkdirSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'

function paint(mask=false){
 const art=document.createElement('canvas')
 art.width=art.height=128
 const ctx=art.getContext('2d')
 const ink='#060f1c', navy='#122338', slate='#254059'
 let seed=981019
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>8)/16777216
 const person=document.createElement('canvas')
 person.width=person.height=128
 const figure=person.getContext('2d')
 function rect(c,x,y,w=1,h=1){
  ctx.fillStyle=c
  ctx.fillRect(Math.floor(x),Math.floor(y),w,h)
 }
 function line(c,x,y,u,v,w=1){
  const n=Math.max(1,Math.abs(u-x),Math.abs(v-y))
  for(let i=0;i<=n;i++)rect(c,x+(u-x)*i/n+.5,y+(v-y)*i/n+.5,w,w)
 }
 function disk(c,x,y,r){
  for(let j=-r;j<r;j++){
   const a=Math.round(Math.sqrt(r*r-(j+.5)**2))
   rect(c,x-a,y+j,2*a)
  }
 }
 function grad(y,h,...colors){
  const g=ctx.createLinearGradient(0,y,0,y+h)
  colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
  return g
 }
 function tree(x,y,h,c){
  rect(c,x,y-h,1,h)
  for(let i=2;i<h;i+=2){
   const w=i*(.1+rand()*.13)
   for(const s of [-1,1])line(c,x,y-h+i,x+s*w,y-h+i+w*.8,2)
  }
 }
 function poles(x,y,s,c){
  const mirror=x>64?-1:1
  rect(c,x-s,y,2*s,83-y)
  for(const k of [2,5]){
   rect(c,x-4*s,y+k*s,8*s,s)
   for(const q of [-3,-2,1,3])rect(c,x+q*s,y+(k-1)*s,s,s)
  }
  rect(c,x-3*s,y+7*s,2*s,4*s)
  rect(c,x+s,y+8*s,s,5*s)
  for(const [a,b] of [[-3,1],[3,1],[2,5],[-3,7],[0,11]]){
   const X=x+a*s*mirror,Y=y+b*s
   const length=s===2?Math.abs(x-64)-22:14
   const delta=s===2?60-Y:80-Y
   for(let i=0;i<length;i++){
    const t=i/length
    rect(c,X+i*mirror,Y+(t*(2-t))*delta,1,Math.max(1,Math.ceil(2*delta/length*(1-t))))
   }
   if(s===2)line(c,X,Y,X-mirror*24,Y-7)
  }
 }
 // Mountain town, overhead wires and a red moon breaking through the mist.
 rect(grad(0,84,'#13293d','#3b7485','#a1d7d3','#ecfff0','#c2efed'),0,0,128,84)
 for(let i=0;i<360;i++){
  const x=rand()*135-14,y=rand()*64
  rect(i%2?'#cefff411':'#0b304810',x,y,2+Math.floor(rand()*25),1+Math.floor(rand()*3))
 }
 const glow=ctx.createRadialGradient(64,44,28,64,44,47)
 glow.addColorStop(0,'#ffd8acdc')
 glow.addColorStop(1,'#ff9e7e00')
 rect(glow,0,0,128,84)
 disk(grad(11,59,'#ff3036','#ff4c32','#ff9363','#ffe4b4'),64,mask?46:43,mask?29:31)
 for(const [x,y,w] of [[20,28,24],[78,22,25],[13,31,22],[85,39,26],[70,42,35],[24,47,29],[35,51,20],[77,52,17],[28,57,72]])
  rect('#fff6d785',x,y,w,y>53?3:1)
 for(let i=0;i<150;i++){
  const x=rand()*128
  tree(x,83,12+rand()*14+Math.abs(64-x)*.37,'#588694')
 }
 rect(grad(32,50,'#d0fffb00','#d9f9ea','#f4fff4'),0,32,128,52)
 for(const sign of [-1,1]){
  for(let i=0;i<21;i++)
   tree(64+sign*(32+rand()*36),84,10+rand()*18,'#376171')
  poles(64+sign*16,72,1,'#77a3aa')
  poles(64+sign*22,58,1,'#326074')
  poles(64+sign*(mask?42:47),sign===1?17:8,2,navy)
  for(let i=0;i<5;i++)tree(64+sign*(51+rand()*15),85,25+rand()*28,navy)
 }
 rect(grad(48,36,'#c4eeef00','#bfeaed88','#edffef'),0,48,128,36)
 for(let i=0;i<39;i++)
  rect('#eeffff50',rand()*140-30,64+rand()*18,4+Math.floor(rand()*32))
 // Wet tarmac. Broken reflections converge on the vanishing point.
 rect(grad(84,44,'#9acbd0','#406778','#132438',ink),0,84,128,44)
 for(let y=84;y<128;y++){
  const d=y-84
  rect(grad(84,44,'#effff1','#aacfd1','#4a7589','#1b3347'),46-d,y,36+d*2)
  for(const side of [-1,1]){
   const x=64+side*(10+1.18*d)
   rect('#defff7',x,y,1+Math.floor(d/6))
   rect('#15293988',x+side*7,y,2)
  }
  for(let j=0;j<16;j++)rect(j%2?'#132e4959':'#efffff33',rand()*128,y,1+Math.floor(rand()*12))
 }
 for(let i=0;i<76;i++)rect('#a62f2ec0',53+rand()*23,103+rand()*24,2+Math.floor(rand()*8))
 for(const side of [-1,1]){
  line(ink,64+side*8,103,64+side*15,127,6)
  for(let y=101;y<128;y++)rect(ink,64+side*9+(y-101)*side*.3-rand()*7,y,5+Math.floor(rand()*10))
 }
 rect(ink,49,103,31,2)
 // The traveller, seen from behind. Light on the shoulders, canvas strap and field bag.
 const palette={X:ink,n:navy,v:slate,b:'#558297',t:'#ffd598',o:'#ff8641',r:'#f74427',a:'#c32c25',s:'#7a2125',d:'#3c1927'}
 function sprite(x,y,rows){
  rows.forEach((row,j)=>[...row].forEach((k,i)=>{if(palette[k]){figure.fillStyle=palette[k];figure.fillRect(x+i,y+j,1,1)}}))
 }
 sprite(52,78,[
  '..XXXXXXXXXXXXXXXXXXXX..',
  '..XXXXXXXXXXXXXXXXXXXX..',
  '..vnXXXXXXXXXXXXXXXnnX..',
  '..vnXXXXXXXXXXXXXXXnnX..',
  '..nnXXXXXXXXXXXXXXXnnX..',
  '..nnXXXXXXXnXXXXXXXnnX..',
  '..nXXXXXXXnXXXXXXXXXnX..',
  '..nXXXXXXXXXXXXXXXXXnX..',
  '..nXXXXXXX....XXXXXXnX..',
  '..vXXXXXXX....XXXXXXnX..',
  '..vnXXXXXX....XXXXXXXn..',
  '..nnXXXXX......XXXXXXn..',
  '.vnXXXXXX......XXXXXXn..',
  '.nXXXXXXX......XXXXXXn..',
  '.nXXXXXXX......XXXXXXv..',
  '.nXXXXXXX......XXXXXXn..',
  '.nXXXXXXX......XXXXXXn..',
  '.nXXXXXXX......XXXXXXn..',
  '.nXXXXXX........XXXXXn..',
  '.XXXXXXX........XXXXXX..',
  '.XXXXXXX........XXXXXXX.',
  '.XXXXXXX........XXXXXXX.',
  'XXXXXXXX........XXXXXXXX',
  'XXXXXXXX........XXXXXXXX',
  'XXXXXXXX........XXXXXXXX',
  'XXXXXXXX........XXXXXXXX'
 ])
 sprite(47,40,[
  '..............XXXXXXX.............',
  '............XXXXXXXXXXX...........',
  '...........XXnnXXXXXXXX...........',
  '..........XnnXXXXXXXXXXX..........',
  '..........nXXXXXXXXXXXXXX.........',
  '.........vnXXXXXXXXXXXXXX.........',
  '.........nXXXXXXXXXXXXXXX.........',
  '.........XXXXXXXXXXXXXXXX.........',
  '.........XXXXXXXXXXXXXXXX.........',
  '.........XXXXXXXXXXXXXXXX.........',
  '..........XXXXXXXXXXXXXX..........',
  '..........XXXXXXXXXXXXXX..........',
  '...........XXXXXXXXXXXX...........',
  '..........orXXXXXXXXXXro..........',
  '.........trraXXXXXXXXarrt.........',
  '.........orraaaXXXXaaaaro.........',
  '.......oarsddXXXXXXXXdsaro........',
  '.....toXnnXXsaaaaaaaasarroo.......',
  '....trrXXnnXXrrrrrrrrrrrrroo......',
  '...torrrXXnnXXrrrrrrrrrrrrrot.....',
  '...orrrarXXnnXXrrrrrrrrrrraro.....',
  '..trrraarrXXnnXXrrrrrrrraaaaro....',
  '..orraasarrXXnnXXrrrrrraaasaro....',
  '..orrasdaarXXvvvXXrrrraaasdarro...',
  '..orraXdaaarXXbbXXrrraaasdXsaro...',
  '.trraaXdaaaaarXnnXXaaaassdXsarot..',
  '.orraXddaaaarrXXnnXXaasssdXdaarr..',
  '.oraaXsdsaarrraXXnnXXassddXdsaar..',
  '.oraXXsdsarrraaaXXnnXXsdddXXdsar..',
  '.raaXXsdssaaaaaaaXXXXXXdddXXdsar..',
  '.rasXXsdsaaaasssssXXXXXXXdXXdsar..',
  '.raaXXsdssaasddXXXXXXXXXXXXXXsar..',
  '.rasXXsdssssddXvvvvvvvvvvvvXXsar..',
  'oraasXsdsaaardXnnnnnnnnnnnnXXsaao.',
  'oraasXsdsaaradXnnnnnnnnnnnnXXsaar.',
  'araasXdssaassdXnnnnvvvnnnnnXXssar.',
  'aaasdXddsssssdXXXXXXbbXXXXXXXdssa.',
  'asssdXddsssssdXXXXXXvvXXXXXXXddsa.',
  'sdddXXddssaaadXnXXXXXXXXXnnXXddds.',
  'XXXXX.ddaaaaadXnXXXXXXXXXXnX.XXXX.',
  '.XXXX.sssssssdXXXXXXXXXXXXXX.XXXX.',
  '.XXXX.dddddddXXXXXXXXXXXXXXX.XXXX.',
  '.XXXX.XXXXXXXXXXXXXXXXXXXXX..XXXX.',
  '..XX..........................XX..'
 ])
 ctx.drawImage(person,0,0)
 // Small favicons have a larger moon and fewer isolated pixels.
 function small(){
  const tile=document.createElement('canvas')
  tile.width=tile.height=16
  const c=tile.getContext('2d')
  c.fillStyle='#d9f6eb'
  c.fillRect(0,0,16,16)
  const colors={'~':'#6a9da9','*':'#1c4055','r':'#ff3b28','o':'#ff8052','a':'#b42a25','X':ink,'v':slate}
  const rows=[
   '**~~~~rrrr~~~~**',
   '*~~~rrrrrrrr~~~*',
   '~~~rrrrrrrrrr~~~',
   '~~rrrrrrrrrrrr~~',
   '~.rrrrrrrrrrrr.~',
   '~.rrrrXXXXrrrr.~',
   '..oooXXXXXXooo..',
   '...ooXXXXXXoo...',
   '.....XXXXXX.....',
   '*.....XXXX.....*',
   '**..rrXXXXrr..**',
   '*..orXrrrrrro..*',
   '~.rXrrXrrrraXr.~',
   '..aXarrXaaaaXa..',
   '~.aXaaaXvvvvXa.~',
   '*XXXXXXXXXXXXXX*'
  ]
  rows.forEach((s,y)=>[...s].forEach((p,x)=>{
   if(colors[p]){
    c.fillStyle=colors[p]
    c.fillRect(x,y,1,1)
   }
  }))
  return tile
 }
 function medium(){
  const tile=document.createElement('canvas')
  tile.width=tile.height=32
  const c=tile.getContext('2d')
  c.imageSmoothingEnabled=false
  c.drawImage(art,16,0,96,96,0,0,32,32)
  // Use only the figure for the closer view to keep the sky continuous.
  c.drawImage(person,42,40,44,44,5,10,22,22)
  return tile
 }
 const png=canvas=>canvas.toDataURL().split(',')[1]
 function output(size){
  const out=document.createElement('canvas')
  out.width=out.height=size
  const c=out.getContext('2d',{alpha:false})
  c.imageSmoothingEnabled=false
  c.drawImage(art,0,0,size,size)
  return png(out)
 }
 if(mask)return {'maskable-512':output(512)}
 return {
  'favicon-16':png(small()), 'favicon-32':png(medium()),
  'apple-touch-icon':output(180), 'hakumu-192':output(192), 'hakumu-512':output(512)
 }
}
const browser=await chromium.launch()
try{
 const page=await browser.newPage()
 const images={...await page.evaluate(paint),...await page.evaluate(paint,true)}
 mkdirSync('assets/icons',{recursive:true})
 for(const [name,data] of Object.entries(images))
  writeFileSync('assets/icons/'+name+'.png',Buffer.from(data,'base64'))
}finally{await browser.close()}
