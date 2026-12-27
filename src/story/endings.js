import { evidence } from './archive.js'

export const truth=g=>Math.round(100*g.docs.filter(id=>evidence.includes(id)).length/evidence.length)
export const endings=[null,
 ['全員生還','列','最後の一人が舷側をまたぐ。店で覚えた名前を、今度は顔を見ながら呼んだ。三十一人。腕の中で眠る子供の寝息までが、はっきりと聞こえた。'],
 ['救助隊の到着','灯台','捜索灯が屋上の白線をなぞった。無線の声には、ひどい訛りがある。何度聞いても違う言い方で、もう大丈夫だと繰り返してくれる。'],
 ['選ばれた生存者','座席','定員を数えるのを、誰もが私に任せた。車が動き出してから、後ろの席でひとり、空いている膝の上に誰かを座らせるように腕を丸めた。'],
 ['孤独な帰還','街道','坂を下り切ると、何事もなかったように信号が変わった。赤、青、黄。一台きりの車が、何度も何度も交差点を回っている。'],
 ['家族との再会','家','四つ目の音を一緒に鳴らした。妻の爪の先の小さな傷、背の伸びた子供の袖。記憶にはまだないものばかりだ。皆で、朝を待った。'],
 ['崩壊した共同体','壁','一晩のうちに、棚と棚の間に国境ができた。朝にはもう、挨拶の言葉も通じない。建物を出たのは、霧が薄れたからではなかった。'],
 ['霧に沈む拠点','冠水','床の目地から白い泡が溢れ、やがて商品棚の値札を隠した。屋上へ続く階段で、閉店を告げる放送だけがいつまでも終わらない。'],
 ['残された者たち','対岸','舟底を擦る砂の音。対岸から振り返ると、避難の合図に決めた灯りが点いた。ひとつ、ふたつ。もう船を戻せる流れではなかった。'],
 ['地下に眠る真実','坑道','歯車が止まり、坑道を本物の海が満たしていく。濡れた手帳の最後に七つの名前を書いた。今度こそ、行方不明のままにはしない。'],
 ['新しい日常','庭','園芸売り場に作った畝から小さな芽が出た。鍋を見張る者、窓を拭く者。霧の濃い日は、誰かが代わりに早起きする。レシートの裏に、春の予定を書いた。'],
 ['観測者','波形','受話器を置いても右耳の奥で波が砕けている。七人の声を分けて聴けるようになった頃、八つ目の線が紙の上を走った。私の声だ。'],
 ['白霧の向こう側','夜明け','点呼を切る。山から海へ、三十年分の声が一度だけ街を通った。誰も返事をしなかった。朝、子供たちが浜で拾った小さな貝を耳に当てると、ただ風が吹いていた。']
].map(row=>row&&({name:row[0],scene:row[1],text:row[2]}))

export function tally(g){
 const alive=g.npcs.filter(n=>n.hp>0&&!n.missing)
 const friends=alive.filter(n=>n.trust>=60||n.personal).length
 const group=Object.values(g.factions||{}).find(f=>f.leader===-1&&f.count)
 const trust=g.p.trust+friends*2+(group?5:0)-g.abandoned*3
 const open=g.base.facilities.避難経路
 const seats=4+open*3+(g.flags.convoy?7:0)+(g.flags.fuelReady?4:0)
 const ready=g.flags.vent&&g.flags.silent&&g.flags.family&&g.visited.length>=18&&
   truth(g)>=83&&trust>=50&&g.rescued>0&&g.base.safety>=30&&alive.length>=16
 return {alive:alive.length,friends,trust,seats,ready}
}

export function checkEnding(g,route){
 const {alive,trust,seats,ready}=tally(g)
 const {morale,safety}=g.base
 if(route==='pump')return ready?12:truth(g)>=50&&g.flags.vent?9:11
 if(route==='home'&&g.flags.family)return 5
 if(route==='stay'||route==='fail')return safety<20?7:morale<25||trust<30||alive<8?6:10
 if(route==='rescue'){
  if(g.flags.family&&alive===30&&g.abandoned===0&&trust>=55&&safety>=55)return 1
  return safety<20?7:morale<20?6:2
 }
 if(!alive||(!g.flags.family&&!g.npcs.some(n=>n.hp>0&&n.party)&&!g.flags.convoy))return 4
 return route==='car'&&seats<alive?3:8
}
