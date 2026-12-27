import test from 'node:test'
import assert from 'node:assert/strict'
import {areas,spawn,exits,spots,path,canMove,move,areaAt,visible,grates,shortcuts} from '../src/world/index.js'

test('Every area, exit and story object is physically accessible',()=>{
  assert.equal(areas.length,31)
  assert.equal(new Set(spots.map(s=>s.id)).size,120)
  const seen=new Set([1])
  for(const z of seen)for(const e of exits)if(e.zone===z)seen.add(areas[e.to].zone)
  for(const a of [...areas.slice(1).map(v=>spawn(v.id)),...exits,...spots]){
    assert.ok(seen.has(a.zone))
    if(a.area)assert.equal(areaAt(a).id,a.area)
    const b=spawn(a.zone)
    assert.ok(canMove(a,a.x,a.y),JSON.stringify(a))
    for(const v of path(b,a))move(b,v.x-b.x,v.y-b.y)
    assert.ok(Math.abs(b.x-a.x)<1e-6)
    assert.ok(Math.abs(b.y-a.y)<1e-6)
  }
})
test('Collisions and opaque walls',()=>{
  const a=spawn(1)
  move(a,0,500)
  assert.ok(a.y<720)
  assert.equal(visible({...a,x:380,y:50},{...a,x:320,y:50}),false)
  assert.deepEqual(path(a,spawn(27)),[])
})

test('Each archive reveals a distinct, traversable pair of optional passages',()=>{
  const g={started:false,docs:[1]}
  assert.deepEqual(shortcuts(g),[])
  g.started=true
  g.docs=[]
  assert.deepEqual(shortcuts(g),[])
  for(const {id} of areas.slice(1)){
    g.docs=[id]
    const pair=shortcuts(g)
    assert.equal(pair.length,2)
    const e=pair.find(v=>v.area===id)
    assert.ok(e.secret)
    assert.ok(pair.some(v=>v.area===e.to&&v.to===id))
    assert.equal(areaAt(e).id,id)
    assert.equal(canMove(e,e.x,e.y),true)
    const actor=spawn(id)
    for(const p of path(actor,e))move(actor,p.x-actor.x,p.y-actor.y)
    assert.ok(Math.hypot(actor.x-e.x,actor.y-e.y)<1e-6)
    for(const b of [...exits,...spots,...grates]){
      if(e!==b&&e.zone===b.zone)assert.ok(Math.hypot(e.x-b.x,e.y-b.y)>60)
    }
    assert.ok(!exits.some(b=>areaAt(b).id===id&&b.to===e.to))
  }
  g.docs=areas.slice(1).map(a=>a.id)
  assert.equal(shortcuts(g).length,30)
})
