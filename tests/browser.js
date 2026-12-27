import {chromium,firefox,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {readFile, mkdir} from 'node:fs/promises'
import {createServer} from 'node:http'
const types={jpg:'image/jpeg',png:'image/png',js:'text/javascript',ttf:'font/ttf',css:'text/css',html:'text/html',webmanifest:'application/manifest+json'}
let version=1
const server=createServer(async (req,res)=>{
 const {pathname}=new URL(req.url,'http://localhost')
 if(!pathname.startsWith('/HAKUMU/'))return res.writeHead(404).end()
 const path=pathname.slice(8)||'index.html'
 try{
  const data=await readFile(path)
  res.writeHead(200,{'Content-Type':types[path.split('.').pop()]||'text/plain','Cache-Control':'no-cache'})
  res.end(path==='sw.js'?data.toString().replace("key=prefix+'","key=prefix+'test"+version+"-"):data)
 }catch{res.writeHead(404).end()}
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const url='http://127.0.0.1:'+server.address().port+'/HAKUMU/'
const out=process.env.SHOTS||'test-results'
await mkdir(out,{recursive:true})
const errors=[]
async function run(engine,b){
 const context=await b.newContext({viewport:{width:1152,height:648}})
 const page=await context.newPage()
 page.setDefaultTimeout(7500)
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error')console.log(m.text())})
 const shot=async id=>{
  if(engine!=='chromium'&&!id.startsWith('mobile'))return
  await page.waitForTimeout(160)
  await page.screenshot({path:out+'/'+(engine==='chromium'?'':engine+'-')+id+'.png'})
 }
 const click=text=>page.getByRole('button',{name:text,exact:true}).click()
 const key=k=>page.keyboard.press(k)
 const state=fn=>page.evaluate(fn)
 const held=async(k,t)=>{await page.keyboard.down(k);await page.waitForTimeout(t);await page.keyboard.up(k)}
 await page.goto(url+'?debug')
 await page.waitForSelector('#start button')
 await shot('title')
 await click('設定')
 await click('キー設定')
 await page.locator('.contents button').filter({hasText:'灯り'}).click()
 await key('l')
 await key('Escape');await key('Escape')
 await click('はじめから')
 await page.getByLabel('乱数シード').fill('17')
 await click('店に入る')
 await shot('opening')
 await key('l')
 assert(await state(()=>hakumu.app.g.p.light))
 await key('l')
 assert.equal(await state(()=>hakumu.app.g.npcs.length),30)
 await held('a',270)
 const savedX=await state(()=>hakumu.app.g.p.x)
 assert(savedX<1232)
 await key('Tab');await click('セーブ');await page.locator('.contents button').first().click()
 await page.waitForFunction(()=>document.querySelector('.contents img')?.complete)
 await key('Escape');await key('Escape')
 await held('d',280)
 assert((await state(()=>hakumu.app.g.p.x))>savedX)
 await key('Tab');await click('セーブ');await click('ロードへ')
 await page.locator('.contents button:enabled').first().click()
 await click('決定')
 assert.equal(await state(()=>hakumu.app.g.p.x),savedX)
 if(engine==='chromium'){
  await key('Tab');await click('セーブ')
  const slot=await state(async()=> (await (await import('./src/core/save.js')).slots())['1'])
  const data=JSON.parse(slot.data)
  const upload=async()=>{
   const chooser=page.waitForEvent('filechooser')
   await click('JSON 読込')
   const buffer=Buffer.from(JSON.stringify({...slot,data:JSON.stringify(data)}))
   await (await chooser).setFiles({name:'slot.json',mimeType:'application/json',buffer})
  }
  data.event={id:0,title:'選択待ちの記録',text:'記録の復元',choices:[],effects:[]}
  await upload()
  await page.getByText('この記録は読み込めません。').waitFor()
  assert.equal(await state(()=>hakumu.app.g.p.x),savedX)
  data.event.choices=['確認'];data.event.effects=[{}]
  await upload();await click('読み込む')
  await page.getByText('選択待ちの記録').waitFor()
  assert.equal(await state(()=>hakumu.app.g.seconds),data.seconds)
  await click('確認')
  await page.waitForFunction(s=>hakumu.app.g.seconds>s,data.seconds)
  console.log('JSON import and paused event OK')
 }
 await key('i');await shot('inventory')
 await key('Escape');await key('Escape')
 await key('m');await shot('map');await key('Escape');await key('Escape')
 await state(()=>{const {g}=hakumu.app;g.seconds=39})
 await page.waitForFunction(()=>hakumu.app.g.started)
 await shot('store')
 await state(()=>{const {g}=hakumu.app;Object.assign(g.p,{x:g.npcs[0].x,y:g.npcs[0].y})})
 await key('e')
 if(await page.getByText('何を調べる？').isVisible())await page.locator('.contents button').first().click()
 await click('状況を聞く');await shot('conversation');await key('Escape')
 await state(()=>{const {g}=hakumu.app;for(let i=0;i<480;i++){hakumu.advance(g,{},1);g.event=null}})
 for(const [menu,id] of [['人物相関図','relations'],['派閥勢力図','factions'],['拠点管理','base']]){
  await key('Tab');await click(menu);await shot(id);await key('Escape');await key('Escape')
 }
 await state(()=>{const {g}=hakumu.app;Object.assign(g.p,{zone:18,x:288,y:176});g.time=2520;g.migration=g.time+1440;g.weather=2;g.forecast=g.time+1440;g.fog=.48})
 await shot('parking')
 await state(()=>{const {g}=hakumu.app;Object.assign(g.p,{zone:20,x:288,y:176,light:true});g.time=2770})
 await shot('street')
 await state(()=>{
  const {g}=hakumu.app;g.p.zone=18
  const m=g.monsters.find(o=>o.type===0)
  Object.assign(m,{zone:18,hp:55,x:312,y:176,wind:.8,target:-1});g.p.dir='right'
 })
 await shot('encounter')
 await page.keyboard.down('Space');await shot('battle');await page.keyboard.up('Space')
 await state(()=>{const {g}=hakumu.app;Object.assign(g.p,{zone:1,x:1312,y:568});g.event=null;g.nextAt=g.time+200})
 await key('e')
 if(await page.getByText('何を調べる？').isVisible())await page.getByRole('button',{name:/買い物かご/}).click()
 await page.locator('.contents button').first().click()
 await key('e')
 if(await page.getByText('何を調べる？').isVisible())await page.getByRole('button',{name:/買い物かご/}).click()
 await page.getByRole('button',{name:/ここに残る/}).click()
 await page.waitForSelector('#epilogue')
 await shot('end')
 assert.equal(await state(()=>hakumu.app.book.ends.length),0)
 await click('タイトルへ')
 await click('観察モード');await click('観察開始')
 await click('観察メニュー');await click('×30')
 await page.waitForTimeout(600)
 assert(await state(()=>hakumu.app.g.seconds>2))
 await shot('observer')
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
 await context.setOffline(true)
 await page.reload();await page.waitForSelector('#start button')
 await click('つづきから')
 await page.waitForFunction(()=>!!window.hakumu?.app.g)
 await context.setOffline(false)
 console.log(engine,'save, load, offline, ending, observer OK')
 if(engine==='chromium'){
  version++
  await state(async()=>{const reg=await navigator.serviceWorker.ready;await reg.update()})
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.ready).waiting)
  assert(await state(()=>!!hakumu.app.g))
  await page.close()
  const next=await context.newPage();await next.goto(url)
  await next.waitForFunction(async()=>(await caches.keys()).some(x=>x.includes('test2-')))
  await next.getByText('つづきから').click()
  await next.waitForSelector('#hud')
  console.log('SW update and record preservation OK')
 }
 await context.close()
}
async function touch(engine,b){
 const context=await b.newContext({hasTouch:true,viewport:{width:667,height:375}})
 const page=await context.newPage()
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 page.setDefaultTimeout(6500)
 await page.goto(url+'?debug')
 await page.getByText('はじめから').tap()
 await page.getByLabel('序章を省略').check()
 await page.getByText('店に入る').tap()
 await page.waitForTimeout(460)
 await page.screenshot({path:out+'/mobile-'+engine+'.png'})
 if(engine==='chromium'){
  const session=await context.newCDPSession(page)
  const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
  const r=await page.locator('#stick').boundingBox()
  const a=await page.getByRole('button',{name:'攻撃',exact:true}).boundingBox()
  const stick={id:1,x:r.x+r.width*.2,y:r.y+r.height*.5}
  await send('touchStart',stick)
  await send('touchStart',stick,{id:2,x:a.x+a.width/2,y:a.y+a.height/2})
  await page.waitForTimeout(110)
  assert(await page.evaluate(()=>hakumu.app.g.p.moving&&hakumu.app.g.p.stamina<100))
  await send('touchEnd',{id:2,x:a.x+a.width/2,y:a.y+a.height/2})
  await page.waitForTimeout(150)
  assert(await page.evaluate(()=>hakumu.app.g.p.moving))
  await send('touchEnd')
  await page.waitForTimeout(120)
  assert(!await page.evaluate(()=>hakumu.app.g.p.moving))
 }
 await page.getByText('一覧',{exact:true}).tap()
 await page.setViewportSize({width:375,height:667})
 await page.getByText('所持品',{exact:true}).tap()
 await page.screenshot({path:out+'/portrait-'+engine+'.png'})
 assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth&&document.querySelector('.contents').scrollWidth<=document.querySelector('.contents').clientWidth))
 const tap=name=>page.getByRole('button',{name,exact:true}).tap()
 await tap('戻る')
 for(const enabled of [false,true]){
  await tap('設定')
  await page.getByLabel('タッチ操作').tap()
  await tap('戻る');await tap('再開')
  assert.equal(await page.locator('#stick').isVisible(),enabled)
  await tap('一覧')
 }
 await tap('タイトルへ');await tap('タイトルへ戻る')
 await tap('観察モード');await tap('観察開始')
 await page.locator('#stick').waitFor()
 assert(!await page.getByRole('button',{name:'攻撃',exact:true}).isVisible())
 await tap('観察メニュー');await tap('停止')
 assert.equal(await page.evaluate(()=>hakumu.app.speed),0)
 await context.close()
 console.log(engine,'touch and rotation OK')
}
try{
 for(const engine of process.argv.slice(2).length?process.argv.slice(2):['chromium','firefox','webkit']){
  const b=await ({chromium,firefox,webkit})[engine].launch({executablePath:engine==='webkit'?process.env.WEBKIT_PATH:undefined})
  try{await run(engine,b);await touch(engine,b)}finally{await b.close()}
 }
 assert.deepEqual(errors,[])
}finally{server.close()}
