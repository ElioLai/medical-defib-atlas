// Run with node --test tests/model.test.js. No third-party dependencies.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const D = require('../model.js')

function close(actual, expected, delta) {
  assert.ok(Math.abs(actual - expected) <= delta, actual + ' vs ' + expected + ' (±' + delta + ')')
}

function moment(c, key, at = 0.5, pass = 1, sign = c.first) {
  const plan = D.timeline(c)
  const row = plan.rows.find(r => r.key === key && r.pass === pass && r.sign === sign)
  assert.ok(row, key + ' is missing')
  return D.snapshot(c, plan, row.start + (row.end - row.start) * at)
}

test('The two foil contacts and the PE chassis side are independent observations', () => {
  const c = D.initial(9)
  for (const point of ['base', 'foil', 'in', 'out', 'metal', 'shell', 'temp', 'unused']) {
    assert.ok(D.targets(c).includes(point), point)
  }
  assert.ok(!D.targets(c).includes('pe'))
  assert.equal(moment(c, 'route').feState, 'open')
  assert.equal(moment(c, 'route').peState, 'closed')
  c.pe = false
  assert.ok(D.targets(c).includes('pe'))
  assert.equal(moment(c, 'route').peState, 'open')
  c.target = 'pe'
  c.pe = true
  assert.equal(D.normalize(c).target, 'base')
})

test('Each group is unique, can be reloaded and contains two opposite polarities', () => {
  const keys = new Set()
  for (const fig of [9, 10, 11]) {
    for (const shared of [false, true]) {
      const base = { ...D.initial(fig), shared }
      const groups = D.conditions(base)
      const counts = shared ? [42, 68, 4] : [17, 51, 3]
      assert.equal(groups.length, counts[fig - 9])
      for (const group of groups) {
        const c = { ...base, ...group }
        const key = D.groupKey(c)
        assert.equal(D.groupKey(D.normalize(c)), key)
        assert.ok(!keys.has(key))
        keys.add(key)
        for (const first of [1, -1]) {
          c.first = first
          const { rows, duration } = D.timeline(c)
          const prep = rows.filter(row => row.key === 'prepare')
          assert.deepEqual(
            prep.map(row => row.sign),
            [first, -first]
          )
          const end = D.snapshot(c, D.timeline(c), duration)
          assert.ok(end.complete && end.reverse)
          assert.equal(end.sign, -first)
          for (const sign of [first, -first]) {
            const v = moment(c, 'pulse', 0.5, 1, sign)
            assert.equal(v.selected, c.target)
            assert.equal(v.conducting, true)
            assert.equal(v.status, 'B')
            assert.equal(v.position, 0)
            const { active, grounded, apart, available } = D.connections(c)
            assert.deepEqual([...active, ...grounded, ...apart].sort(), available)
            if (fig === 9) {
              assert.deepEqual(active, c.line === 0 ? [0, 1, 2] : [3])
              assert.equal(grounded.length, 0)
              assert.ok(!c.shared || apart.length)
            } else {
              assert.deepEqual(active, [c.line])
              assert.deepEqual(
                grounded,
                available.filter(i => i !== c.line)
              )
              assert.equal(apart.length, 0)
            }
          }
        }
      }
    }
  }
  assert.equal(keys.size, 185)
})

test('ECG and IBP in a shared applied part are tested one function at a time in Fig. 9', () => {
  const c = { ...D.initial(9), shared: true }
  assert.deepEqual(D.connections(c).apart, [3])
  assert.ok(D.targets(c).includes('ibp'))
  c.line = 3
  assert.ok(!D.targets(c).includes('ibp'))
  assert.ok(D.targets(c).includes('ecg'))
  const contacts = D.conditions(c).filter(r => r.target === 'ecg' && r.pe === false)
  assert.deepEqual(
    contacts.map(r => r.unusedLine),
    [0, 1, 2]
  )
  assert.deepEqual(D.connections(c).apart, [0, 1, 2])
})

test('Fig. 11 uses two complete discharges, then compares, then reverses VT', () => {
  const c = D.initial(11)
  const order = ['prepare', 'route', 'connect', 'charge', 'pulse', 'remove', 'charge', 'pulse', 'compare']
  assert.deepEqual(
    D.timeline(c).rows.map(r => r.key),
    [...order, ...order]
  )
  for (const sign of [1, -1]) {
    const e1 = moment(c, 'pulse', 0.5, 1, sign)
    assert.equal(e1.peState, 'bonded')
    assert.equal(e1.feState, 'circuit-earth')
    assert.equal(e1.selected, '')
    assert.ok(e1.trace.R < 100)
    const release = moment(c, 'remove', 0.04, 2, sign)
    assert.equal(release.removed, false)
    assert.equal(release.capV, 0)
    assert.equal(moment(c, 'remove', 0.9, 2, sign).unplug, 1)
    for (const key of ['charge', 'pulse', 'compare']) {
      const e2 = moment(c, key, 0.87, 2, sign)
      assert.equal(e2.removed, true)
      assert.deepEqual(e2.active, [])
      assert.deepEqual(e2.grounded, [])
      assert.deepEqual(e2.apart, [])
      assert.equal(e2.peState, 'absent')
      assert.equal(e2.feState, 'absent')
      assert.equal(e2.trace.R, 100)
    }
  }
})

