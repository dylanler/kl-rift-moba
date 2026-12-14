import { dist, offset, slope, type Point } from './data'
import type { Match } from './game'

export const movementKeys=new Set(['arrowup','arrowleft','arrowdown','arrowright','i','j','k','l'])

export function autoTarget(game:Match):Point{
  const p=game.player
  if(p.force&&!p.force.dead)return p.force
  return game.enemies(p).sort((a,b)=>dist(p,a)-dist(p,b))[0]||offset(p,{x:1,y:0},300)
}

// A short drag steers the spell relative to the hero, even while the camera pans.
export class SkillGesture {
  dx=0
  dy=0
  dragged=false
  constructor(readonly spell:number,readonly pointerId:number,private start:Point,private time:number){}
  move(p:Point){
    this.dx=p.x-this.start.x
    this.dy=p.y-this.start.y
    if(this.aiming)this.dragged=true
  }
  get aiming(){return Math.hypot(this.dx,this.dy)>=12}
  preview(now:number){return this.dragged||now-this.time>=230}
  target(game:Match):Point{
    if(!this.aiming)return autoTarget(game)
    const x=this.dx*2, y=this.dy*2/slope
    return {x:game.player.x+x-y,y:game.player.y+x+y}
  }
  release(game:Match,now:number){
    // Returning to the center or lifting after reading a tooltip cancels.
    if(this.aiming||!this.preview(now))game.use(game.player,this.spell,this.target(game))
  }
}
