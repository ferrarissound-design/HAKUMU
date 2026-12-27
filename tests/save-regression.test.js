import test from 'node:test'
import assert from 'node:assert/strict'
import {create,advance} from '../src/core/game.js'
import {pack,restore} from '../src/core/save.js'
import {incidents,choose} from '../src/story/index.js'
import {weather,difficulty} from '../src/core/util.js'

const saved=pack(create({seed:817,skip:true}))
function record(change){
 const g=JSON.parse(saved.data)
 change(g)
 return {...saved,data:JSON.stringify(g)}
}

test('範囲外の難易度、結末、天候、向き、事件番号はゲームを置き換える前に拒否',()=>{
 for(const change of [
  g=>g.difficulty=difficulty.length,g=>g.weather=weather.length,g=>g.ending=13,
  g=>g.p.dir='?',g=>g.incidents=[incidents.length],g=>g.history=[null],
  g=>g.docs=[0],g=>g.npcs[0].path=[null],g=>g.sleep=1000000,
  g=>g.p.bag.water='2',g=>g.npcs[2].relations[1].信頼=null
 ])assert.throws(()=>restore(record(change)),/破損/,String(change))
})
test('選択不能な事件を拒否し、選択待ちの正しいデータなら再開して決定できる',()=>{
 const g=restore(saved)
 g.nextAt=g.time
 advance(g)
 const valid=pack(g)
 const loaded=restore(valid)
 assert.equal(loaded.event.title,g.event.title)
 choose(loaded,0)
 assert.equal(loaded.event,null)
 for(const changes of [{choices:[],effects:[]},{choices:['決定'],effects:[null]},{choices:['決定'],effects:[{food:'不明'}]}]){
  assert.throws(()=>restore(record(v=>v.event={...g.event,...changes})),/破損/)
 }
})

test('旧版で配管に重なった同行者の書出データを救出し、無関係な座標破損は拒否',()=>{
 const legacy=record(g=>{
  Object.assign(g.p,{zone:17,x:288,y:176})
  for(const [i,x] of [262,314].entries())Object.assign(g.npcs[i],{party:true,zone:17,x,y:176,hp:62})
 })
 const g=restore(legacy)
 for(const n of g.npcs.slice(0,2)){
  assert.equal(n.hp,62)
  assert(n.party&&n.zone===17&&n.y===184)
 }
 assert.deepEqual(restore(pack(g)),g)
 assert.throws(()=>restore(record(g=>Object.assign(g.npcs[0],{party:true,zone:17,x:235,y:176}))),/破損/)
})
