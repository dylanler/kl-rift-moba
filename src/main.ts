import './style.css'
import { Sound } from './sound'
import { Painter,loadAssets } from './render'
import { Match } from './game'
import { cyan, gold, heroes, items, keys, skillImage, timeString, clamp, offset, type Point, end } from './data'
import { icon, logo } from './icons'

const el=(id:string)=>document.getElementById(id)!
const html=(id:string,s:string)=>{el(id).innerHTML=s}
const txt=(id:string,s:string|number)=>{if(el(id).textContent!==String(s))el(id).textContent=String(s)}
const img=(name:string)=>'<img alt="" src="/art/'+name+'.png" draggable="false">'
const button=(id:string,content:string,desc='')=>`<button id="${id}" class="metal small" ${desc?'aria-label="'+desc+'"':''}>${content}</button>`
const sound=new Sound(), view=new Painter()
let game:Match
let mode:'menu'|'heroes'|'shop'|'controls'|'results'|''=''
let uiScale=1, pointer:Point|undefined, mouse:PointerEvent|undefined
const arena=el('arena')
const held=new Map<string,number>()
const stats=['AD','AP','Armor','MR','AS','MS']
const statName=['Attack damage','Ability power','Armor','Magic resist','Attack speed','Movement speed']
const statIcons=['sword','star','shield','shield','speed','boot']
const statColors=['#ff8350','#d993ff','#ffce6e','#70ceff','#ffe394','#67f8e9']
const overlay=el('overlay')
const tip=el('tip')
const coarsePointer=matchMedia('(pointer:coarse)')
function resize(){
  const hud=el('hud')
  const portrait=innerWidth<innerHeight
  const compact=portrait||innerWidth<1060||innerHeight<590
  hud.classList.toggle('compact',compact)
  hud.classList.toggle('portrait',portrait)
  uiScale=compact?Math.min(innerWidth/(portrait?520:980),innerHeight/(portrait?750:480)):Math.min(innerWidth/1376,innerHeight/740)
  hud.style.width=innerWidth/uiScale+'px'
  hud.style.height=innerHeight/uiScale+'px'
  hud.style.transform='scale('+uiScale+')'
}
resize()
window.addEventListener('resize',resize)
html('logo',logo())
html('top',`<div class="metal"><span title="Kills / Deaths / Assists">${icon('swords',19,gold)}<b id="kda"></b></span><i></i><span title="Creep score">${icon('minion',18,'#f7d894')}<b id="cs"></b></span></div>`+button('audio',icon('sound',22),'Mute sound')+button('pause',icon('pause',20),'Pause game'))
html('commands',button('heroes',icon('swap',21)+' Heroes')+button('controls',icon('keys',21)+' Controls'))
el('commands').insertAdjacentHTML('beforebegin',`
  <button class="metal" id="beat" aria-label="Kompang • Rally your wave or counter on gold">
    <i aria-hidden="true"></i>
    <span><small id="beatKey"></small><strong id="beatAction"></strong></span>
    <em id="beatFill"></em>
  </button>
  <div id="cue">Move or cast to start</div>`)
