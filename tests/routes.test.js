// A* proposes directions only. No writes to positions, time, stats, inventory or flags.
import test from 'node:test'
import assert from 'node:assert/strict'
import {create,advance,interact,targets} from '../src/core/game.js'
import {choose,use,truth} from '../src/story/index.js'
import {path,spots,exits,areaAt} from '../src/world/index.js'

function play(seed,end,difficulty=1){
 const g=create({seed,difficulty}),p=g.p
 function step(keys){
  advance(g,keys)
  assert(p.hp>0)
  if(g.event)choose(g,0)
  if(p.hp<60&&p.bag.med)use(g,'med')
 }
 function walk(goal,choice=0){
  assert(goal)
  for(let attempt=0;attempt<6&&!targets(g).includes(goal);attempt++){
   for(const pt of path(p,goal)){
    for(let j=0;j<14;j++){
     const dx=pt.x-p.x,dy=pt.y-p.y
     if(Math.hypot(dx,dy)<1.66)break
     step({x:Math.abs(dx)>1?Math.sign(dx):0,y:Math.abs(dy)>1?Math.sign(dy):0})
    }
    if(targets(g).includes(goal))break
   }
  }
  assert(targets(g).includes(goal),'地点に到達できません '+JSON.stringify(goal))
  interact(g,goal)
  if(g.event)choose(g,typeof choice==='function'?choice(g.event):choice)
 }
 function door(to){walk(exits.find(e=>e.zone===p.zone&&e.to===to))}
 function check(a,i=0,choice){walk(spots.find(s=>s.id===4*a+i),choice)}
 function family(){
  door(18);door(19);door(22);door(23);door(27);check(27);check(27,1)
 }
 function radio(){
  door(16);check(16)
  check(16,1,e=>e.text.includes('周波数Ａ')?0:1)
  assert(g.flags.sent)
  for(let j=0;j<3500;j++)step()
  check(16,1)
 }
 for(let i=0;i<1150;i++)step()
 assert(g.started)
 switch(end){
  case 1:
   family()
   door(23);door(22);door(19);door(18);door(1)
   check(1,1);check(12,1);radio();break
  case 2:radio();break
  case 3:check(15,1);door(18);check(18,1);break
  case 4:door(18);door(21);door(24);door(26);check(26,1);break
  case 5:family();check(27,1);break
  case 6:
  case 7:
   check(10,1);door(17);check(17,1);door(15)
   check(1,1);check(1,1,end===7?0:1);check(1,1);break
  case 8:
   family();door(23);door(25);door(26);check(26,1);break
  case 9:
   check(7);check(12);check(13);check(15);door(18);door(19);check(19)
   door(22);check(22);door(23);door(25);door(28);check(28,1);door(29);door(30);check(30,1);break
  case 10:check(1,1);check(1,1);break
  case 11:door(18);door(21);door(24);door(26);door(29);door(30);check(30,1);break
  case 12:
   check(1);check(7);check(12);check(13);check(15)
   door(17);check(17);door(15);door(18)
   door(19);check(19);door(22);check(22);check(22,1)
   door(23);check(23);check(23,1);door(27);check(27);check(27,1)
   door(23);door(25);check(25);door(26);check(26);door(24);check(24)
   door(20);door(25);door(28);check(28,1);door(29);check(29);check(29,1)
   door(30);check(30);check(30,1)
   assert.equal(truth(g),100);break
 }
 assert.equal(g.ending,end,JSON.stringify({end:g.ending,at:areaAt(p).name,log:g.log.slice(-2)}))
}
for(const seed of [162,21,402,199810]){
 for(let id=1;id<=12;id++)test('通常歩行で END '+id+'　シード '+seed,()=>play(seed,id))
 for(const difficulty of [0,2,3])test('真エンド　難易度 '+difficulty+'　シード '+seed,()=>play(seed,12,difficulty))
}
