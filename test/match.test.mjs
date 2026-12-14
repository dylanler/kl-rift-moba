import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

// Use the same TS module resolver as the app, without starting a listener.
const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, watch: null, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true }
})
const { Match, footprint } = await vite.ssrLoadModule('/src/game.ts')
const { keys, slope } = await vite.ssrLoadModule('/src/data.ts')
const { movementKeys, SkillGesture } = await vite.ssrLoadModule('/src/input.ts')
const { checkWebGL, checkBridge } = await vite.ssrLoadModule('/src/world/frame.ts')
const { Sound } = await vite.ssrLoadModule('/src/sound.ts')
await vite.close()

const aim = { x: 312, y: 0 }
function match(hero = 0) {
  const game = new Match(hero, new Sound())
  for (const unit of [game.player, game.rival]) {
    unit.inventory = [0, 1]
    unit.stats()
    unit.hp = unit.maxHP
  }
  return game
}
function tick(game, frames) {
  for (let i = 0; i < frames; i++) game.step(1 / 60)
}

test('rivals spend real gold on role items and respect the four slot limit', () => {
  for (const [hero, item, change] of [[0,3,20],[1,2,80]]) {
    const g = match(hero)
    g.started = true
    tick(g, 2)
    assert.deepEqual(g.rival.inventory, [0,1,item])
    assert.equal(Math.floor(g.rival.gold), change)
    g.rival.gold = 1000
    tick(g, 3)
    assert.equal(g.rival.inventory.length, 4)
    assert.equal(Math.floor(g.rival.gold), hero === 0 ? 580 : 750)
  }
})

test('a retreating rival can Flash through an incoming wave only off cooldown', () => {
  for (const ready of [true,false]) {
    const g = match()
    g.started = true
    const r = g.rival
    r.hp = 200
    r.cds[4] = ready ? 0 : 8
    const front = r.x - 95
    g.waves.push({from:g.player,x:front,sign:1,hit:new Set(),distance:310})
    tick(g, 1)
    assert.equal(r.x < front-63, ready)
    if (ready) assert.ok(r.cds[4] > 29)
  }
})

test('one beat rallies only nearby allies and renews at each wave', () => {
  const g = match()
  const group = g.rallyTargets()
  assert.equal(group.length, 3)
  group[0].x = -700
  g.drum()
  assert.equal(g.started, true)
  assert.equal(g.beat, false)
  assert.equal(group[0].shield, 0)
  assert.equal(group[1].shield, 105)
  assert.equal(g.rival.shield, 0)
  group[1].shield = 5
  g.drum()
  assert.equal(group[1].shield, 5)
  group[1].x = -690
  tick(g, 365)
  assert.equal(group[1].shield, 0)
  assert.equal(group[1].rally, 0)
  tick(g, 300)
  assert.equal(g.beat, true)
  assert.equal(g.nextWave, 24)
  g.beat = false
  tick(g, 780)
  assert.equal(g.beat, true)
  assert.equal(g.nextWave, 37)
})

test('an empty rally keeps the beat and death locks it until respawn', () => {
  const g = match()
  g.player.x = -780
  g.drum()
  assert.equal(g.started, false)
  assert.equal(g.beat, true)
  g.started = true
  g.player.hp = 0
  g.player.respawn = .5
  g.player.x = -200
  g.drum()
  assert.equal(g.beat, true)
  g.beat = false
  tick(g, 31)
  assert.equal(g.player.dead, false)
  assert.equal(g.beat, true)
})

test('both rivals commit to a marked attack and can be interrupted on gold', () => {
  for (const hero of [0, 1]) {
    const g = match(hero)
    g.started = true
    g.player.hp = 300
    tick(g, 115)
    assert.ok(g.inDuel)
    assert.ok(!g.counterReady)
    g.drum()
    assert.ok(g.beat)
    tick(g, 15)
    assert.ok(g.counterReady)
    const skill = g.threat.id
    const hp = g.player.hp
    g.drum()
    assert.ok(g.beat, 'slightly early input waits until the counter frame')
    tick(g, 8)
    assert.ok(!g.threat)
    assert.ok(g.rival.cds[skill] > 0)
    assert.ok(!g.beat)
    assert.ok(g.rival.stun > 0)
    assert.ok(g.player.hp > hp + 200)
    assert.ok(g.effects.some(e => e.kind === 'counter'))
    assert.ok(!g.rival.dash)
  }
})