const bars=['hp','mp'].map((id,i)=>`<div id="${id}" class="meter"><div id="${id}Fill"></div>${icon(i?'drop':'heart',14,i?'#b5efff':'#b3ffcb')}<span id="${id}Text"></span><em id="${id}Regen"></em></div>`).join('')
function init(hero:number){
  sound.reset()
  remaining=0
  game=new Match(hero,sound)
  for(const u of [game.player,game.rival]){
    u.inventory=[0,1];u.stats();u.hp=u.maxHP
  }
  view.reset();pointer=mouse=undefined
  arena.classList.remove('target')
  html('score',`<div class="metal">${img('heroes'+hero)}<span id="blueKills" class="kills"></span><span class="cross">${icon('swords',27,'#e2b969')}</span><span id="redKills" class="kills enemy"></span>${img('heroes'+game.rival.hero)}</div><div id="timer"></div>`)
  const abilities=keys.map((key,i)=>`<button class="ability ${i>=4?'summon':''}" data-spell="${i}" id="skill${i}" aria-label="${key} ${game.player.spells[i].name}">${img(skillImage(hero,i))}<div class="cool" id="cd${i}"></div><span class="key">${key}</span>${i<4?'<span class="mana">'+game.player.spells[i].mana+'</span>':''}</button>`).join('')
  const statBlock=stats.map((id,i)=>`<div data-stat="${i}">${icon(statIcons[i],18,statColors[i])}<span id="${id}"></span></div>`).join('')
  html('console',`<div id="profile" class="wing metal"><button id="portrait" aria-label="Select hero">${img('heroes'+hero)}<div id="xp"></div><div id="level"></div></button><div id="stats">${statBlock}</div></div>
    <div id="middle" class="metal"><div id="abilities">${abilities}</div>${bars}</div>
    <div id="bag" class="wing metal"><div id="slots"></div><div id="purse"><div id="money">${icon('coin',22)}<span id="balance"></span></div>${button('shop',icon('shop',17)+'Shop')}</div></div>`)
  el('portrait').onclick=()=>panel('heroes')
  el('shop').onclick=()=>panel('shop')
  for(let i=0;i<6;i++){
    const slot=el('skill'+i)
    slot.onclick=()=>{hideTip();cast(i)}
    slot.onmouseenter=()=>{
      const s=game.player.spells[i]
      showTip(slot,s.name+' ['+keys[i]+']',s.cd+'s cooldown'+(s.mana?'   •   '+s.mana+' mana':''),s.text)
    }
    slot.onmouseleave=hideTip
  }
  document.querySelectorAll<HTMLElement>('[data-stat]').forEach((slot,i)=>{
    slot.onmouseenter=()=>showTip(slot,statName[i],stats[i]+'   '+el(stats[i]).textContent,'')
    slot.onmouseleave=hideTip
  })
  inventory()
  panel('')
  updateHUD()
}
function inventory(){
  const p=game.player
  html('slots',Array.from({length:4},(_,i)=>`<button class="item" aria-label="${p.inventory[i]!=null?items[p.inventory[i]].name:'Empty item slot'}">${p.inventory[i]!=null?img('items'+p.inventory[i]):''}</button>`).join(''))
  el('slots').querySelectorAll('button').forEach((slot,i)=>{
    slot.onclick=()=>panel('shop')
    const item=items[p.inventory[i]]
    if(item)slot.onmouseenter=()=>showTip(slot,item.name,item.text,'Click to open the shop.')
    slot.onmouseleave=hideTip
  })
}
function showTip(slot:HTMLElement,name:string,sub:string,detail:string){
  if(mode)return
  tip.classList.toggle('drumTip',slot===el('beat'))
  tip.innerHTML='<strong>'+name+'</strong><div>'+sub+'</div>'+(detail?'<p>'+detail+'</p>':'')
  const box=slot.getBoundingClientRect()
  tip.style.left=clamp((box.left+box.width/2)/uiScale-137,10,innerWidth/uiScale-284)+'px'
  tip.style.display='block'
}
function hideTip(){tip.style.display='none'}
function updateBeat(){
  const remainingWave=Math.ceil(game.nextWave-game.elapsed)
  const canPlay=game.beat&&!game.player.dead
  const dueling=canPlay&&game.inDuel
  const counter=dueling&&game.counterReady
  const state=!canPlay?'spent':counter?'gold':dueling?'wait':'rally'
  const beat=el('beat')
  if(beat.dataset.state!==state)beat.dataset.state=state
  const key=coarsePointer.matches?'TAP':'SPACE'
  let caption=key+' / KOMPANG'
  let action=''
  if(game.player.dead){
    caption='KOMPANG'
    action='On respawn'
  }else if(!game.beat){
    caption='KOMPANG'
    action='Wave in '+remainingWave+'s'
  }else if(dueling){
    action=counter?'Counter!':'Wait for gold'
  }else{
    const count=game.rallyTargets().length
    action=count?'Rally ×'+count:'Find allies'
    if(game.started)caption=key+' / WAVE '+remainingWave+'s'
  }
  txt('beatKey',caption)
  txt('beatAction',action)
  const progress=dueling?game.threat!.time/game.threat!.total:game.waveProgress
  el('beatFill').style.transform='scaleX('+progress+')'
  if(el('cue').hidden!==game.started)el('cue').hidden=game.started
}
function updateHUD(){
  const p=game.player
  updateBeat()
  txt('kda',[p.kills,p.deaths,p.assists].join(' / '))
  txt('blueKills',p.kills);txt('redKills',game.rival.kills)
  txt('cs',p.cs);txt('timer',timeString(game.elapsed));txt('level',p.lvl)
  txt('balance','RM '+Math.floor(p.gold))
  el('xp').style.setProperty('--experience',(p.lvl===12?100:p.xp/p.needXP*100)+'%')
  ;[p.ad,p.ap,p.armor,p.mr,p.as.toFixed(2),Math.round(p.ms*(p.haste>0?1.65:1))].forEach((n,i)=>txt(stats[i],n))
  for(const id of ['hp','mp'] as const){
    const max=id==='hp'?p.maxHP:p.maxMP
    el(id+'Fill').style.width=100*p[id]/max+'%'
    txt(id+'Text',Math.ceil(p[id])+' / '+max)
    txt(id+'Regen','+'+(id==='hp'?p.regen:p.mpRegen).toFixed(1))
  }
  p.cds.forEach((v,i)=>{
    const again=i===1&&p.recast>0
    txt('cd'+i,again?'2×':v>0?Math.ceil(v):p.mp<p.spells[i].mana?'–':'')
    el('skill'+i).classList.toggle('free',again)
  })
  const msg=el('notice')
  msg.style.color=game.noticeColor
  txt('notice',game.noticeTime>0?game.notice:p.dead?'Respawn in '+Math.ceil(p.respawn):'')
  const c=p.cast
  el('channel').hidden=!c
  if(c){
    const label=c.id===6?'Recall':p.spells[c.id].name
    html('channel',`${label} &nbsp; ${c.time.toFixed(1)}<div class="meter"><div style="width:${(1-c.time/c.total)*100}%"></div></div>`)
  }
  if(game.winner&&!mode)panel('results')
}
function cast(i:number){
  if(mode)return
  const p=game.player
  // A tap on a skill leaves the arena, but a focused rival may still be moving.
  const locked=!mouse&&p.force&&!p.force.dead?p.force:undefined
  const target=view.hover||locked||pointer||game.enemies(p).sort((a,b)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(p.x-b.x,p.y-b.y))[0]||offset(p,{x:1,y:0},300)
  game.use(p,i,target)
}
const action=(id:string,name:string,alt=false)=>`<button class="action${alt?' alt':''}" id="${id}">${name}</button>`
function release(){game.release();held.clear()}
function panel(next:typeof mode){
  hideTip();release()
  mode=next
  if(next==='results')sound.finish()
  sound.pause(document.hidden||!!next&&next!=='results')
  overlay.hidden=!mode
  if(!mode){overlay.innerHTML='';return}
  const p=game.player
  let content=''
  const title=(title:string,sub='KL RIFT   /   SALOMA LANE')=>`<div class="eyebrow">${sub}</div><h1>${title}</h1>`
  if(mode==='heroes'){
    content=title('Choose your hero')+`<div class="choices">${heroes.map((h,i)=>`<button class="choice ${p.hero===i?'selected':''}" id="hero${i}">${img('heroes'+i)}<h2>${h.name}</h2><h3 style="color:${h.color}">“${h.alias}”</h3><span>${h.role}</span></button>`).join('')}</div>`+(game.started?'<p class="desc">Selecting a hero starts a fresh match.</p>':'<p class="desc">Move or cast to start the match.</p>')
  }
  if(mode==='menu')content=title('Game paused')+`<div class="actions">${action('resume','Resume')}${action('change','Heroes',true)}${action('restart','Restart',true)}</div>`
  if(mode==='results')content=title(game.winner===1?'Victory!':'Defeat',timeString(game.elapsed)+'  /  '+heroes[p.hero].name.toUpperCase())+`<h2>${p.kills} / ${p.deaths} / ${p.assists} &nbsp; • &nbsp; ${p.cs} CS</h2><div class="actions">${action('restart','Play again')}${action('change','Heroes',true)}</div>`
  if(mode==='controls')content=title('Controls')+`
    <p class="desc">Push with your wave. Break the red turret, then the core. Stand still to attack. A gold diamond marks a minion you can finish for RM.</p>
    <p class="desc beatGuide">One kompang beat per wave or respawn. Rally nearby minions for 6s of shields, speed and damage. Or wait for a nearby rival's windup to turn gold, then counter to interrupt, stun and heal. Sidestep red zones if you've spent your beat.</p>
    <div class="guide">
      <b>Space / Kompang</b><span>Rally or counter on gold</span>
      <b>Click or tap</b><span>Move or focus an enemy</span>
      <b>Hold WASD / arrows</b><span>Move in screen directions</span>
      <b>Q   W   E   R</b><span>Cast toward cursor • tap W for skill</span>
      <b>D   /   F</b><span>Tap D to Flash • F to Sprint</span>
      <b>B</b><span>Recall to base • 3s channel</span>
      <b>P   /   Shop</b><span>Buy or sell items</span>
      <b>Esc   /   M</b><span>Pause game • toggle audio</span>
    </div><p class="desc">Hover over skills for details. Click the minimap to move. Enemy structures focus you if you damage a hero in range.</p><div class="actions">${action('resume','Got it')}</div>`
  if(mode==='shop'){
    content=title('Mamak shop','RM '+Math.floor(p.gold)+' AVAILABLE')+`<div class="store">${items.map((v,i)=>`<button class="product" id="buy${i}" ${p.gold<v.price||p.inventory.length===4?'disabled':''}>${img('items'+i)}<div><h3>${v.name}</h3><p>${v.text}</p><span>Buy • RM ${v.price}</span></div></button>`).join('')}</div>
      <div class="desc">${p.inventory.length===4?'Inventory full. ':''}Click an owned item to sell for 70% of its price.</div>
      <div class="sale">${Array.from({length:4},(_,i)=>p.inventory[i]!=null?`<button class="item" id="sell${i}" title="Sell ${items[p.inventory[i]].name} for RM ${Math.floor(items[p.inventory[i]].price*.7)}">${img('items'+p.inventory[i])}</button>`:'<div class="item"></div>').join('')}</div><div class="actions">${action('resume','Back to lane')}</div>`
  }
  overlay.innerHTML=`<section class="dialog metal" role="dialog" aria-modal="true">${mode!=='results'?'<button class="close" aria-label="Close" id="close">'+icon('close',18)+'</button>':''}${content}</section>`
  const on=(id:string,fn:()=>void)=>{if(el(id))el(id).onclick=fn}
  on('resume',()=>panel(''))
  on('close',()=>panel(game.winner?'results':''))
  on('change',()=>panel('heroes'))
  on('restart',()=>init(p.hero))
  heroes.forEach((_,i)=>on('hero'+i,()=>init(i)))
  items.forEach((_,i)=>{
    on('buy'+i,()=>{game.buy(i);inventory();updateHUD();panel('shop')})
    on('sell'+i,()=>{game.sell(i);inventory();updateHUD();panel('shop')})
  })
}
function toggleSound(){
  sound.toggle()
  html('audio',icon(sound.muted?'muted':'sound',22))
  el('audio').setAttribute('aria-label',sound.muted?'Enable sound':'Mute sound')
}
el('audio').onclick=toggleSound
el('pause').onclick=()=>panel('menu')
el('controls').onclick=()=>panel('controls')
el('heroes').onclick=()=>panel('heroes')
el('beat').onpointerdown=e=>{
  if(!mode&&e.button===0){hideTip();game.drum()}
}
el('beat').onclick=e=>{if(!mode&&e.detail===0)game.drum()}
el('beat').onpointerenter=e=>{
  if(e.pointerType==='mouse')showTip(el('beat'),'Kompang [Space]','One beat per wave or respawn','Rally nearby minions for 6s of shielding, speed and damage. Or counter a rival on gold to interrupt, stun and heal.')
}
el('beat').onpointerleave=hideTip
overlay.onclick=e=>{if(e.target===overlay&&!game.winner)panel('')}
function aim(e:PointerEvent){
  mouse=e
  if(mode)return
  pointer=view.unproject(e)
  view.hover=view.hit(game,pointer)
  arena.classList.toggle('target',!!view.hover)
}
arena.onpointermove=e=>{aim(e)}
arena.onpointerdown=e=>{
  if(mode||e.button===1)return
  aim(e);game.order(pointer!,view.hover)
}
arena.onpointerleave=()=>{mouse=undefined;view.hover=undefined}
el('map').onpointerdown=e=>{
  if(mode)return
  const b=el('map').getBoundingClientRect()
  const x=(e.clientX-b.left)*208/b.width-104,y=(e.clientY-b.top)*144/b.height-72
  const d=.106*.096+.074*.068
  game.order({x:clamp((.096*x-.074*y)/d,-end,end),y:(.068*x+.106*y)/d})
}
window.addEventListener('contextmenu',e=>e.preventDefault())
window.addEventListener('pointerdown',()=>sound.unlock(),true)
window.addEventListener('keydown',e=>{
  const drum=e.code==='Space'||e.key===' '
  if(!mode&&drum)e.preventDefault()
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
  sound.unlock()
  const k=e.key.toLowerCase()
  if(k==='escape'){if(!game.winner)panel(mode?'':'menu');else panel('results');return}
  if(k==='m'){toggleSound();return}
  if(k==='p'&&!game.winner){panel(mode==='shop'?'':'shop');return}
  if(mode)return
  if(drum){
    game.drum()
    return
  }
  if(k==='w'||k==='d'){held.set(k,performance.now());return}
  if(k==='a'||k==='s'||k.startsWith('arrow')){
    game.started=true;game.input.add(k)
  }else if(k==='b')game.recall()
  else if(keys.includes(k.toUpperCase()))cast(keys.indexOf(k.toUpperCase()))
})
window.addEventListener('keyup',e=>{
  const k=e.key.toLowerCase()
  if(held.has(k)&&!game.input.has(k)&&performance.now()-held.get(k)!<175)cast(k==='w'?1:4)
  held.delete(k);game.input.delete(k)
})
function autoPause(){
  release()
  if(game.started&&!mode)panel('menu')
}
window.addEventListener('blur',autoPause)
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)autoPause()
  sound.pause(document.hidden||!!mode&&mode!=='results')
  last=performance.now()
})
let last=performance.now(),remaining=0
function frame(now:number){
  let dt=clamp((now-last)/1000,0,.1)
  last=now
  if(!mode&&!document.hidden){
    held.forEach((stamp,k)=>{
      if(now-stamp>=175){game.started=true;game.input.add(k)}
    })
    if(game.started)sound.start()
    if(game.impact>0){
      game.impact=Math.max(0,game.impact-dt)
      dt*=.3
    }
    remaining+=dt
    while(remaining>=1/60){game.step(1/60);remaining-=1/60}
    if(mouse)aim(mouse)
    updateHUD()
    sound.weather()
  }
  view.draw(game,dt,!!mode)
  requestAnimationFrame(frame)
}
init(0)
Promise.all([loadAssets(),view.setup()]).then(()=>{last=performance.now();requestAnimationFrame(frame)})
