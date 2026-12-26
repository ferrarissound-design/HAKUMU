export function rand(g){
 let x=g.rng|0
 x^=x<<13; x^=x>>>17; x^=x<<5
 g.rng=x>>>0
 return g.rng/4294967296
}
export const pick=(g,a)=>a[Math.floor(rand(g)*a.length)]
export const clamp=(v,min=0,max=100)=>Math.max(min,Math.min(max,v))
export const dist=(a,b)=>a.zone!==b.zone?Infinity:Math.hypot(a.x-b.x,a.y-b.y)
export function log(g,text,kind='info'){
 g.log.push({time:g.time,text,kind})
 if(g.log.length>240)g.log.shift()
}
export function sound(g,name,source=g.p){
 if(!g.sounds)return
 if(g.sounds.length<12)g.sounds.push({name,zone:source.zone,x:source.x,y:source.y})
}
export const clock=time=>[Math.floor(time/60)%24,Math.floor(time)%60].map(v=>String(v).padStart(2,'0')).join(':')
export const day=time=>Math.floor(time/1440)+1
export const weather=['薄霧','濃霧','雨','豪雨','強風','異常霧']
export const difficulty=['STORY','NORMAL','HARD','NIGHTMARE']
