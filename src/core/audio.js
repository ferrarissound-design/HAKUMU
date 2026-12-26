// Local synthesis. Only non-musical ambience, transients and creature voices.
let ac,master,fx,environment,buffer,wind,hum,rain,fan,motor,nextBeat=0,nextCreak=0
function gain(to,amount=0){
 const n=ac.createGain();n.gain.value=amount;n.connect(to);return n
}
function source(to,hz,type,loop=false){
 if(type==='noise'){
  const node=ac.createBufferSource(),f=ac.createBiquadFilter()
  f.type='bandpass';f.frequency.value=hz
  node.buffer=buffer;node.loop=loop;node.connect(f);f.connect(to);return node
 }
 const node=ac.createOscillator()
 node.type=type;node.frequency.value=hz;node.connect(to);return node
}
function ambient(hz,type){
 const bus=gain(environment)
 source(bus,hz,type,true).start()
 return bus.gain
}
export function unlock(){
 if(!ac){
  const Context=window.AudioContext||window.webkitAudioContext
  if(!Context)return
  ac=new Context()
  master=gain(ac.destination);fx=gain(master);environment=gain(master)
  buffer=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate)
  const data=buffer.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  wind=ambient(320,'noise');rain=ambient(3100,'noise');hum=ambient(99,'sine')
  fan=ambient(470,'noise');motor=ambient(47,'triangle')
 }
 if(ac.state==='suspended')ac.resume().catch(()=>{})
}
export function silence(){ac?.suspend().catch(()=>{})}
function note(hz,duration,vol,type,pan,end=hz,delay=0){
 const start=ac.currentTime+delay,amp=gain(fx)
 if(ac.createStereoPanner){
  const p=ac.createStereoPanner();p.pan.value=pan;amp.disconnect();amp.connect(p);p.connect(fx)
 }
 const o=source(amp,hz,type)
 amp.gain.setValueAtTime(0,start);amp.gain.linearRampToValueAtTime(vol,start+.009)
 amp.gain.exponentialRampToValueAtTime(.0001,start+duration)
 if(o.frequency)o.frequency.exponentialRampToValueAtTime(end,start+duration)
 o.start(start);o.stop(start+duration)
}
const sounds={
 wood:[110,.26,.17,'triangle',57],shelf:[260,.95,.48,'noise'],cursor:[430,.08,.12,'triangle',306],item:[850,.24,.18,'sine',1260],hit:[152,.43,.6,'triangle',31],
 walk:[196,.13,.4,'noise'],run:[140,.21,.66,'noise'],gravel:[720,.17,.24,'noise'],radio:[2340,1.8,.27,'noise'],
 glass:[6300,.85,.36,'noise'],swing:[980,.21,.42,'noise'],door:[145,.45,.2,'sawtooth',54],
 thunder:[99,2.8,1.1,'noise'],knock:[121,.38,.16,'sine',49],heart:[66,.33,.28,'sine',33]
}
export function play(name,pan=0,level=1){
 if(!ac)return
 if(name.startsWith('beast')){
  const i=+name.slice(-1),hz=[52,1440,359,760,83,549,36,27][i]
  note(hz,1.2,.1*level,'sawtooth',pan,hz*(i%2?.43:2))
  note(hz*1.5,1.6,.36*level,'noise',pan);return
 }
 const [hz,d,v,type,end]=sounds[name]||sounds.knock
 note(hz,d,v*level,type,pan,end)
 if(['hit','run','walk','door'].includes(name))note(640,.19,.17*level,'noise',pan)
 if(name==='shelf')for(let j=1;j<5;j++)note(590*j,.29,.21*level,'noise',pan,80,j*.11)
 if(name==='run')note(7700,.19,.065*level,'noise',pan,240,.02)
 if(name==='glass'||name==='thunder')note(80,1.8,.25*level,'triangle',pan,24)
 if(name==='heart'||name==='knock')note(hz,.25,.15*level,'sine',pan,41,.19)
}
export function mix(g,s,area){
 if(!ac||ac.state!=='running')return
 const t=ac.currentTime,inside=g&&!area.outdoor,quiet=Math.sin(t*.12)<-.94
 for(const [param,v] of [[master.gain,s.master],[environment.gain,s.ambient],[fx.gain,s.fx],
 [wind,quiet?0:inside?.05:g?.weather===4?.45:.23+.09*Math.sin(t)],
 [rain,g?[2,3].includes(g.weather)?(inside?.05:.22):0:.067],
 [fan,inside&&!quiet&&g.base.power&&[11,13,14,17,22,30].includes(area.id)?.095+.036*Math.sin(t*4):0],
 [motor,g&&g.base.fuel&&g.base.facilities.発電機&&!quiet?(area.id===17?.13:area.zone===1?.032:0):0],
 [hum,inside&&g.base.power>0?.013+.008*Math.cos(t*area.id):0]])param.setTargetAtTime(v,t,.12)
 if(!g)return
 const p=g.p
 for(const a of g.sounds.splice(0))if(p.zone===a.zone)play(a.name,Math.max(-1,Math.min(1,(a.x-p.x)/200)),1/(1+Math.hypot(a.y-p.y,a.x-p.x)/120))
 if(p.mind<46&&t>nextBeat&&s.horror){play('heart',0,s.horror);nextBeat=t+.51+p.mind*.013}
 if(t>nextCreak&&g.started){
  nextCreak=t+10+Math.random()*24
  play(p.mind<32&&s.horror?'walk':inside?'knock':'beast7',Math.sin(t),.5)
 }
}