test('pause clears buffered counter and the committed attack keeps its destination', () => {
  const g = match()
  g.started = true
  tick(g, 130)
  const { target, id } = g.threat
  assert.equal(id, 0)
  g.drum()
  g.release()
  g.player.x = -740
  tick(g, 34)
  assert.ok(!g.threat)
  assert.ok(g.beat)
  assert.ok(g.rival.cds[id] > 0)
  const strike = g.effects.find(e => e.kind === 'slash' && e.size === 61)
  assert.ok(Math.hypot(strike.q.x - target.x, strike.q.y - target.y) < .01)
})

test('buffered spells use the original aim once, and pause drops pending input', () => {
  const g = match()
  const p = g.player
  g.started = true
  p.cds[0] = .11
  const cursor = { ...aim }
  g.use(p, 0, cursor)
  cursor.x = -500
  assert.ok(!p.cast)
  tick(g, 8)
  assert.ok(p.cast.target.x > p.x)
  tick(g, 21)
  g.use(p, 2, aim)
  g.release()
  tick(g, 12)
  assert.equal(p.cds[2], 0)
  assert.equal(p.x, -207)
})

test('Haziq can buffer his free second blink out of a drift without spending mana twice', () => {
  const g = match(1)
  const p = g.player
  g.use(p, 1, aim)
  g.use(p, 2, aim)
  tick(g, 9)
  const mana = p.mp
  g.use(p, 1, { x: -600, y: 0 })
  tick(g, 7)
  assert.equal(p.recast, 0)
  assert.ok(p.cds[1] > 0)
  assert.ok(p.mp >= mana)
  assert.ok(p.x < -5)
})

test('restarting clears a pending counter, tempo and purchased items', () => {
  const previous = match()
  previous.buy(0)
  previous.started = true
  tick(previous, 130)
  previous.drum()
  const fresh = match()
  tick(fresh, 60)
  assert.equal(fresh.elapsed, 0)
  assert.equal(fresh.threat, undefined)
  assert.deepEqual(fresh.player.inventory, [0, 1])
  fresh.started = true
  tick(fresh, 142)
  assert.ok(fresh.beat)
  assert.ok(fresh.counterReady)
})

test('both ultimates unlock at 8s, including a buffered cast and the bot windup', () => {
  for (const hero of [0, 1, 2]) {
    const g = match(hero)
    const { player, rival } = g
    for (const u of [player, rival]) {
      const mana = u.mp
      g.use(u, 3, aim)
      assert.equal(u.cds[3], 0)
      assert.equal(u.mp, mana)
    }
    g.started = true
    g.elapsed = 7.9
    player.x = -40
    rival.x = 40
    g.nextAI = 7.99
    g.use(player, 3, aim)
    tick(g, 5)
    assert.equal(player.cds[3], 0)
    assert.equal(g.threat, undefined)
    tick(g, 1)
    assert.ok(player.cds[3] > 0)
    // Let the rival complete the windup in a duel without a player stun.
    const duel = match(hero)
    duel.started = true
    duel.elapsed = 7.9
    duel.player.x = -40
    duel.rival.x = 40
    duel.nextAI = 7.99
    tick(duel, 6)
    assert.equal(duel.threat.id, 3)
    tick(duel, 71)
    assert.ok(duel.rival.cds[3] > 0)
  }
})

test('active stuns cannot be extended and repeated hits stagger for at most 300ms', () => {
  const g = match()
  g.started = true
  for (const u of [g.player, g.rival]) {
    const enemy = u === g.player ? g.rival : g.player
    g.damage(enemy, u, 10, true, .45)
    g.damage(enemy, u, 10, true, 2)
    assert.equal(u.stun, .45)
  }
  tick(g, 28)
  g.damage(g.player, g.rival, 10, true, 1.5)
  assert.equal(g.rival.stun, .3)
  tick(g, 155)
  g.damage(g.player, g.rival, 10, true, 1.5)
  assert.equal(g.rival.stun, 1.5)
})

