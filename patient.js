/* Class I monitor. Separate conductive shell, isolated metal, case foil,
   bottom foil, insulated probe, I/O and two exposed functional-earth posts. */
function buildMonitor(k) {
  const {
    T,
    root,
    group,
    world,
    assets,
    roundEdges,
    block,
    bar,
    ball,
    label,
    post,
    jack,
    connect,
    focus,
    color,
    screen,
    contact,
    paint,
    steel,
    alloy,
    rubber,
    ink,
    gold,
    movable
  } = k
  const unit = focus(group(root, 'ECG 监护仪', [-0.802, 0, -0.27]), 'monitor')
  const foil = paint(0xa2bbcd, 0.32, 0.4)
  const clipMetal = paint(0xbb7837, 0.47, 0.34)
  const base = focus(block(unit, [0, 0.0009, 0.026], [0.74, 0.0018, 0.536], foil, 0, '底部金属箔'), 'pickup')
  k.action(base, 'point', 'base')
  block(unit, [0, 0.002, 0.29], [0.736, 0.001, 0.006], color.measure)
  block(unit, [0, 0.022, 0], [0.49, 0.04, 0.277], rubber, 0.011)
  contact(unit, [0, 0.003, 0.01], 0.62, 0.36, 0.62)
  const housing = assets.housing('display', [0.582, 0.418, 0.275], [0, 0.244, 0])
  roundEdges(housing, 0.018, 5)
  unit.add(housing)
  block(unit, [-0.02, 0.261, 0.14], [0.472, 0.306, 0.017], 0x112637, 0.018)
  const ecg = screen(unit, [-0.02, 0.261, 0.15], 0.453, 0.284, 704, drawPatientScreen)
  k.mark('ecg', unit, [-0.133, 0.291, 0.153])
  k.mark('bottom', unit, [-0.301, 0.002, 0.244])
  k.mark('case', unit, [-0.146, 0.458, 0.064])
  const lamp = block(
    unit,
    [0, 0.456, -0.092],
    [0.23, 0.015, 0.033],
    new T.MeshBasicMaterial({ color: 0x699599 }),
    0.005
  )
  for (let i = 0; i < 3; i++)
    block(unit, [0.251, 0.32 - i * 0.045, 0.143], [0.035, 0.022, 0.011], i === 0 ? 0x138a88 : steel, 0.004)
  const leds = focus(group(unit, '患者连接'), 'leads')
  const leads = [],
    connectorShells = [],
    plugs = []
  for (let i = 0; i < 4; i++) {
    const x = -0.19 + i * 0.117
    const port = k.action(group(leds, Defib.leads[i]), 'lead', i)
    const tip = jack(port, [x, 0.066, 0.139], [0, 0, 1], i === 3 ? color.measure : color.slate, true)
    // Place the observation clip on an actual plugged connector.
    const collar = group(port, '连接器外壳夹')
    bar(collar, [x, 0.066, 0.153], [x, 0.066, 0.161], 0.0125, clipMetal)
    block(collar, [x, 0.079, 0.157], [0.014, 0.008, 0.013], color.measure, 0.002)
    connectorShells.push(world(unit, [x, 0.083, 0.157]))
    const empty = k.action(group(leds, '备用空座'), 'lead', i)
    jack(empty, [x, 0.066, 0.139], [0, 0, 1], color.slate, false)
    label(leds, Defib.leads[i], [x, 0.099, 0.153], 0.074, 0.024, '#eef9fb', '#1a3b51')
    leads.push(world(unit, tip))
    plugs.push({ port, empty, collar })
  }
  const points = {}
  function clip(key, p, angle = 0) {
    const g = focus(group(unit, key, p), 'pickup')
    k.action(g, 'point', key)
    g.rotation.z = angle
    block(g, [0, 0, 0], [0.05, 0.011, 0.018], clipMetal, 0.003)
    block(g, [0.018, 0.006, 0], [0.027, 0.01, 0.02], color.measure, 0.002)
    points[key] = world(g, [0.029, 0.01, 0])
  }
  clip('base', [0.328, 0.009, 0.23])
  // A separate continuous patch folds over the top edge of the enclosure.
  const patch = focus(group(unit, '非导电外壳贴箔'), 'pickup')
  k.action(patch, 'point', 'foil')
  block(patch, [-0.141, 0.4545, 0.042], [0.201, 0.002, 0.165], foil)
  block(patch, [-0.141, 0.426, 0.14], [0.201, 0.023, 0.002], foil)
  const fold = new T.Mesh(new T.CylinderGeometry(0.0185, 0.0185, 0.201, 20, 1, true, 0, Math.PI / 2), foil)
  fold.rotation.z = -Math.PI / 2
  fold.position.set(-0.141, 0.437, 0.122)
  patch.add(fold)
  for (let n = 0; n < 6; n++) {
    const wrinkle = block(patch, [-0.221 + 0.03 * n, 0.4556, 0.05], [0.001, 0.0005, 0.14], 0xbfcdd6)
    wrinkle.rotation.y = ((n % 3) - 1) * 0.09
  }
  const coverTag = label(patch, '外壳箔', [-0.15, 0.457, 0.058], 0.136, 0.047, '#17364d')
  coverTag.rotation.x = -Math.PI / 2
  clip('foil', [-0.066, 0.461, 0.038])
  const bus = focus(group(unit, '信号及附件端口'), 'pickup')
  function socket(id, x, z, txt, shade = color.signal) {
    const pad = group(bus, id, [x, 0.455, z])
    k.action(pad, 'point', id)
    pad.rotation.x = -Math.PI / 2
    block(pad, [0, 0, 0], [0.067, 0.062, 0.006], 0x204158, 0.004)
    points[id] = world(pad, post(pad, [0, 0, 0.004], shade, 0.01))
    label(pad, txt, [0, -0.049, 0.004], 0.075, 0.027, '#17364d')
    if (id === 'in' || id === 'out') {
      for (const xx of [-0.021, 0.021]) bar(pad, [xx, 0.014, 0.004], [xx, 0.014, 0.011], 0.004, gold)
      bar(pad, [-0.021, 0.014, 0.011], [0.021, 0.014, 0.011], 0.003, alloy)
      bar(pad, [0, 0.014, 0.011], [0, 0, 0.011], 0.003, alloy)
    }
  }
  socket('in', 0.019, -0.05, 'SIP')
  socket('out', 0.108, -0.027, 'SOP')
  socket('unused', 0.202, -0.004, 'AUX')
  const metal = k.action(group(bus, '可触及金属件'), 'point', 'metal')
  block(metal, [0.239, 0.298, 0.139], [0.05, 0.106, 0.01], alloy, 0.004)
  bar(metal, [0.245, 0.191, 0.138], [0.245, 0.191, 0.152], 0.023, alloy)
  points.metal = world(bus, [0.245, 0.191, 0.153])
  points.shell = connectorShells[2]
  // The insulated probe sits entirely on the front part of the top cover.
  // Its own cable enters a dedicated socket in front of the I/O row.
  const temp = k.action(group(bus, 'TEMP 绝缘探头'), 'point', 'temp')
  bar(temp, [0.127, 0.474, 0.087], [0.258, 0.474, 0.087], 0.016, color.ivory)
  bar(temp, [0.203, 0.474, 0.087], [0.258, 0.474, 0.087], 0.017, foil)
  bar(temp, [0.027, 0.453, 0.087], [0.027, 0.464, 0.087], 0.011, rubber)
  connect(
    temp,
    [
      [0.127, 0.474, 0.087],
      [0.105, 0.475, 0.087],
      [0.068, 0.486, 0.091],
      [0.039, 0.484, 0.089],
      [0.027, 0.474, 0.087],
      [0.027, 0.464, 0.087]
    ],
    rubber,
    0.0036,
    'TEMP 探头电缆'
  )
  points.temp = world(temp, [0.244, 0.491, 0.087])
  points.ibp = world(unit, [0.161, 0.066, 0.151])
  points.ecg = leads.slice(0, 3).map((_, i) => world(unit, [-0.19 + 0.117 * i, 0.066, 0.151]))
  for (const [key, tip] of Object.entries(points)) {
    if (key !== 'ecg') k.anchors['probe-' + key] = tip
  }
  const mains = focus(group(unit, '网电源与接地端'), 'earth')
  const terminals = {}
  for (const [i, key] of ['L', 'N', 'PE', 'FE1', 'FE2'].entries()) {
    const z = -0.096 + i * 0.047
    const pad = group(mains, key, [-0.292, 0.161, z])
    pad.rotation.y = -Math.PI / 2
    const shade = [color.line, color.neutral, color.earth, color.fe, color.fe][i]
    terminals[key] = world(pad, post(pad, [0, 0, 0], shade, 0.011))
    label(pad, key, [0, 0.034, 0.003], 0.045, 0.025, '#143244')
  }
  k.anchors.open = terminals.FE2
  // This point represents the grounded patient circuit drawn inside Figure 11.
  const patientNode = group(unit, '图 11 患者电路地', [0.289, 0.12, 0.048])
  patientNode.rotation.y = Math.PI / 2
  terminals.circuit = world(patientNode, post(patientNode, [0, 0, 0.003], color.ref))
  label(patientNode, 'AP', [0, 0.035, 0.006], 0.052, 0.029)
  movable.push((s, c) => {
    patientNode.visible = s.energy && !s.removed
    const connected = Math.max(...s.active, ...s.grounded)
    points.shell = connectorShells[connected] || connectorShells[2]
    k.anchors['probe-shell'] = points.shell
    plugs.forEach(({ port, empty, collar }, i) => {
      collar.visible = i === connected
      port.visible = !s.removed && (s.active.includes(i) || s.grounded.includes(i))
      empty.visible = !port.visible
    })
    const exposed = s.key === 'read' || s.key === 'recover' || (s.firing && s.progress === 1)
    const recovery = Defib.recoveryCases[s.reading.recovery]
    let phase = s.energy ? 'idle' : exposed ? recovery.phase : s.conducting ? 'transient' : 'normal'
    if (phase === 'alarm' && s.key === 'recover' && s.part > 0.72) phase = 'reset'
    const alarm = ['paused', 'silent', 'alarm'].includes(phase)
    const tick = Math.floor(s.time * 10)
    ecg.update(phase + '/' + tick, { phase, tick, alarm })
    // Medium priority teaching case. The player clock is adjustable.
    const flash = alarm && tick % 20 < 10
    lamp.material.color.set(flash ? 0xffdb35 : phase === 'fault' ? 0xce703c : 0x77959a)
  })
  return { leads, points, terminals, connectorShells }
}
function drawPatientScreen(ctx, w, h, { phase, tick, alarm }) {
  const idle = phase === 'idle',
    transient = phase === 'transient',
    fault = phase === 'fault'
  ctx.fillStyle = '#061e2b'
  ctx.fillRect(0, 0, w, h)
  ctx.lineWidth = 1
  ctx.strokeStyle = '#12353d'
  for (let x = 0; x < 530; x += 32) {
    ctx.beginPath()
    ctx.moveTo(x, 70)
    ctx.lineTo(x, h - 64)
    ctx.stroke()
  }
  for (let y = 76; y < h - 50; y += 32) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(530, y)
    ctx.stroke()
  }
  ctx.font = 'bold 30px Arial'
  ctx.fillStyle = '#a9cbd2'
  ctx.fillText('ECG    II', 22, 44)
  ctx.fillText('SIM', 612, 44)
  if (alarm) {
    ctx.fillStyle = '#ffdf5d'
    ctx.fillRect(194, 4, 351, 56)
    ctx.fillStyle = '#162431'
    ctx.font = 'bold 29px Microsoft YaHei'
    ctx.fillText('心率高  ·  中优先级', 218, 43)
  }
  const ink = [alarm ? '#ffdf5d' : '#5ef1b1', '#54cfff']
  for (let row = 0; row < 2; row++) {
    ctx.beginPath()
    for (let x = 0; x < 519; x++) {
      const period = alarm ? 75 : 150
      const f = ((x + tick * 7) % period) / period
      const g = (m, b) => Math.exp(-(((f - m) / b) ** 2))
      const ecg =
        -9 * g(0.14, 0.038) +
        13 * g(0.33, 0.022) -
        76 * g(0.36, 0.014) +
        30 * g(0.392, 0.025) -
        19 * g(0.62, 0.075)
      const pleth = -56 * g(0.29, 0.105) - 30 * g(0.49, 0.16)
      const offset =
        idle || fault
          ? 0
          : transient && row === 0
            ? Math.max(-64, Math.min(46, 94 * Math.cos(x * 0.032 + tick * 0.17)))
            : row === 0
              ? ecg
              : pleth
      ctx.lineTo(12 + x, 156 + row * 158 + offset)
    }
    ctx.lineWidth = 4
    ctx.strokeStyle = ink[row]
    ctx.stroke()
    ctx.fillStyle = ink[row]
    ctx.font = alarm && row === 0 ? 'bold 79px Arial' : 'bold 94px Arial'
    ctx.fillText(
      idle || fault || (transient && row === 0) ? '--' : row ? '98' : alarm ? '144' : '72',
      551,
      164 + row * 150
    )
  }
  ctx.font = 'bold 30px Microsoft YaHei'
  ctx.fillStyle = fault || phase === 'silent' ? '#ffba7c' : '#b8d2dc'
  ctx.fillText(
    {
      idle: '能量试验 · 不判恢复',
      normal: '运行基线   •   SIM',
      transient: '瞬态干扰示例',
      fault: '恢复异常示例',
      check: '恢复待核查',
      tested: '恢复核查示例',
      silent: '预期有声 · 信号缺失',
      paused: '音频暂停 · 待复核',
      alarm: '声光符合 · 模拟',
      reset: '已复位 · 模拟'
    }[phase],
    20,
    h - 23
  )
}
