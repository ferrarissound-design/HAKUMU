// npm-free, headless, deterministic. Sample a fixed horizon so survivor counts are comparable.
import {advance,create} from '../src/core/game.js'
import {factions} from '../src/npc/index.js'
import {writeFileSync} from 'node:fs'
const seeds=Number(process.argv[2]||100)
const days=8,series=Array(days).fill(0)
const causes={},formed={},wins={},rows=[],errors=[]
let lived=0,kill=0,social=0,fail=0,stall=0,events=0,depleted=0,exhaust=0,rumours=0
for(let seed=1;seed<=seeds;seed++){
 try{
  const g=create({seed,observer:true})
  const totals={},history=[]
  let previous
  for(let day=0;day<days;day++){
   for(let i=0;i<180;i++){
    advance(g,{},5)
    const last=g.log.lastIndexOf(previous)
    for(let j=last+1;j<g.log.length;j++){
     const kind=g.log[j].kind
     if(['death','combat','social','vote'].includes(kind))totals[kind]=(totals[kind]||0)+1
    }
    previous=g.log.at(-1)
   }
   const count=g.npcs.filter(n=>n.hp>0).length
   series[day]+=count;history.push(count)
  }
  for(const n of g.npcs){
   if(n.death)causes[n.death]=(causes[n.death]||0)+1
   if(n.death?.includes('怪物'))kill++
   lived+=((n.deathTime||g.time)-840)/1440
  }
  const {stats:s}=g
  if(s.depleted){exhaust++;depleted+=(s.depleted-840)/1440}
  social+=s.social;fail+=s.fail;stall+=s.stuck;rumours+=s.rumours
  const incidents=Object.values(totals).reduce((a,b)=>a+b,0)
  events+=incidents
  const at=g.history.findLast(s=>s.time<=840+6*1440)
  const counts=at.counts.slice(1),max=Math.max(...counts)
  const first=counts.indexOf(max)
  const win=max>0&&counts.lastIndexOf(max)===first?factions[first+1]:'同数・不在'
  wins[win]=(wins[win]||0)+1
  for(const [i,f] of factions.entries())if(i&&g.history.some(h=>h.counts[i]>1))formed[f]=(formed[f]||0)+1
  rows.push('| '+[seed,history.join(' → '),s.depleted?((s.depleted-840)/1440).toFixed(2):'なし',win,incidents,s.social,s.rumours,s.fail,s.stuck].join(' | ')+' |')
 }catch(e){errors.push([seed,e.message]);console.error(seed,e)}
}
const count=rows.length
const mean=x=>(x/count).toFixed(2)
const report=`# 白霧　無介入の生存試験

NORMAL、観察モード、シード 1〜${seeds}。各回はゲーム内 ${days} 日、5 実秒相当（8 分）刻みで進めた。描画や操作のない粗い時間刻みのため、実時間での同じシードと完全には一致しない。通常プレイのストーリーイベント・戦闘は含まず、怪物の襲撃は遠隔時の判定を使う。生存人数は外出中も含む。勝者は 6 日経過直前の最後の集計で単独最多の派閥（無所属を除く）。形成は一時でも集計時に 2 人以上所属した回を数えた。

- 正常終了 ${count}、例外 ${errors.length}
- 1人あたり生存日数（8日打ち切り） ${mean(lived/30)} 日
- 経過日ごとの平均生存人数 ${series.map(mean).join(' → ')}
- 死因合計 ${JSON.stringify(causes)}
- 怪物による死亡率 ${mean(kill/30*100)}%（開始時の全員を分母とする）
- 食料が 1 未満に達した回 ${exhaust}、平均 ${exhaust?(depleted/exhaust).toFixed(2):'—'} 日
- 形成回数 / ${count} 回　${JSON.stringify(formed)}
- 勝利回数 / ${count} 回　${JSON.stringify(wins)}
- 事件記録（死亡・戦闘・社会・採決の各ログ行）平均 ${mean(events)} 件
- 対人事件（口論・隠匿・救助・派閥交渉）平均 ${mean(social)} 件、情報伝達 平均 ${mean(rumours)} 件
- 経路探索失敗 合計 ${fail} 件、移動停止・タイムアウトからの再計画 合計 ${stall} 件

|シード|生存人数|食料枯渇日|勝者|事件|対人|伝聞|経路失敗|停止|
|---:|---|---:|---|---:|---:|---:|---:|---:|
${rows.join('\n')}
`
console.log(report.slice(0,report.indexOf('|シード')))
if(errors.length)process.exitCode=1
else if(seeds>=100)writeFileSync(new URL('../docs/simulation.md',import.meta.url),report)
