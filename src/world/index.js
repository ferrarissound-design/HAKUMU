// Coordinates are in pixels and always refer to the actor's feet.
const names='市街 正面入口 レジ サービスカウンター 工具売り場 木材売り場 園芸コーナー ペットコーナー 食品売り場 日用品売り場 資材倉庫 従業員休憩室 事務所 監視カメラ室 トイレ 搬入口 屋上 地下設備室 駐車場 コンビニ 住宅街 ガソリンスタンド 診療所 小学校 交番 商店街 河川敷 主人公の自宅 山間部 旧観測施設 地下研究区画'.split(' ')
const store=[15,10,11,12,13,5,4,9,8,14,6,7,2,1,3]
export const areas=names.map((name,id)=>{
  const i=store.indexOf(id)
  return {name,id,zone:i<0?id:1,x:i<0?0:i%5*352,y:i<0?0:Math.floor(i/5)*240,
    w:i<0?576:352,h:i<0?352:240,outdoor:[16,18,20,21,25,26,28,29].includes(id),
    danger:id<=15?0:id<=19?1: id<=24?2:id<=27?3:id===30?5:4}
})
export const areaAt=({x,y,zone})=>areas[zone===1?store[Math.floor(x/352)+5*Math.floor(y/240)]||1:zone]
export const spawn=id=>{
  const {zone,x,y,w,h}=areas[id]
  return {zone,x:x+w/2,y:y+h/2}
}
export const cameraAt=({x,y,zone})=>({zone,
  x:Math.round(Math.min(zone===1?1520:336,Math.max(240,x))),
  y:Math.round(Math.min(zone===1?585:217,Math.max(135,y)))})
export const exits=[],spots=[],props=[]
function door(id,to,dir,d=0){
  const {zone,x,y,w,h}=areas[id]
  exits.push({zone,to,dir,x:x+(dir==='W'?32:dir==='E'?w-32:w/2)+(dir==='N'||dir==='S'?d:0),
    y:y+(dir==='N'?32:dir==='S'?h-32:h/2)+(dir==='W'||dir==='E'?d:0)})
}
for(const [a,b,dir,back,off=0,other=0] of [
  [1,18,'S','N'],[15,18,'W','N',0,-112],[15,16,'N','S'],[12,16,'N','S',0,112],
  [10,17,'N','N'],[15,17,'N','N',104,-112],
  ...[[19,18],[18,21],[22,20],[20,24],[23,25],[25,26],[28,29]].map(([a,b])=>[a,b,'E','W']),
  ...[[19,22],[18,20],[21,24],[22,23],[20,25],[24,26],[23,27],[25,28],[26,29],[29,30]].map(([a,b])=>[a,b,'S','N'])
]){ door(a,b,dir,off); door(b,a,back,other) }

