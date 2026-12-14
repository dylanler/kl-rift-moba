import { Match, Unit, footprint, type FX } from './game'
import { type Point, cyan, gold, red, green, slope, clamp, dir, dist, offset, tint } from './data'
import { CachedWorld,useCache } from './world/cache'
import type { World } from './world/view'
type Ctx=CanvasRenderingContext2D
const round=Math.round, pi=Math.PI
const sprites:Record<string,HTMLImageElement>={}
const glows:Record<string,HTMLCanvasElement>={}
const getCanvas=(id:string)=>(document.getElementById(id) as HTMLCanvasElement).getContext('2d')!
export async function loadAssets(){
  const portraits=[0,1,2].map(async i=>{
    const img=new Image()
    img.src='/art/heroes'+i+'.png'
    await img.decode()
    sprites['heroes'+i]=img
  })
  await Promise.allSettled([...portraits,document.fonts.load('700 16px Chakra'),document.fonts.load('23px Jersey')])
}
function rect(c:Ctx,x:number,y:number,w:number,h:number,color:string){
  c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h))
}
function glow(c:Ctx,x:number,y:number,r:number,color:string,a=1,h=r){
  if(!glows[color]){
    const buffer=document.createElement('canvas')
    buffer.width=buffer.height=128
    const ctx=buffer.getContext('2d')!
    const g=ctx.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,color);g.addColorStop(.32,color+'80');g.addColorStop(1,color+'00')
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
    glows[color]=buffer
  }
  const old=c.globalAlpha;c.globalAlpha=old*a
  c.globalCompositeOperation='lighter'
  c.drawImage(glows[color],round(x-r),round(y-h),round(r*2),round(h*2))
  c.globalCompositeOperation='source-over';c.globalAlpha=old
}
function dot(c:Ctx,p:Point,color:string,size=3){
  rect(c,p.x-size,p.y-1,2*size+1,2,color)
  rect(c,p.x-1,p.y-size,2,2*size,color)
  rect(c,p.x-1,p.y-1,2,2,'#ffffed')
}
function ellipse(c:Ctx,p:Point,w:number,h:number,color:string,stroke=0){
  c.beginPath();c.ellipse(round(p.x),round(p.y),w,h,0,0,2*pi)
  if(stroke){c.strokeStyle=color;c.lineWidth=stroke;c.stroke()}
  else{c.fillStyle=color;c.fill()}
}
function line(c:Ctx,p:Point,q:Point,color:string,width=2){
  const n=Math.ceil(Math.max(Math.abs(p.x-q.x),Math.abs(p.y-q.y))/Math.max(1,width*.5))
  if(!n)return
  c.fillStyle=color
  for(let i=0;i<=n;i++)c.fillRect(round(p.x+(q.x-p.x)*i/n-width/2),round(p.y+(q.y-p.y)*i/n-width/2),width,width)
}
function label(c:Ctx,text:string,x:number,y:number,size:number,color='#ffffff'){
  c.font=size+'px Jersey';c.textAlign='center';c.textBaseline='middle'
  c.lineJoin='round';c.lineWidth=Math.max(3,round(size/5));c.strokeStyle='#06091b';c.fillStyle=color
  c.strokeText(text,round(x),round(y));c.fillText(text,round(x),round(y))
}
function diamond(c:Ctx,x:number,y:number,r:number,color:string){
  for(let i=1-r;i<r;i++){
    const half=r-Math.abs(i)
    rect(c,x-half,y+i,half*2,1,color)
  }
}
function height(u:Unit){
  return u.champ?96:u.kind==='soldier'?49:u.kind==='caster'?45:u.kind==='core'?181:155
}
const seeds=Array.from({length:300},(_,i)=>(Math.sin(i*138.956+13.45)*1428.24%1+1)%1)
export class Painter {
  private world!:CachedWorld|World
  private onResize=()=>this.resize()
  async setup(forceCache=false){
    let target=document.getElementById('world') as HTMLCanvasElement
    if(forceCache){
      // A canvas that acquired WebGL can't be rebound to a 2D context.
      window.removeEventListener('resize',this.onResize)
      const fresh=target.cloneNode(false) as HTMLCanvasElement
      delete fresh.dataset.render
      target.replaceWith(fresh)
      target=fresh
    }
    if(forceCache||useCache()){
      const cache=new CachedWorld(target,forceCache)
      await cache.load()
      this.world=cache
      target.dataset.render='cached'
    }else{
      const {World}=await import('./world/view')
      this.world=new World(target)
      target.dataset.render='high'
    }
    this.resize()
    window.addEventListener('resize',this.onResize)
    // A restored 2D overlay loses its pixel ratio and camera transforms.
    this.c.canvas.addEventListener('contextrestored',this.onResize)
    this.m.canvas.addEventListener('contextrestored',this.onResize)
  }
  c=getCanvas('arena')
  m=getCanvas('map')
  private speed=0
  private cx=688
  private cy=384
  private scale=1
  private focus=0
  camera=0
  t=0
  hover?:Unit
  preview?:{id:number;target:Point;aiming:boolean}
  reset(){this.t=this.camera=this.speed=this.focus=0;this.hover=undefined}
  private resize(){
    const w=innerWidth,h=innerHeight,dpr=Math.min(2,devicePixelRatio||1)
    this.scale=Math.max(w/1650,Math.min(w/1320,h/768),h/1100)
    const horizontal=w/this.scale,vertical=h/this.scale
    this.cx=horizontal/2;this.cy=vertical/2
    this.world.resize(w,h,dpr,this.cx,this.cy)
    this.c.canvas.width=w*dpr;this.c.canvas.height=h*dpr
    this.c.setTransform(dpr*this.scale,0,0,dpr*this.scale,0,0)
    this.m.canvas.width=416*dpr;this.m.canvas.height=288*dpr
    this.m.setTransform(2*dpr,0,0,2*dpr,0,0)
  }
  screen(p:Point,h=0):Point{
    return {x:this.cx+p.x+p.y-this.focus,y:this.cy+(p.y-p.x+this.focus)*slope-h}
  }
  unproject(e:MouseEvent){
    const x=e.clientX/this.scale-this.cx,y=(e.clientY/this.scale-this.cy)/slope
    return {x:(x-y)/2+this.focus,y:(x+y)/2}
  }
  hit(game:Match,p:Point){
    const at=this.screen(p)
    return game.units.filter(u=>u.team===-1&&!u.dead).sort((a,b)=>Number(a.building)-Number(b.building)).find(u=>{
      const pos=this.screen(u),h=height(u)
      return Math.abs(pos.x-at.x)<(u.champ?38:u.building?51:23)&&at.y>pos.y-h-7&&at.y<pos.y+(u.building?25:12)
    })
  }
  // Draw in lane coordinates so diagonal strikes keep their true width.
  private trace(u:Unit,w:ReturnType<typeof footprint>){
    const c=this.c,p=this.screen(u)
    c.transform(1,-slope,1,slope,p.x,p.y)
    c.rotate(Math.atan2(w.target.y-u.y,w.target.x-u.x))
    const length=dist(u,w.target), radius=w.trail||w.radius
    c.beginPath()
    if(w.trail){
      c.arc(0,0,radius,pi/2,pi*1.5)
      c.arc(length,0,radius,-pi/2,pi/2)
    }else c.arc(length,0,radius,0,2*pi)
    c.closePath()
    return {length,radius}
  }
  private showAim(u:Unit){
    const {id,target,aiming}=this.preview!
    const c=this.c, shape=footprint(u,id,target)
    const p=this.screen(u), q=this.screen(shape.target)
    c.save()
    if(u.hero===0&&id===3){
      // The wave covers the full lane even when cast from its edge.
      const first=this.screen({x:u.x,y:-shape.trail})
      c.transform(1,-slope,1,slope,first.x,first.y)
      c.beginPath()
      c.rect(0,0,shape.target.x-u.x,2*shape.trail)
    }else this.trace(u,shape)
    c.fillStyle='#29eaff24';c.fill()
    c.lineWidth=3;c.strokeStyle=aiming?cyan:'#e7faff'
    c.setLineDash([12,6]);c.stroke()
    c.restore()
    if(dist(u,shape.target)>0){
      line(c,p,q,'#a5ffff99',2)
      diamond(c,q.x,q.y,11,'#051834')
      diamond(c,q.x,q.y,8,cyan)
      diamond(c,q.x,q.y,4,'#fffedb')
    }
  }
  private warning(g:Match){
    const w=g.threat!
    const c=this.c, u=g.rival, p=this.screen(u), end=this.screen(w.target)
    const progress=1-w.time/w.total
    const ready=g.beat&&g.counterReady&&!g.player.dead
    const color=ready?gold:red
    c.save()
    const {length,radius}=this.trace(u,w)
    c.fillStyle='#f71a403b';c.fill()
    c.lineWidth=5;c.strokeStyle='#210925cd';c.stroke()
    c.lineWidth=2.5;c.strokeStyle='#ff645e';c.stroke()
    c.clip()
    c.lineWidth=3;c.strokeStyle='#ff7f693b'
    c.beginPath()
    for(let i=-radius*2;i<length+radius*2;i+=19){
      c.moveTo(i-radius*.35,-radius);c.lineTo(i+radius*.35,radius)
    }
    c.stroke()
    c.fillStyle='#fe293427'
    if(w.trail)c.fillRect(-radius,-radius,(length+radius*2)*progress,2*radius)
    else{
      c.beginPath();c.arc(length,0,progress*radius,0,2*pi);c.fill()
    }
    c.restore()
    if(length>0){
      const n=dir(p,end)
      for(let i=0;i<3;i++){
        const v=offset(p,n,dist(p,end)*((i+progress*3)%3)/3)
        diamond(c,v.x,v.y,5,'#ff8166')
        diamond(c,v.x,v.y,2,'#fff0c4')
      }
    }
    const y=Math.max(40,p.y-156)
    const x=clamp(p.x,95,2*this.cx-95)
    if(p.x>-40&&p.x<this.cx*2+40){
      rect(c,x-52,y-5,104,10,'#12091d')
      rect(c,x-50,y-3,100*(1-progress),6,color)
      label(c,ready?'COUNTER!':u.spells[w.id].name,x,y-18,ready?26:21,color)
    }
    for(let i=0;i<9;i++){
      const a=i*2*pi/9+progress*2, r=75-progress*44
      const x=p.x+r*Math.cos(a), y=p.y-37+r*.73*Math.sin(a)
      diamond(c,x,y,5,color)
      diamond(c,x,y,2,'#fff5d2')
    }
  }
  private aura(u:Unit,p:Point){
    const c=this.c, t=this.t
    if(u.rally>0){
      ellipse(c,p,27,13,cyan,2)
      for(let i=0;i<3;i++){
        const a=t*3+i*2*pi/3
        diamond(c,p.x+Math.cos(a)*26,p.y+Math.sin(a)*12,4,'#ecffff')
      }
    }
    if(u.hero===2&&u.shield>0){
      for(let i=0;i<12;i++){
        const a=t*1.7+i*pi/6
        const x=p.x+51*Math.cos(a),y=p.y+23*Math.sin(a)-14
        diamond(c,x,y,8,'#326637')
        diamond(c,x,y-3,6,'#beff45')
        diamond(c,x,y-5,3,'#ffffbb')
      }
    }
    if(u.hero===1&&u.dash){
      const n=dir(u,u.dash.dest,u.face)
      for(const sign of [-1,1]){
        const side=offset(u,{x:n.y,y:-n.x},sign*21)
        const head=this.screen(side,21),tail=this.screen(offset(side,n,-83),21)
        line(c,head,tail,'#fe314a75',9)
        line(c,head,tail,'#ffcf9b',3)
        glow(c,head.x,head.y,25,red)
      }
    }
    if(u.cast?.id===0&&u.hero===0){
      const n=dir(u,u.cast.target)
      const charge=1-u.cast.time/u.cast.total
      for(const sign of [-1,1]){
        const side=offset(u,{x:n.y,y:-n.x},sign*29)
        const end=this.screen(offset(side,n,430),6)
        line(c,this.screen(side,6),end,'#ffe08d85')
      }
      glow(c,p.x,p.y-48,38+charge*42,gold,.65)
    }
  }
  private revealHero(u:Unit){
    if(u.dead)return
    const c=this.c
    const jump=u.dash&&u.hero===2?55*Math.sin(pi*u.dash.time/u.dash.duration):0
    const p=this.screen(u,49+jump)
    // Only cut back the effects canvas. The hero, shadows and bridge are on
    // the world layer underneath, regardless of which renderer is active.
    c.save()
    c.translate(p.x,p.y);c.scale(1,1.35)
    const mask=c.createRadialGradient(0,0,19,0,0,61)
    mask.addColorStop(0,'#000d')
    mask.addColorStop(.48,'#000a')
    mask.addColorStop(1,'#0000')
    c.globalCompositeOperation='destination-out'
    c.fillStyle=mask
    c.fillRect(-62,-62,124,124)
    c.restore()
  }
  draw(g:Match,dt:number,paused:boolean){
    if(!paused){
      this.t+=dt
      const x=g.player.x
      const margin=Math.min(208,this.cx*.32)
      let goal=clamp(Math.sign(x)*Math.max(0,Math.abs(x)-margin)*1.19,-770,770)
      if(this.cx<410){
        // Frame the duel in portrait, keeping the player inside the safe margin
        // when the rival runs all the way back to base.
        const playerX=x+g.player.y, rivalX=g.rival.x+g.rival.y
        const lead=Math.min(this.cx-80,190)
        const center=g.rival.dead?playerX:(playerX+rivalX)/2
        goal=clamp(clamp(center,playerX-lead,playerX+lead),-770,770)
      }
      const delta=this.camera-goal
      const a=this.speed+9*delta,decay=Math.exp(-9*dt)
      this.camera=goal+(delta+a*dt)*decay
      this.speed=(this.speed-9*a*dt)*decay
    }
    const c=this.c,t=this.t
    const shake=paused?0:g.shake
    this.focus=this.camera+shake*Math.cos(159*t)
    this.world.draw(g,paused?0:dt,t,this.focus)
    c.clearRect(0,0,this.cx*2,this.cy*2)
    if(g.threat)this.warning(g)
    if(this.preview)this.showAim(g.player)
    for(const u of g.units){
      if(u.dead)continue
      const p=this.screen(u)
      if(u.champ||u.rally>0)this.aura(u,p)
      if(u.building&&(this.hover===u||u.focus===g.player)&&!g.protected(u)){
        c.save();c.setLineDash([8,7]);ellipse(c,p,u.range*1.414,u.range*.766,tint(u.team)+'bf',2);c.restore()
        if(u.focus===g.player)line(c,this.screen(u,88),this.screen(g.player,32),'#ff463745')
      }
      if(u.cast?.id===6){
        for(let j=0;j<4;j++)ellipse(c,this.screen(u,((t*95+j*34)%136)),48,21,'#65eeffab',2)
        glow(c,p.x,p.y-48,64,cyan,.4,128)
      }
    }
    for(const e of g.effects)if(['crack','target','move','ring'].includes(e.kind))this.effect(e)
    const visible=g.units.filter(u=>!u.dead).sort((a,b)=>a.y-a.x-b.y+b.x)
    for(const s of g.shots){
      const p=this.screen(s.p,s.height),q=this.screen(s.to,s.to.building?64:s.to.champ?40:21)
      const n=dir(p,q)
      const r=s.from.building?8:s.from.champ?6:4
      for(let i=5;i>0;i--){
        const pos=offset(p,n,-i*r*.9)
        c.globalAlpha=(6-i)*.13;diamond(c,pos.x,pos.y,r-Math.floor(i/2),s.color)
      }
      c.globalAlpha=1;glow(c,p.x,p.y,5*r,s.color,.75)
      diamond(c,p.x,p.y,r+1,s.color);diamond(c,p.x,p.y,r-2,'#fffeda')
    }
    for(const e of g.effects)if(!['crack','target','move','ring','hit'].includes(e.kind))this.effect(e)
    for(const w of g.waves){
      c.save();c.globalAlpha=.8
      for(let j=-130;j<=130;j+=4){
        const v=Math.sin(j*.04+t*10)
        const p=this.screen({x:w.x+v*6,y:j})
        if(j%10===0)glow(c,p.x,p.y-30,69,gold,.27)
        const h=51+v*11+seeds[j+130]*8
        rect(c,p.x-3,p.y-h,7,h,'#f78e1ccc')
        rect(c,p.x-3,p.y-h,7,h*.54,'#ffcf34')
        rect(c,p.x-3,p.y-h-6,7,16,'#fff8bc')
        dot(c,{x:p.x-8,y:p.y-h-14-seeds[j+130]*17},gold)
      }
      c.restore()
    }
    if(g.waves.length||g.effects.some(e=>e.kind==='beam')){
      this.revealHero(g.player)
      this.revealHero(g.rival)
    }
    for(const u of visible)this.bar(g,u)
    for(const e of g.effects)if(e.kind==='hit'&&e.age>=0)this.effect(e)
    if(!g.player.dead&&g.player.hp/g.player.maxHP<.25){
      const edge=c.createRadialGradient(this.cx,this.cy,Math.min(this.cx,this.cy)*.48,this.cx,this.cy,Math.hypot(this.cx,this.cy))
      edge.addColorStop(0,'#ee144000');edge.addColorStop(1,'#dd092f69')
      c.fillStyle=edge;c.fillRect(0,0,this.cx*2,this.cy*2)
    }
    this.minimap(g)
  }
  bar(g:Match,u:Unit){
    const c=this.c,hero=u.champ,building=u.building
    const color=u===g.player?green:tint(u.team)
    const w=hero?104:building?96:42,h=hero?9:building?8:5
    const p=this.screen(u,height(u)+h+(hero?15:building?14:8))
    const x=round(p.x-w/2),y=round(p.y)
    if(building&&g.protected(u))label(c,'LOCKED',p.x,y-15,18,gold)
    if(hero){
      label(c,u.name,p.x,y-15,23)
      if(u===g.player){
        const cy=y-44+round(2*Math.sin(this.t*4))
        for(let i=0;i<5;i++)rect(c,p.x-10+i*2,cy+i*2,20-i*4,3,'#072f2b')
        for(let i=0;i<4;i++)rect(c,p.x-8+i*2,cy+i*2,16-i*4,2,i?green:'#e1ffb1')
      }
      rect(c,x-24,y-4,23,23,'#030714')
      rect(c,x-22,y-2,20,19,'#edbd64')
      rect(c,x-20,y,17,15,'#151a2b')
      label(c,String(u.lvl),x-12,y+8,19,'#fff4bd')
    }
    rect(c,x-2,y-2,w+4,h+(hero?10:4),'#040715')
    rect(c,x,y,w,h,'#381d37')
    const fill=Math.ceil(w*u.hp/u.maxHP)
    const lastHit=!hero&&!building&&u.team===-1&&u.hp<=Math.round(g.player.ad*100/(100+u.armor))
    rect(c,x,y,fill,h,lastHit?gold:color)
    if(lastHit)diamond(c,x+w+7,y+2,5,gold)
    if(u.rally>0&&u.shield>0)rect(c,x,y+h+1,w*u.shield/105,3,'#c2ffff')
    rect(c,x,y,fill,2,'#ffffff73')
    rect(c,x,y+h-2,fill,2,'#02071f50')
    if(hero||building)for(let i=1;i<10;i++)rect(c,x+w*i/10,y,1,h,'#0c10277a')
    if(hero){
      rect(c,x,y+h+2,w,4,'#19375b')
      rect(c,x,y+h+2,w*u.mp/u.maxMP,4,'#379eff')
      if(u.shield>0)rect(c,x,y,w*u.shield/280,3,'#efffff')
    }
    if(u.stun>0)label(c,'STUN',p.x,y-(hero?41:13),18,gold)
  }
  effect(e:FX){
    const c=this.c, k=e.age/e.duration, a=1-k, color=e.color
    c.save();c.globalAlpha=Math.min(1,a*2)
    const p=this.screen(e.p),q=this.screen(e.q), r=e.size
    switch(e.kind){
      case 'rally':case 'counter': {
        const counter=e.kind==='counter'
        const spread=1-a**4, radius=spread*r*Math.SQRT2
        ellipse(c,p,radius,radius*slope,color+'19')
        ellipse(c,p,radius,radius*slope,color,3)
        // Twin rows of interlocking songket diamonds open on the downbeat.
        for(let i=0;i<32;i++){
          const angle=i*pi/16+k*.32
          const n={x:Math.cos(angle),y:slope*Math.sin(angle)}
          const center=offset(p,n,radius)
          const short=offset(p,n,radius*(.9-seeds[i]*.07))
          const size=round((i%2?8:15)*a)+1
          diamond(c,center.x,center.y,size,color)
          diamond(c,center.x,center.y,size-3,'#122445')
          diamond(c,center.x,center.y,size-6,'#fffad1')
          dot(c,short,'#fffad1',4)
        }
        if(counter){
          p.y-=40;q.y-=40
          glow(c,q.x,q.y,140,color,a*.95)
          line(c,p,q,'#ffb31c6b',round(a*23)+1)
          line(c,p,q,'#fffbde',round(a*6)+1)
          for(let i=0;i<12;i++){
            const theta=i*pi/6+.26, n={x:Math.cos(theta),y:Math.sin(theta)}
            line(c,offset(q,n,spread*45),offset(q,n,spread*(90+seeds[i]*50)),i%2?gold:'#fffde3',round(5*a)+1)
          }
        }
        break
      }
      case 'finish': {
        const lift=1-a**3
        glow(c,p.x,p.y-50,r,color,a,205)
        for(let i=-4;i<=4;i++){
          const x=p.x+i*9*a
          const h=lift*(320-Math.abs(i)*38)
          rect(c,x,p.y-h,Math.ceil(10*a),h,i===0?'#fffce7':color+'85')
        }
        for(let i=0;i<24;i++){
          const x=p.x+(seeds[i]-.5)*lift*185
          const y=p.y-k*(seeds[i+3]*250+72)
          diamond(c,x,y,6,color);diamond(c,x,y,3,'#fffce4')
        }
        break
      }
      case 'move':case 'target':
        ellipse(c,p,r*(.34+a),r*(.34+a)*.5,color,2)
        for(let i=0;i<4;i++){
          const theta=pi/2*i
          const n={x:Math.cos(theta),y:.5*Math.sin(theta)}
          line(c,offset(p,n,6+a*28),offset(p,n,14+a*28),color,4)
        }
        break
      case 'ring':case 'foam':case 'level': {
        const radius=(1-a**3)*r*1.4
        ellipse(c,p,radius,radius*slope,color+'34')
        ellipse(c,p,radius,radius*slope,color,4)
        for(let i=0;i<40;i++){
          const theta=pi*2*i/40+k*.38
          const pos={x:p.x+radius*Math.cos(theta),y:p.y+slope*radius*Math.sin(theta)-k*seeds[i]*37}
          if(e.kind==='foam'){
            const size=4+seeds[i]*10
            ellipse(c,pos,size,size,'#81f2ff99')
            ellipse(c,pos,size,size,'#fffed8',2)
          }else dot(c,pos,color,3)
        }
        if(e.kind==='level')label(c,'LEVEL UP!',p.x,p.y-195-k*25,27,gold)
        break
      }
      case 'burst':
        p.y-=23
        glow(c,p.x,p.y,r*1.2,color,a*.88)
        for(let i=0;i<20;i++){
          const theta=i*pi*.1
          const d=r*(.25+seeds[i])*Math.sqrt(k)
          rect(c,p.x+d*Math.cos(theta),p.y+d*Math.sin(theta)+k*k*r*.35,3*a+1,4,i%3?color:'#fffce3')
        }
        break
      case 'crack': {
        const spoke=p.x===q.x&&p.y===q.y
        const v=dir(e.p,e.q)
        for(let j=0;j<(spoke?13:6);j++){
          const n=spoke?{x:Math.cos(j*.49),y:Math.sin(j*.49)}:v
          let prev=p
          for(let i=1;i<Math.min(11,k*44+1);i++){
            const off=spoke?seeds[i+j]*24-12:(j-2.5)*r*.38+seeds[i+j]*26-13
            const next=this.screen(offset(offset(e.p,n,i*.1*(spoke?r:Math.hypot(e.p.x-e.q.x,e.p.y-e.q.y))),{x:n.y,y:-n.x},off))
            line(c,prev,next,'#170e1a',8);line(c,prev,next,color,3)
            if(i%3===0)glow(c,next.x,next.y,22,color,.45)
            prev=next
          }
        }
        break
      }
      case 'blink':case 'beam':case 'slash': {
        const beam=e.kind==='beam',blink=e.kind==='blink'
        p.y-=beam?42:28;q.y-=beam?42:28
        if(beam||blink){
          line(c,p,q,color+'55',round((beam?29:19)*a)+2)
          line(c,p,q,color,round((beam?13:6)*a)+1)
          line(c,p,q,'#fffbee',round(6*a)+1)
          for(let i=0;i<23;i++){
            const pos={x:p.x+(q.x-p.x)*i/22,y:p.y+(q.y-p.y)*i/22}
            if(beam){
              glow(c,pos.x,pos.y,41,color,.18)
              const twist=Math.sin(i*.67-k*9)*23*a
              rect(c,pos.x-5,pos.y+twist,11,5,'#fff5c8')
              rect(c,pos.x-4,pos.y-twist,9,6,'#ff993b')
            }
            pos.y+=k*(seeds[i]-.5)*88;dot(c,pos,color,3)
          }
        }else{
          const angle=Math.atan2(q.y-p.y,q.x-p.x)
          const radius=Math.hypot(p.y-q.y,p.x-q.x)
          for(let i=0;i<30;i++){
            const theta=angle-1.1+k+i*.05
            const size=Math.ceil(Math.sin(pi*i/30)*r*.23)+1
            rect(c,p.x+Math.cos(theta)*radius,p.y+Math.sin(theta)*radius,size,size,i%5?color:'#ffffff')
          }
        }
        break
      }
      case 'hit':label(c,e.label,p.x+10,p.y-r-32*k,23,color);break
    }
    c.restore()
  }
  minimap(g:Match){
    const c=this.m
    const map=(u:Point)=>({x:round(104+u.x*.106+u.y*.074),y:round(72-u.x*.068+u.y*.096)})
    rect(c,0,0,208,144,'#071d30')
    for(let i=0;i<100;i++){
      const x=seeds[i]*208,y=seeds[i+10]*144
      rect(c,x,y,seeds[i+22]*21,3,i%2?'#0d3144':'#0a283d')
      if(Math.abs(x*.65-y)>39){
        rect(c,x,y,14,10,'#133e40')
        rect(c,x+3,y-3,11,8,'#185054')
      }
    }
    const path=(a:Point,b:Point,w:number,col:string)=>line(c,a,b,col,w)
    const sw={x:8,y:134},ne={x:200,y:10}
    path({x:0,y:1},{x:208,y:137},17,'#0c516a')
    path({x:0,y:1},{x:208,y:137},8,'#0c7694')
    path(sw,ne,23,'#101526')
    path(sw,ne,20,'#64748a')
    path(sw,ne,17,'#3b465f')
    path(sw,ne,2,'#a19982')
    const center=map({x:this.camera,y:0})
    c.strokeStyle='#ccf5ff95';c.lineWidth=1.4
    c.strokeRect(center.x-42,center.y-29,84,58)
    for(const u of g.units.filter(u=>!u.dead).sort((a,b)=>Number(a.champ)-Number(b.champ))){
      const p=map(u),color=tint(u.team)
      if(u.champ){
        const col=u===g.player?green:color
        ellipse(c,p,10,10,'#060b17')
        ellipse(c,p,9,9,col)
        const portrait=sprites['heroes'+u.hero]
        if(!portrait)continue
        c.save();c.beginPath();c.arc(p.x,p.y,7,0,pi*2);c.clip()
        c.drawImage(portrait,p.x-7,p.y-7,14,14);c.restore()
      }else if(u.building){
        const r=u.kind==='core'?9:6
        diamond(c,p.x,p.y,r+2,'#0a0a1d');diamond(c,p.x,p.y,r,color);diamond(c,p.x,p.y,r-4,'#fff9d6')
      }else{
        rect(c,p.x-3,p.y-3,6,6,'#000923');rect(c,p.x-2,p.y-2,4,4,color)
      }
    }
  }
}
