type Cue='move'|'gold'|'blink'|'down'|'win'|'level'|'recall'|'hit'|'bolt'|'cast'|'nova'|'beam'|'ult'|'menu'
export class Sound {
  muted=false
  private ctx?:AudioContext
  private main?:GainNode
  private noise?:AudioBuffer
  private lastHit=0
  private nextThunder=18
  private paused=false
  unlock(){
    if(!window.AudioContext)return
    if(this.ctx){
      if(this.ctx.state==='suspended')void this.ctx.resume()
      return
    }
    const c=this.ctx=new AudioContext()
    this.main=c.createGain();this.main.connect(c.destination)
    this.volume()
    const buffer=this.noise=c.createBuffer(1,c.sampleRate*3,c.sampleRate)
    const data=buffer.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    const rain=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain()
    rain.buffer=buffer;rain.loop=true
    filter.type='lowpass';filter.frequency.value=3100
    gain.gain.value=.078
    rain.connect(filter).connect(gain).connect(this.main)
    rain.start()
  }
  volume(){
    if(this.ctx&&this.main)this.main.gain.setTargetAtTime(this.muted?0:this.paused?.08:.4,this.ctx.currentTime,.03)
  }
  pause(flag:boolean){this.paused=flag;this.volume()}
  toggle(){this.muted=!this.muted;this.volume();if(this.muted)window.speechSynthesis?.cancel();else this.play('menu')}
  private note(from:number,to:number,t:number,vol=.11,wave:OscillatorType='square',delay=0){
    const c=this.ctx!
    const start=c.currentTime+delay
    const o=c.createOscillator(),g=c.createGain()
    o.type=wave;o.frequency.setValueAtTime(from,start);o.frequency.exponentialRampToValueAtTime(to,start+t)
    g.gain.setValueAtTime(.0001,start);g.gain.linearRampToValueAtTime(vol,start+.009)
    g.gain.exponentialRampToValueAtTime(.0001,start+t)
    o.connect(g).connect(this.main!);o.start(start);o.stop(start+t+.02)
  }
  private crunch(t:number,freq:number,v:number){
    const c=this.ctx!,now=c.currentTime
    const src=c.createBufferSource(),filter=c.createBiquadFilter(),env=c.createGain()
    src.buffer=this.noise!;filter.type='lowpass'
    filter.frequency.setValueAtTime(freq,now);filter.frequency.exponentialRampToValueAtTime(65,now+t)
    env.gain.setValueAtTime(v,now);env.gain.exponentialRampToValueAtTime(.001,now+t)
    src.connect(filter).connect(env).connect(this.main!)
    src.start(now);src.stop(now+t)
  }
  weather(){
    if(!this.ctx||this.muted||this.paused||this.ctx.currentTime<this.nextThunder)return
    this.nextThunder=this.ctx.currentTime+26
    this.crunch(2.9,380,.64)
    this.note(74,29,2.55,.21,'triangle')
  }
  play(cue:Cue){
    if(!this.ctx||this.muted)return
    const tune=(notes:number[],speed=.1)=>notes.forEach((n,i)=>this.note(n,n*1.01,.36,.105,'square',i*speed))
    switch(cue){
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
  streak(n:number){
    this.play('level')
    if(this.muted||!window.speechSynthesis||!speechSynthesis.getVoices().length)return
    const shout=new SpeechSynthesisUtterance(['Mantap!','Padu!','Savage lah!'][Math.min(n-1,2)])
    shout.lang=n>=3?'en-MY':'ms-MY';shout.rate=1.14;shout.pitch=.85;shout.volume=.75
    speechSynthesis.speak(shout)
  }
}
