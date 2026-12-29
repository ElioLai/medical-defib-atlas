/* Electrical and procedural model for the teaching rig. All physical quantities use SI.
   Playback time is separate from the RLC clock. There is no hardware interface. */
const Defib = (() => {
  const leads = ['RA', 'LA', 'LL', 'IBP']
  const names = ['共模试验', '差模试验', '能量减少']
  const points = {
    base: ['底部金属箔', '覆盖监护仪底面。它和贴在塑料外壳上的箔分开引出。'],
    foil: ['非导电外壳接触箔', '金属箔贴合非导电表面，模拟接触。底部箔仍留在设备下面。'],
    metal: ['未保护接地的金属件', '机壳上与 PE 隔离的可触及金属件，单独选测。'],
    shell: ['已接导联的连接器外表面', '导联保持与设备连接。已从设备拔下的导线及其连接器另见 8.5.5.1 a) 注 1。'],
    in: ['信号输入端 SIP', '本例把这一信号端口的端子分别在端口内短接，输入和输出不互短。具体负载见表 5。'],
    out: ['信号输出端 SOP', '信号端口可能把能量传至远端设备。按端口逐一检查。'],
    temp: ['另一应用部分 TEMP', '温度探头绝缘表面以箔接触示意。适当时可用 0.9% 盐水，区别于机壳贴箔。'],
    unused: ['未用的患者接口', '本例为未使用的设备端接口，关注可触及处。未接附件不等于没有风险。'],
    pe: ['PE 断开后的机壳侧', 'Ⅰ 类设备 PE 断开一组中，切换到原 PE 所连机壳侧。接通 PE 时不重复选此点。'],
    ibp: ['同一应用部分的 IBP', '共用隔离电路示例。ECG 受激，IBP 不接激励端，选取未用功能的连接观察。'],
    ecg: ['同一应用部分的 ECG', '本轮向 IBP 施加共模电压，ECG 与激励端分开。逐个检查未用连接。']
  }
  // The alarm examples assume alarm signalling is essential performance for
  // this monitor. Missing sound and an intentional pause have different meanings.
  const recoveryCases = [
    {
      name: '恢复尚未核查',
      state: 'pending',
      result: '恢复待核查',
      phase: 'check',
      detail: '基本安全和基本性能尚待核查。'
    },
    {
      name: '基本安全和基本性能均满足',
      state: 'good',
      result: '恢复检查满足',
      phase: 'tested',
      detail: '基本安全和基本性能均满足（示例）。'
    },
    {
      name: '监护功能未恢复',
      state: 'bad',
      result: '监护未恢复',
      phase: 'fault',
      detail: '监护仍无有效数据，恢复检查异常。'
    },
    {
      name: 'ECG 已恢复 · 应响而未响',
      state: 'bad',
      result: '预期的听觉报警信号缺失',
      phase: 'silent',
      detail: '模拟心率超过限值，有视觉报警。音频未暂停却缺少预期的听觉报警，恢复检查异常。'
    },
    {
      name: 'ECG 已恢复 · 音频暂停中',
      state: 'pending',
      result: '音频暂停，解除后待复核',
      phase: 'paused',
      detail: '音频暂停仍有效。确认暂停状态与提示，解除暂停后复核听觉信号和复位。'
    },
    {
      name: '报警触发、复位及其余检查均满足',
      state: 'good',
      result: '报警及其余恢复检查满足',
      phase: 'alarm',
      detail: '心率越限后声光信号均符合预期，解除条件后复位，其他恢复检查也满足（示例）。'
    }
  ]
  const basePoints = ['base', 'foil', 'metal', 'shell', 'in', 'out', 'temp', 'unused']
  const clamp = x => Math.max(0, Math.min(1, x))
  const round = (n, digits = 2) => Number(n.toFixed(digits))
  const signText = sign => (sign === 1 ? '正极性' : '负极性')
  const C = 32e-6,
    VT = 5000,
    load = 100
  const pulseDuration = 0.04
  const switchTime = 0.08
  const sweepLength = 0.89
  const initial = fig => ({
    fig,
    first: 1,
    pe: true,
    shared: false,
    line: 0,
    target: 'base',
    unusedLine: 0,
    peaks: [0.85, 0.92],
    recovery: [0, 0],
    delay: null,
    method: 'scope',
    branch: 1000,
    e1: [270, 269.9],
    e2: [300, 300]
  })
  function targets(c) {
    if (c.fig === 11) return []
    const list = basePoints.slice()
    if (!c.pe) list.push('pe')
    if (c.fig === 9 && c.shared) list.push(c.line === 3 ? 'ecg' : 'ibp')
    return list
  }
  function patterns(c) {
    if (c.fig === 9) return c.shared ? [0, 3] : [0]
    return c.shared ? [0, 1, 2, 3] : [0, 1, 2]
  }
  function connections(c) {
    const active = c.fig === 9 && c.line === 0 ? [0, 1, 2] : [c.line]
    const available = c.shared ? [0, 1, 2, 3] : [0, 1, 2]
    const grounded = c.fig === 9 ? [] : available.filter(i => !active.includes(i))
    const apart = available.filter(i => !active.includes(i) && !grounded.includes(i))
    return { active, grounded, apart, available }
  }
  function normalize(c) {
    if (!patterns(c).includes(c.line)) c.line = 0
    if (!targets(c).includes(c.target)) c.target = c.fig === 11 ? '' : 'base'
    if (c.target !== 'ecg') c.unusedLine = 0
    return c
  }
  function pointName(c) {
    if (c.fig === 11) return '无感 100 Ω 负载'
    return points[c.target][0] + (c.target === 'ecg' ? ' · ' + leads[c.unusedLine] : '')
  }
  function conditions(c) {
    const groups = []
    for (const line of patterns(c)) {
      if (c.fig === 11) {
        groups.push({ line, pe: null, target: '', unusedLine: 0 })
        continue
      }
      for (const pe of [true, false]) {
        for (const target of targets({ ...c, line, pe })) {
          for (const unusedLine of target === 'ecg' ? [0, 1, 2] : [0]) {
            groups.push({ line, pe, target, unusedLine })
          }
        }
      }
    }
    return groups
  }
  function groupKey(c) {
    return [
      c.fig,
      c.shared ? 'multi' : 'ecg',
      c.line,
      c.fig === 11 ? '-' : Number(c.pe),
      c.target,
      c.unusedLine
    ].join('/')
  }
  function lineName(c) {
    return connections(c)
      .active.map(i => leads[i])
      .join(' + ')
  }

  // Series capacitor, inductor and its series resistance, feeding 100 Ω in
  // parallel with the equipment branch. Measured voltage is across 100 Ω.
  const cache = new Map()
  function response(fig, branch = null) {
    const key = fig + '/' + branch
    if (cache.has(key)) return cache.get(key)
    const energy = fig === 11
    const L = energy ? 0.025 : 0.0005
    const series = energy ? 11 : 5
    const R = energy && branch !== null ? 1 / (1 / load + 1 / (400 + branch)) : load
    const a = (series + R) / (2 * L)
    const b = Math.sqrt(a * a - 1 / (L * C))
    const p = a - b,
      q = a + b
    const factor = (VT * R) / (L * (q - p))
    const voltage = t => factor * (Math.exp(-p * t) - Math.exp(-q * t))
    const capacitor = t => (VT * (q * Math.exp(-p * t) - p * Math.exp(-q * t))) / (q - p)
    const peakTime = Math.log(q / p) / (q - p)
    const peak = voltage(peakTime)
    function rising(level) {
      let lo = 0,
        hi = peakTime
      for (let i = 0; i < 48; i++) {
        const mid = (lo + hi) / 2
        if (voltage(mid) < level * peak) lo = mid
        else hi = mid
      }
      return (lo + hi) / 2
    }
    // Integral of V(t)^2 / 100 Ω, not capacitor energy or peak voltage.
    const integral = (k, t) => -Math.expm1(-k * t) / k
    function joules(t) {
      const total = integral(2 * p, t) - 2 * integral(p + q, t) + integral(2 * q, t)
      return Math.max(0, (factor * factor * total) / load)
    }
    const total = (0.5 * C * VT * VT * R * R) / (load * (series + R))
    const t30 = rising(0.3),
      t90 = rising(0.9)
    const curve = { L, series, R, voltage, capacitor, peak, peakTime, rise: t90 - t30, t30, t90, joules, total }
    cache.set(key, curve)
    return curve
  }
  function readings(c, sign) {
    const i = sign === 1 ? 0 : 1
    if (c.fig !== 11) {
      const peak = c.peaks[i]
      return { peak, recovery: c.recovery[i], pass: peak <= 1, valid: true }
    }
    const computed = c.branch !== null
    const e1 = computed ? response(11, c.branch).total : c.e1[i]
    const e2 = computed ? response(11).total : c.e2[i]
    const inMillijoules = n => Math.round(n * 1000)
    const valid =
      [e1, e2].every(
        n =>
          Number.isFinite(n) &&
          n >= 0 &&
          (computed ||
            (Number.isSafeInteger(10 * inMillijoules(n)) && Math.abs(inMillijoules(n) / 1000 - n) < 1e-9))
      ) && e2 > 0
    // Compare integer millijoules for manual readings. Round only for display.
    const pass = valid && (computed ? e1 >= 0.9 * e2 : 10 * inMillijoules(e1) >= 9 * inMillijoules(e2))
    const scale = valid ? Math.max(400, e1, e2) : 400
    return { computed, e1, e2, valid, scale, ratio: valid ? (100 * e1) / e2 : null, pass }
  }
  function decision(c, sign) {
    const v = readings(c, sign)
    if (!v.valid) return { state: 'pending', text: '能量输入无效，需核对示例值' }
    if (c.fig === 11)
      return {
        state: v.pass ? 'good' : 'bad',
        text: round(v.ratio, 4) + '% · ' + (v.pass ? '达到' : '低于') + ' 90% 门槛'
      }
    const peak = v.peak.toFixed(2) + ' V ' + (v.pass ? '未超限' : '超过 1 V')
    const recovery = recoveryCases[v.recovery]
    return { state: v.pass ? recovery.state : 'bad', text: peak + ' · ' + recovery.result }
  }
  // A stored trace belongs to the pulse that produced it, even when the
  // equipment branch is subsequently removed. Manual J entries have no samples.
  function capture(c, sign, shot, reading = readings(c, sign)) {
    if (c.fig !== 11) return { kind: 'peak', sign, peak: reading.peak }
    return {
      kind: c.method === 'integrated' ? 'integrated' : 'scope',
      sign,
      shot,
      energy: reading.valid ? reading['e' + shot] : null,
      trace: reading.computed ? response(11, shot === 1 ? c.branch : null) : null
    }
  }
  function sampleAt(record, seconds) {
    if (!record.trace || record.kind !== 'scope') return null
    const t = Math.max(0, seconds)
    const volts = record.sign * record.trace.voltage(t)
    return { volts, watts: (volts * volts) / load, joules: record.trace.joules(t) }
  }
  // Keep the capacitor voltmeter and the last completed load integral distinct.
  // The charge ramp is slowed down for instruction and is not a charge-time spec.
  function fixtureState(s) {
    let phase = 'idle'
    if (s.held) phase = 'held'
    else if (s.firing) phase = s.transferring ? 'trigger' : 'pulse'
    else if (s.charging) phase = s.chargeProgress === 1 ? 'ready' : 'charging'
    const [name, stage] = {
      idle: ['待充电', -1], charging: ['机内充电', 0], ready: ['储能就绪', 1],
      trigger: ['机内切换', 2], pulse: ['放电采集', 2], held: ['能量保持', 3]
    }[phase]
    const voltage = (Math.abs(s.capV) / 1000).toFixed(2)
    const energy = s.record.energy == null ? '—' : round(s.record.energy, 3)
    return {
      phase,
      stage,
      name: s.held && !s.reading.valid ? '输入无效' : name,
      shot: s.record.shot,
      value: s.held ? String(energy) : voltage,
      unit: s.held ? 'J' : 'kV',
      level: s.held ? null : clamp(Math.abs(s.capV) / VT)
    }
  }
  function stageTitle(c, row) {
    if (c.fig !== 11 || c.method !== 'integrated') return row.title
    if (row.key === 'charge') return row.pass === 1 ? '机内充电' : '机内再充'
    if (row.key === 'pulse') return '放电测 E' + row.pass
    return row.title
  }
  // Inverse of the expanded leading edge in snapshot. The extra hold interval
  // keeps a seek to the end of the trace inside the same pulse.
  function seekPulse(row, seconds) {
    const progress = Math.cbrt(clamp(seconds / pulseDuration))
    const fraction = progress >= 1 ? 0.99 : switchTime + sweepLength * progress + 1e-12
    return row.start + fraction * (row.end - row.start)
  }
  // Each row represents one repeatable phase. The release and reset stages
  // are explicit so seeking never leaves a previously energized branch active.
  function timeline(c) {
    const rows = []
    let elapsed = 0
    const energy = c.fig === 11
    const section = (sign, pass, key, title, seconds, camera) => {
      rows.push({ sign, pass, key, title, start: elapsed, end: elapsed + seconds, camera })
      elapsed += seconds
    }
    for (const sign of [c.first, -c.first]) {
      const first = sign === c.first
      const add = (key, title, length, camera, pass = 1) => section(sign, pass, key, title, length, camera)
      add('prepare', first ? '核对布置' : '反转 VT', first ? 3.6 : 3, first ? 'overview' : 'source')
      add('route', energy ? '规定部位接地' : '选观察点', 3.8, energy ? 'earth' : 'pickup')
      add('connect', c.fig === 9 ? '同组并接' : '选线接地', 3.1, 'leads')
      add('charge', energy ? 'A · 充电' : '充电', 3.2, 'source')
      add('pulse', energy ? 'B · 测 E1' : '放电采集', 4.3, energy ? 'source' : 'leads')
      if (energy) {
        add('remove', '移除设备', 3.4, 'overview', 2)
        add('charge', 'A · 再充', 3.2, 'source', 2)
        add('pulse', 'B · 测 E2', 4.3, 'source', 2)
        add('compare', '比较能量', 3.8, 'scope', 2)
      } else {
        add('read', '读取峰值', 3.9, 'network')
        add('recover', '核查恢复', 4.0, 'monitor')
      }
    }
    return { rows, duration: elapsed }
  }
  function snapshot(c, plan, seconds) {
    const time = Math.max(0, Math.min(plan.duration, seconds))
    const index = plan.rows.findIndex(row => time < row.end)
    const row = plan.rows[index < 0 ? plan.rows.length - 1 : index]
    const part = clamp((time - row.start) / (row.end - row.start))
    const { sign, key, pass } = row
    const energy = c.fig === 11
    const unplug = key === 'remove' ? clamp((part - 0.14) / 0.48) : 0
    const removed = energy && pass === 2 && (key !== 'remove' || part >= 0.14)
    const charging = key === 'charge',
      firing = key === 'pulse'
    const progress = firing ? clamp((part - switchTime) / sweepLength) : 0
    // Expand the leading edge, then show the decay to 40 ms.
    const pulseTime = pulseDuration * progress ** 3
    // A moving contact is open, never both connected at once.
    const conducting = firing && part >= switchTime && progress < 1
    const transferring = (charging && part < 0.07) || (firing && part < switchTime)
    const status = transferring ? 'open' : charging ? 'A' : firing ? 'B' : 'idle'
    const charged = charging ? clamp((part - 0.07) / (energy ? 0.75 : 0.9)) : 0
    const nominal = charging ? VT * (1 - Math.pow(1 - charged, 3)) : 0
    const reading = readings(c, sign)
    const trace = response(c.fig, energy && !removed ? c.branch : null)
    const capV = firing ? trace.capacitor(pulseTime) : nominal
    const position = charging ? clamp(part / 0.07) : firing ? 1 - clamp(part / switchTime) : 0
    const circuit = connections(c)
    const acquired = ['read', 'recover', 'remove', 'compare'].includes(key)
    const record = capture(c, sign, key === 'remove' ? 1 : pass, reading)
    const state = {
      ...row,
      title: stageTitle(c, row),
      time,
      part,
      position,
      trace,
      capV,
      index: index < 0 ? plan.rows.length - 1 : index,
      energy,
      removed,
      unplug,
      charging,
      chargeProgress: charged,
      firing,
      conducting,
      transferring,
      pulseTime,
      progress,
      status,
      nominal,
      reading,
      record,
      integrated: record.kind === 'integrated',
      held: acquired || (firing && progress >= 1),
      selected: energy || removed ? '' : c.target,
      active: removed ? [] : circuit.active,
      grounded: removed ? [] : circuit.grounded,
      apart: removed ? [] : circuit.apart,
      acquired,
      reverse: sign !== c.first,
      complete: time === plan.duration,
      peState: removed ? 'absent' : energy ? 'bonded' : c.pe ? 'closed' : 'open',
      feState: removed ? 'absent' : energy ? 'circuit-earth' : 'open'
    }
    if (state.integrated) state.fixture = fixtureState(state)
    return state
  }
  return {
    names,
    points,
    leads,
    recoveryCases,
    initial,
    connections,
    patterns,
    targets,
    pointName,
    conditions,
    groupKey,
    normalize,
    lineName,
    signText,
    round,
    clamp,
    response,
    pulseDuration,
    seekPulse,
    capture,
    stageTitle,
    sampleAt,
    readings,
    decision,
    timeline,
    snapshot
  }
})()
if (typeof module !== 'undefined') module.exports = Defib
