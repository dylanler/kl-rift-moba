import * as T from 'three'
import { alloy,batch,beam,box,brass,bronze,cylinder,gem,gilt,group,ink,light,midnight,oval,PI,ring,sweep,TAU,type XYZ } from './craft'

const tea=light('#ff9a16',4),ruby=light('#ff1638',3.4)
const scarf='#d40b30',onyx='#110c1d',banana='#ffbd0d',lime='#82d32d'
const darkBrown='#361729', chestnut='#78371d'

function face(head:T.Group,id:number){
  const zara=id===0,masked=id===1
  const skin=zara?'#d47e50':'#f6ae78'
  oval(head,skin,0,0,.5,11,11.6,10.8)
  oval(head,skin,0,-3,2.8,9.7,8.6,9)
  for(const s of [-1,1]){
    const ear=group(head,s*10,-2,0)
    oval(ear,skin,0,0,0,2.15,3,2)
    if(zara)ring(ear,gilt,0,-3.6,.9,2.5,.67,12).rotation.x=0
    const eye=group(head,s*4.8,-1,10.25)
    eye.rotation.y=s*.44;eye.rotation.z=s*.22
    oval(eye,onyx,0,.22,0,3.49,2.67,.87)
    oval(eye,'#fff3cf',0,-.2,.41,3.06,2.27,.75)
    oval(eye,onyx,-.36*s,-.2,1,1.92,2.32,.41)
    oval(eye,light(zara?'#ff9708':masked?'#ff3030':'#60e896',2),-.45*s,-.6,1.39,1.48,1.63,.2)
    oval(eye,onyx,-.51*s,-.22,1.5,.91,1.5,.2)
    oval(eye,light('#fff4de',2),.38*s,.13,1.72,.53)
    beam(eye,onyx,[-2.6*s,2.9,.36],[3.4*s,4,-.5],.96,.17)
    beam(eye,onyx,[1.5*s,2,.32],[4.7*s,2.45,-.47],.91,.03)
  }
  if(masked){
    oval(head,ink,0,-6.8,5,10,6.4,7.6)
    gem(head,midnight,0,-5.9,11.8,6,4,1.6)
    for(const s of [-1,1])beam(head,ruby,[s*6,-5,11],[s*9,-5,8],.46)
  }else{
    oval(head,'#ad3236',0,-6.5,11,2.2,.55,.48)
    oval(head,skin,0,-3.4,11.3,1.15,1.35,1.05)
  }
}

function hair(head:T.Group,id:number){
  const zara=id===0,haziq=id===1
  const base=zara?darkBrown:haziq?'#b3c0d8':'#073b31'
  const streak=zara?chestnut:haziq?'#f2faff':'#0b754b'
  oval(head,base,0,3,-3,13.2,12.8,12.9)
  for(let i=0;i<13;i++){
    const a=i*TAU/13,x=Math.cos(a),z=Math.sin(a)
    const side=z>0?1:-1
    if(zara){
      if(z<.5)sweep(head,i%2?base:chestnut,[[x*6,12,z*6],[x*12,6,z*12],[x*10,-10,z*12-1]],[3,3.4,.1])
    }else{
      const tip:XYZ=[x*18-3,10+Math.cos(i*4)*4,z*16-4]
      sweep(head,i%3?streak:base,[[x*6,6,z*5],[x*11,9,z*10],tip],[4.2,4.3,.09])
      if(z<.7)sweep(head,base,[[x*9,6,z*7],[x*12,1,z*10],[x*14,-5+side*2,z*13]],[4.1,2.9,.06])
    }
  }
  for(let i=0;i<6;i++){
    const x=6-2.2*i
    sweep(head,i%3?base:streak,[[x,11,2],[x,11.8,8],[x>2?x+3:x-3,7.5,11],[x>2?12-i:-8-i*.6,i%3===1?-3:1,7]],
      [3.9,3.8,2.84,.09])
  }
  if(zara){
    ring(head,brass,0,8,0,13.15,1.32)
    for(let i=-2;i<=2;i++){
      const a=i*.53
      const p=group(head,13*Math.sin(a),8.5,13*Math.cos(a))
      p.rotation.y=a
      gem(p,gilt,0,2,0,3,i?6:8,1.8)
      gem(p,brass,0,3,1,2,i?4:6,1.35)
      if(!i)gem(p,tea,0,1,2.7,1.65,3,.67)
    }
  }else if(haziq){
    for(let i=0;i<6;i++){
      const x=i*3.6-9
      sweep(head,i%2?streak:'#cadcf8',[[x*.5,10,-4],[x,15,1],[x*1.32-5,20-i%3,-6]],[4.1,4.8,.02])
    }
    sweep(head,'#c52437',[[1,14,1],[5,14,6],[9,5,11]],[1.6,1.5,.01])
  }else{
    ring(head,lime,0,6.3,.6,12.7,2.1)
    for(const s of [-1,1]){
      const lens=group(head,s*5.8,8.2,12.2)
      lens.rotation.y=s*.34
      box(lens,ink,0,0,0,11,7.2,3.5,1.5)
      box(lens,light('#ff8415',1.36),0,0,1,9,5.2,2.9,1.2)
      beam(lens,gilt,[-2,2,2.5],[0,-2,2.5],.52)
    }
  }
}

