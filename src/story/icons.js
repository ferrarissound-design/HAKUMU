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
export function icon(ctx,id){
 const {index:i,shape:s,kind}=items[id]
 const rect=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 const ink='#172028',lit='#fff0cf',face=colors[i%8]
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
 if(kind==='医療品'){rect('#b54749',7,7,2,4);rect('#b54749',6,8,4,2)}
 if(s===7||s===6)rect(lit,7,3,1,5)
 ctx.restore()
}
