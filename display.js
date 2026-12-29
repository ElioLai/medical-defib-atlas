/* A conceptual high-impedance differential display. The three terminals
   correspond to Y1, midpoint R and Y2. No assumption about a bench scope's
   chassis earth or an ordinary probe being suitable is made by the model. */
function buildReadout(k, detector, source) {
  const { group, block, bar, root, focus, world, connect, jack, screen, label, color, steel, movable } = k
  const { unit, meter } = integratedMeter(k)
  const scope = focus(group(root, '示波器', [0.798, 0.376, -0.474]), 'scope')
  scope.scale.setScalar(1.31)
  scopeBody(k, scope)
  block(scope, [0, -0.018, 0], [0.54, 0.031, 0.267], 0x44647d, 0.005)
  for (const x of [-0.232, 0.232])
    for (const z of [-0.108, 0.108]) bar(scope, [x, -0.286, z], [x, -0.033, z], 0.014, steel)
  block(scope, [0, -0.277, 0], [0.52, 0.019, 0.27], 0x344f62, 0.004)
  k.mark('screen', scope, [-0.097, 0.17, 0.11])
  const sockets = []
  const mid = group(scope, '测量网络参考通道')
  // A front-end module covers the usual channel ports for load measurements.
  const isolated = group(scope, '专用高压隔离采集前端')
  block(isolated, [0.13, 0.052, 0.117], [0.199, 0.067, 0.025], 0x174758, 0.005)
  label(isolated, 'ISO', [0.197, 0.052, 0.131], 0.054, 0.028, '#ffdc86', '#174758')
  label(isolated, 'HV', [0.111, 0.052, 0.131], 0.045, 0.026, '#94f0db', '#174758')
  for (let i = 0; i < 4; i++) {
    const x = 0.49 * ((658 + 87 * i) / 1024 - 0.5)
    if (i === 0 || i === 2)
      bar(isolated, [x, 0.054, 0.129], [x, 0.054, 0.135], 0.014, i === 0 ? 0xefad49 : 0x995ba6)
    sockets.push(
      world(
        scope,
        jack(
          i === 1 || i === 3 ? mid : scope,
          [x, 0.054, 0.105],
          [0, 0, 1],
          [0xefad49, color.ref, 0x85418b, 0x5174a8][i],
          i !== 3
        )
      )
    )
  }
  k.anchors['scope-port'] = sockets[2]
  const signal = group(root, '检测信号')
  const energy = group(root, '能量读数')
  const legend = ['示波器   /   Y1 − Y2', '示波器   /   100 Ω'].map(t =>
    label(scope, t, [-0.084, 0.314, 0.066], 0.311, 0.038, '#f4fffa', '#1b4351')
  )
  block(scope, [-0.084, 0.312, 0.064], [0.313, 0.044, 0.003], 0x1b4351)
  // The jacket follows the display socket. This also distinguishes the
  // isolated low-side sense cable from the green reference track on Fig. 11.
  const channelColors = [0xb67b21, color.ref, 0x823c88]
  detector.forEach((p, i) => {
    const tip = sockets[i]
    connect(
      signal,
      [
        p,
        [p[0] + 0.009, p[1] + 0.018, p[2] + 0.024],
        [0.392, 0.448 - i * 0.055, -0.208 + i * 0.041],
        [0.453, 0.483 - i * 0.045, -0.194 + i * 0.041],
        [0.578, 0.504 - i * 0.032, -0.191 + i * 0.041],
        [0.766, 0.496 - i * 0.033, -0.186 + i * 0.043],
        [tip[0] - 0.053, 0.472 - i * 0.029, -0.178 + i * 0.041],
        [tip[0] - 0.011, 0.451 - i * 0.022, -0.198 + i * 0.038],
        [tip[0], tip[1], tip[2] + 0.033],
        tip
      ],
      channelColors[i],
      0.0044,
      ['Y1', 'R', 'Y2'][i]
    )
  })
  const high = sockets[0],
    low = sockets[2]
  const senseTails = [
    [
      [0.432, 0.494, -0.047],
      [0.544, 0.493, -0.126],
      [0.735, 0.482, -0.155],
      [high[0] - 0.052, 0.475, -0.159],
      [high[0] - 0.011, 0.453, -0.187],
      [high[0], high[1], high[2] + 0.034],
      high
    ],
    [
      [1.162, 0.483, -0.05],
      [1.12, 0.485, -0.134],
      [low[0] + 0.055, 0.469, -0.174],
      [low[0] + 0.012, 0.45, -0.209],
      [low[0], low[1], low[2] + 0.034],
      low
    ]
  ]
  source.sensePaths.forEach((path, i) => {
    connect(energy, [...path, ...senseTails[i]], channelColors[i * 2], 0.004, '无感负载两端的隔离采集示意')
  })
  const display = screen(scope, [-0.098, 0.176, 0.107], 0.232, 0.15, 742, drawReadout)
  movable.push(s => {
    scope.visible = !s.integrated
    unit.visible = s.integrated
    signal.visible = mid.visible = legend[0].visible = !s.energy
    isolated.visible = energy.visible = legend[1].visible = s.energy && !s.integrated
    const stamp = [
      s.sign,
      s.key,
      s.pass,
      s.energy,
      s.reading.peak,
      s.reading.e1,
      s.reading.e2,
      s.conducting,
      s.held,
      s.firing ? Math.floor(s.progress * 160) : 0,
      s.reading.computed
    ].join('/')
    if (s.integrated) meter.update(stamp, s)
    else display.update(stamp, s)
  })
  return sockets
}
// Generic cutaway for the optional built-in meter. The back and the sloping
// source board form one housing. No front panel, logo or controls are traced.
function integratedMeter(k) {
  const { group, root, focus, block, label, screen } = k
  const unit = focus(group(root, '集成工装', [0.805, 0, -0.103]), 'scope')
  block(unit, [0, 0.216, -0.205], [0.81, 0.426, 0.412], 0x3e596b, 0.015)
  block(unit, [0, 0.586, -0.17], [0.812, 0.312, 0.335], 0xe3ecf0, 0.018)
  block(unit, [0, 0.589, 0.002], [0.776, 0.267, 0.017], 0x123b4b, 0.008)
  // Internal measurement stays with the source when the DUT is removed.
  block(unit, [0, 0.412, 0.044], [0.793, 0.035, 0.094], 0x456679, 0.007)
  label(unit, '集成工装', [0.225, 0.665, 0.013], 0.233, 0.052, '#e5f5fa', '#123b4b')
  label(unit, '100 Ω   →   ∫   →   J', [0.225, 0.578, 0.013], 0.265, 0.041, '#9ef6d2', '#123b4b')
  label(unit, '内置采集   /   示意', [0.225, 0.508, 0.013], 0.267, 0.036, '#b3d5e0', '#123b4b')
  k.mark('internal', unit, [-0.153, 0.589, 0.014])
  const meter = screen(unit, [-0.15, 0.589, 0.013], 0.42, 0.236, 840, drawReadout)
  return { unit, meter }
}

