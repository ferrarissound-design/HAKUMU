import { items } from './items.js'

// Half silhouettes described in pixels. Each design has its own ink, label and accent.
const outlines=[
 [0,0,3,4,5,6,6,6,6,6,6,5,4,2],
 [0,4,5,5,5,5,5,5,5,5,5,5,5,5,4],
 [0,0,0,6,7,7,7,7,7,7,7,7,6],
 [0,0,0,0,6,7,7,7,7,7,7,7,7,6],
 [0,2,2,2,3,4,4,4,4,4,4,4,4,4,3],
 [0,3,4,4,6,7,7,7,7,7,7,7,7,6],
 [0,2,2,2,2,2,2,2,2,2,2,2,2,2,2],
 [0,5,6,6,6,5,2,2,2,2,2,2,2,2,2],
 [0,0,2,2,4,5,5,5,4,4,4,4,4,4,3],
 [0,0,3,5,6,6,7,7,7,7,6,6,5,3],
 [0,0,5,6,6,7,7,7,5,5,5,5,5,5,5]
]
const colors=['#df9f51','#e6c883','#7dc8ad','#dc7060','#569fbb','#ac91c3','#a9b6c0','#a2b865']

const accents={
 bread:'#dc9145',rice:'#ebeade',bulb:'#ffdc81',soap:'#edb5b0',herb:'#86b675',
 ammo:'#e98058',cell:'#6ab9cd',fuse:'#bdbeda',water:'#66b6d6',tea:'#ae9758',
 soda:'#82cfbc',salt:'#9698de',drug:'#ece4bb',lamp:'#e6b25e',fuel:'#d66549',
 flare:'#c63c47',chip:'#6da477',map:'#ddc487',memo:'#e3d3b2',film:'#66688a',
 sheet:'#7791ad',tool:'#ca764a',wash:'#7eafcf',pack:'#7d9e5d',pouch:'#c69f65',
 tape:'#dbac74',wire:'#d17f4a',rope:'#bdb27e',watch:'#dcac57',pipe:'#98b4bf',
 timber:'#c0925e',alarm:'#d66c55',kit:'#839aaa',guard:'#959dba',quilt:'#c89065'
}
export function icon(ctx,id){
 const {index:i,shape:s,kind}=items[id]
 const rect=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 const ink='#172028',lit='#fff0cf',face=accents[id]||colors[i%8]
 ctx.save()
 if(s===6||s===7){ctx.translate(8,8);ctx.rotate(.56);ctx.translate(-8,-8)}
 outlines[s].forEach((r,y,o)=>{
  if(!r)return
  rect(ink,8-r,y,r*2,1)
  if(!o[y+1]||!o[y-1])return
  rect(face,9-r,y,r*2-2,1)
  rect('#020c215d',8+r-2,y,1,1)
  if(y<8)rect('#ffffff89',9-r,y,1,1)
 })
 if(s===9)rect(ink,6,6,4,4)
 else if(s===10)rect(ink,6,2,4,3)
 else if(s!==6&&s!==7){
  rect(lit,5,7,6,4)
  rect(colors[(i+3)%8],5,7,6,1)
  rect(ink,5+(i>>3)%4,9,2,1)
 }
 if(id==='rice')rect(ink,5,8,6,6)
 if(id==='bread'){
  rect(face,5,7,6,4)
  for(let x=5;x<=10;x+=2)rect('#683925',x,5+x%3,1,1)
 }
 if(id==='bulb'){
  rect(lit,5,5,6,5)
  rect('#717688',5,11,6,3)
  rect(ink,5,12,6,1)
 }
 if(id==='herb'){
  rect(face,5,7,6,4)
  rect(ink,7,5,1,8);rect(ink,8,8,2,1);rect(ink,6,9,1,1)
 }
 if(id==='cell'){
  rect(ink,6,0,4,2);rect(lit,6,1,4,1)
  rect(ink,4,9,8,3);rect(lit,6,6,4,1);rect(lit,7,5,2,3)
 }
 if(id==='sheet'||id==='fence'){
  for(let x=3;x<14;x+=3)rect(ink,x,4,1,8)
  if(id==='fence'){rect(face,2,6,12,1);rect(face,2,10,12,1)}
 }
 if(id==='quilt'||id==='rag')rect(ink,2,id==='rag'?5:11,12,1)
 if(id==='memo'||id==='map'){
  for(let y=5;y<=10;y+=2)rect(ink,4+(id==='map'?y%3:0),y,y-2,1)
  if(id==='map')rect('#b62f40',9,5,2,2)
 }
 if(id==='film')for(let x=3;x<=13;x+=3){rect(lit,x,4,1,1);rect(lit,x,11,1,1)}
 if(id==='kit'||id==='tool')rect(ink,3,7,10,1)
 if(id==='alarm'){rect('#ee5636',6,2,4,3);rect(lit,7,2,1,2)}
 if(id==='watch'){rect(lit,5,5,6,6);rect(ink,7,6,1,3);rect(ink,7,8,3,1)}
 if(id==='receiver'||id==='radio'){
  rect(ink,10,0,2,6);rect(lit,10,0,1,6)
  rect(id==='receiver'?'#93d57a':'#626779',5,6,6,3)
  rect(ink,5,10,6,1);rect(ink,5,12,6,1)
 }
 if(kind==='医療品'){rect('#b54749',7,7,2,4);rect('#b54749',6,8,4,2)}
 if(s===7||s===6)rect(lit,7,3,1,5)
 ctx.restore()
}
