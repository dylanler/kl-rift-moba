import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

// Use the same TS module resolver as the app, without starting a listener.
const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, watch: null, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true }
})
const { Match } = await vite.ssrLoadModule('/src/game.ts')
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

test('Zara can last-hit the opening wave, counter and finish the rival', () => {
  const g = match()
  g.buy(0)
  g.buy(0)
  g.use(g.player, 0, aim)
  tick(g, 32)
  assert.equal(g.effects.filter(e => e.label === '+RM 144').length, 1)
  tick(g, 103)
  assert.equal(g.player.cs, 3)
  g.drum()
  tick(g, 30)
  g.use(g.player, 2, aim)
  tick(g, 24)
  g.use(g.player, 1, aim)
  tick(g, 29)
  g.use(g.player, 3, aim)
  tick(g, 39)
  g.use(g.player, 0, aim)
  tick(g, 95)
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
      connect(target) { return target }, disconnect() {},
      gain: parameter, frequency: parameter,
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
  sound.pause(true)
  assert.equal(sound.ctx.state, 'suspended')
  sound.pause(false)
  assert.equal(sound.ctx.state, 'running')
  intro.onended()
  await flush()
  assert.equal(sources.length, 3)
  assert.equal(sources[2].buffer, '/payoff.mp3')
  sound.reset()
  assert.ok(sources[2].stopped && sources.find(s => s.loop).stopped)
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
