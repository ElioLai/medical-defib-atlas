/* Fig. 9/10 measuring network. Junction N is separate from reference R.
   The banded ends of the two diodes point down. The component legend names
   the pair D1/D2 even though the two symbols have the same printed callout. */
function buildDetector(k, monitor, earth) {
  const {
    T,
    root,
    group,
    world,
    color,
    block,
    post,
    label,
    pcb,
    ground,
    dot,
    trace,
    bar,
    resistor,
    diode,
    cap,
    connect,
    highlight,
    focus,
    movable,
    alloy
  } = k
  const panel = focus(pcb('测量与选点', [0.01, 0.078, -0.086], 0.838, 0.618, 0.494), 'network')
  k.mark('detector', panel, [0.14, 0.576, 0.008])
  k.mark('cross', panel, [0.068, 0.304, 0.024])
  k.mark('input', panel, [-0.084, 0.387, 0.016])
  k.mark('r1', panel, [-0.084, 0.24, 0.018])
  k.mark('r2', panel, [0.008, 0.387, 0.016])
  k.mark('y', panel, [0.36, 0.304, 0.016])
  k.mark('bridge', panel, [-0.141, 0.315, 0.015])
  const selector = focus(group(panel, '逐点选择'), 'pickup')
  const detector = group(panel, 'Y1 – Y2 检测网络')
  const groundStrip = group(panel, '能量试验汇接')
  const measure = color.measure,
    ref = color.ref
  // Physical socket order follows the harness from the top of the monitor
  // down to the table. Conditions and electrical connections use stable IDs.
  const taps = [
    ['foil', '外壳箔'],
    ['in', 'SIP'],
    ['out', 'SOP'],
    ['unused', '未用口'],
    ['temp', 'TEMP'],
    ['metal', '金属件'],
    ['shell', '连接器'],
    ['base', '底部箔'],
    ['ibp', 'IBP'],
    ['pe', 'PE 侧']
  ]
  const title = label(selector, '逐点选测', [-0.266, 0.578, 0.006], 0.196, 0.039, '#104f50')
  label(detector, 'Y1 − Y2', [0.139, 0.577, 0.006], 0.34, 0.044, '#fff', '#105866')
  const switchOut = [-0.141, 0.387]
  post(detector, switchOut, measure)
  trace(detector, [switchOut, [-0.084, 0.387], [-0.052, 0.387]], measure)
  dot(detector, -0.084, 0.387, measure)
  // R1 to reference, R2 to rectifier. Resistive path is not the 100 Ω test load.
  trace(
    detector,
    [
      [-0.084, 0.387],
      [-0.084, 0.31]
    ],
    measure
  )
  resistor(detector, [-0.084, 0.31, 0.015], [-0.084, 0.16, 0.015], 0.095, 0x96bbcd)
  trace(
    detector,
    [
      [-0.084, 0.16],
      [-0.084, 0.12]
    ],
    ref
  )
  label(detector, 'R1', [-0.126, 0.258, 0.007], 0.044, 0.027)
  label(detector, '1 kΩ', [-0.125, 0.215, 0.007], 0.062, 0.025)
  resistor(detector, [-0.052, 0.387, 0.015], [0.068, 0.387, 0.015], 0.085, 0x96bbcd)
  label(detector, 'R2 · 100 kΩ', [-0.017, 0.439, 0.007], 0.145, 0.03)
  const upper = group(detector, '正向通道 D1 / C1')
  const lower = group(detector, '负向通道 D2 / C2')
  const branches = [upper, lower]
  dot(detector, 0.068, 0.387, measure)
  label(detector, 'N', [0.092, 0.373, 0.009], 0.034, 0.027)
  trace(
    upper,
    [
      [0.068, 0.387],
      [0.068, 0.522],
      [0.21, 0.522]
    ],
    measure
  )
  diode(upper, [0.21, 0.522, 0.016], [0.21, 0.418, 0.016])
  label(upper, 'D1', [0.156, 0.47, 0.006], 0.062, 0.03)
  trace(
    upper,
    [
      [0.21, 0.418],
      [0.21, 0.392]
    ],
    measure
  )
  cap(upper, [0.21, 0.392, 0.018], [0.21, 0.304, 0.018])
  label(upper, 'C1  1 µF', [0.303, 0.351, 0.007], 0.123, 0.028)
  trace(
    lower,
    [
      [0.068, 0.387],
      [0.068, 0.08],
      [0.21, 0.08]
    ],
    measure
  )
  diode(lower, [0.21, 0.183, 0.016], [0.21, 0.08, 0.016])
  label(lower, 'D2', [0.156, 0.129, 0.006], 0.062, 0.03)
  trace(
    lower,
    [
      [0.21, 0.205],
      [0.21, 0.183]
    ],
    measure
  )
  cap(lower, [0.21, 0.304, 0.018], [0.21, 0.205, 0.018])
  label(lower, 'C2  1 µF', [0.303, 0.25, 0.007], 0.123, 0.028)
  const terminals = []
  for (const [i, y] of [0.406, 0.304, 0.192].entries()) {
    const col = [0xa26611, ref, 0x833c87][i]
    trace(
      detector,
      [
        [0.21, y],
        [0.359, y]
      ],
      col
    )
    dot(detector, 0.21, y, col)
    terminals.push(world(panel, post(detector, [0.359, y], col)))
    label(detector, ['Y1', 'R', 'Y2'][i], [0.312, y + 0.022, 0.006], 0.047, 0.026)
  }
  // A raised insulated jumper crosses N without joining it.
  trace(
    detector,
    [
      [-0.084, 0.12],
      [0.005, 0.12],
      [0.005, 0.304],
      [0.043, 0.304],
      [0.053, 0.304, 0.025],
      [0.083, 0.304, 0.025],
      [0.093, 0.304],
      [0.21, 0.304]
    ],
    ref
  )
  bar(detector, [0.056, 0.304, 0.025], [0.08, 0.304, 0.025], 0.006, 0xdde6e6)
  dot(detector, -0.084, 0.12, ref)
  label(detector, 'R', [-0.042, 0.081, 0.007], 0.047, 0.027)
  ground(detector, -0.084, 0.104)
  const returnPost = post(detector, [-0.084, 0.12], ref, 0.007)
  const returnCable = connect(
    root,
    [
      world(panel, returnPost),
      [-0.074, 0.21, -0.09],
      [-0.105, 0.146, -0.05],
      [-0.175, 0.03, -0.012],
      [-0.243, 0.012, 0.001],
      [-0.38, 0.011, 0.023],
      [-0.495, 0.012, 0.073],
      [-0.54, 0.012, 0.165],
      [-0.54, 0.062, 0.26],
      [-0.541, 0.121, 0.412],
      [-0.561, 0.153, 0.485],
      [-0.62, 0.151, 0.528],
      earth.detectorRef
    ],
    ref,
    0.0032,
    '测量参考 R'
  )
  const channelPath = branches.map((g, i) => {
    const y = i ? 0.08 : 0.522
    return k.flow(
      g,
      [
        [-0.141, 0.387, 0.025],
        [0.068, 0.387, 0.036],
        [0.068, y, 0.024],
        [0.21, y, 0.026],
        [0.21, i ? 0.192 : 0.406, 0.028],
        [0.359, i ? 0.192 : 0.406, 0.021]
      ],
      0x51ffcf
    )
  })
  const lamps = branches.map((g, i) =>
    k.ball(g, [0.256, i ? 0.132 : 0.465, 0.012], 0.009, new T.MeshBasicMaterial())
  )
  label(groundStrip, '8.5.5.2 a)', [0.109, 0.486, 0.007], 0.424, 0.066)
  label(groundStrip, '规定部位接地', [0.109, 0.379, 0.007], 0.441, 0.069, '#fff', '#18614a')
  label(groundStrip, '此时不测 Y1 − Y2', [0.119, 0.289, 0.007], 0.442, 0.043)
  label(groundStrip, '100 Ω → 能量采集', [0.112, 0.194, 0.007], 0.422, 0.043)
  const strapEnd = post(groundStrip, [-0.141, 0.083], ref)
  ground(groundStrip, -0.141, 0.067)
  const bond = connect(
    root,
    [
      world(panel, strapEnd),
      [-0.131, 0.17, -0.061],
      [-0.141, 0.112, -0.024],
      [-0.185, 0.029, 0.017],
      [-0.25, 0.014, 0.03],
      [-0.42, 0.014, 0.065],
      [-0.642, 0.017, 0.09],
      [-0.72, 0.053, 0.131],
      [-0.789, 0.127, 0.187],
      [-0.825, 0.185, 0.259],
      [-0.827, 0.201, 0.333],
      [-0.787, 0.186, 0.403],
      [-0.739, 0.165, 0.444],
      earth.bond
    ],
    ref,
    0.005,
    '规定部位汇接地'
  )
  const removed = label(panel, 'E2   /   设备已退出试验回路', [0, 0.308, 0.007], 0.72, 0.074, '#fff', '#4a627b')
  const probes = focus(group(root, '外部测量引线'), 'pickup')
  const taps3D = taps.map(([id, text], i) => {
    const row = k.action(group(selector, id, [0, 0.518 - i * 0.049, 0]), 'point', id)
    const jack = world(row, post(row, [-0.378, 0], measure, 0.008))
    k.anchors['tap-' + id] = jack
    const tag = label(row, text, [-0.271, 0, 0.007], 0.129, 0.031)
    const altTag = id === 'ibp' ? label(row, 'ECG', [-0.271, 0, 0.007], 0.11, 0.03) : null
    const lamp = k.ball(row, [-0.18, 0, 0.011], 0.009, new T.MeshBasicMaterial())
    const patch = group(row, '触点 ' + id)
    const trackY = 0.387 - (0.518 - i * 0.049)
    trace(
      patch,
      [
        [-0.378, 0, 0.017],
        [-0.358, 0.017, 0.017],
        [-0.193, 0.017, 0.017],
        [-0.168, 0, 0.017],
        [-0.15, trackY, 0.017],
        [-0.141, trackY, 0.017]
      ],
      measure,
      0.0026
    )
    const short = trace(
      row,
      [
        [-0.378, 0],
        [-0.365, 0.018],
        [-0.141, 0.018]
      ],
      ref,
      0.002
    )
    const sources =
      id === 'ibp'
        ? [monitor.points.ibp, ...monitor.points.ecg]
        : id === 'shell'
          ? monitor.connectorShells.slice(2)
          : [id === 'pe' ? earth.pe : monitor.points[id]]
    const wires = sources.map(start => {
      const path = probeRoute(id, start, jack)
      const wire = connect(probes, path, 0x4d7780, 0.0032, id)
      wire.material = wire.material.clone()
      k.action(wire, 'point', id)
      return { wire, flash: highlight(probes, wire, 0x7af9de) }
    })
    return { id, row, tag, altTag, lamp, patch, short, wires }
  })
  trace(
    groundStrip,
    [
      [-0.141, 0.536],
      [-0.141, 0.083]
    ],
    ref,
    0.004
  )
  movable.push((s, c) => {
    detector.visible = returnCable.visible = !s.energy
    selector.visible = probes.visible = !s.removed
    title.visible = !s.energy
    groundStrip.visible = bond.visible = s.energy && !s.removed
    removed.visible = s.removed
    lamps.forEach((dot, i) => {
      const lit = s.conducting && s.reading.peak > 0 && i === (s.sign === 1 ? 0 : 1)
      const stored = s.key === 'read' && s.reading.peak > 0 && i === (s.sign === 1 ? 0 : 1)
      dot.material.color.set(lit ? 0x00ffbb : stored ? 0x1da98a : 0x576670)
      channelPath[i](lit ? s.progress : -1)
    })
    for (const { id, row, tag, altTag, lamp, patch, short, wires } of taps3D) {
      const other = id === 'ibp',
        ecg = other && c.line === 3
      row.visible = other ? c.shared && c.fig === 9 : id !== 'pe' || (!s.energy && !c.pe)
      tag.visible = !ecg
      if (altTag) altTag.visible = ecg
      const pick = s.selected === (ecg ? 'ecg' : id)
      const on = s.energy || pick
      patch.visible = pick
      short.visible = s.energy
      lamp.material.color.set(on ? 0x00d0a4 : 0x71848f)
      const leadIndex =
        id === 'shell' ? Number(monitor.points.shell === monitor.connectorShells[3]) : ecg ? c.unusedLine + 1 : 0
      wires.forEach(({ wire, flash }, j) => {
        wire.visible = row.visible && j === leadIndex
        wire.material.color.set(s.energy ? ref : pick ? 0x008672 : 0x647985)
        wire.material.emissive.setHex(pick ? 0x005747 : 0)
        const inspect = s.key === 'route' && on
        flash(wire.visible && inspect ? s.part : wire.visible && pick && s.conducting ? s.progress : -1)
      })
    }
  })
  return terminals
}

