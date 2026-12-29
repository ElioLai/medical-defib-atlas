const isEcg = k => k === '225' || k === '227'
const isBench = k => isEcg(k) || k === '234'
const modes = {
  cm: ['共模恢复', '201.103', '增补图 9'],
  dm: ['差模恢复', '201.102', '增补图 10'],
  energy: ['能量减少', '201.104', '替换图 11'],
  press: ['带压恢复', '201.101', '共模 b）'],
  barrier: ['防护与隔膜', '201.101', '共模 a）']
}
const modesFor = k => (isEcg(k) ? ['cm', 'dm', 'energy'] : k === '234' ? ['press', 'barrier'] : [])
const clamp = (n, a, b) => Math.min(b, Math.max(a, n))
const fixed = (value, digits = 1) => Number(value).toFixed(digits)
const neat = value => Number(value.toFixed(2))
const figPage = (k, m) => (k === '234' ? 12 : (k === '227' ? 19 : 17) + { dm: 0, cm: 1, energy: 2 }[m])
const fieldDefaults = {
  cm: { time: 4.2, amp: 92, integrity: 'ok' },
  dm: { time: 4.2, amp: 92, integrity: 'ok' },
  energy: { pos1: 294, pos2: 320, neg1: 291, neg2: 320 },
  press: { base: 50, time: 8, ratio: 108, hold: 35 },
  barrier: { pos: 0.82, neg: 0.94, sensor: 'dome', bubbles: 'no', length: 80 }
}
const setups = {
  ecg: [
    ['达标边界', { time: 5, amp: 80 }],
    ['幅度不足', { amp: 79 }],
    ['设置丢失', { integrity: 'settings' }]
  ],
  energy: [
    ['恰好 90%', { pos1: 288, neg1: 288 }],
    ['负极性不足', { neg1: 287 }],
    ['双向不足', { pos1: 285, neg1: 286 }]
  ],
  press: [
    ['达标边界', { time: 10, ratio: 120, hold: 30 }],
    ['超时', { time: 10.1 }],
    ['提前漂移', { hold: 29 }]
  ],
  barrier: [
    ['达标边界', { pos: 1, neg: 1 }],
    ['反向超限', { neg: 1.01 }],
    ['隔膜漏气', { bubbles: 'yes' }]
  ]
}
const presets = m => setups[m === 'cm' || m === 'dm' ? 'ecg' : m]
function fresh(key, mode) {
  return {
    key,
    mode: mode || modesFor(key)[0] || 'review',
    pol: 1,
    method: 'scope',
    device: 'I',
    supply: 'both',
    leads: key === '225' ? 10 : 5,
    terminal: 'LL',
    pin: 0,
    wearable: false,
    classified: 'unknown',
    host: 'standalone',
    exception: 'none',
    connection: 'unknown',
    selected: ['227', '234'],
    ...fieldDefaults[mode || modesFor(key)[0]]
  }
}
function leadRow(s) {
  const points =
    s.leads === 2
      ? ['LA', 'RA']
      : s.leads === 3
        ? ['LA', 'RA', s.terminal]
        : ['LA', 'RA', 'LL', 'RL', ...(s.leads === 5 ? ['V'] : ['V1', 'V2', 'V3', 'V4', 'V5', 'V6'])]
  const p1 = points[s.pin]
  let p2 = points.filter(p => p !== p1)
  if (s.key === '225' && s.leads === 3 && s.terminal === 'LL+RL') {
    points[2] = 'LL'
    p2 = points.filter((_, i) => i !== s.pin).concat('RL')
  }
  const common = s.mode === 'cm'
  const energy = s.mode === 'energy'
  const rest = s.key === '225' ? '备用' : '待机'
  const labels =
    s.leads < 4 ? ['Ⅰ', 'Ⅰ', s.terminal === 'RL' ? '备用' : 'Ⅱ'] : ['Ⅰ', 'Ⅱ', 'Ⅲ', rest, ...points.slice(4)]
  const connectorList = s.leads === 2 ? ['LA'] : points
  return {
    list: connectorList,
    p1: points[s.pin],
    p2: p2.join(' · '),
    display: labels[s.pin],
    all: points.concat(s.leads === 3 && s.terminal === 'LL+RL' ? ['RL'] : []),
    count: common
      ? '正、负极性各 5 次'
      : energy
        ? '每一适用连接，正反极性分别比较'
        : s.leads === 3
          ? '本行 2 次，间隔 20 s'
          : '本行 1 次'
  }
}
const condition = {
  ok: '原模式、设置、数据和功能均正常',
  settings: '操作者设置丢失',
  data: '存储数据丢失',
  mode: '原运行模式未恢复',
  function: '预期功能异常'
}
const targetDepth = s => Math.min(75, neat(s.length * 0.9))
const ratioFor = (s, pol) => (pol > 0 ? s.pos1 / s.pos2 : s.neg1 / s.neg2)
function evaluate(s) {
  const tests = []
  const check = (ok, pass, fail) => tests.push({ ok, label: ok ? pass : fail })
  let tip = ''
  if (s.mode === 'energy') {
    for (const [label, a, b] of [
      ['正', s.pos1, s.pos2],
      ['负', s.neg1, s.neg2]
    ]) {
      const ratio = fixed((100 * a) / b, 2)
      check(10 * a >= 9 * b, label + '极性 ' + ratio + '% ≥ 90%', label + '极性 ' + ratio + '% < 90%')
    }
    tip =
      s.pos1 > s.pos2 || s.neg1 > s.neg2
        ? '比值超过 100%，请复核 E₁、E₂ 顺序、单位和试验条件。'
        : '每个极性单独比较 E₁ 和 0.90 × E₂。阈值按原始数值计算。'
  } else if (s.mode === 'barrier') {
    for (const [label, v] of [
      ['正向', s.pos],
      ['反向', s.neg]
    ]) {
      check(v <= 1, label + '峰值 ' + fixed(v, 2) + ' V ≤ 1 V', label + '峰值 ' + fixed(v, 2) + ' V > 1 V')
    }
    if (s.sensor === 'dome') check(s.bubbles === 'no', '完整膜片未见气泡', '完整膜片试验出现气泡')
    tip =
      s.sensor === 'tip'
        ? '浸入参考长度 ' + targetDepth(s) + ' cm。传感器与导管整体试验。'
        : s.sensor === 'single'
          ? '完整的一次性传感器整体试验。'
          : '复测完整隔膜，并在图 201.102 的条件下检查气泡。'
  } else if (s.mode === 'press') {
    check(s.base >= 30 && s.base <= 70, '初始输出在 30%～70% FS', '初始输出超出 30%～70% FS')
    check(s.time <= 10, '观察时刻 ≤ 10 s', '观察时刻超过 10 s')
    check(s.ratio >= 80 && s.ratio <= 120, '输出在初始值的 ±20% 内', '输出偏离初始值超过 20%')
    check(
      s.hold >= 30 && s.ratio >= 80 && s.ratio <= 120,
      '连续保持至少 30 s',
      s.ratio < 80 || s.ratio > 120 ? '超出范围，不能确认保持' : '连续保持不足 30 s'
    )
    tip =
      '允许 ' +
      neat(s.base * 0.8) +
      '～' +
      neat(s.base * 1.2) +
      '% FS，模拟读数 ' +
      neat((s.base * s.ratio) / 100) +
      '% FS。'
  } else {
    check(s.time <= 5, '恢复用时 ≤ 5 s', '超过 5 s 恢复窗口')
    check(s.amp >= 80, '信号幅度 ≥ 原输出的 80%', '信号幅度低于原输出的 80%')
    check(s.integrity === 'ok', '模式、设置、数据和功能正常', condition[s.integrity])
    tip = '用放电前的记录幅度作分母。5 mV 峰峰值是参考输入。'
  }
  return {
    tests,
    ok: tests.every(t => t.ok),
    tip,
    review: s.mode === 'energy' && (s.pos1 > s.pos2 || s.neg1 > s.neg2),
    invalid: s.mode === 'press' && (s.base < 30 || s.base > 70)
  }
}
function grounding(s) {
  if (s.mode === 'press')
    return s.device === 'I'
      ? 'Ⅰ 类设备的 PE 端子与所有 FE 端子都接到试验电路 PE。'
      : '将金属箔、未接 FE 的导电可触及部分及所有 FE 端子接到试验电路 PE。'
  if (s.mode === 'barrier')
    return '按图 201.101 及通标核查测点，切换 S₂ 选择被测部分。不要把带压恢复 b）的接地条件照搬到 a）。'
  if (s.mode === 'energy') return '按 8.5.5.2 核对接地对象。移去设备时断开 C、D，E、F 与 100 Ω 负载保留。'
  if (s.mode === 'dm') return 'P₁ 接选中导联，P₂ 接其余导联并接地。区分患者回路、设备 PE 与 FE。'
  return s.device === 'I'
    ? 'Ⅰ 类共模电压施加在并联的全部导联（含中性电极）与 FE 端子之间。'
    : 'Ⅱ 类或内部电源设备，按实物采用 FE 端子和／或与外壳紧贴的金属箔作为回路另一端。'
}
function schedule(s) {
  const row = leadRow(s)
  const polarity = s.pol === 1 ? '正' : '负'
  if (s.mode === 'energy') {
    const p = s.pol === 1 ? [s.pos1, s.pos2] : [s.neg1, s.neg2]
    const integrated = s.method === 'integrated'
    const acquisition = integrated ? '集成工装内置充电、储能、放电和 100 Ω 负载计量回路。' :
      '示波器经高压隔离前端观察 E、F 间电压，对 u² / 100 Ω 积分。'
    const rows = [
      [integrated ? '接入' : '接入设备', '保留测量支路', 'C、D 接入设备和指定电缆，设备支路串联 400 Ω。' + acquisition, 'load'],
      [
        '测 E₁',
        polarity + '极性 · 设备接入',
        (integrated ? '机内开关转向放电，采集结束后读取工装的单次能量' : '开关 S 经 A 充电后切到 B。记录示波器对完整脉冲的积分结果') +
          ' E₁ = ' + p[0] + ' J。',
        'e1'
      ],
      [integrated ? '移去' : '移去设备', '安全隔离后断开 C、D', '移去设备及其电缆。保留发生器、100 Ω 负载和 E、F 测量通道。', 'remove'],
      [
        '测 E₂',
        polarity + '极性 · 设备移去',
        (integrated ? '机内再次放电。100 Ω 负载保留，读取工装显示的' : '保留 100 Ω 负载，在相同极性下重复充放电。示波器积分值') +
          ' E₂ = ' + p[1] + ' J。',
        'e2'
      ],
      [
        '比较',
        '同极性比值 ' + fixed(100 * ratioFor(s, s.pol), 2) + '%',
        '核对 E₁ ≥ 0.90 E₂。反转极性后成对重测，各适用连接依次进行。',
        'read'
      ]
    ]
    if (integrated) {
      rows.splice(1, 0, ['充电', polarity + '极性 · 机内充电',
        '工装内部电源经限流支路给 32 µF 电容充电。面板显示电容电压幅值（kV），本次能量待测。', 'charge1'])
      rows.splice(4, 0, ['再充', polarity + '极性 · 同机再充电',
        '设备支路已断开。保持原极性，使用同一台集成工装内的充电电路重新储能。', 'charge2'])
    }
    return rows
  }
  if (s.mode === 'press')
    return [
      [
        '建立压力',
        '给传感器施加稳定试验压力',
        '初始输出为满量程的 ' + s.base + '%。要求在 30%～70% FS，选定灵敏度后保持压力。',
        'base'
      ],
      ['确认接地', '核查图 201.101 的恢复试验连接', grounding(s), 'ground'],
      ['放电', '维持压力并承受一次试验放电', '以放电为计时起点。记录原输出，恢复偏差相对于这个值计算。', 'pulse'],
      [
        '看恢复',
        fixed(s.time) + ' s · 读数为原输出的 ' + s.ratio + '%',
        '检查 10 s 内是否回到原输出的 80%～120%。不以满量程作为偏差基准。',
        'restore'
      ],
      [
        '看保持',
        '继续观察 ' + s.hold + ' s',
        s.ratio < 80 || s.ratio > 120
          ? '该模拟读数已经越界，不能据此确认保持时间。'
          : '从回到范围起连续保持至少 30 s。另按适用性复核图 201.102 隔膜泄漏。',
        'read'
      ]
    ]
  if (s.mode === 'barrier') {
    const dome = s.sensor === 'dome'
    const seq = [
      [
        '准备',
        '确认传感器结构',
        dome
          ? '带可更换传压隔膜的结构先去除膜片。复测时要换装完整膜片。'
          : s.sensor === 'tip'
            ? '整体浸入生理盐水，长度取 75 cm 和不含连接端实长的 90% 两者中较小值，即 ' + targetDepth(s) + ' cm。'
            : '一次性使用的传感器保持完整并整体试验。',
        'base'
      ],
      [
        '选测点',
        '按 S₂ 选择适用的测量位置',
        '依图 201.101 核对测量网络、传感器和受测部位。本例用示波器观察 Y₁ 与 Y₂ 之间的峰值。',
        'ground'
      ],
      ['正向', '正向峰值 ' + fixed(s.pos, 2) + ' V', 'S₁ 动作后，读取测量网络 Y₁−Y₂ 峰值，限值为 1 V。', 'pulse'],
      [
        '反向',
        '反向峰值 ' + fixed(s.neg, 2) + ' V',
        '反转 5 kV 电源的极性，重复试验。按绝对峰值检查，同时复核基本安全和基本性能。',
        'reverse'
      ]
    ]
    if (dome)
      seq.push(
        [
          '换膜',
          '换装完整膜片并重复',
          '完整膜片须经重复试验并确认未被刺破。输入栏取各适用测次中每个极性的最不利峰值。',
          'replace'
        ],
        [
          '查漏',
          '图 201.102 · ' + (s.bubbles === 'yes' ? '出现气泡' : '未见气泡'),
          '隔膜浸水，旋塞关闭。空气压力约 0.5 s 逐渐升至 +50 kPa，保持约 10 s，观察气泡。',
          'leak'
        ]
      )
    else
      seq.push([
        '复核',
        '整体验证',
        '复核其他适用的要求和试验，以及基本安全与基本性能。峰值仅代表本练习的两个测量结果。',
        'read'
      ])
    return seq
  }
  const cm = s.mode === 'cm'
  return [
    [
      '基准',
      '记录放电前的 10 Hz 正弦信号',
      '设备通电。S₂ 闭合' + (cm ? '、S₃ 断开' : '') + '，调至 5 mV 峰峰值，增益取不削波的最大偏转。',
      'base'
    ],
    [
      '隔离',
      cm ? '断开 S₂，闭合 S₃' : '断开 S₂，核对 P₁ 与 P₂',
      cm
        ? '隔离信号源，桥接所有导联（含中性电极）。' + grounding(s)
        : '本次 P₁ 为 ' + row.p1 + '，P₂ 为 ' + row.p2 + '。导联设置为 ' + row.display + '。',
      'isolate'
    ],
    [
      '充电',
      'S₁ 切至 A · 约 10 s',
      '检查试验条件后给储能电容充电。动画缩时显示，真实时序以标准和仪器记录为准。',
      'charge'
    ],
    [
      '放电',
      'S₁ 切至 B · 200 ± 100 ms',
      (cm ? polarity + '极性，全部导联一起承受试验电压。' : '单一导联与其余导联之间承受试验电压。') +
        '随后断开 S₁，复位以消除残余电压。',
      'pulse'
    ],
    [
      '恢复',
      '立即恢复参考信号',
      'S₁ 已复位。立即闭合 S₂' + (cm ? '、断开 S₃' : '') + '。在放电后的 5 s 内对照原输出和运行状态。',
      'restore'
    ],
    [
      '判读',
      fixed(s.time) + ' s · 输出幅度为原来的 ' + s.amp + '%',
      '同时核查原运行模式、设置、数据和预期功能。' + row.count + '。',
      'read'
    ]
  ]
}
