import * as T from 'three'
import type {Match} from '../game'
import {slope} from '../data'
import {Lighting} from './lighting'
import {river} from './river'
import {lane} from './lane'
import {market} from './market'
import {Units} from './units'
import {checkWebGL} from './frame'

export class World {
  private lighting:Lighting
  private lens=new T.OrthographicCamera(-688,688,384,-384,1,6000)
  private river:ReturnType<typeof river>
  private market:ReturnType<typeof market>
  private units:Units
  private firstFrame=true
  constructor(target:HTMLCanvasElement){
    this.lighting=new Lighting(target)
    const {scene}=this.lighting
    this.river=river(scene)
    this.market=market(scene)
    lane(scene)
    this.units=new Units(scene)
    this.lens.zoom=Math.SQRT2
  }
  resize(w:number,h:number,dpr:number,cx:number,cy:number){
    Object.assign(this.lens,{left:-cx,right:cx,top:cy,bottom:-cy})
    this.lens.updateProjectionMatrix()
    this.lighting.resize(w,h,dpr)
  }
  draw(g:Match,dt:number,t:number,focus:number){
    const lens=this.lens
    lens.position.set(focus-1500,1500*Math.SQRT2*slope/Math.sqrt(1-slope*slope),1500)
    lens.lookAt(focus,0,0)
    this.river(t,focus,slope)
    this.market(t)
    this.units.draw(g,dt)
    this.lighting.render(lens,focus)
    checkWebGL(this.lighting.renderer.getContext(),this.firstFrame)
    this.firstFrame=false
  }
}
