import {el,$,overlay,navigate,back} from './shell.js'
import {unlock,silence} from '../core/audio.js'
const bindings={ArrowLeft:'left',KeyA:'left',KeyD:'right',ArrowRight:'right',KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',Space:'attack',KeyQ:'dodge',KeyR:'guard',ShiftLeft:'run',ShiftRight:'run',KeyE:'interact',KeyF:'light',Tab:'menu',KeyM:'map',KeyI:'bag',Escape:'pause',Enter:'interact',Backquote:'debug'}
const held=new Map()
let joy={x:0,y:0},stickId,knob,queue={}
export function reset(){
 held.clear();joy={x:0,y:0};queue={};stickId=null
 if(knob)knob.style.transform=''
}
export function read(){
 const map={...queue};queue={}
 for(const key of held.values())map[key]=true
 map.x=joy.x+(+!!map.right)-(+!!map.left)
 map.y=joy.y+(+!!map.down)-(+!!map.up)
 return map
}
export function controls(app,action){
 const touch=$('touch')
 const release=e=>{
  held.delete(e.pointerId)
  if(e.pointerId===stickId){stickId=null;joy={x:0,y:0};knob.style.transform=''}
 }
 const move=e=>{
  if(stickId!==e.pointerId)return
  const r=stick.getBoundingClientRect()
  const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
  const n=Math.hypot(x,y),l=Math.max(1,n/(r.width*.32))
  joy=n<5?{x:0,y:0}:{x:x/n,y:y/n}
  knob.style.transform='translate('+x/l+'px,'+y/l+'px)'
 }
 const stick=el('div','',knob=el('b',''));stick.id='stick'
 stick.onpointerdown=e=>{
  if(stickId!=null)return
  stickId=e.pointerId;stick.setPointerCapture(stickId);move(e)
 }
 stick.onpointermove=move
 touch.append(stick)
 const press=(key,id)=>{
  if(['guard','run','attack','dodge','left','right','up','down'].includes(key)){
   held.set(id,key);queue[key]=true
  }else action(key)
 }
 for(const [key,label,x,y] of [['interact','調査',1.16,.12],['attack','攻撃',0,.22],['dodge','回避',0,1.36],['guard','防御',1.16,1.27],['run','走る',2.33,.06],['light','灯り',2.33,1.2],['menu','一覧',0,2.5]]){
  const b=el('button','',label)
  b.style.setProperty('--x',x);b.style.setProperty('--y',y)
  b.onpointerdown=e=>{
   b.setPointerCapture(e.pointerId);press(key,e.pointerId)
  }
  touch.append(b)
 }
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(ev,release)
 window.addEventListener('pointerdown',unlock,{capture:true})
 window.addEventListener('keydown',e=>{
  unlock()
  if(!overlay.hidden||!app.g){
   if(e.code==='Escape'&&!e.repeat&&!overlay.hidden){e.preventDefault();back();return}
   navigate(e);return
  }
  const key=bindings[e.code]
  if(key&&!e.ctrlKey&&!e.altKey&&!e.metaKey){e.preventDefault();if(!e.repeat)press(key,e.code)}
 })
 window.addEventListener('keyup',e=>held.delete(e.code))
 window.addEventListener('blur',reset)
 window.addEventListener('resize',reset)
 window.addEventListener('contextmenu',e=>e.preventDefault())
 document.addEventListener('visibilitychange',()=>{
  reset()
  if(document.hidden)silence()
  else unlock()
 })
 new MutationObserver(()=>{if(!overlay.hidden)reset()}).observe(overlay,{attributeFilter:['hidden']})
}
