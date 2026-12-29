/* A conceptual high-impedance differential display. The three terminals
   correspond to Y1, midpoint R and Y2. No assumption about a bench scope's
   chassis earth or an ordinary probe being suitable is made by the model. */
function buildReadout(k, detector, source) {
  const { group, block, bar, root, focus, world, connect, jack, screen, label, color, steel, movable } = k
  const scope = focus(group(root, '显示与采集', [0.798, 0.376, -0.474]), 'scope')
  scope.scale.setScalar(1.31)
  scopeBody(k, scope)
  block(scope, [0, -0.018, 0], [0.54, 0.031, 0.267], 0x44647d, 0.005)
  for (const x of [-0.232, 0.232])
    for (const z of [-0.108, 0.108]) bar(scope, [x, -0.286, z], [x, -0.033, z], 0.014, steel)
  block(scope, [0, -0.277, 0], [0.52, 0.019, 0.27], 0x344f62, 0.004)
  k.mark('screen', scope, [-0.097, 0.17, 0.11])
  const sockets = []
  const mid = group(scope, '测量网络参考通道')
  const empty = group(scope, '参考端未接')
  for (let i = 0; i < 4; i++) {
    const x = 0.49 * ((658 + 87 * i) / 1024 - 0.5)
    if (i === 1) jack(empty, [x, 0.054, 0.105], [0, 0, 1], color.ref, false)
    sockets.push(
      world(
        scope,
        jack(
          i === 1 ? mid : scope,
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
  const legend = ['Y1 · R · Y2     Zin > 1 MΩ', '100 Ω   /   能量采集'].map(t =>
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
    signal.visible = mid.visible = legend[0].visible = !s.energy
    empty.visible = s.energy
    energy.visible = legend[1].visible = s.energy
    const stamp = [
      s.sign,
      s.key,
      s.pass,
      s.energy,
      s.reading.peak,
      s.reading.e1,
      s.reading.e2,
      s.firing ? Math.floor(s.progress * 60) : 0,
      s.reading.computed
    ].join('/')
    display.update(stamp, s)
  })
  return sockets
}
function drawReadout(ctx, w, h, s) {
  ctx.fillStyle = '#071f2e'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#174050'
  ctx.lineWidth = 2
  for (let y = 110; y < h; y += 48) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
    ctx.stroke()
  }
  if (s.key === 'compare' && s.reading.valid) {
    drawComparison(ctx, w, h, s)
    return
  }
  ctx.font = 'bold 49px Arial'
  ctx.fillStyle = '#7fe0e6'
  ctx.fillText(s.energy ? '100 Ω   /   E' + (s.key === 'remove' ? 1 : s.pass) : 'Y1 − Y2    /    PEAK', 30, 69)
  const v = s.reading
  const show = s.acquired || (s.firing && s.progress >= 1)
  const integrating = s.conducting && s.energy && v.computed
  const sample = integrating
    ? s.trace.joules(s.pulseTime)
    : s.energy
      ? s.pass === 1 || s.key === 'remove'
        ? v.e1
        : v.e2
      : v.peak
  const text = (show || integrating) && v.valid ? sample.toFixed(2) : '--'
  ctx.font = 'bold 125px Arial'
  ctx.fillStyle = '#82f6bb'
  ctx.fillText(text + (s.energy ? ' J' : ' V'), 30, 251, w - 60)
  ctx.fillStyle = '#d4e5ee'
  ctx.font = 'bold 45px Microsoft YaHei'
  const tip = s.key === 'remove' ? '保留 E1' : show ? '教学示值' : s.conducting ? '采集中' : '等待触发'
  ctx.fillText(tip, 32, 344)
  ctx.font = 'bold 44px Arial'
  ctx.fillStyle = '#ffcf79'
  ctx.fillText(s.sign === 1 ? 'VT +' : 'VT −', 535, 344)
  ctx.fillStyle = '#254355'
  ctx.fillRect(30, 390, w - 60, 40)
  const fraction = !v.valid
    ? 0
    : show || integrating
      ? sample / (s.energy ? v.scale : 1.6)
      : s.firing
        ? s.progress
        : 0
  ctx.fillStyle = show ? '#40deba' : '#81a6bf'
  ctx.fillRect(30, 390, (w - 60) * fraction, 40)
  if (!s.energy && show) {
    ctx.fillStyle = '#ffb151'
    ctx.fillRect(30 + (w - 60) / 1.6, 380, 5, 59)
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