const grid=new Map()
for(const zone of [1,...areas.slice(16).map(a=>a.zone)]){
  const w=zone===1?110:36,h=zone===1?45:22
  grid.set(zone,{w,h,blocked:new Uint8Array(w*h)})
}
function prop(zone,x,y,w,h,type,solid=1){
  if(type)props.push({zone,x,y,w,h,type})
  const {w:p,blocked}=grid.get(zone)
  for(let j=y/16;j<(y+h)/16;j++)
    for(let i=x/16;i<(x+w)/16;i++) blocked[j*p+i]=solid
}
for(const [zone,{w,h}] of grid){
  for(const rect of [[0,0,w,1],[0,h-1,w,1],[0,0,1,h],[w-1,0,1,h]])
    prop(zone,...rect.map(n=>n*16),null,2)
}
// Stockrooms and staff areas have two open passageways per internal wall.
for(const x of [352,704,1056,1408]){
  for(const y of [16,160]) prop(1,x,y,16,80,'divider',2)
}
for(const x of [0,352,704,1056,1408]){
  prop(1,x,240,128,16,'partition',2)
  prop(1,x+224,240,128,16,'partition',2)
}
for(const y of [256,400]) prop(1,1408,y,16,80,'divider',2)
prop(1,1408,480,128,16,'partition',2)
prop(1,1632,480,128,16,'partition',2)
const shelves=[
 '',
 '案内板 買い物かご 台車 特売品 notice carts carts sale',
 'レシート レジ 精算台 袋詰台 till till till till',
 '忘れ物台帳 放送卓 返却品 宅配便 desk radio till crate',
 '工具目録 試し打ち台 金物棚 電動工具棚 tools lumber tools tools',
 '寸法表 作業台 木材の束 端材入れ lumber tools lumber crate',
 '栽培日誌 肥料台 車輪付き鉢 苗床 plant crate plant plant',
 '飼育記録 鳥かご 水槽 飼料棚 aquarium cage aquarium sale',
 '仕入伝票 試食台 缶詰棚 飲料ケース sale till sale fridge',
 '商品広告 陳列台 衣料品棚 防災用品棚 fridge sale sale tools',
 '納品書 木箱 大型ラック 資材パレット crate crate lumber crate',
 '回覧板 食卓 ロッカー 長椅子 notice desk fridge bed',
 '書庫 事務机 金庫 応接机 fridge desk crate desk',
 '録画記録 監視卓 録画機 無線棚 radio screen radio screen',
 '点検表 洗面台 掃除用具入れ 個室 notice basin fridge stall',
 '配車表 フォークリフト 積み荷 梱包材 crate car crate lumber',
 '安全標識 受信機 貯水槽 空調機 notice radio tank pump',
 '警告板 分電盤 工具箱 非常電源 notice pump tools pump',
 '駐車案内 車列 軽トラック 沈んだ車 notice car truck car',
 '地方紙 レジ 弁当棚 冷蔵庫 sale till sale fridge',
 '町内掲示板 玄関ポスト 乗用車 倒れた柵 notice house car lumber',
 '料金表 給油機 燃料タンク 洗車場 notice pump tank truck',
 '診察券箱 診察台 薬品棚 病床 desk bed fridge bed',
 '連絡帳 体育館扉 用具室 長机 desk gate crate desk',
 '巡回報告 無線機 備品棚 仮眠室 desk radio tools bed',
 '駅前地図 駄菓子屋 花屋 店先の荷物 notice house plant crate',
 '水位票 作業船 釣具箱 流木 notice boat crate lumber',
 '連絡メモ 柱時計 食器棚 ベッド desk clock fridge bed',
 '入山届 通気弁 倒木 石碑 notice pump tree stone',
 '銘板 集音機 野営跡 格納庫 notice radio crate gate',
 '培養記録 主ポンプ 保存槽 制御盤 screen pump tank screen'
]
const annex={
  16:[[80,160,128,'fence'],[368,160,128,'fence']],
  17:[[192,160,80,'pipe'],[304,160,80,'pipe']],
  18:[[48,112,16,'lamp'],[528,192,16,'lamp']],
  19:[[176,160,80,'sale'],[320,160,96,'fridge']],
  20:[[64,128,176,'fence'],[336,128,176,'fence'],[240,128,16,'lamp']],
  21:[[208,192,16,'lamp'],[368,192,16,'lamp']],
  22:[[112,160,96,'bed'],[352,160,96,'bed']],
  23:[[80,160,64,'desk'],[176,160,64,'desk'],[336,160,64,'desk'],[432,160,64,'desk']],
  24:[[336,160,112,'partition']],
  25:[[224,128,16,'lamp'],[448,208,16,'lamp']],
  26:[[96,144,144,'fence'],[336,144,144,'fence']],
  27:[[32,160,160,'partition'],[384,160,160,'partition']],
  28:[[160,144,48,'tree'],[368,160,48,'tree'],[224,208,32,'tree']],
  29:[[64,144,176,'fence'],[336,144,176,'fence'],[320,144,16,'lamp']],
  30:[[96,160,160,'pipe'],[320,160,160,'pipe']]
}
for(const a of areas.slice(1)){
  const {id,x,y,zone,w,h}=a, large=zone!==1, words=shelves[id].split(' ')
  for(let i=0;i<4;i++){
    const type=words[4+i]
    const wide=large?(id+i)%2?128:112:((i+id)%3?96:80)
    const tall=large?48:32
    const dx=large&&[21,22,24,29].includes(id)?(i%2?-32:32):0
    const left=x+(i%2?w-(large?80:48)-wide:large?80:48)+dx
    const dy=large?[-16,0,0,16][(id*7+i)%4]:0
    const top=y+(i<2?(large?64:48)+dy:h-(large?112:80)-Math.min(16,dy))
    const cover=['house','gate','tree','stall','fridge','tank','stone'].includes(type)
    prop(zone,left,top,wide,tall,type,cover?2:1)
    spots.push({id:id*4+i,area:id,zone,name:words[i],x:left+wide/2,y:top+tall+8})
  }
  if(large){
    // Distinct landmarks flank the central crossing. Keep a 32 px rescue lane.
    for(const [u,v,width,type] of annex[id]||[]) prop(zone,u,v,width,16,type,2)
    const edge=a.outdoor?([20,25,28,29,26].includes(id)?'tree':'plant'):'crate'
    for(const col of [16,w-64]){
      for(const row of [32,h-64]) prop(zone,x+col,y+row,48,32,edge,2)
      if(id%2)prop(zone,x+col,y+(col===16?80:h-112),48,32,edge,2)
    }
  }
}
export function canMove({zone},x,y){
  const {w,h,blocked}=grid.get(zone)
  if(!(x>=20&&y>=20&&x<w*16-20&&y<h*16-20))return false
  const l=(x-4)>>4,r=(x+4)>>4,u=((y-4)>>4)*w,b=((y+4)>>4)*w
  return !(blocked[u+l]||blocked[u+r]||blocked[b+l]||blocked[b+r])
}
export function move(a,dx,dy) {
  const n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/6)
  let moved=false
  for(let i=0;i<n;i++){
    if(dx&&canMove(a,a.x+dx/n,a.y)){a.x+=dx/n; moved=true}
    if(dy&&canMove(a,a.x,a.y+dy/n)){a.y+=dy/n; moved=true}
  }
  return moved
}
export function visible(a,b) {
  if(a.zone!==b.zone)return false
  const {w,blocked}=grid.get(a.zone),dx=b.x-a.x,dy=b.y-a.y
  const steps=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/5)
  for(let i=1;i<steps;i++){
    const x=(a.x+dx*i/steps)>>4,y=(a.y+dy*i/steps)>>4
    if(blocked[y*w+x]>1)return false
  }
  return true
}