test('The moving switch is open. No discharge starts until the B contact closes', () => {
  for (const fig of [9, 10, 11]) {
    const c = D.initial(fig)
    for (const pass of fig === 11 ? [1, 2] : [1]) {
      const first = moment(c, 'charge', 0.02, pass)
      assert.equal(first.status, 'open')
      assert.equal(first.capV, 0)
      const charged = moment(c, 'charge', 0.99, pass)
      assert.equal(charged.status, 'A')
      assert.equal(charged.position, 1)
      assert.equal(charged.capV, 5000)
      const transfer = moment(c, 'pulse', 0.04, pass)
      assert.equal(transfer.status, 'open')
      assert.equal(transfer.conducting, false)
      close(transfer.capV, 5000, 1e-8)
      const finish = moment(c, 'pulse', 0.99, pass)
      assert.equal(finish.progress, 1)
      assert.equal(finish.conducting, false)
      assert.ok(finish.capV < 0.1)
    }
  }
})

test('1 V is inclusive, recovery is separate, and missing sound differs from intentional pause', () => {
  const c = { ...D.initial(10), peaks: [1, 1.01] }
  for (const [i, expected] of ['pending', 'good', 'bad', 'bad', 'pending', 'good'].entries()) {
    c.recovery = [i, i]
    assert.equal(D.decision(c, 1).state, expected)
    assert.equal(D.decision(c, -1).state, 'bad')
  }
})

test('Manual E1 / E2 is evaluated per polarity before rounding. Zero reference is invalid', () => {
  const c = { ...D.initial(11), branch: null, e1: [270, 269.999], e2: [300, 300] }
  assert.equal(D.decision(c, 1).state, 'good')
  assert.equal(D.decision(c, -1).state, 'bad')
  for (const [e1, e2] of [
    [100, 0],
    [100, null],
    [-0.1, 30],
    [0.0011, 12],
    [91, Infinity]
  ]) {
    c.e1[0] = e1
    c.e2[0] = e2
    assert.equal(D.readings(c, 1).valid, false)
    assert.equal(D.decision(c, 1).state, 'pending')
  }
  c.e1 = [0.009, 0]
  c.e2 = [0.01, 360]
  assert.equal(D.readings(c, 1).pass, true)
  assert.equal(D.readings(c, -1).pass, false)
})

// Independent check using the state equations for inductor current and
// capacitor voltage. Integrate u_load² / 100 separately by the trapezoid rule.
function integrate(L, series, parallel) {
  const dt = 0.2e-6,
    samples = []
  let u = 5000,
    i = 0,
    voltage = 0,
    energy = 0,
    peak = 0,
    previous = 0
  const slope = (v, a) => [-a / 32e-6, (v - (series + parallel) * a) / L]
  for (let n = 0; n < 200000; n++) {
    const [a, b] = slope(u, i)
    const [c, d] = slope(u + (a * dt) / 2, i + (b * dt) / 2)
    const [e, f] = slope(u + (c * dt) / 2, i + (d * dt) / 2)
    const [g, h] = slope(u + e * dt, i + f * dt)
    u += (dt * (a + 2 * c + 2 * e + g)) / 6
    i += (dt * (b + 2 * d + 2 * f + h)) / 6
    voltage = i * parallel
    peak = Math.max(peak, voltage)
    energy += (dt * (voltage ** 2 + previous ** 2)) / 200
    previous = voltage
    if (n < 7000) samples.push(voltage)
  }
  const rise = (samples.findIndex(v => v >= peak * 0.9) - samples.findIndex(v => v >= peak * 0.3)) * dt
  return { peak, energy, rise }
}

test('RLC load voltage, rise time and dissipated energy match independent time stepping', () => {
  for (const [fig, branch] of [
    [9, null],
    [11, null],
    [11, 0],
    [11, 500],
    [11, 1000],
    [11, 5000]
  ]) {
    const expected = integrate(
      fig === 9 ? 0.0005 : 0.025,
      fig === 9 ? 5 : 11,
      branch === null ? 100 : (100 * (400 + branch)) / (500 + branch)
    )
    const curve = D.response(fig, branch)
    close(curve.peak, expected.peak, 0.01)
    close(curve.rise, expected.rise, 0.21e-6)
    close(curve.total, expected.energy, 0.0001)
    close(curve.total, curve.joules(0.04), 0.0001)
    close(curve.joules(0), 0, 1e-8)
    close(curve.capacitor(0), 5000, 1e-8)
    assert.equal(curve.voltage(0), 0)
  }
  close(D.response(10).rise * 1e6, 9, 0.01)
  close(D.response(11).rise * 1e6, 303.06, 0.01)
  close(D.response(11).total, (400 * 100) / 111, 1e-8)
  assert.notEqual(D.response(11).total, 400)
})