test('all movement taps move without spending skills or Flash', () => {
  for (const key of keys) assert.ok(!movementKeys.has(key.toLowerCase()))
  for (const key of movementKeys) {
    const g = match()
    const p = g.player
    const start = [p.x, p.y]
    g.started = true
    g.input.add(key)
    tick(g, 1)
    g.input.delete(key)
    assert.notDeepEqual([p.x, p.y], start)
    assert.ok(p.cds.every(cd => cd === 0))
  }
})

test('touch taps ignore the walk destination, holds preview, and returning cancels', () => {
  const g = match()
  const p = g.player
  const origin = { x: 270, y: 360 }
  const hold = new SkillGesture(4, 1, origin, 0)
  assert.ok(!hold.preview(229))
  assert.ok(hold.preview(230))
  hold.release(g, 400)
  assert.equal(g.started, false)
  const drag = new SkillGesture(4, 2, origin, 0)
  drag.move({ x: 240, y: 360 })
  assert.ok(drag.preview(50))
  drag.move(origin)
  drag.release(g, 80)
  assert.equal(p.cds[4], 0)
  g.order({ x: -700, y: 0 })
  new SkillGesture(0, 3, origin, 0).release(g, 100)
  assert.ok(p.cast.target.x > p.x)
})

test('drag aim follows screen directions and preview matches every blink or dash', () => {
  for (const [hero, spell] of [[0, 2], [0, 4], [1, 1], [1, 2], [1, 3], [2, 2]]) {
    const g = match(hero)
    g.elapsed = 8
    const p = g.player
    const drag = new SkillGesture(spell, 1, { x: 200, y: 300 }, 0)
    drag.move({ x: 120, y: 300 + 80 * slope })
    const target = drag.target(g)
    assert.ok(target.x < p.x)
    assert.ok(Math.abs(target.y - p.y) < .001)
    const preview = footprint(p, spell, target)
    drag.release(g, 500)
    assert.deepEqual(p.dash?.dest || { x: p.x, y: p.y }, preview.target)
  }
})

test('a missing bridge or lost context triggers recovery, with readback only on startup', () => {
  assert.throws(() => checkBridge(new Uint8ClampedArray([0, 0, 0, 255])))
  let samples = 0
  const gl = {
    drawingBufferWidth: 1376, drawingBufferHeight: 768,
    isContextLost: () => false,
    readPixels(x, y, w, h, format, type, pixels) {
      assert.deepEqual([x, y, w, h], [684, 380, 8, 8])
      pixels.fill(++samples === 1 ? 255 : 120)
    }
  }
  assert.throws(() => checkWebGL(gl, true), /Empty/)
  checkWebGL(gl, true)
  checkWebGL(gl, false)
  assert.equal(samples, 2)
  gl.isContextLost = () => true
  assert.throws(() => checkWebGL(gl, false), /Lost/)
})

test('Zara can clear and counter, but Haziq hits back and escapes the delayed finisher', () => {
  const g = match()
  g.buy(0)
  g.buy(0)
  g.use(g.player, 0, aim)
  tick(g, 32)
  const rewards = g.effects.filter(e => e.label === '+RM 144')
  assert.equal(rewards.length, 1)
  assert.ok(rewards[0].age < 0)
  assert.ok(g.effects.some(e => e.kind === 'hit' && e.age > 0))
  tick(g, 103)
  assert.equal(g.player.cs, 3)
  g.drum()
  assert.equal(g.rival.stun, .45)
  tick(g, 30)
  g.use(g.player, 2, aim)
  tick(g, 24)
  g.use(g.player, 1, aim)
  assert.equal(g.rival.stun, .3)
  tick(g, 68)
  g.use(g.player, 0, aim)
  tick(g, 231)
  assert.equal(g.player.kills, 0)
  assert.ok(g.player.hp < g.player.maxHP - 200)
  assert.ok(g.rival.retreat)
  g.use(g.player, 3, aim)
  tick(g, 130)
  assert.ok(g.rival.hp > 0 && g.rival.cds[1] > 0)
  assert.equal(g.player.kills, 0)
  assert.equal(g.player.deaths, 0)
})