// Four-connected A* on tile centres. Cache only complete routes on the static grid.
const routes=new Map()
export function path(a,b) {
  if(a.zone!==b.zone||!canMove(a,a.x,a.y)||!canMove(b,b.x,b.y))return []
  const {w,blocked}=grid.get(a.zone)
  const start=(a.x>>4)+(a.y>>4)*w,end=(b.x>>4)+(b.y>>4)*w
  if(start===end)return a.x===b.x&&a.y===b.y?[]:[{x:b.x,y:b.y}]
  const key=a.zone*30000000+start*5000+end
  let route=routes.get(key)
  if(!route){
    const open=[start],cost=new Uint16Array(blocked.length),prev=new Uint16Array(blocked.length),f=new Uint16Array(blocked.length)
    const offsets=[-1,1,-w,w]
    cost[start]=1
    while(open.length){
      let best=open.length-1
      for(let j=best-1;j>=0;j--) if(f[open[j]]<f[open[best]])best=j
      const cur=open[best]
      open[best]=open[open.length-1];open.pop()
      if(cur===end){
        route=[]
        for(let i=cur;i!==start;i=prev[i])route.push({x:(i%w)*16+8,y:Math.floor(i/w)*16+8})
        route.reverse()
        if(routes.size>=1024)routes.clear()
        routes.set(key,route)
        break
      }
      for(const offset of offsets){
        const next=cur+offset
        if(blocked[next]||cost[next]&&cost[next]<=cost[cur]+1)continue
        if(!cost[next])open.push(next)
        prev[next]=cur;cost[next]=cost[cur]+1
        f[next]=cost[next]+Math.abs(next%w-end%w)+Math.abs(Math.floor(next/w)-Math.floor(end/w))
      }
    }
  }
  if(!route)return []
  const out=route.map(v=>({...v}))
  // Align the first turn for actors standing away from the centre line.
  if((Math.abs(a.x-(a.x>>4)*16-8)>4||Math.abs(a.y-(a.y>>4)*16-8)>4))
    out.unshift({x:(a.x>>4)*16+8,y:(a.y>>4)*16+8})
  if(out.at(-1).x!==b.x||out.at(-1).y!==b.y)out.push({x:b.x,y:b.y})
  return out
}

// Maintenance ducts laid under the old workings. The clue on either side
// identifies the shared marker. Never add these to the ordinary migration graph.
const passages=[]
for(const [a,b,name] of [
  [[1,328,88],[12,184,184],'店長通路'],
  [[2,184,56],[13,168,200],'警備梯子'],
  [[3,168,184],[10,184,184],'旧搬送路'],
  [[4,168,200],[17,296,264],'配電溝'],
  [[5,184,72],[8,184,184],'荷捌き道'],
  [[6,184,184],[16,280,72],'点検梯子'],
  [[7,168,56],[14,184,72],'給水管廊'],
  [[9,168,184],[15,184,184],'旧連絡路'],
  [[11,184,72],[22,40,216],'救護坑道'],
  [[18,216,264],[24,536,200],'横断地下道'],
  [[19,296,72],[23,40,200],'通学路跡'],
  [[20,520,88],[27,296,264],'裏道'],
  [[21,536,184],[26,520,216],'排水渠'],
  [[25,360,264],[29,520,200],'旧軌道'],
  [[28,280,264],[30,296,280],'通気坑']
]){
  for(const [[area,x,y],[to]] of [[a,b],[b,a]]){
    const room=areas[area]
    passages.push({area,to,name,zone:room.zone,x:x+room.x,y:y+room.y,dir:'S',secret:true})
  }
}
export const grates=passages
export function shortcuts(g){
  return g.started?passages.filter(e=>g.docs.includes(e.area)||g.docs.includes(e.to)):[]
}