test('Only the equipment branch changes E1. Reversing a linear model preserves dissipated energy', () => {
  let previous = 0
  for (const branch of [0, 500, 1000, 5000]) {
    const c = { ...D.initial(11), branch }
    const pos = D.readings(c, 1),
      neg = D.readings(c, -1)
    assert.deepEqual(pos, neg)
    assert.ok(pos.e1 > previous && pos.e1 < pos.e2)
    assert.equal(pos.pass, branch >= 1000)
    previous = pos.e1
  }
})

test('Only the scope load channel has physical u(t), P(t) and partial energy samples', () => {
  for (const fig of [9, 10]) {
    const peak = D.capture({ ...D.initial(fig), method: 'integrated' }, -1, 1)
    assert.equal(peak.kind, 'peak')
    assert.equal(peak.peak, 0.92)
    assert.equal(D.sampleAt(peak, 0.001), null)
  }
  const c = D.initial(11)
  const plus = D.capture(c, 1, 1)
  const minus = D.capture(c, -1, 1)
  for (const t of [0, 1e-5, plus.trace.peakTime, 0.005, D.pulseDuration]) {
    const a = D.sampleAt(plus, t)
    const b = D.sampleAt(minus, t)
    close(a.volts, -b.volts, 1e-9)
    close(a.watts, a.volts ** 2 / 100, 1e-6)
    close(a.watts, b.watts, 1e-6)
    close(a.joules, b.joules, 1e-9)
  }
  const peak = D.sampleAt(plus, plus.trace.peakTime)
  close(peak.joules, 67.13, 0.01)
  assert.ok(peak.joules < plus.energy)
  close(D.sampleAt(plus, D.pulseDuration).joules, plus.energy, 1e-5)
  for (const shot of [1, 2]) {
    const manual = D.capture({ ...c, branch: null }, -1, shot)
    assert.equal(manual.trace, null)
    assert.equal(D.sampleAt(manual, 0.001), null)
    const direct = D.capture({ ...c, method: 'integrated' }, -1, shot)
    assert.equal(D.sampleAt(direct, 0.001), null)
    assert.equal(direct.energy, D.capture(c, -1, shot).energy)
  }
})

test('The enclosed tester charges again and reports J only after each capture', () => {
  const c = { ...D.initial(11), method: 'integrated' }
  assert.equal(moment(D.initial(11), 'charge').fixture, undefined)
  for (const sign of [1, -1]) {
    const idle = moment(c, 'prepare', 0.5, 1, sign).fixture
    assert.equal(idle.phase, 'idle')
    assert.equal(idle.stage, -1)
    for (const pass of [1, 2]) {
      const charge = moment(c, 'charge', 0.3, pass, sign)
      assert.equal(charge.removed, pass === 2)
      assert.equal(charge.fixture.shot, pass)
      assert.equal(charge.fixture.phase, 'charging')
      assert.equal(charge.fixture.unit, 'kV')
      assert.ok(+charge.fixture.value > 0 && +charge.fixture.value < 5)
      const ready = moment(c, 'charge', 0.91, pass, sign).fixture
      assert.equal(ready.phase, 'ready')
      assert.equal(ready.value, '5.00')
      assert.equal(ready.unit, 'kV')
      const trigger = moment(c, 'pulse', 0.04, pass, sign)
      assert.equal(trigger.fixture.phase, 'trigger')
      assert.equal(trigger.status, 'open')
      const pulse = moment(c, 'pulse', 0.5, pass, sign).fixture
      assert.equal(pulse.phase, 'pulse')
      assert.equal(pulse.unit, 'kV')
      const held = moment(c, 'pulse', 0.99, pass, sign).fixture
      assert.equal(held.phase, 'held')
      assert.equal(held.shot, pass)
      assert.equal(held.unit, 'J')
      assert.equal(held.value, String(D.round(D.readings(c, sign)['e' + pass], 3)))
      assert.deepEqual(moment(c, pass === 1 ? 'remove' : 'compare', 0.8, 2, sign).fixture, held)
    }
  }
})

test('Scrubbing preserves polarity and shot. E1 stays on screen during removal', () => {
  for (const first of [1, -1]) {
    const c = { ...D.initial(11), first }
    const plan = D.timeline(c)
    for (const row of plan.rows.filter(x => x.key === 'pulse')) {
      for (const t of [0, 1e-5, 0.0007, 0.004, 0.033, D.pulseDuration]) {
        const s = D.snapshot(c, plan, D.seekPulse(row, t))
        assert.equal(s.key, 'pulse')
        assert.equal(s.sign, row.sign)
        assert.equal(s.record.shot, row.pass)
        assert.equal(s.held, t === D.pulseDuration)
        close(s.pulseTime, t, 1e-9)
      }
    }
    const removed = moment(c, 'remove', 0.8, 2)
    assert.ok(removed.removed && removed.held)
    assert.equal(removed.trace, D.response(11))
    assert.equal(removed.record.shot, 1)
    assert.equal(removed.record.trace, D.response(11, c.branch))
    const charging = moment(c, 'charge', 0.9, 2)
    assert.equal(charging.held, false)
    assert.equal(charging.record.shot, 2)
    assert.equal(charging.record.trace, D.response(11))
  }
})
