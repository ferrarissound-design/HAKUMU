import test from 'node:test'
import assert from 'node:assert/strict'
import {areas,spawn,exits,spots,path,canMove,move,areaAt,visible} from '../src/world/index.js'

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
