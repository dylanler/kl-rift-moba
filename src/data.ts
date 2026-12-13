export type Team = 1 | -1
export interface Point { x: number; y: number }
export const slope = 221 / 408
export const end = 820
export const bound = 117
export const keys = ['Q','W','E','R','D','F']
export const cyan = '#47eeff', red = '#ff5268', gold = '#ffcf48', green = '#53ff95'
export const tint = (team: Team) => team === 1 ? cyan : red
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export const dir = (a: Point, b: Point, fallback = 1): Point => {
  const d = dist(a,b)
  return d < 1 ? { x: fallback, y: 0 } : { x: (b.x-a.x)/d, y: (b.y-a.y)/d }
}
export const offset = (a: Point, n: Point, amount: number): Point => ({ x:a.x+n.x*amount, y:a.y+n.y*amount })
export const timeString = (seconds:number) => [Math.floor(seconds/60),Math.floor(seconds%60)].map(x=>String(x).padStart(2,'0')).join(':')
export interface Skill { name:string; mana:number; cd:number; text:string; color:string }
const skill = (name:string,mana:number,cd:number,text:string,color=gold):Skill => ({name,mana,cd,text,color})
const summons = [
  skill('Flash',0,30,'Blink a short distance toward your cursor.'),
  skill('Sprint',0,24,'Gain 65% movement speed for 5 seconds.',cyan)
]
export const heroes = [
  { name:'Zara', alias:'Teh Tarik', role:'Arcane Mage', color:gold, hp:1080, mp:620, ad:62, ap:48, armor:24, mr:30, as:.86, ms:320, range:192, skills:[
    skill('Tarik Lance',50,4,'Channel a piercing tea beam for 0.45s. Deals 150 + 110% AP magic damage.'),
    skill('Buih Nova',65,9,'Burst into foam, dealing 110 + 70% AP damage and stunning nearby foes for 1.5s.',cyan),
    skill('Kopi Dash',40,7,'Blink toward your cursor and gain 65% movement speed for 2.5s.'),
    skill('Teh Tarik Tsunami',100,32,'Flood the lane with a golden wave for 320 + 150% AP damage and a brief stun.'),
    ...summons
  ]},
  { name:'Haziq', alias:'Myvi', role:'Cyber Assassin', color:red, hp:1230, mp:510, ad:85, ap:0, armor:34, mr:32, as:1.18, ms:362, range:68, skills:[
    skill('High-Beam Slash',35,3.8,'Cut through foes in front for 95 + 135% AD damage.',red),
    skill('Double-Signal Blink',45,9,'Blink toward your cursor. Recast once within 3s for free.',cyan),
    skill('Turbo Drift',55,7,'Drift through enemies for 100 + 90% AD damage. Gain speed for 2s.',red),
    skill('King of the Road',100,29,'Charge unstoppably, then crash for 320 + 160% AD area damage and a stun.',red),
    ...summons
  ]},
  { name:'Mei', alias:'Durian', role:'Juggernaut', color:'#c2fe49', hp:1490, mp:470, ad:79, ap:0, armor:52, mr:42, as:.86, ms:303, range:70, skills:[
    skill('Musang King Smash',40,4,'Shatter the ground in a line for 90 + 130% AD damage.','#ffa13a'),
    skill('Thorny Shield',55,10,'Block 280 damage for 4s. Return 35% of incoming basic attack damage.','#a5ff57'),
    skill('Pasar Slam',50,7,'Leap forward. Deal 90 + 85% AD damage and stun for 1 second.','#ff9e38'),
    skill('Raja Buah Cataclysm',90,30,'Crush all nearby enemies for 300 + 160% AD damage. Stun for 2 seconds.','#c6ff4b'),
    ...summons
  ]}
]
export const items = [
  {name:'Teh Tarik', price:220, text:'+35 AP  •  +3 mana per second'},
  {name:'Roti Canai', price:250, text:'+180 HP  •  +4 health per second'},
  {name:'Durian Musang King',price:420,text:'+36 armor  •  +24 magic resist'},
  {name:'Keris Blade',price:480,text:'+35 AD  •  +0.20 attack speed'}
]
export const skillImage = (hero:number,i:number)=> 'skills'+(i<4 ? 4*hero+i : 8+i)
