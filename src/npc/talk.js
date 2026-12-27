import {clamp,pick,log} from '../core/util.js'
import {add,take,items} from '../story/items.js'
import {affect,alive,remember} from './social.js'
import {voices,concerns} from './voices.js'
export const commands=['話しかける','状況を聞く','噂を聞く','励ます','説得する','謝罪する','質問する','物資を渡す','助けを求める','同行を依頼する','仕事を頼む','疑いを追及する','秘密を共有する','取引する']
function context(g,n){
 const e=n.feel
 const options=[n.line,n.bio+'。',voices[n.id][+g.started]]
 if(!g.started)options.push(n.hobby+'に使う物を見てたところ。')
 else {
  if(e.恐怖>35)options.push(n.fear+'のことが頭から離れない…。')
  if(e.疲労>55)options.push('まぶたが落ちそう。少しだけ寝かせて。')
  if(e.怒り>40)options.push('今は、近寄らない方がいい。')
  if(g.time%1440<330)options.push('夜が長い。時計の針、動いてる？')
  if(g.base.water<22)options.push('水が足りない。今は一滴でも大事に。')
  if(g.base.food<22)options.push('配るものがなければ、みんな疑心暗鬼になる。')
  if(n.faction!=='無所属')options.push(n.faction+'の考え、どう思う？')
  if(n.trust>58)options.push('ここだけの話、'+n.secret+'。',voices[n.id][2])
  if(n.hp<72)options.push('傷口が熱い。薬、余ってないかな。')
  if(g.p.trust<30)options.push('みんなが見てるよ。言葉には気を付けて。')
  const recent=n.memory.at(-1)
  if(recent)options.push('忘れられないことがある。'+recent.text+'。')
  if(!n.personal)options.push(n.aim+'。')
 }
 return options
}
export function talk(g,n,command,arg){
 if(!alive(n))return '返事がない。'
 n.met=true
 const e=n.feel,p=g.p,t=n.traits
 const influence=g.npcs.some(other=>other.party&&['説得','交渉'].includes(other.skill))?8:0
 const willing=influence+n.trust+p.negotiate*.35+p.trust*.12-e.恐怖*.32-e.不信感*.25>=40+g.difficulty*3
 const change=(delta,text,effect={},imp=4)=>{
  n.trust=clamp(n.trust+delta)
  remember(g,n,text,[-1,n.id],effect,imp)
 }
 const available=!(n.cool[command]>g.time)
 function reply(){
  switch(command){
   case commands[0]:return pick(g,context(g,n).filter(s=>s!==n.said))
   case commands[1]:{
    if(!g.started)return voices[n.id][0]+'　'+n.bio+'。'
    const leads=[n.line,voices[n.id][1]]
    if(n.trust>=55)leads.push(voices[n.id][2])
    const lines=leads.flatMap(a=>concerns(g,n).map(b=>a+'　'+b))
    return pick(g,lines.filter(s=>s!==n.said))
   }
   case commands[2]:{
    const m=n.memory.findLast(m=>m.via.length>1||m.type==='death'||m.type==='theft')
    if(!m)return '聞いた話はないよ。'+pick(g,context(g,n))
    return (m.via.length>1?g.npcs[m.via.at(-2)].name+'から聞いた。':'この目で見た。')+m.text+'。'+(m.confidence<55?'本当かどうかは分からない。':'')
   }
   case commands[3]:
    if(!available)return 'もう大丈夫。ほかの人にも声をかけて。'
    change(7,'励ましてくれた',{安心:18,恐怖:-22,悲しみ:-10,希望:9},3)
    p.negotiate=clamp(p.negotiate+.6)
    return t.勇気>65?'よし、今度はこっちが支える番だ。':'ありがとう。息が楽になった。'
   case commands[4]:
    if(!willing)return 'その話に乗るには、まだお互いを知らなすぎる。'
    if(g.meeting){n.convinced=true;return g.meeting.topic+'に一票、約束する。'}
    if(p.faction&&p.faction!=='無所属'){
     n.faction=p.faction;n.loyal=g.time+420;return n.faction+'に加わるよ。'
    }
    return '具体的な提案なら会議の前に聞くよ。'
   case commands[5]:
    if(available)change(3,'頭を下げてくれた',{怒り:-15,不信感:-8},2)
    return e.怒り>30?'もう少し時間がほしい。':'もういいよ。この話はおしまい。'
   case commands[6]:return pick(g,[n.bio+'。','家族？　'+n.family+'。',n.hobby+'が好き。得意なのは'+n.skill+'。',n.aim+'。'].filter(s=>s!==n.said))
   case commands[7]:{
    const item=items[arg]
    if(!item)return '何を渡すの？'
    if(item.food)n.hunger=clamp(n.hunger-item.food)
    if(item.water)n.thirst=clamp(n.thirst-item.water)
    if(item.hp)n.hp=clamp(n.hp+item.hp)
    change(14,item.name+'を分けてくれた',{感謝:22,希望:7},7)
    return item.name+'、ありがとう。この恩は忘れない。'
   }
   case commands[8]:
    if(!willing||!available||g.base.food<1)return '今は余裕がない。'
    if(p.hp<100)p.hp=clamp(p.hp+(n.skill==='治療'?40:15))
    else if(!add(g,'bread'))return '荷物を軽くして。'
    g.base.food--
    return 'これで少しはもつと思う。'
   case commands[9]:
    if(n.party){
     if(p.zone!==1)return '店に戻ってから別れよう。'
     n.party=false;n.order='ついてこい';n.next=g.time;n.stage='rest';n.path=[]
     return 'ここからは別行動だね。'
    }
    if(!g.started||g.laws[1])return '外には出られない。'
    if(!willing&&!g.laws[2])return '怖いんだ。まだ一緒には行けない。'
    if(g.npcs.filter(x=>x.party).length>=3)return 'これ以上は大所帯になる。'
    n.party=true;n.order='ついてこい';n.follow=0
    return n.skill+'なら任せて。ついていく。'
   case commands[10]:
    if(!arg||!willing||n.party)return '今は手が離せない。'
    n.request=arg;n.next=g.time;n.stage='rest';n.path=[];n.cool[arg]=0
    return arg+'だね。急いで向かうよ。'
   case commands[11]:
    if(n.cache){
     change(-3,'隠し持った食料を返した',{罪悪感:12},6)
     g.base.food+=n.cache;n.cache=0
     return '見てたのか。…隠していた分は返す。'
    }
    change(-8,'濡れ衣を着せられた',{怒り:20,不信感:20},7)
    return '証拠は？　勝手なことを言わないで。'
   case commands[12]:
    if(!willing)return 'この話は聞かなかったことにする。'
    if(available)change(5,'家族の話をしてくれた',{安心:8},5)
    return '誰にも言わないで。'+n.secret+'。'
   case commands[13]:{
    if(!available)return '品切れだよ。'
    const give=p.bag.tape?'tape':'water',get=give==='water'?'tape':'water'
    // After losing a companion, even adding the offered item back can exceed capacity.
    const trade={...g,p:{...p,bag:{...p.bag},dur:{...p.dur}}}
    if(!take(trade,give))return '布テープと天然水なら交換できる。'
    if(!add(trade,get))return '荷物に空きがないようだね。'
    p.bag=trade.p.bag
    n.cool[command]=g.time+120
    return items[give].name+'を受け取ったよ。はい、'+items[get].name+'。'
   }
   default:return n.line
  }
 }
 if(!n.said&&command===commands[0])n.said=voices[n.id][+g.started]
 else n.said=reply()
 if(available&&command!==commands[13])n.cool[command]=g.time+120
 return n.said
}
