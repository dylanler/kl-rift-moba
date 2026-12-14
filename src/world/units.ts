import * as T from 'three'
import { type Unit,type Match } from '../game'
import { tint,type Team } from '../data'
import { champion } from './champions'
import { alloy,batch,beam,box,brass,bronze,cylinder,gem,gilt,group,ink,light,midnight,oval,PI,pool,ring,sweep,TAU } from './craft'

function minion(team:Team,mage:boolean){
  const blue=team===1, fabric=blue?'#124edb':'#de173c',helm=alloy(blue?'#3695ff':'#ff2947')
  const glow=light(blue?'#00eeff':'#ff293b',2.8)
  const body=new T.Group(),torso=group(body)
  const legs=[-1,1].map(s=>{
    const boot=group(body,3.2*s,10)
    cylinder(boot,ink,0,-3,0,2.4,2.4,8)
    oval(boot,midnight,0,-8,1,3.3,3,5)
    return batch(boot)
  })
  cylinder(torso,fabric,0,13,0,6.3,mage?10:7,mage?15:11)
  cylinder(torso,brass,0,mage?6:10,0,mage?10:7,mage?11:7.3,2)
  oval(torso,midnight,0,17,0,8.5,5.6,7.9)
  for(const s of [-1,1]){
    oval(torso,helm,s*7.3,16,0,3.7,4.8,4.2)
    oval(torso,ink,s*8.7,12,4,3.1)
  }
  const head=group(torso,0,25,0)
  head.rotation.x=-.3
  oval(head,mage?fabric:helm,0,.3,0,10.1,9.7,10)
  oval(head,brass,0,-1.4,4.4,9.65,7.82,7.3)
  oval(head,'#060619',0,-1.7,5.2,9,6.7,7.4)
  for(const s of [-1,1])oval(head,light(mage?tint(team):'#ffdb55',3),s*3.41,-1.2,12,1.44,2.23,1)
  if(mage){
    sweep(head,fabric,[[0,5,-1],[0,11,-5],[0,13,-13],[0,9,-17]],[8,5,2.5,.04])
    beam(torso,bronze,[10,3,6],[10,26,8],1)
    gem(torso,glow,10,27,8,3.7,5)
  }else{
    ring(head,brass,0,2.4,0,10.3,1.1,18)
    sweep(head,brass,[[0,2,11],[0,9,6],[0,10,0],[0,5,-9]],[1.9,1.4,1.6,1.3])
    gem(head,glow,0,3.6,10.6,2.25,3.2)
    sweep(head,glow,[[0,9,0],[0,13,-3],[0,13,-8],[0,7,-15]],[1.7,3.6,2.6,.04])
    const shield=group(torso,-8,12,8)
    shield.rotation.y=-.5
    oval(shield,brass,0,0,0,6.1,7,2.3)
    oval(shield,helm,0,0,.85,5.2,6.1,2.1)
    gem(shield,glow,0,0,3,2.4,4.6,1)
    beam(torso,brass,[6,14,5],[14,14,5],.95)
    beam(torso,alloy('#d6ecff'),[10,14,5],[14,25,11],2,.1,5)
  }
  batch(torso)
  return {body,pose(phase:number,run:number,attack:number){
    torso.position.set(0,.7*Math.sin(phase)+run,attack*4)
    torso.rotation.x=attack*.2
    torso.rotation.y=attack*.62
    legs[0].rotation.x=run*Math.sin(phase)*.67
    legs[1].rotation.x=-legs[0].rotation.x
  }}
}

