// Integer coordinates throughout. Sprites are composed once per pose.
export const INK='#111924', NIGHT='#25303e', CREAM='#f8e9bb', RED='#bb4135'
export const hash=i=>((Math.imul(i^15849371,2654435761)>>>8)%947)/947
const shades=new Map()
export function tint(hex,step) {
  const k=hex+step
  if(!shades.has(k)) {
    const channels=[1,3,5].map((i,j)=>Math.max(0,Math.min(255,parseInt(hex.slice(i,i+2),16)+step*(j===2?.72:1)))|0)
    shades.set(k,'rgb('+channels.join(',')+')')
  }
  return shades.get(k)
}
export function paper(w,h){
  const c=document.createElement('canvas')
  c.width=w; c.height=h
  c.getContext('2d').imageSmoothingEnabled=false
  return c
}
export function brush(c) {
  const box=(x,y,w,h,color=INK)=>{
    c.fillStyle=color
    c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
  }
  function line(x,y,a,b,color=INK){
    const n=Math.ceil(Math.max(Math.abs(x-a),Math.abs(y-b)))||1
    for(let i=0;i<=n;i++)box(x+(a-x)*i/n,y+(b-y)*i/n,1,1,color)
  }
  function oval(x,y,w,h,color=INK) {
    for(let j=0;j<h;j++){
      const n=Math.max(1,Math.round(Math.sqrt(1-((2*j+1)/h-1)**2)*w/2))
      box(x+w/2-n,y+j,n*2,1,color)
    }
  }
  function block(x,y,w,h,color,border=INK){
    box(x-1,y-1,w+2,h+2,border)
    box(x,y,w,h,color)
    box(x,y,w,1,tint(color,33))
    box(x+w-2,y+1,2,h-1,tint(color,-27))
    box(x,y+h-2,w-2,2,tint(color,-18))
  }
  return {box,line,oval,block}
}
