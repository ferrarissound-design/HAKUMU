import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const root=new URL('../',import.meta.url)
const html=readFileSync(new URL('index.html',root),'utf8')
const links=Array.from(html.matchAll(/<link\b[^>]*>/gi),([tag])=>
 Object.fromEntries(Array.from(tag.matchAll(/(\w+)\s*=\s*["']([^"']*)["']/g),([,key,value])=>[key,value])))

function local(src,base=root){
 assert(src && !/^(?:[a-z]+:|\/)/i.test(src),`相対パスが必要です ${src}`)
 const url=new URL(src,base)
 assert(url.href.startsWith(root.href),src)
 return url
}
function checkPNG(url,size){
 const png=readFileSync(url)
 assert.equal(png.subarray(0,16).toString('hex'),'89504e470d0a1a0a0000000d49484452',url.pathname)
 assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[size,size],url.pathname)
}

test('タブとホーム画面のアイコンは指定サイズのローカルPNG',()=>{
 for(const [rel,size] of [['icon',16],['icon',32],['apple-touch-icon',180]]){
  const link=links.find(l=>l.rel===rel && l.sizes===`${size}x${size}`)
  assert(link,`${rel} ${size}px`)
  checkPNG(local(link.href),size)
 }
})
test('PWA用の通常アイコンとマスク対応アイコンはマニフェストから相対参照できる',()=>{
 const manifest=local(links.find(l=>l.rel==='manifest')?.href)
 const {icons}=JSON.parse(readFileSync(manifest,'utf8'))
 for(const [purpose,size] of [['any',192],['any',512],['maskable',512]]){
  const icon=icons.find(i=>i.sizes===`${size}x${size}` && (i.purpose??'any').split(/\s+/).includes(purpose))
  assert(icon,`${purpose} ${size}px`)
  assert.equal(icon.type,'image/png')
  checkPNG(local(icon.src,manifest),size)
 }
})
