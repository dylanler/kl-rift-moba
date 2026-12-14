import { heroes, items, clamp, dir, dist, offset, end, bound, cyan, gold, red, green, tint, type Point, type Team } from './data'
import type { Sound } from './sound'

type Kind = 'hero' | 'soldier' | 'caster' | 'tower' | 'core'
type Effect = 'burst'|'ring'|'wave'|'blink'|'slash'|'crack'|'beam'|'foam'|'hit'|'level'|'move'|'target'|'heal'|'rally'|'counter'|'finish'
export interface FX { kind:Effect; p:Point; q:Point; color:string; size:number; age:number; duration:number; label:string }
interface Shot { from:Unit; to:Unit; p:Point; height:number; damage:number; color:string; speed:number }
interface Cast { id:number; target:Point; time:number; total:number }
interface Dash { dest:Point; duration:number; time:number; id:number; hit:Set<Unit> }
interface Wave { from:Unit; x:number; sign:number; hit:Set<Unit>; distance:number }
interface Threat extends Cast { radius:number; trail:number }
const beatRange=330
const counterWindow=.43
const bufferTime=.16
// Shared between warning footprints and damage resolution. Trails hit along
// a segment, while radius hits at the end of a dash (or under the caster).
const slash={range:164,trail:61,radius:0}
const drift={range:190,trail:60,radius:0}
const crash={range:330,trail:0,radius:140}
const smash={range:238,trail:58,radius:0}
const slam={range:158,trail:0,radius:115}
const cataclysm={range:0,trail:0,radius:214}
const openingWave=11, waveInterval=13
export const ultimateUnlock=8
export class Unit implements Point {
  hp=0; maxHP=0; mp=0; maxMP=0; ad=0; ap=0; armor=0; mr=0; as=1; ms=0; range=0
  regen=0; mpRegen=0
  nextNumber=0
  hero=0; lvl=1; xp=0; gold=500; inventory:number[]=[]
  kills=0; deaths=0; assists=0; cs=0; streak=0
  cds=Array<number>(6).fill(0)
  cast?:Cast; dash?:Dash
  target?:Unit; force?:Unit; walk?:Point; focus?:Unit
  stun=0; resolve=0; haste=0; shield=0; shieldTime=0; recast=0; invincible=0; rally=0
  atk=0; lastHit=0; hurt=0; respawn=0; pose=0; moving=false; retreat=false; face:number; aggro=0; id=0
  constructor(public kind:Kind, public team:Team, public x:number,public y:number, hero=0) {
    this.face=team
    this.hero=hero
    if (this.champ) {
      this.stats()
    } else {
      const stats = {
        soldier:[248,23,1,143,47,14],
        caster:[168,31,.86,143,147,6],
        tower:[1800,140,1.06,0,240,30],
        core:[2050,100,.85,0,183,18]
      }[kind as Exclude<Kind,'hero'>]
      ;[this.maxHP,this.ad,this.as,this.ms,this.range,this.armor]=stats
      this.mr=this.armor
    }
    this.hp=this.maxHP
    this.mp=this.maxMP
  }
  get dead(){ return this.hp<=0 }
  get champ(){ return this.kind==='hero' }
  get building(){ return this.kind==='tower'||this.kind==='core' }
  get radius(){return this.kind==='core'?48:this.building?36:this.champ?21:14}
  get name(){return heroes[this.hero].name}
  get spells(){return heroes[this.hero].skills}
  get needXP(){return 100+this.lvl*25}
  stats(){
    const h=heroes[this.hero], l=this.lvl-1, count=(id:number)=>this.inventory.filter(i=>i===id).length
    this.ad=h.ad+5*l+35*count(3)
    this.ap=h.ap+(this.hero===0?8*l:0)+35*count(0)
    this.armor=h.armor+3*l+36*count(2)
    this.mr=h.mr+2*l+24*count(2)
    this.as=h.as+l*.045+count(3)*.2
    this.ms=h.ms
    this.range=h.range
    this.maxHP=h.hp+100*l+180*count(1)
    this.maxMP=h.mp+40*l
    this.regen=4+l+count(1)*4
    this.mpRegen=6+l+count(0)*3
  }
}
const point = (p:Point):Point=>({x:p.x,y:p.y})
const limit = (p:Point):Point=>({x:clamp(p.x,-end-45,end+45),y:clamp(p.y,-bound,bound)})
export function footprint(u:Unit,id:number,aim:Point){
  const n=dir(u,aim,u.team)
  const landing=(range:number)=>limit(offset(u,n,Math.min(range,Math.max(18,dist(u,aim)))))
  if(id===5)return {target:point(u),radius:45,trail:0}
  if(id===4)return {target:landing(182),radius:24,trail:0}
  if(id===1){
    if(u.hero===1)return {target:landing(113),radius:24,trail:0}
    return {target:point(u),radius:u.hero===0?140:48,trail:0}
  }
  if(u.hero===0){
    if(id===2)return {target:landing(150),radius:24,trail:0}
    if(id===3)return {target:{x:u.x+700*(Math.sign(n.x)||u.team),y:u.y},radius:0,trail:bound}
    return {target:offset(u,n,430),radius:0,trail:29}
  }
  const skills=u.hero===2?[smash,null,slam,cataclysm]:[slash,null,drift,crash]
  const {range,radius,trail}=skills[id]!
  const target=id===0?offset(u,n,range):landing(range)
  return {target,radius,trail}
}
export class Match {
  player:Unit; rival:Unit
  units:Unit[]=[]; shots:Shot[]=[]; effects:FX[]=[]; waves:Wave[]=[]
  input=new Set<string>()
  elapsed=0; nextWave=openingWave; nextAI=1.8; started=false; winner=0; tick=0
  beat=true
  impact=0
  threat?:Threat
  private queued?:{id:number; target:Point; until:number}
  private bufferedCounter=false
  private rewardBurst?:{effect:FX; amount:number; tick:number}
  notice=''; noticeColor=gold; noticeTime=0; shake=0; private sequence=0
  constructor(hero:number,public sound:Sound){
    this.player=this.add(new Unit('hero',1,-207,4,hero))
    this.rival=this.add(new Unit('hero',-1,206,-1,hero===1?2:1))
    for(const side of [1,-1] as Team[]){
      this.add(new Unit('tower',side,-side*365,side===1?-58:87))
      this.add(new Unit('core',side,-side*end,0))
    }
    this.spawnWave(true)
  }
  add(u:Unit){u.id=this.sequence++; this.units.push(u); return u}
  spawnWave(initial=false){
    this.beat=true
    for(const side of [1,-1] as Team[]){
      const x = initial ? 42 : end-90
      for(const [i,y] of [-44,40,0].entries()){
        const u=this.add(new Unit(i===2?'caster':'soldier',side,-side*(x+(i===2?90:0)),side*y))
        if(!initial) u.hp=u.maxHP+=Math.floor(this.elapsed/30)*15
      }
    }
  }
  tower(side:Team){return this.units.find(u=>u.kind==='tower'&&u.team===side)!}
  get ultimateWait(){return Math.max(0,Math.round((ultimateUnlock-this.elapsed)*1000)/1000)}
  get waveProgress(){
    const interval=this.nextWave===openingWave?openingWave:waveInterval
    return 1-(this.nextWave-this.elapsed)/interval
  }
  get inDuel(){
    return !!this.threat&&dist(this.player,this.rival)<=beatRange
  }
  get counterReady(){
    return this.inDuel&&this.threat!.time<=counterWindow+bufferTime
  }
  rallyTargets(){
    return this.units.filter(u=>u.team===1&&!u.champ&&!u.building&&!u.dead&&dist(this.player,u)<=beatRange)
  }
  release(){
    this.input.clear()
    this.queued=undefined
    this.bufferedCounter=false
  }
  drum(){
    const p=this.player, r=this.rival
    if(!this.beat||p.dead||this.winner||p.stun>0)return
    if(this.inDuel){
      if(!this.counterReady){
        this.message('Wait for gold',gold,.35)
        return
      }
      if(this.threat!.time>counterWindow){
        this.bufferedCounter=true
        return
      }
      const id=this.threat!.id
      r.cds[id]=r.spells[id].cd
      this.cancelThreat()
      if(p.cast?.id===6)p.cast=undefined
      this.beat=false
      this.fx('counter',p,gold,beatRange,.7,r)
      this.shake=6
      this.impact=.12
      const hp=p.hp
      p.hp=Math.min(p.maxHP,hp+120+(p.maxHP-hp)*.24)
      if(p.hp-hp>=1)this.fx('hit',p,green,181,.95,p,'+'+Math.round(p.hp-hp))
      this.message('BALAS!  •  Counter',gold,1.15)
      this.sound.play('counter')
      this.sound.payoff()
      this.damage(p,r,65+8*p.lvl,true,.45)
      return
    }
    const allies=this.rallyTargets()
    if(!allies.length){
      this.message('Move closer to your wave',cyan,.85)
      return
    }
    this.started=true
    if(p.cast?.id===6)p.cast=undefined
    this.beat=false
    this.fx('rally',p,cyan,beatRange,.72)
    for(const u of allies){
      u.shieldTime=u.rally=6
      u.shield=105
      this.fx('ring',u,cyan,36,.48)
    }
    this.message('MAJU!  •  '+allies.length+' rallied',cyan,1.2)
    this.sound.play('rally')
  }
  protected(u:Unit){return u.kind==='core'&&!this.tower(u.team).dead}
  enemies(u:Unit){return this.units.filter(e=>e.team!==u.team&&!e.dead&&!this.protected(e))}
  message(msg:string,color=gold, duration=1.55){
    this.notice=msg;this.noticeTime=duration;this.noticeColor=color
  }
  fx(kind:Effect,p:Point,color:string,size:number,duration:number,q:Point=p,label=''){
    const effect={kind,p:point(p),q:point(q),color,size,duration,age:0,label}
    this.effects.push(effect)
    return effect
  }
  private showReward(u:Unit,reward:number){
    // One coin sound and one total when a piercing skill clears an entire wave.
    if(this.rewardBurst?.tick===this.tick){
      this.rewardBurst.amount+=reward
      this.rewardBurst.effect.label='+RM '+this.rewardBurst.amount
      return
    }
    const effect=this.fx('hit',u,gold,125,1.12,u,'+RM '+reward)
    effect.age=-.26
    this.rewardBurst={effect,amount:reward,tick:this.tick}
    this.sound.play('gold')
  }
  buy(index:number){
    this.purchase(this.player,index)
  }
  private purchase(p:Unit,index:number){
    if(p.inventory.length>=4||p.gold<items[index].price) return
    p.gold-=items[index].price
    p.inventory.push(index)
    const max=p.maxHP
    p.stats()
    if(!p.dead)p.hp+=p.maxHP-max
    if(p===this.player)this.sound.play('gold')
  }
  sell(i:number){
    const p=this.player
    p.gold+=Math.floor(items[p.inventory[i]].price*.7)
    p.inventory.splice(i,1)
    p.stats();p.hp=Math.min(p.hp,p.maxHP)
    this.sound.play('gold')
  }
  order(p:Point,t?:Unit){
    const u=this.player
    if(u.dead||this.winner)return
    this.started=true
    this.queued=undefined
    if(u.cast?.id===6)u.cast=undefined
    if(t&&this.protected(t)){this.message('Destroy the turret first',red);return}
    u.force=t; u.walk=t?undefined:limit(p)
    this.fx(t?'target':'move',t||u.walk!,t?red:green,34,.48)
    this.sound.play('move')
  }
  recall(){
    const p=this.player
    if(p.dead||p.stun>0||p.dash||p.cast||this.winner)return
    this.started=true;p.walk=p.force=undefined
    this.queued=undefined
    p.cast={id:6,target:{x:-end,y:0},time:3,total:3}
    this.sound.play('recall')
  }
  use(u:Unit,i:number,target:Point){
    if(u.dead||this.winner)return
    const player=u===this.player, skill=u.spells[i]
    const unlock=i===3?this.ultimateWait:0
    if(unlock>bufferTime){
      if(player)this.message('Ultimate in '+Math.ceil(unlock)+'s',gold,.7)
      return
    }
    if(u.cast?.id===6)u.cast=undefined
    const again=i===1&&u.recast>0
    // Keep only the last intent, with the cursor position at key-down.
    if(player){
      this.queued=undefined
      const wait=Math.max(unlock,u.stun,u.dash?.time||0,u.cast?.time||0,again?0:u.cds[i])
      if(wait>0&&wait<=bufferTime&&(again||u.mp>=skill.mana)){
        this.queued={id:i,target:point(target),until:this.elapsed+bufferTime+1/60}
        return
      }
    }
    if(unlock||u.stun>0||u.dash||u.cast)return
    if(!again&&(u.cds[i]>0||u.mp<skill.mana)){
      if(player)this.message(u.cds[i]>0?'On cooldown':'Need more mana',cyan,.72)
      return
    }
    if(player)this.started=true
    if(!again){u.mp-=skill.mana;u.cds[i]=skill.cd}
    if(i!==5)u.face=target.x+target.y>u.x+u.y?1:-1
    u.pose=.22
    const n=dir(u,target,u.team)
    const shape=footprint(u,i,target)
    const dash=(time:number)=>{
      u.walk=undefined;u.force=undefined
      u.dash={dest:shape.target,time,duration:time,id:i,hit:new Set()}
    }
    if(i===5){
      u.haste=5;this.fx('ring',u,cyan,60,.45); this.sound.play('blink');return
    }
    if(i===4||(u.hero===0&&i===2)||(u.hero===1&&i===1)){
      if(i===2)u.haste=2.5
      if(i===1)u.recast=again?0:3
      this.blink(u,shape.target,skill.color)
      return
    }
    if(i===3){this.shake=4;this.sound.play('ult')}
    else this.sound.play(i===1?'nova':'cast')
    if(u.hero===0){
      if(i===0)u.cast={id:i,target:shape.target,time:.45,total:.45}
      if(i===1)this.area(u,shape.radius,110+u.ap*.7,1.5,'foam',cyan)
      if(i===3)this.waves.push({from:u,x:u.x,sign:Math.sign(n.x)||u.team,hit:new Set(),distance:0})
    } else if(u.hero===1){
      if(i===0)this.line(u,n,slash.range,slash.trail,95+u.ad*1.35,'slash',red)
      if(i===2){dash(.24);u.haste=2}
      if(i===3){dash(.37);u.invincible=.42}
    } else {
      if(i===0)this.line(u,n,smash.range,smash.trail,90+u.ad*1.3,'crack','#ff9829')
      if(i===1){u.shieldTime=4;u.shield=280;this.fx('ring',u,green,80,.48)}
      if(i===2)dash(.3)
      if(i===3)this.area(u,cataclysm.radius,300+u.ad*1.6,2,'crack','#c7ff3d')
    }
  }
  private blink(u:Unit,p:Point,color:string){
    this.fx('blink',u,color,55,.38,p)
    u.x=p.x;u.y=p.y;u.walk=u.force=undefined
    this.fx('burst',u,color,35,.3)
    this.sound.play('blink')
  }
  private line(u:Unit,n:Point,length:number,width:number,damage:number,kind:Effect,color:string){
    this.fx(kind,u,color,width,kind==='crack'?.62:.34,offset(u,n,length))
    for(const e of this.enemies(u)){
      const t=clamp((e.x-u.x)*n.x+(e.y-u.y)*n.y,0,length)
      if(dist(e,offset(u,n,t))<width+e.radius)this.damage(u,e,damage,true)
    }
  }
  private area(u:Unit,r:number,damage:number,stun:number,kind:Effect,color:string){
    this.fx(kind,u,color,r,.62)
    this.fx('burst',u,color,r*.7,.52)
    this.shake=Math.max(this.shake,stun*2)
    for(const e of this.enemies(u))if(dist(u,e)<=r+e.radius)this.damage(u,e,damage,true,stun)
  }
  private damage(from:Unit,u:Unit,raw:number,spell=false,stun=0,reflect=true){
    if(this.winner||u.dead||u.invincible>0||this.protected(u))return
    if(u.building&&spell)raw*=.45
    if(from.building&&!u.champ)raw*=.8
    const resist=spell&&from.hero===0?u.mr:u.armor
    let val=Math.round(raw*100/(100+resist))
    if(u.shield>0){
      const absorb=Math.min(u.shield,val)
      u.shield-=absorb;val-=absorb
      if(u.champ&&reflect&&!spell&&!from.building)this.damage(u,from,raw*.35,true,0,false)
    }
    if(!u.building&&stun>0){
      // Repeated CC cannot extend an active stun. Give both heroes a short
      // recovery window where only a brief stagger can land.
      if(u.champ&&u.resolve>0){
        if(!u.stun)u.stun=Math.min(stun,.3)
      }else{
        u.stun=Math.max(u.stun,stun)
        if(u.champ)u.resolve=u.stun+2.5
      }
    }
    if(u===this.rival&&u.stun>0)this.cancelThreat()
    if(u.cast&&(u.cast.id===6||u.stun>0)){
      if(u===this.player)this.message('Interrupted',red,.8)
      u.cast=undefined
    }
    u.hp=Math.max(u.hp-val,0);u.hurt=.14
    if(from===this.player)u.lastHit=4
    if(u.champ&&from.champ)from.aggro=2.3
    if(val>0&&(from.champ||from.building||u.building)){
      const at=u.champ?{x:u.x-32*u.team,y:u.y-32*u.team}:u
      const number=this.fx('hit',at,u.team===1?red:spell?gold:'#fff9ee',u.building?103:u.champ?67:49,.72,u,String(val))
      number.age=-clamp(u.nextNumber-this.elapsed,0,.36)
      if(number.age<0){
        // Step overlapping values outwards, away from the champion's face.
        const shift=20*Math.ceil(-number.age/.18)*u.team
        number.p.x-=shift
        number.p.y-=shift
      }
      u.nextNumber=this.elapsed-number.age+.18
    }
    this.fx('burst',u,spell?gold:tint(from.team),18,.24)
    if(!u.dead) {if(from.champ||u.champ)this.sound.play('hit');return}
    this.fx('burst',u,tint(u.team),u.building?140:56,.65)
    const killer=u.team===1?this.rival:this.player
    const last=from===killer
    if(u.champ){
      if(u===this.rival)this.cancelThreat()
      else this.release()
      this.fx('finish',u,tint(killer.team),105,.87)
      this.shake=6
      this.impact=.17
      u.respawn=6+u.lvl
      u.streak=0;u.deaths++
      u.dash=u.cast=u.walk=u.force=undefined
      killer.kills++
      if(!last&&u.lastHit>0)killer.assists++
      if(killer===this.player){
        killer.streak++
        const line=['NICE!','ON FIRE!','UNSTOPPABLE!'][Math.min(2,killer.streak-1)]
        this.message(line,gold,2.4);this.sound.play('level')
        if(last||u.lastHit>0)this.sound.payoff()
      }else{this.message('You were slain',red,1.8);this.sound.play('down')}
    }else if(u.building){
      this.shake=7
      if(u.kind==='core'){
        this.winner=killer.team
        this.sound.play(this.winner===1?'win':'down')
      }else{
        this.message(u.team===1?'Allied turret lost':'Enemy turret destroyed!',tint(killer.team),2)
        this.sound.play('ult')
      }
    }else if(last){
      killer.cs++
      if(killer===this.player&&killer.cs===2)this.sound.payoff()
    }
    const reward=u.champ?250:u.building?170:last?48:0
    killer.gold+=reward
    if(reward&&killer===this.player)this.showReward(u,reward)
    if(killer.lvl<12){
      killer.xp+=u.champ?100:u.building?75:last?40:26
      if(killer.xp>=killer.needXP){
        killer.xp-=killer.needXP;killer.lvl++
        killer.stats()
        if(!killer.dead){
          killer.hp+=100;killer.mp=Math.min(killer.maxMP,killer.mp+60)
          this.fx('level',killer,gold,78,1.1)
        }
        if(killer===this.player)this.sound.play('level')
      }
    }
  }
  private move(u:Unit,p:Point,dt:number){
    const n=dir(u,p),speed=u.ms*.335*(u.haste>0||u.rally>0?1.65:1)
    const dest=limit(offset(u,n,Math.min(speed*dt,dist(u,p))))
    if(dist(dest,u)>.01){
      u.moving=true;u.face=dest.x+dest.y>u.x+u.y?1:-1
      u.x=dest.x;u.y=dest.y
    }
  }
  private attack(u:Unit,target:Unit){
    if(u.atk>0||target.dead)return
    u.atk=1/u.as;u.pose=.22
    const damage=u.ad*(u.rally>0?1.4:1)
    u.face=target.x+target.y>u.x+u.y?1:-1
    if(u.range<=75){
      this.fx('slash',u,tint(u.team),23,.2,target)
      this.damage(u,target,damage)
    } else {
      const color=u.champ?heroes[u.hero].color:tint(u.team)
      this.shots.push({from:u,to:target,height:u.building?104:u.champ?49:28,p:point(u),damage,color,speed:u.building?355:435})
      if(u.champ||u.building)this.sound.play('bolt')
    }
  }
  private cancelThreat(){
    this.threat=undefined
    this.bufferedCounter=false
  }
  private windup(u:Unit,id:number,enemy:Unit){
    const total=id===3?1.16:.86
    const n=dir(u,enemy,u.team)
    // Lock aim now. Dashes end at the indicated landing point even if the target moves.
    u.face=n.x+n.y>0?1:-1
    this.threat={id,...footprint(u,id,enemy),time:total,total}
    this.sound.play('warning')
  }
  private bot(u:Unit,dt:number,targets:Unit[]){
    const p=this.player, tower=this.tower(1)
    if(u.inventory.length===2)this.purchase(u,u.hero===1?3:2)
    else if(u.inventory.length===3)this.purchase(u,u.hero===1?2:1)
    if(u.hp<u.maxHP*.29)u.retreat=true
    if(u.hp>u.maxHP*.82)u.retreat=false
    // Flash through the advancing front, not along its path. Keep a reaction
    // window and respect both the normal cooldown and committed actions.
    const danger=!u.cds[4]&&this.waves.find(w=>{
      const gap=(u.x-w.x)*w.sign
      return w.from===p&&!w.hit.has(u)&&w.distance>80&&gap>42+u.radius&&gap<112
    })
    if(danger){
      this.use(u,4,{x:u.x-182*danger.sign,y:u.y})
      return
    }
    if(u.retreat){
      const home={x:end,y:0}
      if(u.hero===1&&dist(p,u)<260&&u.x<end-120&&(u.recast>0||(!u.cds[1]&&u.mp>=u.spells[1].mana))){
        this.use(u,1,home)
      }else this.move(u,home,dt)
      return
    }
    const priority=targets.find(e=>e===p&&dist(p,u)<153)
    const enemy=priority||targets[0]
    if(!enemy)return
    const gap=dist(u,enemy)
    const risk=!tower.dead&&dist(tower,u)<tower.range+7&&!this.units.some(e=>!e.dead&&e.team===-1&&!e.building&&!e.champ&&dist(tower,e)<tower.range)
    if(risk||(!tower.dead&&u.aggro>0&&dist(u,tower)<tower.range)){
      this.move(u,{x:100,y:5},dt);return
    }
    if(this.elapsed>=this.nextAI&&gap<220&&!enemy.building){
      const choice=[...(!this.ultimateWait&&enemy.champ&&gap<163?[3]:[]),...(gap<140?[0]:[]),...(gap>90?[2]:[]),...(u.hero===2?[1]:[])]
      const spell=choice.find(i=>u.cds[i]<=0&&u.mp>=u.spells[i].mana)
      if(spell!==undefined){
        if(spell===1)this.use(u,spell,enemy)
        else this.windup(u,spell,enemy)
        this.nextAI=this.elapsed+2.65
        return
      }
    }
    if(gap<=u.range+enemy.radius)this.attack(u,enemy)
    else this.move(u,enemy,dt)
  }
  private act(u:Unit,dt:number){
    u.moving=false
    if(u.dead){
      if(u.champ&&(u.respawn-=dt)<=0){
        u.hp=u.maxHP;u.mp=u.maxMP;u.x=-u.team*(end-65);u.y=0;u.invincible=2
        u.stun=u.resolve=u.shield=u.recast=u.aggro=u.haste=0;u.cds.fill(0);u.retreat=false
        if(u===this.player)this.beat=true
        this.fx('level',u,cyan,70,1)
      }
      return
    }
    for(const k of ['atk','hurt','haste','shieldTime','stun','resolve','invincible','recast','pose','lastHit','aggro','rally'] as const)if(u[k]>0)u[k]=Math.max(0,u[k]-dt)
    if(u.shieldTime<=0)u.shield=0
    if(u.champ){
      const base=u.x*u.team< -end+120
      u.hp=Math.min(u.maxHP,u.hp+dt*(u.regen+(base?u.maxHP*.27:0)))
      u.mp=Math.min(u.maxMP,u.mp+dt*(u.mpRegen+(base?u.maxMP*.38:0)))
      u.gold+=dt*3
      for(let i=0;i<6;i++)u.cds[i]=Math.max(0,u.cds[i]-dt)
      if(u===this.rival&&this.threat){
        const threat=this.threat
        const ready=this.counterReady
        threat.time-=dt
        if(!ready&&this.counterReady&&this.beat&&!this.player.dead)this.sound.play('ready')
        if(this.bufferedCounter&&threat.time<=counterWindow){
          this.bufferedCounter=false
          if(this.inDuel)this.drum()
        }
        if(threat.time<=0){
          this.cancelThreat()
          this.use(u,threat.id,threat.target)
        }
        return
      }
      if(u.cast?.id===6&&this.input.size)u.cast=undefined
      if(u.cast){
        const cast=u.cast
        if((cast.time-=dt)<=0){
          if(cast.id===6){
            this.blink(u,cast.target,cyan);u.hp=u.maxHP;u.mp=u.maxMP
          }else{
            this.line(u,dir(u,cast.target),430,29,150+1.1*u.ap,'beam',gold)
            this.shake=3;this.sound.play('beam')
          }
          u.cast=undefined
        }
        return
      }
      if(u.dash){
        const d=u.dash
        this.fx('blink',u,heroes[u.hero].color,19,.19,offset(u,dir(u,d.dest),8))
        const f=Math.min(1,dt/d.time)
        u.x+=(d.dest.x-u.x)*f;u.y+=(d.dest.y-u.y)*f
        if(u.hero===1&&d.id===2)for(const e of this.enemies(u)){
          if(!d.hit.has(e)&&dist(e,u)<drift.trail+e.radius){d.hit.add(e);this.damage(u,e,100+.9*u.ad,true)}
        }
        if((d.time-=dt)<=0){
          if(d.id===3)this.area(u,crash.radius,320+u.ad*1.6,1.2,'crack',red)
          if(u.hero===2)this.area(u,slam.radius,90+u.ad*.85,1,'crack','#ff9e38')
          u.dash=undefined
        }
        return
      }
    }
    if(u.stun>0)return
    const list=this.enemies(u).sort((a,b)=>dist(a,u)-dist(b,u))
    const reach=(e:Unit)=>dist(u,e)<=u.range+e.radius
    if(u===this.player){
      if(u.force?.dead)u.force=undefined
      if(this.input.size){
        const key=(a:string,b:string)=>Number(this.input.has(a)||this.input.has(b))
        const dx=key('l','arrowright')-key('j','arrowleft'),dy=key('k','arrowdown')-key('i','arrowup')
        u.walk=u.force=undefined
        if(dx||dy)this.move(u,{x:u.x+80*(dx-dy),y:u.y+80*(dx+dy)},dt)
        return
      }
      if(u.walk){
        this.move(u,u.walk,dt)
        if(dist(u,u.walk)<2)u.walk=undefined
        return
      }
      const target=u.force||list.find(e=>e.champ&&reach(e))||list.find(reach)
      if(target)reach(target)?this.attack(u,target):this.move(u,target,dt)
      return
    }
    if(u.champ){this.bot(u,dt,list);return}
    if(u.building){
      const valid=list.filter(reach)
      const marked=valid.find(e=>e.aggro>0)
      u.focus=marked||valid.find(e=>!e.champ)||valid[0]
      if(u.focus)this.attack(u,u.focus)
    }else{
      const target=list.find(e=>dist(u,e)<Math.max(163,u.range+e.radius))
      if(target){
        if(reach(target))this.attack(u,target)
        else this.move(u,target,dt)
      }else this.move(u,{x:end*u.team,y:u.y*.9},dt)
    }
  }
  step(dt:number){
    if(!this.started||this.winner)return
    this.tick++;this.elapsed+=dt
    this.noticeTime-=dt;this.shake=Math.max(0,this.shake-13*dt)
    if(this.elapsed>=this.nextWave){this.spawnWave();this.nextWave+=waveInterval}
    for(const u of this.units)this.act(u,dt)
    for(const a of this.units){
      if(a.dead||a.building||a.dash||(a===this.rival&&this.threat))continue
      for(const b of this.units){
        if(b===a||b.dead||b.building)continue
        const d=dist(a,b), r=(a.radius+b.radius)*1.27
        if(d<r){
          const p=limit(offset(a,dir(b,a,a.id>b.id?1:-1),(r-d)*Math.min(.5,dt*6)))
          a.x=p.x;a.y=p.y
        }
      }
    }
    this.shots=this.shots.filter(s=>{
      if(s.to.dead)return false
      const d=dist(s.p,s.to)
      if(d<s.speed*dt+4){this.damage(s.from,s.to,s.damage);return false}
      s.p=offset(s.p,dir(s.p,s.to),s.speed*dt)
      s.height+=((s.to.champ?40:s.to.building?64:21)-s.height)*s.speed*dt/d
      return true
    })
    this.waves=this.waves.filter(w=>{
      w.x+=dt*330*w.sign;w.distance+=dt*330
      for(const u of this.enemies(w.from)){
        if(w.hit.has(u)||Math.abs(u.x-w.x)>42+u.radius)continue
        w.hit.add(u);this.damage(w.from,u,320+w.from.ap*1.5,true,.85)
      }
      return w.distance<700&&Math.abs(w.x)<end+70
    })
    this.units=this.units.filter(u=>!u.dead||u.champ||u.building)
    const queued=this.queued, p=this.player
    if(queued){
      if(this.elapsed>queued.until)this.queued=undefined
      else if(!p.cast&&!p.dash&&!p.stun&&(queued.id!==3||!this.ultimateWait)&&
        (!p.cds[queued.id]||(queued.id===1&&p.recast>0)))this.use(p,queued.id,queued.target)
    }
    this.effects=this.effects.filter(e=>(e.age+=dt)<e.duration)
  }
}
