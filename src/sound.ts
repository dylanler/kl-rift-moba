type Cue='move'|'gold'|'blink'|'down'|'win'|'level'|'recall'|'hit'|'bolt'|'cast'|'nova'|'beam'|'ult'|'menu'|'warning'|'ready'|'counter'|'rally'
type Track='score'|'intro'|'payoff'
export class Sound {
  muted=false
  private ctx?:AudioContext
  private main?:GainNode
  private effects?:GainNode
  private noise?:AudioBuffer
  private lastHit=0
  private nextThunder=18
  private paused=false
  private active=false
  private round=0
  private voiceVersion=0
  private rewarded=false
  private tracks=new Map<Track,Promise<AudioBuffer|null>>()
  private score?:AudioBufferSourceNode
  private scoreGain?:GainNode
  private voice?:AudioBufferSourceNode
  private speech=Promise.resolve()
  private effectsBus(){
    this.effects?.disconnect()
    this.effects=this.ctx!.createGain()
    this.effects.gain.value=.4
    this.effects.connect(this.main!)
  }
  private load(track:Track){
    const cached=this.tracks.get(track)
    if(cached)return cached
    // These files can arrive separately from the build. A missing track leaves the rain and SFX.
    const decoded=fetch('/'+track+'.mp3').then(async response=>{
      if(!response.ok)return null
      return this.ctx!.decodeAudioData(await response.arrayBuffer())
    }).catch(()=>null)
    this.tracks.set(track,decoded)
    return decoded
  }
  private source(buffer:AudioBuffer,volume:number,loop=false){
    const c=this.ctx!, source=c.createBufferSource(), gain=c.createGain()
    gain.gain.value=volume
    if(loop)this.scoreGain=gain
    source.buffer=buffer;source.loop=loop
    source.connect(gain).connect(this.main!)
    source.start()
    return source
  }
  private duck(speaking:boolean){
    if(!this.ctx)return
    const time=this.ctx.currentTime, fade=speaking?.035:.22
    this.scoreGain?.gain.setTargetAtTime(speaking?.12:.17,time,fade)
    this.effects?.gain.setTargetAtTime(speaking?.32:.4,time,fade)
  }
  private async playScore(){
    const round=this.round
    const buffer=await this.load('score')
    if(buffer&&round===this.round&&this.active&&!this.score)this.score=this.source(buffer,this.voice?.12:.17,true)
  }
  private say(track:'intro'|'payoff'){
    const version=this.voiceVersion
    const buffer=this.load(track)
    this.speech=this.speech.then(async()=>{
      const clip=await buffer
      if(!clip||version!==this.voiceVersion||this.muted||!this.active)return
      const source=this.voice=this.source(clip,.43)
      this.duck(true)
      await new Promise<void>(resolve=>{source.onended=()=>resolve()})
      if(this.voice===source){
        this.voice=undefined
        this.duck(false)
      }
    })
  }
  start(){
    if(this.active||!this.ctx)return
    this.active=true
    if(!this.muted){
      void this.playScore()
      this.say('intro')
    }
  }
  payoff(){
    if(!this.active||this.rewarded)return
    this.rewarded=true
    if(!this.muted)this.say('payoff')
  }
  private cancelVoice(){
    this.voiceVersion++
    this.voice?.stop()
    this.voice=undefined
    this.duck(false)
    this.speech=Promise.resolve()
  }
  finish(){
    this.active=false
    this.round++
    this.cancelVoice()
    this.score?.stop()
    this.score=undefined
    this.scoreGain=undefined
  }
  reset(){
    this.finish()
    this.rewarded=false
    if(this.ctx){
      this.effectsBus()
      this.nextThunder=this.ctx.currentTime+18
    }
  }
  unlock(){
    if(!window.AudioContext)return
    if(this.ctx){
      if(!this.paused&&this.ctx.state!=='running')void this.ctx.resume()
      return
    }
    const c=this.ctx=new AudioContext()
    this.main=c.createGain();this.main.connect(c.destination)
    this.effectsBus()
    this.pause(this.paused)
    const buffer=this.noise=c.createBuffer(1,c.sampleRate*3,c.sampleRate)
    const data=buffer.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    const rain=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain()
    rain.buffer=buffer;rain.loop=true
    filter.type='lowpass';filter.frequency.value=3100
    gain.gain.value=.031
    rain.connect(filter).connect(gain).connect(this.main)
    rain.start()
  }
  volume(){
    if(this.ctx&&this.main)this.main.gain.setTargetAtTime(this.muted||this.paused?0:1,this.ctx.currentTime,.015)
  }
  pause(flag:boolean){
    this.paused=flag
    this.volume()
    if(this.ctx){
      if(flag)void this.ctx.suspend()
      else void this.ctx.resume()
    }
  }
  toggle(){
    this.muted=!this.muted
    this.volume()
    if(this.muted)this.cancelVoice()
    else{
      if(this.active&&!this.score)void this.playScore()
      this.play('menu')
    }
  }
  private note(from:number,to:number,t:number,vol=.11,wave:OscillatorType='square',delay=0){
    const c=this.ctx!
    const start=c.currentTime+delay
    const o=c.createOscillator(),g=c.createGain()
    o.type=wave;o.frequency.setValueAtTime(from,start);o.frequency.exponentialRampToValueAtTime(to,start+t)
    g.gain.setValueAtTime(.0001,start);g.gain.linearRampToValueAtTime(vol,start+.009)
    g.gain.exponentialRampToValueAtTime(.0001,start+t)
    o.connect(g).connect(this.effects!);o.start(start);o.stop(start+t+.02)
  }
  private crunch(t:number,freq:number,v:number){
    const c=this.ctx!,now=c.currentTime
    const src=c.createBufferSource(),filter=c.createBiquadFilter(),env=c.createGain()
    src.buffer=this.noise!;filter.type='lowpass'
    filter.frequency.setValueAtTime(freq,now);filter.frequency.exponentialRampToValueAtTime(65,now+t)
    env.gain.setValueAtTime(v,now);env.gain.exponentialRampToValueAtTime(.001,now+t)
    src.connect(filter).connect(env).connect(this.effects!)
    src.start(now);src.stop(now+t)
  }
  weather(){
    if(!this.active||!this.ctx||this.muted||this.paused||this.ctx.currentTime<this.nextThunder)return
    this.nextThunder=this.ctx.currentTime+26
    this.crunch(2.9,380,.64)
    this.note(74,29,2.55,.21,'triangle')
  }
  play(cue:Cue){
    if(!this.ctx||this.muted||this.paused)return
    const tune=(notes:number[],speed=.1)=>notes.forEach((n,i)=>this.note(n,n*1.01,.36,.105,'square',i*speed))
    switch(cue){
      case 'warning':
        this.note(315,180,.32,.16,'triangle')
        this.note(630,360,.24,.055,'sawtooth')
        break
      case 'ready':
        this.note(1175,1175,.21,.13,'sine')
        this.note(1760,1760,.18,.07,'sine')
        break
      case 'rally':case 'counter': {
        // Open palm bass followed by a shorter rim slap.
        const counter=cue==='counter'
        this.crunch(.12,2800,.46)
        this.note(245,78,.25,.48,'sine')
        this.note(421,195,.16,.24,'triangle',.115)
        this.note(204,69,.36,.4,'sine',.235)
        if(counter){
          this.crunch(.42,6300,.34)
          this.note(660,1320,.23,.23,'triangle')
          this.note(1568,1568,.67,.14,'sine',.12)
        }
        break
      }
      case 'move':this.note(650,850,.09,.06);break
      case 'menu':tune([440,660],.05);break
      case 'gold':tune([987,1318],.07);break
      case 'level':tune([392,523,659,784]);break
      case 'down':tune([370,330,277,185,147],.16);break
      case 'win':tune([392,523,659,784,659,784,1047],.15);break
      case 'blink':this.note(200,2100,.24,.18,'triangle');this.crunch(.22,4500,.2);break
      case 'recall':tune([330,440,494,659,880,988],.27);break
      case 'hit':
        if(this.ctx.currentTime-this.lastHit<.065)return
        this.lastHit=this.ctx.currentTime
        this.note(170,55,.13,.15,'sawtooth');this.crunch(.14,3200,.34);break
      case 'bolt':this.note(580,192,.19,.075);break
      case 'cast':this.note(255,980,.51,.19,'triangle');this.crunch(.4,1200,.24);break
      case 'nova':this.crunch(.44,7200,.3);tune([392,587,784],.04);break
      case 'beam':this.note(1320,88,.44,.19,'sawtooth');this.crunch(.48,5500,.36);break
      case 'ult':this.crunch(1.8,5400,.52);this.note(240,36,1.4,.21,'sawtooth')
        this.note(86,33,1.7,.33,'triangle');break
    }
  }
}
