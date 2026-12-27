import { areas } from '../world/index.js'
import { clamp, dist, log } from '../core/util.js'
import { alive, bond, remember } from '../npc/social.js'
import { items, take } from './items.js'

// Order matches cast.id. Sources are fixed, even when the item draw changes.
// [assignment, document, optional shortcut, reward, resolution]
export const errands=[
 ['店内の映像と名簿を突き合わせたい。',13,null,'監視所','この影だけ、点呼のたびに遅れる。数に入れなくてよかった。'],
 ['入荷の控えを探しています。',10,null,'食料倉庫','空箱まで在庫に数えていた。帳面を直そう。'],
 ['返品に貼る荷札が足りないんです。',3,'tape','作業台','台帳に全部書きました。次からは間違えません。'],
 ['トイレの方で誰かが泣いてる。見てきてくれませんか。',14,null,'非常灯','あの子の字だったんだ。明かりをつけておきます。'],
 ['迷子札の裏に、親御さんの連絡先を書きたいの。',9,'rag','士気','これで、はぐれても行き先が分かるね。'],
 ['搬入口から抜ける道、確かめてきてくれ。',15,null,'避難経路','なるほど、裏の通気路なら見張りが利く。'],
 ['峠の分かれ道に、帰りの印が欲しい。',28,'flare','避難経路','次は俺がしんがりだ。一人も置いてこない。'],
 ['脈の記録をつけるの。手本になる物を探して。',22,'watch','医務室','一分間の長さを覚えた？　次はあなたが教える番よ。'],
 ['七人の病歴を照会したい。交番に名前が残っているかね。',24,null,'医務室','やっぱり、あの日診た顔だ。今度こそ本当のことを書こう。'],
 ['古い木の痩せ具合を確かめたいんだ。',5,'timber','バリケード','こいつならまだ持つ。割れ目を外して使おう。'],
 ['分電盤の注意書き、控えてきて。',17,'fuse','発電機','電気が止まっても逆流は止まらないのね。回路を分けるわ。'],
 ['給油所の連中が通った道を知りたい。',21,'fuel','燃料','給油車の予備がある。少し分けてもらえたよ。'],
 ['潮位の変動と雨量を重ねてみましょう。',26,null,'観察力','雨が止んだ後に水位が上がる。地下水脈があるはずです。'],
 ['旧字名が載った写真を見つけてほしいの。',25,null,'観察力','父が指差していた場所が、今の集音機です。'],
 ['あの訂正記事の初出を確かめたい。',19,null,'交渉力','日付が同じ。誰も戻らないうちに、訓練と決めていた。'],
 ['貸し借りの控えが欲しい。',2,'memo','食料','この分は私が持とう。皆に一食ずつ回してくれ。'],
 ['写真館のネガに俺の履歴書用の顔、残ってないかな。',25,'film','士気','ひどい顔だなあ。今の方がまだ笑える。'],
 ['工具売り場の音、素振りの音と同じか調べてよ。',4,null,'安全度','同じ間は空けない。向こうが真似しにくいように。'],
 ['人形劇の題材を探してるの。子供の書いたもの、ない？',1,'rag','精神力','時計と親子の話にするね。最後はみんなで鳴らすの。'],
 ['学校にぼくの名前も書いてあるのかな。',23,null,'士気','ぼく、ここにいるよって書いておいてね。'],
 ['子供が転びそうな場所、車のそばにありませんか。',18,'rope','安全度','靴ひもを結んで、近寄らない約束をしました。'],
 ['坑道を描くにゃ、地上の目印が要る。',29,'map','避難経路','地図があべこべじゃ。山側が空気の出口だ。'],
 ['住宅街の新しい番地を調べておくれ。',20,null,'交渉力','ああ、角から三軒目だ。これで届けられる。'],
 ['鳥の水皿に使える、汚れていない水が欲しい。',7,'water','清潔度','水面を揺らすと寄ってくるんです。まだ怖がってる。'],
 ['市が言ってた通行止めの場所を知りたい。',12,'map','避難経路','ここなら荷台が擦らない。抜け道にしよう。'],
 ['園芸に残った種を守りたいんだ。',6,'pouch','食料','芽が出るまで、家の倉にある芋を食おう。'],
 ['担架を出す時間を決めます。満潮を調べて。',11,null,'医務室','これなら川から離れて運べます。次こそ間に合う。'],
 ['高い所から、静かな空の様子を教えてください。',16,'balm','精神力','星が見えるのですね。私たちの声も、きっと届きます。'],
 ['最後に聞こえた兄の声。地下で何か残っていたら。',30,null,'観察力','……違う。兄は、もっとゆっくり話す。'],
 ['家に伝言を残す方法を確かめて。',27,'receiver','士気','今度は謝れました。向こうに届いたと思います。']
]
const stats={観察力:'observe',交渉力:'negotiate',精神力:'mind',士気:'morale',食料:'food',燃料:'fuel',安全度:'safety',清潔度:'clean'}
function goal(g,n){
 const [,area,item,reward]=errands[n.id]
 return areas[area].name+'の資料を見せる'+(item?'、または'+items[item].name+'を一つ渡す':'')+
   '　／　'+reward+'向上'+(g.docs.includes(area)||g.p.bag[item]?'　［報告可］':'')
}
export function request(g,n){
 if(n.quest==='done')return '解決済み　'+errands[n.id][4]
 if(n.quest==='refused')return 'この頼みは断った。'
 if(!g.started)return '今はそれぞれの用事があるようだ。'
 return errands[n.id][0]+'　'+goal(g,n)+(n.quest!=='active'&&n.trust<40?'　信頼40から引き受けられる。':'')
}
export function activeQuests(g){
 return g.npcs.filter(n=>n.quest==='active'&&n.hp>0).map(n=>n.name+'　'+(n.missing?'行方不明':goal(g,n)))
}
export function quest(g,n,i){
 if(!alive(n)||g.observer||!g.started||!['active',undefined].includes(n.quest))return request(g,n)
 const [title,area,item,reward,result]=errands[n.id]
 if(i===0&&n.quest!=='active'){
  if(n.trust<40)return request(g,n)
  n.quest='active'
  log(g,n.name+'からの頼みを引き受けた。'+title,'story')
  remember(g,n,g.p.name+'が約束してくれた。'+title,[-1,n.id],{希望:5},6)
  return 'お願いします。　'+goal(g,n)
 }
 const helped=i===0
 if(helped&&!g.docs.includes(area)&&!(item&&take(g,item)))return 'まだ手掛かりが足りない。'+goal(g,n)
 n.quest=helped?'done':'refused'
 n.trust=clamp(n.trust+(helped?16:-6))
 const note=n.name+'の頼みを'+(helped?'果たした。':'断った。')+title
 remember(g,n,note,[-1,n.id],helped?{感謝:30,希望:15,恐怖:-14}:{悲しみ:9,不信感:7},9)
 const peer=g.npcs[n.link]
 if(alive(peer)&&dist(n,peer)<=125){
  remember(g,peer,note,[-1,n.id],helped?{安心:9}:{緊張:5},7)
  bond(peer,n,{信頼:helped?7:1,好意:3})
  peer.trust=clamp(peer.trust+(helped?7:-3))
 }
 log(g,note,'story')
 if(!helped)return '……そうですか。自分でなんとかします。'
 n.personal=true
 g.p.trust=clamp(g.p.trust+3)
 const key=stats[reward]||reward
 const target=key in g.base.facilities?g.base.facilities:key in g.base?g.base:g.p
 const gain=target===g.base.facilities?1:target===g.base?(key==='food'?30:18):(key==='mind'?30:6)
 const limit=target===g.base.facilities?3:key==='food'?Infinity:100
 const before=target[key]
 target[key]=clamp(before+gain,0,limit)
 return result+'　［'+reward+(before===limit?' 上限':' ＋'+Math.round((target[key]-before)*10)/10)+'］'
}
