const sprites={}
export async function preload(){
 await Promise.all(['dusk','lot','front','mist'].map(async name=>{
  const image=new Image(); image.src=new URL('../../assets/'+name+'.png',import.meta.url); await image.decode()
  sprites[name]=image
 }))
 const tile=document.createElement('canvas')
 tile.width=520;tile.height=360
 const c=tile.getContext('2d')
 c.drawImage(sprites.mist,0,0)
 const img=c.getImageData(0,0,520,360)
 for(let i=0;i<img.data.length;i+=4)img.data.set([186,218,222,img.data[i]],i)
 c.putImageData(img,0,0)
 sprites.mist=tile
}
function glow(c,x,y,w,h,color){
 c.save();c.translate(x,y);c.scale(w,h)
 const gr=c.createRadialGradient(0,0,0,0,0,1)
 gr.addColorStop(0,color);gr.addColorStop(1,'transparent')
 c.fillStyle=gr;c.fillRect(-1,-1,2,2);c.restore()
}
export function drawTitle(c,t,s,end=0){
 if(!sprites.front)return
 c.save()
 c.drawImage(sprites.lot,0,0)
 const giant=85+(t*6)%640
 if(giant<374){
  c.save()
  c.beginPath();c.rect(0,0,362,231);c.clip()
  c.drawImage(sprites.dusk,0,0,360,143,0,0,360,143)
  c.globalAlpha=.13*Math.min(1,(374-giant)/60)
  c.translate(giant,122+Math.sin(t*1.7)*3)
  c.fillStyle='#0a1b20'
  c.beginPath(); c.moveTo(-63,17)
  c.bezierCurveTo(-14,-50,58,-3,75,42)
  for(let j=4;j>=-4;j--){
   const u=j*13
   c.lineTo(u,20);c.lineTo(u-11,70);c.lineTo(u-23+8*Math.sin(t+j),116);c.lineTo(u-17,69);c.lineTo(u-12,32)
  }
  c.fill();c.restore()
 }
 c.strokeStyle='#09101a'
 for(let i=0;i<3;i++){
  c.beginPath();c.moveTo(81,20+i*5)
  c.quadraticCurveTo(191,28+8*i+3*Math.sin(t+i*.5),294,-10)
  c.stroke()
 }
 const flicker=(t%7.3<.12||Math.abs(t%7.3-.25)<.03)?1:.02
 c.globalAlpha=.9-flicker*s.flash*.8
 glow(c,532,136,82,39,'#fa2b2888')
 glow(c,453,157,32,21,'#ff2d2d77')
 if(flicker===1){
  c.globalAlpha=s.flash*.65
  c.fillStyle='#101826'
  c.beginPath();c.moveTo(422,159);c.lineTo(607,87);c.lineTo(607,139);c.lineTo(422,177);c.fill()
 }
 for(let k=0;k<3;k++){
  if(k===2){c.globalAlpha=1;c.drawImage(sprites.front,0,0)}
  c.globalAlpha=[.44,.75,.23][k]
  const h=[119,56,105][k],y=[127,202,239][k]+Math.sin(t*.4+k)*4
  for(let x=Math.floor(t*(k+1)*6)%520-520;x<640;x+=520)
   c.drawImage(sprites.mist,x,Math.round(y),520,h)
 }
 c.globalAlpha=1
 glow(c,86,266,43,17,'#f932264f')
 glow(c,91,321,15,63,'#f3352e40')
 glow(c,193,145,36,54,'#9afaff45')
 glow(c,318,205,180,210,'#030c16ed')
 glow(c,320,227,112,146,'#060f19db')
 c.fillStyle='#b4e7ff38'
 for(let j=1;j<100;j++)c.fillRect((j*311-Math.floor(t*12)%640+640)%640,(j*53+Math.floor(t*(60+j%5*20)))%360,1,j%3+1)
 if(end){
  c.fillStyle=['#b69b5833','#3177a52b','#a23d3955','#00000088','#e8a84a44','#880f3066','#d8eeed99','#3d235677','#12442f77','#ccac9266','#254a8e66','#fff4ac88'][end-1]
  c.fillRect(0,0,640,360)
 }
 c.restore()
}
export function getMist(){return sprites.mist}
