// Black-box playthrough, no developer URL, coordinate writes, skips or clock manipulation.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch()
try{
 const p=await b.newPage({viewport:{width:960,height:540}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(6000)
 const click=t=>p.getByRole('button',{name:t,exact:true}).click()
 const key=k=>p.keyboard.press(k)
 const until=async(k,match)=>{
  await p.keyboard.down(k)
  try{await p.waitForFunction(s=>document.querySelector('#prompt').textContent.includes(s),match)}
  finally{await p.keyboard.up(k)}
 }
 const basket=async()=>{
  await key('e')
  if(await p.getByText('何を調べる？').isVisible())await p.getByRole('button',{name:/買い物かご/}).click()
 }
 await p.goto(process.env.BASE_URL||'http://127.0.0.1:3000/')
 await click('はじめから');await click('店に入る')
 await key('e')
 await click('質問する');await key('Escape')
 await p.keyboard.down('d');await p.waitForTimeout(1160);await p.keyboard.up('d')
 await until('w','買い物かご')
 await basket()
 await p.getByText(/乾電池をかごに/).waitFor()
 console.log('conversation, walk, shopping OK')
 await p.locator('#caption').filter({hasText:'排水溝'}).waitFor({timeout:56000})
 await basket()
 await click('持ち主に届ける')
 await basket()
 await p.getByRole('button',{name:/ここに残る/}).click()
 await p.getByText(/END 10/).waitFor()
 await p.screenshot({path:'test-results/walk.png'})
 await click('タイトルへ')
 await click('観察モード')
 await click('観察開始')
 await p.getByRole('button',{name:'観察メニュー'}).waitFor()
 assert.deepEqual(errors,[])
 console.log('title → opening → END 10 → observer OK')
}finally{await b.close()}
