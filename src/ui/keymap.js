import {panel,btn,grid,sub,toast,row} from './shell.js'
import {persist} from './archive.js'
export const standard={left:'KeyA',right:'KeyD',up:'KeyW',down:'KeyS',attack:'Space',dodge:'KeyQ',guard:'KeyR',run:'ShiftLeft',interact:'KeyE',light:'KeyF',map:'KeyM',bag:'KeyI',menu:'Tab'}
const names={left:'左',right:'右',up:'上',down:'下',attack:'攻撃',dodge:'回避',guard:'防御',run:'走る',interact:'調査',light:'灯り',map:'地図',bag:'所持品',menu:'メニュー'}
const fixed={Escape:'pause',ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Enter:'interact',Backquote:'debug'}
export function actionFor(settings,code){
 if(code==='ShiftRight'&&!Object.values(settings.keys||standard).includes('ShiftRight'))code='ShiftLeft'
 return fixed[code]||Object.entries(settings.keys||standard).find(([,v])=>v===code)?.[0]
}
export const short=code=>code.replace('Key','').replace('Digit','').replace('Left','左').replace('Right','右')
export function keymap(app,back){
 const s=app.settings
 s.keys??={...standard}
 const again=()=>keymap(app,back)
 function bind(action){
  const stop=()=>{window.removeEventListener('keydown',listen,true);again()}
  function listen(e){
   e.preventDefault();e.stopImmediatePropagation()
   if(e.repeat)return
   const c=e.code
   if(c==='Escape')return stop()
   if(!/^(Key[A-Z]|Digit[0-9]|ShiftLeft|ShiftRight|Space|Tab)$/.test(c)||e.ctrlKey||e.altKey||e.metaKey){
    toast('英数字・Shift・Tab・Space を選んでください。');return
   }
   const old=Object.keys(s.keys).find(k=>s.keys[k]===c)
   if(old)s.keys[old]=s.keys[action]
   s.keys[action]=c;persist(app);stop()
  }
  window.addEventListener('keydown',listen,true)
  panel(names[action],[sub('新しいキーを押してください。Esc で取消。')],stop,'small')
 }
 panel('キー設定',[sub('使用中のキーを選ぶと割り当てを交換します。矢印・Enter・Esc は固定です。'),
  grid(3,Object.entries(s.keys).map(([k,v])=>btn(names[k],()=>bind(k),'',sub(short(v))))),
  row(btn('標準に戻す',()=>{s.keys={...standard};persist(app);again()}))],back)
}
