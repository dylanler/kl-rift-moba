// Offline orthographic light and animation cache for machines without GPU acceleration.
// Serve through Vite, then use bake.mjs. The game and the bake share every mesh and shader.
import * as T from 'three'
import {Unit} from '../src/game'
import {slope} from '../src/data'
import {Lighting} from '../src/world/lighting'
import {lane} from '../src/world/lane'
import {market} from '../src/world/market'
import {river} from '../src/world/river'
import {model} from '../src/world/units'
const target=document.createElement('canvas')
const stage=new Lighting(target,true)
const {scene}=stage
function camera(w:number,h:number,dpr:number){
  stage.resize(w,h,dpr)
  const eye=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,1,6000)
  eye.zoom=Math.SQRT2
  eye.updateProjectionMatrix()
  eye.position.set(-1500,1500*Math.SQRT2*slope/Math.sqrt(1-slope*slope),1500)
  eye.lookAt(0,0,0)
  return eye
}
const back=scene.children.slice()
function reset(){scene.clear();scene.add(...back)}
function scenery(){
  reset()
  lane(scene);market(scene)(0)
  stage.render(camera(3276,2072,1.25),0)
  return target.toDataURL('image/webp',.96)
}
function water(){
  reset()
  river(scene)(0,0,slope)
  stage.render(camera(1920,1200,1.5),0)
  return target.toDataURL('image/webp',.98)
}
function sheet(structures:boolean){
  reset()
  const units=structures?['tower','core'].flatMap(k=>[new Unit(k,1,0,0),new Unit(k,-1,0,0)]):
    [0,1,2].map(i=>new Unit('hero',1,0,0,i)).concat(['soldier','caster'].flatMap(k=>[new Unit(k,1,0,0),new Unit(k,-1,0,0)]))
  const size=structures?256:160,frames=structures?8:16,ratio=structures?1.5:1.5
  const w=size*units.length,h=size
  const eye=camera(w,h,ratio)
  const out=document.createElement('canvas')
  out.width=w*ratio;out.height=h*frames*ratio
  const c=out.getContext('2d')!
  const rigs=units.map((u,i)=>{
    const rig=model(u),x=i*size+size/2-w/2,y=(structures?68:46)/slope
    rig.body.position.set((x-y)/2,0,(x+y)/2)
    rig.body.rotation.y=-Math.PI/4+(u.building?0:u.team*(u.champ?.78:.76))
    scene.add(rig.body)
    return rig
  })
  for(let i=0;i<frames;i++){
    const run=i>=4&&i<12
    for(const rig of rigs)rig.pose(structures?i*.68:i*Math.PI*(run?.25:.5),run?1:0,[.45,.85,1][i-12]||0,i===15?1:0)
    stage.render(eye,0)
    c.drawImage(target,0,i*size*ratio)
  }
  return out.toDataURL('image/webp',.98)
}
Object.assign(window,{water,scenery,people:()=>sheet(false),towers:()=>sheet(true)})
