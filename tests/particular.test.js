const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const app = path.join(__dirname, '..', 'particular')
const context = vm.createContext({})
for (const file of ['sources', 'rules', 'records']) {
  vm.runInContext(fs.readFileSync(path.join(app, file + '.js'), 'utf8'), context, { filename: file + '.js' })
}
Object.assign(context, vm.runInContext('({figPage,reference,targetDepth})', context))
function result(m, patch = {}) {
  const state = context.fresh(m === 'press' || m === 'barrier' ? '234' : '227', m)
  return context.evaluate({ ...state, ...patch })
}
function row(key, values, device = '227', unit) {
  context.input = values
  context.key = key
  context.device = device
  context.unit = unit
  return vm.runInContext(
    `rec={device,sheet:key,mode:'cm'};form=makeForm(key);if(unit)form.type=unit;
   assessRow({...blankRow(),...input})`,
    context
  )
}
test('Standards point to the correct relationship and printed pages', () => {
  assert.equal(context.figPage('227', 'energy'), 21)
  assert.equal(context.figPage('225', 'dm'), 17)
  assert.equal(context.figPage('225', 'cm'), 18)
  assert.match(context.reference('249', 13), /第 7 页/)
  assert.match(context.reference('fv', 543), /第 91 页/)
  assert.match(context.reference('234', 11), /第 6 页/)
  assert.match(context.catalogue(), /80601-2-61:2026/)
  assert.doesNotMatch(context.catalogue(), /file:|\.pdf|2-61:2017|2-34:2011/)
})
test('ECG checks all inclusive limits and independent integrity failures', () => {
  for (const mode of ['cm', 'dm']) {
    assert.ok(result(mode, { amp: 80, time: 5 }).ok)
    for (const bad of [
      { amp: 79 },
      { time: 5.1 },
      ...['mode', 'data', 'settings', 'function'].map(integrity => ({ integrity }))
    ]) {
      assert.ok(!result(mode, bad).ok)
    }
    const schedule = context.schedule(context.fresh('225', mode))
    assert.deepEqual(
      Array.from(schedule, v => v[3]),
      ['base', 'isolate', 'charge', 'pulse', 'restore', 'read']
    )
    if (mode === 'dm') assert.doesNotMatch(JSON.stringify(schedule), /S₃/)
  }
})
test('Lead groups start with LA. Each non-test wire appears exactly once in P2', () => {
  for (const key of ['227', '225']) {
    for (const leads of key === '225' ? [2, 3, 5, 10] : [2, 3, 5]) {
      const base = { ...context.fresh(key, 'dm'), leads }
      const first = context.leadRow(base)
      assert.equal(first.p1, 'LA')
      assert.equal(first.list.length, leads === 2 ? 1 : leads)
      for (let pin = 0; pin < first.list.length; pin++) {
        const r = context.leadRow({ ...base, pin })
        const p2 = r.p2.split(' · ')
        assert.ok(!p2.includes(r.p1))
        assert.equal(p2.length, leads - 1)
        assert.equal(new Set([r.p1, ...p2]).size, leads)
        assert.equal(r.count.includes('20 s'), leads === 3)
      }
    }
  }
  const diag = { ...context.fresh('225', 'dm'), leads: 3, terminal: 'LL+RL' }
  for (let pin = 0; pin < 3; pin++) assert.match(context.leadRow({ ...diag, pin }).p2, /RL/)
  assert.equal(context.leadRow({ ...diag, pin: 2 }).p1, 'LL')
  assert.equal(context.leadRow({ ...diag, pin: 2, terminal: 'RL' }).display, '备用')
})
test('IBP maintains two separate clocks, relative tolerance, full-scale condition and both peak directions', () => {
  for (const ratio of [80, 120])
    for (const base of [30, 70]) assert.ok(result('press', { time: 10, ratio, base, hold: 30 }).ok)
  for (const patch of [{ time: 10.1 }, { hold: 29 }, { base: 29 }, { base: 71 }, { ratio: 79 }, { ratio: 121 }])
    assert.ok(!result('press', patch).ok)
  assert.ok(result('barrier', { pos: 1, neg: 1 }).ok)
  assert.ok(!result('barrier', { pos: 1.01 }).ok)
  assert.ok(!result('barrier', { neg: 1.01 }).ok)
  assert.ok(!result('barrier', { bubbles: 'yes' }).ok)
  assert.ok(result('barrier', { sensor: 'single', bubbles: 'yes' }).ok)
  assert.equal(context.targetDepth({ length: 80 }), 72)
  assert.equal(context.targetDepth({ length: 110 }), 75)
})
test('Energy threshold is checked separately before rounding both in exercises and forms', () => {
  assert.ok(result('energy', { pos1: 288, neg1: 288 }).ok)
  assert.ok(!result('energy', { pos1: 287 }).ok)
  assert.ok(!result('energy', { neg1: 287 }).ok)
  assert.equal(row('energy', { e1: '89.999', e2: '100' }).status, 'bad')
  assert.equal(row('energy', { e1: '90', e2: '100' }).status, 'good')
  assert.equal(row('energy', { e1: '102', e2: '100' }).status, 'check')
  assert.equal(row('energy', { e1: '90', e2: '0' }).status, 'bad')
  assert.equal(row('energy', { e1: '90', e2: '' }).status, 'incomplete')
})
test('Trial record distinguishes N/A, blanks, zero, mV and V', () => {
  assert.equal(row('peak', { plus: '1000', minus: '0' }).status, 'good')
  assert.equal(row('peak', { plus: '1000', minus: '1000.01' }).status, 'bad')
  assert.equal(row('peak', { plus: '1', minus: '1' }, '227', 'V').status, 'good')
  assert.equal(row('peak', { plus: '1', minus: '1.001' }, '227', 'V').status, 'bad')
  assert.equal(row('peak', { applies: 'na' }).status, 'incomplete')
  assert.equal(row('peak', { applies: 'na', note: '无该连接器' }).status, 'na')
  assert.equal(row('peak', { plus: '', minus: '0' }).status, 'incomplete')
  for (const n of ['0.001', '302.22', '1', '0.00000000000002', '300000', '123.00000000001']) {
    assert.equal(context.scaleDecimal(context.scaleDecimal(n, -3), 3), n)
  }
})
test('Manufacturer time, timing specification, observed upper bound and recovery ratio are independent', () => {
  const ecg = { prior: '10', after: '8', time: '5', limit: '5', status: 'ok' }
  assert.equal(row('recovery', ecg).status, 'good')
  assert.equal(row('recovery', { ...ecg, time: '<1' }).status, 'good')
  assert.equal(row('recovery', { ...ecg, time: '<8' }).status, 'check')
  assert.equal(row('recovery', { ...ecg, time: '<0' }).status, 'bad')
  assert.equal(row('recovery', { ...ecg, time: '5.1', limit: '8' }).status, 'bad')
  assert.equal(row('recovery', { ...ecg, status: 'fail' }).status, 'bad')
  assert.equal(row('recovery', { ...ecg, after: '7.99' }).status, 'bad')
  const ibp = { prior: '50', after: '60', time: '10', limit: '10', hold: '30' }
  assert.equal(row('recovery', ibp, '234').status, 'good')
  assert.equal(row('recovery', { ...ibp, limit: '5' }, '234').status, 'bad')
  assert.equal(row('recovery', { ...ibp, hold: '29.9' }, '234').status, 'bad')
  assert.equal(row('recovery', { ...ibp, after: '60.1' }, '234').status, 'bad')
})
