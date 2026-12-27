import {portrait} from '../rendering/world.js'
import {icon} from '../story/index.js'
import {play} from '../core/audio.js'
export const $=id=>document.getElementById(id)
export const overlay=$('overlay')
export function el(tag,cls,...nodes){
 const a=document.createElement(tag);a.className=cls
 a.append(...nodes.flat(8).filter(n=>n!=null&&n!==false))
 return a
}
export const row=(...nodes)=>el('div','row',...nodes), p=t=>el('p','',t),sub=t=>el('small','',t),h=t=>el('h3','',t)
export function grid(n,...nodes){
 const a=el('div','grid',...nodes);a.style.setProperty('--cols',n);return a
}
export function btn(label,fn,cls='',...children){
 const b=el('button',cls,label,...children)
 b.disabled=!fn
 b.onclick=async()=>{play('cursor');try{await fn()}catch(e){toast(e.message);console.error(e)}}
 return b
}
export function pic(id){
 const a=el('canvas',typeof id==='number'?'head':'')
 a.width=a.height=a.className?64:16
 ;(a.className?portrait:icon)(a.getContext('2d'),id)
 return a
}
export function field(text,value,options){
 const a=el(options?'select':'input','')
 if(options)options.forEach((x,i)=>a.add(new Option(x,i)))
 else a.type=typeof value==='boolean'?'checkbox':'text'
 if(a.type==='checkbox')a.checked=value
 else a.value=value
 return [el('label','',text,a),a]
}
let timeout
export function toast(text){
 clearTimeout(timeout);$('toast').textContent=text||''
 timeout=setTimeout(()=>$('toast').textContent='',2700)
}
export function close(){
 overlay.hidden=true;overlay.replaceChildren();back=close
 document.activeElement?.blur()
}
export let back=close
export function panel(title,children,returnTo=ui.menu,style=''){
 overlay.hidden=false;overlay.className=style
 back=returnTo||(()=>{})
 const head=el('header','',el('h2','',title),returnTo&&btn('戻る',returnTo))
 const content=el('div','contents',...children)
 overlay.replaceChildren(el('article','panel',head,content))
}
export const ui={panel,btn,p,row,grid,h,sub,pic,toast,close,el}
export function navigate(e){
 const isTitle=overlay.hidden
 const root=isTitle?$('start'):overlay
 if(!isTitle&&['INPUT','SELECT'].includes(e.target.tagName))return
 const opts=[...root.querySelectorAll(isTitle?'button:enabled':'.contents button:enabled,.contents input,.contents select')]
 if(!opts.length)return
 const i=opts.indexOf(isTitle?root.querySelector('.picked'):document.activeElement)
 if(e.code==='Enter'||e.code==='Space'){
  e.preventDefault()
  if(!e.repeat)(opts[i]||opts[0]).click()
  return
 }
 if(!['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','KeyW','KeyS','Tab'].includes(e.code))return
 e.preventDefault()
 const dir=['ArrowUp','ArrowLeft','KeyW'].includes(e.code)||e.shiftKey?-1:1
 const next=opts[i<0?0:(i+dir+opts.length)%opts.length]
 if(isTitle){opts[i]?.classList.remove('picked');next.classList.add('picked')}
 next.focus({preventScroll:true})
 if(!isTitle)next.scrollIntoView({block:'nearest'})
 play('cursor')
}