// Control points are in bench coordinates. Top wires leave each socket
// vertically, then turn in separate height and depth lanes. Lower connections
// approach from the front, clear of the patient lead sockets and base clip.
function probeRoute(id, start, jack) {
  const [x, y, z] = start
  const [tx, ty, tz] = jack
  const tail = [
    [tx - 0.044, ty + 0.014, tz + 0.03],
    [tx - 0.016, ty + 0.014, tz + 0.027],
    [tx, ty + 0.008, tz + 0.016],
    jack
  ]
  let bends
  switch (id) {
    case 'foil':
      bends = [
        [x, 0.504, z],
        [x + 0.008, 0.548, -0.277],
        [-0.785, 0.563, -0.337],
        [-0.624, 0.553, -0.347],
        [-0.5, 0.558, -0.324],
        [-0.449, 0.555, -0.298]
      ]
      break
    case 'in':
      bends = [
        [x, 0.495, z],
        [x + 0.017, 0.526, -0.326],
        [-0.7, 0.53, -0.327],
        [-0.564, 0.524, -0.31],
        [-0.452, 0.518, -0.272]
      ]
      break
    case 'out':
      bends = [
        [x, 0.492, z],
        [x + 0.019, 0.509, -0.301],
        [-0.602, 0.504, -0.299],
        [-0.51, 0.492, -0.28],
        [-0.452, 0.473, -0.248]
      ]
      break
    case 'unused':
      bends = [
        [x, 0.488, z],
        [x + 0.022, 0.49, -0.253],
        [-0.517, 0.483, -0.25],
        [-0.48, 0.457, -0.236],
        [-0.447, 0.43, -0.22]
      ]
      break
    case 'temp':
      bends = [
        [x, 0.503, z],
        [x + 0.016, 0.508, z],
        [-0.501, 0.473, -0.183],
        [-0.477, 0.411, -0.184],
        [-0.446, 0.388, -0.192]
      ]
      break
    case 'metal':
      bends = [
        [x, y, z + 0.017],
        [x + 0.018, 0.232, -0.093],
        [-0.49, 0.288, -0.139],
        [-0.45, 0.334, -0.17]
      ]
      break
    case 'shell':
      bends = [
        [x, 0.088, z + 0.009],
        [x + 0.019, 0.094, -0.096],
        [x + 0.065, 0.099, -0.084],
        [-0.546, 0.111, -0.082],
        [-0.486, 0.204, -0.099],
        [-0.446, 0.281, -0.146]
      ]
      break
    case 'base':
      bends = [
        [x, 0.033, z],
        [x - 0.012, 0.071, -0.062],
        [-0.47, 0.126, -0.078],
        [-0.457, 0.209, -0.111],
        [-0.438, 0.246, -0.125]
      ]
      break
    case 'ibp':
      bends = [
        [x, y, z + 0.024],
        [x + 0.022, 0.091, -0.074],
        [x + 0.059, 0.092, -0.064],
        [-0.523, 0.094, -0.061],
        [-0.445, 0.146, -0.062],
        [-0.43, 0.193, -0.098]
      ]
      break
    case 'pe':
      bends = [
        [x, y + 0.039, z + 0.006],
        [-0.785, 0.225, 0.336],
        [-0.745, 0.214, 0.241],
        [-0.711, 0.085, 0.183],
        [-0.679, 0.023, 0.127],
        [-0.587, 0.017, 0.072],
        [-0.469, 0.025, 0.01],
        [-0.423, 0.089, -0.051],
        [-0.425, 0.153, -0.075]
      ]
      break
    default:
      throw new Error('No probe route for ' + id)
  }
  return [start, ...bends, ...tail]
}