test('timing the wave while both escape abilities are down earns a finisher', () => {
  const g = match()
  g.elapsed = 10
  g.rival.hp = 120
  g.rival.cds[1] = g.rival.cds[4] = 8
  g.rival.x = 10
  g.use(g.player, 3, aim)
  for (let frame=0; frame<110 && !g.rival.dead; frame++) tick(g, 1)
  assert.equal(g.player.kills, 1)
  assert.ok(g.effects.some(e => e.kind === 'finish'))
  assert.equal(g.player.deaths, 0)
})

// Web Audio's clock is external to the fixed-step game. Drive its end events explicitly.
function audioHarness(t) {
  const sources = []
  const parameter = { setTargetAtTime() {}, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} }
  function node() {
    return {
      connect(target) { this.output = target; return target }, disconnect() {},
      gain: { ...parameter, setTargetAtTime(value) { this.target = value } }, frequency: parameter,
      start() { if (typeof this.buffer === 'string') sources.push(this) },
      stop() { this.stopped = true; this.onended?.() }
    }
  }
  class Context {
    sampleRate = 48
    currentTime = 0
    createGain = node
    createBufferSource = node
    createBiquadFilter = node
    createOscillator = node
    createBuffer() { return { getChannelData: () => [] } }
    decodeAudioData(data) { return Promise.resolve(data) }
    suspend() { this.state = 'suspended' }
    resume() { this.state = 'running' }
  }
  globalThis.window = { AudioContext: Context }
  globalThis.AudioContext = Context
  t.after(() => { delete globalThis.window; delete globalThis.AudioContext })
  t.mock.method(globalThis, 'fetch', async url => ({ ok: true, arrayBuffer: async () => url }))
  return { sound: new Sound(), sources }
}
const flush = () => new Promise(resolve => setImmediate(resolve))

test('intro and payoff are serialized once per round, with one looping score', async t => {
  const { sound, sources } = audioHarness(t)
  sound.start()
  assert.equal(fetch.mock.callCount(), 0)
  sound.unlock()
  sound.start()
  sound.start()
  sound.payoff()
  sound.payoff()
  await flush()
  assert.equal(sources.length, 2)
  assert.equal(sources.find(s => s.loop).buffer, '/score.mp3')
  const intro = sources.find(s => !s.loop)
  assert.equal(intro.buffer, '/intro.mp3')
  assert.equal(intro.output.gain.value, .43)
  const score = sources.find(s => s.loop).output.gain
  assert.equal(score.target, .12)
  assert.equal(sound.effects.gain.target, .32)
  sound.pause(true)
  assert.equal(sound.ctx.state, 'suspended')
  sound.pause(false)
  assert.equal(sound.ctx.state, 'running')
  intro.onended()
  await flush()
  assert.equal(sources.length, 3)
  assert.equal(sources[2].buffer, '/payoff.mp3')
  assert.equal(sources[2].output.gain.value, .43)
  sources[2].onended()
  await flush()
  assert.equal(score.target, .17)
  assert.equal(sound.effects.gain.target, .4)
  sound.reset()
  assert.ok(sources.find(s => s.loop).stopped)
  sound.start()
  await flush()
  assert.equal(sources.length, 5)
  sound.finish()
  assert.ok(sources.slice(3).every(s => s.stopped))
})

test('muting and restarting during loading invalidate pending playback', async t => {
  const { sound, sources } = audioHarness(t)
  sound.unlock()
  sound.start()
  sound.payoff()
  sound.reset()
  sound.toggle()
  sound.start()
  await flush()
  assert.equal(sources.length, 0)
  sound.toggle()
  await flush()
  assert.deepEqual(sources.map(s => s.buffer), ['/score.mp3'])
  sound.payoff()
  sound.toggle()
  await flush()
  assert.equal(sources.length, 1)
})

test('missing audio files do not block combat effects or playback state', async t => {
  const { sound, sources } = audioHarness(t)
  fetch.mock.mockImplementation(async () => ({ ok: false }))
  sound.unlock()
  sound.start()
  sound.payoff()
  await flush()
  assert.equal(sources.length, 0)
  sound.play('counter')
  sound.reset()
})