function spines(p:T.Group,y:number,r:number){
  for(let i=0;i<8;i++){
    const a=i*TAU/8,x=r*Math.cos(a),z=r*Math.sin(a)
    beam(p,i%2?brass:gilt,[x*.7,y+1,z*.7],[x*1.39,y+6,z*1.39],2.6,.01,6)
  }
}

export function champion(id:number){
  const zara=id===0,haziq=id===1,mei=id===2
  const coat=zara?banana:haziq?ink:lime, trim=haziq?ruby:gilt
  const body=new T.Group(),chest=group(body,0,24),armor=group(chest)
  const legs=[-1,1].map(s=>{
    const hip=group(body,s*5,24)
    beam(hip,ink,[0,1,0],[s*1,-11,1],4.1,3.2)
    const shin=group(hip,s*1,-11,1)
    cylinder(shin,midnight,0,-5,0,3.8,3.1,10)
    cylinder(shin,trim,0,-1,0,4.2,4.1,1.6)
    oval(shin,ink,0,-10,1.4,4.2,3.7,6.6)
    oval(shin,haziq?scarf:brass,0,-10,5.8,3.7,2.7,3)
    if(mei)box(shin,brass,0,-6,3,7,9,4,1)
    batch(shin)
    return {hip,shin,s}
  })
  oval(armor,ink,0,.75,0,9,6,7)
  cylinder(armor,coat,0,10,0,10,7.6,17)
  oval(armor,coat,0,16,0,11.5,6.2,8)
  cylinder(armor,ink,0,4,0,8.5,8.7,4)
  cylinder(armor,trim,0,5.4,0,8.7,8.7,.94)
  gem(armor,trim,0,4,8.8,3.7,3,1.7)
  cylinder(armor,haziq?scarf:brass,0,20,0,11.5,9.4,6)
  for(const s of [-1,1]){
    beam(armor,trim,[s*8,19,6],[0,12,10],1.22,.9)
    if(zara){
      sweep(armor,banana,[[s*6,9,-1],[s*9,2,-6],[s*12,-7,-14],[s*14,-11,-22]],[4,5.7,4.6,.1],.54)
      beam(armor,brass,[s*10,2,-2],[s*14,-10,-21],1.35,.14)
    }
  }
  batch(armor)
  const head=group(chest,0,31,.6)
  face(head,id);hair(head,id);batch(head)
  const trail=group(chest,0,zara?39:20,-8)
  if(zara){
    oval(trail,brass,0,1,-3,6.5,6,5)
    for(let i=-2;i<=2;i++){
      sweep(trail,i%2?darkBrown:chestnut,[[0,1,-4],[i,6,-13],[i*2,-1,-24],[i*3,-17,-32],[i*2,-21+3*i,-47+i*3]],[4,6.8,6,4,.03])
    }
  }
  if(haziq)for(const s of [-1,1]){
    sweep(trail,scarf,[[0,0,0],[s*4,1,-11],[s*7,5*s,-21],[s*8,3*s,-32],[s*11,8*s,-44]],[3.9,4.5,4.2,3.7,.06],.35)
    sweep(trail,ruby,[[s*3,0,-8],[s*7,5*s,-21],[s*8,3*s,-32],[s*11,8*s,-44]],[.54,.68,.68,.05])
  }
  batch(trail)
  const arms=[-1,1].map(s=>{
    const arm=group(chest,s*10.4,16,0)
    beam(arm,coat,[0,0,0],[s*4,-9,1],4.5,3.1)
    oval(arm,mei?banana:coat,s*1.4,0,0,mei?9:5.3,mei?7:5,mei?8.5:6)
    if(mei)spines(arm,1,8)
    const hand=group(arm,s*4.4,-9,0)
    hand.rotation.x=-.9
    cylinder(hand,ink,0,-4,0,3.3,3.9,9)
    cylinder(hand,trim,0,-6.8,0,4.2,4.3,2)
    oval(hand,mei?'#4f9c24':ink,0,-10,0,mei?8.4:3.6,mei?8.5:3.7,mei?9:3.6)
    if(mei)spines(hand,-10,8)
    if(s===1&&zara){
      const wand=group(hand,0,-10,1);wand.rotation.x=1.48;wand.rotation.z=-.82
      beam(wand,bronze,[0,-16,0],[0,20,0],1.3,1.9)
      cylinder(wand,brass,0,19,0,4.4,1.8,5)
      ring(wand,gilt,0,25.5,0,7,.91).rotation.x=0
      gem(wand,tea,0,25.5,0,4.8,6,4.8)
      oval(wand,light('#fffeb9',6),0,25.5,0,3.8)
    }
    if(s===-1&&haziq){
      const blade=group(hand,0,-10,1);blade.rotation.x=.54
      beam(blade,midnight,[0,0,-6],[0,0,5],1.6)
      beam(blade,bronze,[-4,0,5],[4,0,5],1)
      gem(blade,ruby,0,0,19,2.1,2.6,18)
      beam(blade,light('#ffa89a',4),[0,1.4,6],[0,.2,37],.92,.09)
    }
    batch(arm)
    return {arm,s}
  })
  return {body,pose(phase:number,run:number,attack:number,cast:number){
    const sway=Math.sin(phase),bounce=run*Math.abs(sway)
    for(const {hip,shin,s} of legs){
      hip.rotation.x=.06+s*(.24+run*sway*.65)
      hip.rotation.z=s*(.25+attack*.12)
      shin.rotation.x=.1+run*.73*Math.max(0,s*Math.cos(phase))
    }
    head.rotation.x=-.38-.05*Math.sin(phase*.5)+attack*.25
    head.rotation.y=-attack*.3
    chest.position.y=24+bounce*2.2-attack*3+.55*sway
    chest.rotation.x=run*.23+attack*.24
    chest.rotation.y=.08*sway+attack*.6
    trail.rotation.x=.12*sway+.48*run;trail.rotation.y=.17*Math.cos(phase*.7)
    for(const {arm,s} of arms){
      const main=haziq?s===-1:s===1
      arm.rotation.x=(main?-.47:-.05)-sway*s*(.11+run*.59)-(main?.97:-.27)*attack-cast*.7
      arm.rotation.z=s*((main&&zara?.61:.29)+.07*sway+attack*.09+cast*.46)
    }
  }}
}
