import type {Match} from '../game'
import { slope } from '../data'
import { checkBridge } from './frame'

// CPU rasterizers can take seconds to draw a single HDR frame. Keep game time
// independent of that cost by compositing the orthographic bakes in art/atlas.ts.
export function useCache(){
  const profile=new URLSearchParams(location.search).get('render')
  if(profile==='low')return true
  const gl=document.createElement('canvas').getContext('webgl2')
  if(!gl||!gl.getExtension('EXT_color_buffer_float'))return true
  const info=gl.getExtension('WEBGL_debug_renderer_info')
  const name=gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER)
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return profile!=='high'&&/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name)
}
export class CachedWorld {
  private images:Record<string,HTMLImageElement>={}
  private ctx:CanvasRenderingContext2D
  private x=688
  private y=384
  private firstFrame=true
  constructor(target:HTMLCanvasElement,software=false){
    this.ctx=target.getContext('2d',{alpha:false,willReadFrequently:software})!
  }
  async load(){
    await Promise.all(['water','scenery','people','towers'].map(async key=>{
      const image=new Image()
      image.src='/cache/'+key+'.webp'
      await image.decode()
      this.images[key]=image
    }))
  }
  resize(w:number,h:number,dpr:number,cx:number,cy:number){
    const c=this.ctx
    this.x=cx;this.y=cy
    c.canvas.width=w*dpr;c.canvas.height=h*dpr
    const scale=w*dpr/(2*cx)
    c.setTransform(scale,0,0,scale,c.canvas.width/2,c.canvas.height/2)
  }
  draw(g:Match,_dt:number,t:number,focus:number){
    const c=this.ctx,{scenery,water,towers,people}=this.images
    if(c.isContextLost?.())throw new Error('Lost the scenery context')
    const left=-960-focus*.12
    c.drawImage(water,left,-600,1920,1200)
    // Displace thin reflection strips under the skyline without deforming the bridge.
    for(let i=0;i<185;i++){
      const y=-148+i*4,x=Math.sin(i*21+t*2.4)*2+Math.sin(i*.34-t)
      if(y>=this.y)break
      c.drawImage(water,0,(y+600)*1.5,2880,6,left+x,y,1920,4)
    }
    c.drawImage(scenery,-1638-focus,-1036+focus*slope,3276,2072)
    if(this.firstFrame){
      checkBridge(c.getImageData(c.canvas.width/2-4,c.canvas.height/2-4,8,8).data)
      this.firstFrame=false
    }
    const visible=g.units.filter(u=>!u.dead&&Math.abs(u.x+u.y-focus)<this.x+140)
    visible.sort((a,b)=>a.y-a.x-b.y+b.x)
    for(const u of visible){
      const x=u.x+u.y-focus,y=(u.y-u.x+focus)*slope
      const r=u.building?u.radius*1.72:u.champ?34:21
      c.save();c.translate(x,y);c.scale(1,.51)
      const falloff=c.createRadialGradient(0,0,0,0,0,r*1.65)
      falloff.addColorStop(0,'#030619ef');falloff.addColorStop(.44,'#02041aaa');falloff.addColorStop(1,'#040b2200')
      c.fillStyle=falloff;c.fillRect(-r*2,-r*2,r*4,r*4)
      c.fillStyle='#03051e51'
      c.beginPath();c.ellipse(r*.5,r*.14,r*1.23,r*.62,.28,0,Math.PI*2);c.fill()
      c.restore()
    }
    for(const u of visible){
      const x=u.x+u.y-focus,y=(u.y-u.x+focus)*slope
      c.save();c.translate(x,y)
      if(u.building){
        const col=(u.kind==='core'?2:0)+(u.team===-1?1:0)
        const f=Math.floor(t*1.4+u.id)%8
        c.drawImage(towers,384*col,384*f,384,384,-128,-196,256,256)
      }else{
        if(u.dash&&u.hero===2)c.translate(0,-60*Math.sin(Math.PI*u.dash.time/u.dash.duration))
        c.scale(u.champ?u.face:u.face*u.team,1)
        const windup=u===g.rival?g.threat:undefined
        const tension=windup?1-windup.time/windup.total:0
        const strike=u.champ?Math.sin(Math.PI*u.pose/.22):0
        c.rotate(u.stun>0?.14*Math.sin(t*15):-u.hurt-tension*.2+strike*.12)
        c.scale(1+tension*.1,1-tension*.12+strike*.05)
        const col=u.champ?u.hero:(u.kind==='caster'?5:3)+(u.team===-1?1:0)
        const f=u.cast||windup?15:u.pose>0?12+Math.round(Math.sin(Math.PI*u.pose/.22)*2):
          u.moving?4+Math.floor(t*15+u.id)%8:Math.floor(t*1.68+u.id)%4
        c.drawImage(people,240*col,240*f,240,240,-80,-126,160,160)
      }
      c.restore()
    }
  }
}
