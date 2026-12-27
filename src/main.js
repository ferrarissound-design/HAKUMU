import {epilogue} from './rendering/epilogue.js'
import {preload,drawTitle} from './rendering/title.js'
import {drawWorld} from './rendering/world.js'
import {areaAt,cameraAt,spawn} from './world/index.js'
import {advance,interact,targets} from './core/game.js'
import {mix,play} from './core/audio.js'
import {overlay,ui,$,close,panel,toast,grid,btn} from './ui/shell.js'
import {register,readPrefs,outcome,write} from './ui/archive.js'
import {startMenu,eventPanel,setup} from './ui/menus.js'
import {controls,read,reset} from './ui/controls.js'
import {hudUpdate,debugOverlay,titleOf} from './ui/hud.js'
import {dialogue} from './ui/people.js'
const canvas=$('scene'),c=canvas.getContext('2d',{alpha:false})
const settings={master:.64,ambient:.68,fx:.75,shake:.45,flash:.65,horror:.8,low:false,rate:1,active:false,touch:navigator.maxTouchPoints>0,size:1,alpha:.82,...readPrefs('settings',{})}
const app={canvas,settings,title,begin,resize,cam:spawn(1),g:null,book:readPrefs('book',{seen:[],met:[],ends:[],docs:[],skip:false})}
let last=0,acc=0,auto=0,hud=0,frames=0,fps=0,fpsTime=0,settled=false,anim=0
let touchDevice=navigator.maxTouchPoints>0
function resize(){
 app.mobile=settings.touch
 document.body.classList.toggle('mobile',app.mobile)
 const touch=$('touch')
 touch.style.setProperty('--u','clamp(34px,'+6.25*settings.size+'cqw,96px)')
 touch.style.setProperty('--alpha',settings.alpha)
 // A touch-only player must always be able to reopen settings.
 touch.hidden=!app.g||settled||(!app.mobile&&!touchDevice)
 touch.classList.toggle('menu-only',!app.mobile)
 touch.classList.toggle('observe',!!app.g?.observer)
}
function mode(game){
 close();reset();acc=0;toast('')
 $('title').hidden=game;$('hud').hidden=!game
 canvas.width=game?480:640;canvas.height=game?270:360
 c.imageSmoothingEnabled=false;resize()
}
function title(){
 register(app);app.g=null;settled=false;mode(false);startMenu(app)
}
function begin(g){
 if(new URL(location.href).searchParams.has('debug'))g.debug=true
 Object.assign(app,{g,watch:null,speed:1,cam:cameraAt(g.p),drawDebug:false})
 settled=false;mode(true)
 auto=g.seconds+45;hud=0;anim=0
 hudUpdate(app)
}
function act(a){
 const g=app.g
 close()
 if(a.job){dialogue(ui,g,a);return}
 const msg=interact(g,a)
 if(!g.event)toast(msg)
}
function action(key){
 const g=app.g,p=g.p
 if(g.event||g.ending||g.p.hp<=0)return
 if(g.observer){ui.menu();return}
 if(key==='debug'&&g.debug)ui.go('デバッグ')
 if(key==='menu'||key==='pause')ui.menu()
 if(key==='bag')ui.go('所持品')
 if(key==='map')ui.go('地図')
 if(key==='light'){
  if(!p.battery)return toast('電池がない。')
  p.light=!p.light;play('cursor')
 }
 if(key==='interact'){
  const list=targets(g)
  if(!list.length)return toast('光る場所・人・矢印のそばで調べる。')
  if(list.length===1)act(list[0])
  else panel('何を調べる？',[grid(1,...list.map(a=>btn(titleOf(a),()=>act(a))))],close,'small')
 }
}
function simulate(g,delta){
 const paused=g.event||(!overlay.hidden&&(!settings.active||g.observer))
 if(paused)return
 if(g.sleep){
  const t=g.seconds
  while(g.sleep>0&&g.p.hp>0&&!g.ending){
   advance(g,{},.25);g.sleep-=.4
   if(g.p.hurt>0)break
  }
  g.seconds=t;g.sleep=0
 }
 const step=1/30
 acc+=delta
 while(acc>=step){
  acc-=step
  const keys=overlay.hidden?read():{}
  if(g.observer){
   if(keys.x||keys.y){
    app.watch=null
    app.cam=cameraAt({...app.cam,x:app.cam.x+keys.x*4,y:app.cam.y+keys.y*4})
   }
   for(let i=0;i<app.speed;i++)advance(g,{},step)
  }else advance(g,keys,step,settings.rate)
  if(g.event||g.ending||!g.p.hp)break
 }
 if(g.seconds>=auto&&!g.observer){
  auto=g.seconds+60
  if(g.difficulty!==3)write(app,'auto')
  else register(app)
 }
}
function frame(ms){
 const t=ms/1000,delta=Math.max(0,Math.min(t-last,.15))
 last=t
 const {g}=app
 if(!document.hidden){
  frames++
  if(t-fpsTime>=1){fps=Math.round(frames/(t-fpsTime));frames=0;fpsTime=t}
  if(g&&!settled){
   simulate(g,delta)
   if(g.ending||g.p.hp<=0){
    settled=true;register(app);mode(false);$('title').hidden=true;outcome(app)
   }else if(g.event&&overlay.hidden)eventPanel(g)
  }
  if(!g||settled){
   drawTitle(c,t,settings,g?.ending)
   const art=$('epilogue')
   if(art)epilogue(art.getContext('2d'),g,t)
  }
  else{
   const p=g.p
   if((overlay.hidden||settings.active)&&(!g.observer||app.speed))anim+=delta
   app.cam=cameraAt(g.observer?app.watch||app.cam:p)
   const cam={...app.cam}
   if(p.hurt)cam.x+=Math.round(Math.sin(t*65)*settings.shake*6)
   if(p.mind<32&&settings.horror)cam.y+=Math.round(Math.sin(t*4)*settings.horror*2)
   drawWorld(c,g,cam,anim,settings)
   if(g.debug)debugOverlay(c,g,cam,fps,app.drawDebug)
   if(t>=hud){hudUpdate(app);hud=t+.085}
  }
  if(frames%5===0)mix(g,settings,g?areaAt(g.p):null)
 }
 requestAnimationFrame(frame)
}
setup(app);controls(app,action)
function detectTouch(e){
 if(e.pointerType!=='touch')return
 window.removeEventListener('pointerdown',detectTouch,true)
 touchDevice=true
 if(readPrefs('settings',{}).touch==null)settings.touch=true
 resize()
}
window.addEventListener('pointerdown',detectTouch,true)
await Promise.all([preload(),document.fonts.load('16px Dot')])
title()
document.addEventListener('visibilitychange',()=>{last=performance.now()/1000;if(document.hidden)register(app)})
if(new URL(location.href).searchParams.has('debug'))window.hakumu={app,ui,action,advance,interact,targets}
if('serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js').then(reg=>{
  const update=()=>toast('更新があります。すべての白霧のタブを閉じて再起動してください。')
  if(reg.waiting)update()
  reg.onupdatefound=()=>{const w=reg.installing;w.onstatechange=()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)update()}}
 }).catch(()=>toast('オフライン保存を利用できません。'))
}
requestAnimationFrame(frame)
