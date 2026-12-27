import {create,advance} from '../src/core/game.js'
import {pack,restore} from '../src/core/save.js'
import {choose} from '../src/story/index.js'
import assert from 'node:assert/strict'
let count=0
for(let seed=1;seed<=40;seed++){
 let g=create({seed,difficulty:seed%4})
 for(let i=0;i<1200;i++){
  advance(g,{},.5)
  if(!(i%120)||g.event){
   const before=pack(g),copy=restore(before)
   assert.equal(pack(copy).data,before.data)
   count++
   g=copy
  }
  if(g.event)choose(g,i%g.event.choices.length)
  if(!g.p.hp)break
 }
}
console.log('save/load snapshots verified:',count)