function drawReadout(ctx, w, h, s) {
  if (s.key === 'compare' && s.reading.valid && !s.integrated) {
    ctx.fillStyle = '#071f2e'
    ctx.fillRect(0, 0, w, h)
    drawComparison(ctx, w, h, s)
  } else {
    drawInstrument(ctx, w, h, s.record, livePoint(s))
  }
}

function drawComparison(ctx, w, h, s) {
  const v = s.reading
  ctx.font = 'bold 44px Microsoft YaHei'
  ctx.fillStyle = '#b9e1ef'
  ctx.fillText('100 Ω   /   ' + Defib.signText(s.sign) + '   ·   教学示值', 29, 55)
  const scale = (w - 62) / v.scale
  for (const [i, value] of [v.e1, v.e2].entries()) {
    const y = 126 + i * 105
    ctx.fillStyle = i ? '#64dfc8' : '#ffc26e'
    ctx.font = 'bold 45px Microsoft YaHei'
    ctx.fillText(i ? 'E2  移除' : 'E1  接入', 30, y)
    ctx.fillText(value.toFixed(3) + ' J', 331, y, w - 364)
    ctx.fillRect(31, y + 16, scale * value, 21)
  }
  ctx.fillStyle = v.pass ? '#80f7c4' : '#ffb892'
  ctx.font = 'bold 80px Arial'
  ctx.fillText(Defib.round(v.ratio, 4) + '%', 28, 374, w - 52)
  ctx.font = 'bold 43px Microsoft YaHei'
  ctx.fillText(v.pass ? 'E1 ≥ 0.90 × E2' : 'E1 < 0.90 × E2', 31, h - 35)
}