function structure(team:Team,core:boolean){
  const body=new T.Group(),base=group(body)
  const blue=team===1
  const steel=alloy(blue?'#37599c':'#9a2845')
  const plate=alloy(blue?'#56b4e1':'#eb6351')
  const glow=light(blue?'#00b7ff':'#ff0b22',2.26)
  const r=core?48:37,top=core?65:75
  function tier(y:number,a:number,b:number,h:number,m:T.Material){
    cylinder(base,m,0,y,0,a,b,h,8).rotation.y=PI/8
  }
  tier(3,r+4,r+7,6,ink);tier(7,r+3,r+4,2,bronze)
  tier(10,r-1,r+3,6,midnight);tier(14,r-2,r,2,brass)
  tier(17,r-4,r-2,4,steel);tier(19,r-6,r-5,2,gilt)
  tier(23,r-12,r-7,7,midnight)
  tier(27,r-10,r-8,2,glow)
  tier(40,r-14,r-9,25,steel)
  tier(53,r-8,r-15,5,midnight)
  tier(56,r-7,r-9,2,brass)
  tier(60,r-6,r-6,5,steel)
  tier(64,r-8,r-8,2,glow)
  if(!core){
    tier(67,r-4,r-7,4,brass)
    tier(71,r-2,r-3,4,midnight);tier(74,r-3,r-2,2,gilt)
  }
  for(let i=0;i<8;i++){
    const arm=group(base)
    arm.rotation.y=TAU*i/8
    const z=(r-11)*.924
    gem(arm,brass,0,39,z,6,12,2)
    gem(arm,glow,0,39,z+1,3.55,8,1.6)
    box(arm,steel,0,16,z+8,13,12,6,1)
    box(arm,bronze,0,19,z+10,10,8,5,1)
    gem(arm,glow,0,19,z+13,3,3,1)
    const strut=group(arm);strut.rotation.y=PI/8
    beam(strut,bronze,[0,21,r-7],[0,56,r-11],3,2.5)
    beam(strut,gilt,[0,21,r-5],[0,56,r-9],1.25,.87)
    box(arm,steel,0,top,z+3,13,13,9,1.4)
    gem(arm,plate,0,top+4,z+5,7,11,5)
    gem(arm,brass,0,top+4,z+9,5,9,2)
    gem(arm,glow,0,top+3,z+10,2.6,5,2)
    if(i%2===0){
      const h=core?40:21
      sweep(arm,brass,[[0,top-5,z+2],[0,top+8,z+5],[0,top+h,z+10]],[6,4,.05])
      gem(arm,gilt,0,top+11,z+5,4.4,11,3.5)
    }
  }
  ring(base,glow,0,top,0,r-18,1.8)
  batch(base)
  const crystal=group(body,0,top+27)
  const width=core?27:19,high=core?38:26
  const facets=[glow,light(blue?'#56deff':'#ff694b',3),light(blue?'#006af5':'#f3003b',1.84),light(blue?'#005cdc':'#ad073a',1.1)]
  for(let i=0;i<8;i++){
    const a=i*PI/4,b=a+PI/4
    for(const s of [-1,1]){
      const vertices=[0,high*s,0,Math.cos(a)*width,3,Math.sin(a)*width,Math.cos(b)*width,3,Math.sin(b)*width]
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
      g.setIndex(s===1?[0,2,1]:[0,1,2])
      crystal.add(new T.Mesh(g,facets[(s===1?[0,1,0,2]:[2,0,3,2])[i%4]]))
    }
    beam(crystal,facets[1],[Math.cos(a)*width,3,Math.sin(a)*width],[0,high,0],.55,.32)
  }
  for(let i=0;i<4;i++){
    const fin=group(crystal);fin.rotation.y=i*PI/2
    gem(fin,facets[1],width*1.34,-8,0,2.8,7.6)
  }
  if(core)ring(crystal,brass,0,0,0,width+5,1.4).rotation.x=.4
  return {body,pose(phase:number){
    crystal.rotation.y=phase*.3;crystal.position.y=top+high+3+Math.sin(phase)*3.4
  }}
}

type Rig={body:T.Group;pose:(phase:number,run:number,attack:number,cast:number)=>void}
export function model(u:Unit):Rig{
  if(u.building)return structure(u.team,u.kind==='core')
  if(u.champ)return champion(u.hero)
  return minion(u.team,u.kind==='caster')
}
class Actor {
  root=new T.Group()
  rig:Rig
  phase=0
  motion=0
  facing=0
  constructor(public unit:Unit){
    this.rig=model(unit)
    this.root.add(this.rig.body)
    this.facing=unit.face
    this.phase=unit.id*1.7
    const d=unit.champ?63:unit.building?unit.radius*3.1:38
    pool(this.root,0,.66,0,d*1.32,d*1.32,'#000000',.71)
    pool(this.root,0,.77,0,d*.83,d*.82,'#000000',.82)
    if(unit.building)pool(this.root,0,.46,0,d*1.7,d*1.7,unit.team===1?'#009add':'#fd1226',.58)
  }
  update(dt:number,tension:number){
    const u=this.unit,{body}=this.rig
    this.root.position.set(u.x,0,u.y)
    this.root.visible=!u.dead
    this.motion+=((u.moving?1:0)-this.motion)*(1-Math.exp(-18*dt))
    this.phase+=dt*((u.champ?2.3:2.9)+(u.champ?10:13)*this.motion)
    this.facing+=(u.face-this.facing)*(1-Math.exp(-22*dt))
    body.rotation.y=-PI/4+(u.building?0:this.facing*(u.champ?.78:.76))
    body.rotation.z=u.stun>0?.13*Math.sin(this.phase*5):u.hurt*1.1+tension*.2
    body.scale.y=1-tension*.12
    body.position.y=u.dash&&u.hero===2?Math.sin(u.dash.time/u.dash.duration*PI)*51:0
    this.rig.pose(this.phase,this.motion,Math.sin(u.pose/.22*PI),u.cast||tension>0?1:0)
  }
}
export class Units {
  private active=new Map<Unit,Actor>()
  private reserves:Actor[]=[]
  constructor(private scene:T.Scene){}
  draw(g:Match,dt:number){
    for(const [u,actor] of this.active){
      if(!g.units.includes(u)){
        this.scene.remove(actor.root)
        this.reserves.push(actor);this.active.delete(u)
      }
    }
    for(const u of g.units){
      let actor=this.active.get(u)
      if(!actor){
        const index=this.reserves.findIndex(a=>a.unit.kind===u.kind&&a.unit.hero===u.hero&&a.unit.team===u.team)
        actor=index===-1?new Actor(u):this.reserves.splice(index,1)[0]
        actor.unit=u
        this.active.set(u,actor);this.scene.add(actor.root)
      }
      const windup=u===g.rival?g.threat:undefined
      actor.update(dt,windup?1-windup.time/windup.total:0)
    }
  }
}
