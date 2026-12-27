import test from 'node:test'
import assert from 'node:assert/strict'
import {create,enter} from '../src/core/game.js'
import {monster,combat,drive} from '../src/core/combat.js'
import {pack,restore} from '../src/core/save.js'
import {add,use} from '../src/story/items.js'
import {areas,canMove,path,visible} from '../src/world/index.js'

test('全30区画で同行者3人が通れる場所に到着して直後にセーブできる',()=>{
 const g=create({skip:true})
 const party=g.npcs.slice(0,3)
 for(const n of party)n.party=true
 for(const area of areas.slice(1)){
  enter(g,area.id)
  const positions=new Set([g.p.x+','+g.p.y])
  for(const n of party){
   assert.equal(n.zone,g.p.zone)
   assert(canMove(n,n.x,n.y),area.name+' '+n.name)
   assert(path(n,g.p).length>0)
   positions.add(n.x+','+n.y)
  }
  assert.equal(positions.size,4)
  assert.doesNotThrow(()=>restore(pack(g)),area.name)
 }
})

function arena(){
 const g=create({skip:true})
 enter(g,18)
 g.monsters=[]
 return g
}

test('救難信号筒は並んだ怪物のうち手前の1体だけに命中する',()=>{
 const g=arena()
 add(g,'gun');add(g,'ammo',2);use(g,'gun')
 const far=Object.assign(monster(g,18,0),{x:g.p.x+110,y:g.p.y})
 const near=Object.assign(monster(g,18,0),{x:g.p.x+50,y:g.p.y})
 const hp=near.hp
 assert(visible(g.p,far)&&visible(g.p,near))
 drive(g,{x:1,attack:true},1/30,.05)
 assert.equal(far.hp,hp)
 assert(near.hp<hp)
 assert.equal(g.p.bag.ammo,1)
 assert.equal(g.monsters[0],far)
})

test('回避が被弾直後の無敵時間を短縮しない',()=>{
 const g=arena()
 g.p.immune=0
 Object.assign(monster(g,18,1),{x:g.p.x-24,y:g.p.y,wind:.01,target:-1})
 combat(g,1/30,.05)
 assert(g.p.hp<100)
 const immune=g.p.immune
 drive(g,{dodge:true},1/30,.05)
 assert(g.p.dodge>0)
 assert(g.p.immune>=immune-1/30)
})

test('味方が倒した怪物を同じフレームの次の味方が攻撃しない',()=>{
 const g=arena()
 for(const n of g.npcs.slice(0,2))Object.assign(n,{x:g.p.x,y:g.p.y,zone:g.p.zone,party:true})
 const dead=Object.assign(monster(g,18,0),{x:g.p.x-15,y:g.p.y,hp:10})
 const live=Object.assign(monster(g,18,0),{x:g.p.x+15,y:g.p.y})
 const hp=live.hp
 combat(g,1/30,.05)
 assert.equal(dead.hp,0)
 assert(live.hp<hp)
})

test('車の反対側へ逃げた走者を追う反響獣が車体で足踏みしない',()=>{
 const g=arena()
 Object.assign(g.p,{x:431,y:145,running:true,immune:0})
 const m=Object.assign(monster(g,18,0),{x:421,y:70})
 assert(path(m,g.p).length>0)
 for(let i=0;i<240&&g.p.hp===100;i++)combat(g,1/30,.05)
 assert(g.p.hp<100)
})

test('遠見から逃げて別の区画に移動した怪物は古い巡回先を追わない',()=>{
 const g=create({skip:true,seed:11})
 g.monsters=[]
 enter(g,18)
 const m=Object.assign(monster(g,18,2),{x:60,y:200})
 combat(g,1/30,.05)
 assert.equal(m.roam.zone,18)
 enter(g,16)
 monster(g,18,7)
 g.time=g.migration
 combat(g,1/30,.05)
 assert.notEqual(m.zone,18)
 enter(g,m.zone)
 g.p.x=m.x>288?32:544
 combat(g,1/30,.05)
 assert.equal(m.roam.zone,m.zone)
 assert(canMove(m,m.roam.x,m.roam.y))
})
