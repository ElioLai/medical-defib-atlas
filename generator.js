/* Right-hand source and the patient lead distributor. In the energy test only
   the equipment side is removable. The shunt load never leaves the source. */
function buildGenerator(k) {
  const {
    T,
    root,
    block,
    bar,
    ball,
    group,
    label,
    post,
    pcb,
    world,
    color,
    ground,
    connect,
    trace,
    resistor,
    blade,
    screen,
    movable,
    steel,
    gold,
    alloy,
    highlight,
    focus
  } = k
  const stand = group(root, '独立脉冲源支架')
  const board = pcb('发生器底板', [0.805, 0.058, 0.615], 0.835, 0.737, 1.005, color.ivory, stand)
  const deck = focus(group(board, '脉冲发生器'), 'source')
  const fixture = buildFixture(k, board)
  let cutaway = false
  const hot = color.hot,
    ref = color.ref
  label(deck, '脉冲源  /  VT', [0.246, 0.694, 0.006], 0.246, 0.042, '#14394c')
  const cfg = screen(deck, [-0.157, 0.692, 0.005], 0.398, 0.054, 660, (ctx, w, h, v) => {
    ctx.fillStyle = '#173749'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#d4fff4'
    ctx.font = 'bold 47px Microsoft YaHei'
    ctx.fillText(v.energy ? '图 11    25 mH · 11 Ω' : '图 9 / 10    500 µH', 21, h * 0.72)
  })
  // Charge / discharge SPDT. Common terminal goes to L, never to the 100 Ω load directly.
  const pivot = [0.075, 0.466],
    A = [0.163, 0.567],
    B = [-0.013, 0.567]
  for (const p of [pivot, A, B]) post(deck, p, color.ink, 0.013)
  k.mark('switch', deck, [...pivot, 0.025])
  k.mark('load', deck, [-0.152, 0.31, 0.034])
  k.mark('inductor', deck, [0.075, 0.353, 0.054])
  k.mark('choke', deck, [0.246, 0.567, 0.025])
  k.mark('c', deck, [0.075, 0.151, 0.089])
  k.mark('eut', deck, [-0.268, 0.567, 0.025])
  const lever = blade(deck, pivot, A, gold, 0.009)
  label(deck, 'S', [0.121, 0.452, 0.007], 0.044, 0.037)
  const switchLabels = [false, true].map(energy => {
    const g = group(deck, '触点标识')
    label(g, energy ? 'A  充' : '充电', [0.165, 0.616, 0.007], 0.096, 0.037, '#975312')
    label(g, energy ? 'B  放' : '放电', [-0.011, 0.616, 0.007], 0.096, 0.037, '#b33f22')
    return g
  })
  const positive = screen(deck, [0.307, 0.353, 0.035], 0.164, 0.184, 380, (ctx, w, h, s) => {
    ctx.fillStyle = '#102f41'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = s.sign === 1 ? '#ffc46f' : '#83dafe'
    ctx.textAlign = 'center'
    ctx.font = 'bold 76px Arial'
    ctx.fillText((s.sign === 1 ? '+' : '−') + '5 kV', w / 2, 105)
    ctx.font = 'bold 46px Arial'
    ctx.fillText('DC    VT', w / 2, 173)
    ctx.fillStyle = '#a1bccc'
    ctx.fillRect(22, 203, w - 44, 4)
    ctx.fillStyle = '#85f9cd'
    ctx.font = 'bold 48px Arial'
    ctx.fillText('C  ' + ((s.sign * s.capV) / 1000).toFixed(2), w / 2, 302)
    ctx.font = '40px Arial'
    ctx.fillText('kV', w / 2, 365)
  })
  block(deck, [0.307, 0.353, 0.018], [0.18, 0.204, 0.032], color.slate, 0.008)
  trace(
    deck,
    [
      [0.309, 0.456],
      [0.309, 0.567],
      [0.293, 0.567]
    ],
    color.charge
  )
  resistor(deck, [0.19, 0.567, 0.015], [0.293, 0.567, 0.015], 0.077, 0xe09a49)
  trace(
    deck,
    [
      [0.19, 0.567],
      [0.163, 0.567]
    ],
    color.charge
  )
  label(deck, 'RCL', [0.247, 0.515, 0.006], 0.085, 0.031)
  trace(
    deck,
    [
      [0.309, 0.25],
      [0.309, 0.069]
    ],
    ref
  )
  trace(
    deck,
    [
      [-0.32, 0.069],
      [0.309, 0.069]
    ],
    ref,
    0.0032
  )
  ground(deck, -0.046, 0.053)
  label(deck, 'REF', [-0.126, 0.039, 0.006], 0.103, 0.029, '#155843')
  // Two alternative inductor assemblies, with compensation only for Fig. 11.
  trace(
    deck,
    [
      [0.075, 0.466],
      [0.075, 0.413]
    ],
    color.slate
  )
  bar(deck, [0.075, 0.414, 0.035], [0.075, 0.296, 0.035], 0.026, steel)
  const copper = 0xc85b29
  const coil = []
  for (let i = 0; i <= 174; i++) {
    const a = (i * Math.PI) / 8
    coil.push([0.075 + 0.031 * Math.sin(a), 0.411 - i * 0.00064, 0.038 + 0.031 * Math.cos(a)])
  }
  connect(deck, [[0.075, 0.413, 0.006], ...coil, [0.075, 0.294, 0.006]], copper, 0.004, '电感 L')
  const inductors = [false, true].map(energy => {
    const g = group(deck, '串联内阻')
    label(g, energy ? '25 mH' : '500 µH', [0.166, 0.391, 0.007], 0.106, 0.032)
    label(g, energy ? '线圈 RL' : 'RL ≤ 10 Ω', [0.166, 0.348, 0.007], 0.119, 0.029)
    if (energy) {
      resistor(g, [0.075, 0.294, 0.016], [0.075, 0.202, 0.016], 0.063, 0x80bf9f)
      label(g, '11 Ω − RL', [0.163, 0.25, 0.007], 0.113, 0.029)
    } else
      trace(g, [
        [0.075, 0.294],
        [0.075, 0.202]
      ])
    return g
  })
  const can = [0.075, 0.151, 0.043]
  bar(deck, [0.075, 0.104, 0.043], [0.075, 0.198, 0.043], 0.045, 0x164b67, 0.045, 28)
  for (const y of [0.105, 0.191]) bar(deck, [0.075, y, 0.043], [0.075, y + 0.006, 0.043], 0.046, alloy)
  label(deck, '32 µF', [0.176, 0.148, 0.007], 0.104, 0.032)
  trace(deck, [
    [0.075, 0.202, 0.005],
    [can[0], 0.202, 0.044],
    [0.075, 0.198, 0.044]
  ])
  trace(
    deck,
    [
      [0.075, 0.104, 0.043],
      [0.075, 0.087, 0.043],
      [0.075, 0.087, 0.005],
      [0.075, 0.069, 0.005]
    ],
    ref
  )
  // B is the common node of 100 Ω and the branch resistor.
  trace(deck, [B, [-0.152, 0.567], [-0.199, 0.567]], hot, 0.0038)
  post(deck, [-0.152, 0.567], hot)
  trace(
    deck,
    [
      [-0.152, 0.567],
      [-0.152, 0.408]
    ],
    hot
  )
  resistor(deck, [-0.152, 0.408, 0.02], [-0.152, 0.212, 0.02], 0.157, 0x8ea7ad)
  trace(
    deck,
    [
      [-0.152, 0.212],
      [-0.152, 0.069]
    ],
    ref
  )
  post(deck, [-0.152, 0.069], ref)
  label(deck, '100 Ω', [-0.265, 0.331, 0.006], 0.139, 0.04)
  const nonInductive = label(deck, '无感负载', [-0.262, 0.279, 0.006], 0.15, 0.032, '#125b59')
  resistor(deck, [-0.199, 0.567, 0.016], [-0.337, 0.567, 0.016], 0.093, 0xa2b4b9)
  const branchLabels = ['50 Ω', '400 Ω'].map(v => label(deck, v, [-0.268, 0.619, 0.006], 0.135, 0.035, '#a03822'))
  trace(
    deck,
    [
      [-0.337, 0.567],
      [-0.369, 0.567],
      [-0.369, 0.46]
    ],
    hot,
    0.0036
  )
  const out = post(board, [-0.369, 0.46], hot, 0.013)
  label(deck, 'EUT', [-0.317, 0.464, 0.006], 0.06, 0.03)
  const earth = post(board, [-0.32, 0.069], ref, 0.012)
  const sense = group(deck, '100 Ω 两端的能量采集')
  const inside = group(deck, '无感负载内置采集')
  // The two taps terminate on one internal measuring block. Keep the load
  // labels on the right of this branch, clear of the equipment connection.
  label(inside, '内置计量', [-0.254, 0.193, 0.007], 0.153, 0.04, '#e0fffa', '#146458')
  for (const y of [0.495, 0.115]) post(inside, [-0.152, y], 0x166b63)
  trace(inside, [
    [-0.152, 0.495], [-0.254, 0.495], [-0.254, 0.402],
    [-0.369, 0.402], [-0.369, 0.193], [-0.33, 0.193]
  ], 0x167264)
  trace(inside, [[-0.152, 0.115], [-0.254, 0.115], [-0.254, 0.173]], 0x167264)
  const sensePlus = post(sense, [-0.152, 0.495], hot)
  const senseZero = post(sense, [-0.152, 0.115], ref)
  label(sense, '∫ u²/R dt', [-0.255, 0.174, 0.007], 0.156, 0.035, '#195366')
  const chargeLed = ball(deck, [0.206, 0.595, 0.015], 0.009, new T.MeshBasicMaterial())
  const fireLed = ball(deck, [-0.066, 0.595, 0.015], 0.009, new T.MeshBasicMaterial())
  const signal = screen(deck, [-0.058, 0.16, 0.009], 0.104, 0.12, 256, (ctx, w, h, s) => {
    ctx.fillStyle = '#193c4b'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#68f1c1'
    const height = ((h - 18) * s.capV) / 5000
    ctx.fillRect(12, h - height - 9, w - 24, height)
  })
  const storePath = [
    [0.075, 0.469, 0.034],
    [0.075, 0.413, 0.08],
    [0.075, 0.294, 0.08],
    [0.075, 0.202, 0.039],
    [0.075, 0.151, 0.093]
  ]
  const chargePath = k.flow(deck, [
    [0.309, 0.46, 0.024],
    [0.309, 0.567, 0.024],
    [0.163, 0.567, 0.035],
    ...storePath
  ])
  const dischargePath = k.flow(
    deck,
    [
      ...storePath.slice().reverse(),
      [-0.013, 0.567, 0.036],
      [-0.152, 0.567, 0.032],
      [-0.152, 0.407, 0.034],
      [-0.152, 0.205, 0.041],
      [-0.152, 0.069, 0.025],
      [0.075, 0.069, 0.02]
    ],
    0xffaf43
  )
  const applyPath = k.flow(deck, [
    [-0.152, 0.567, 0.031],
    [-0.369, 0.567, 0.03],
    [-0.369, 0.46, 0.034]
  ])
  movable.push(s => {
    const e = Number(s.energy)
    stand.visible = !s.integrated
    deck.visible = !s.integrated || cutaway
    fixture.update(s, cutaway)
    chargePath(s.status === 'A' ? s.chargeProgress : -1)
    dischargePath(s.conducting ? s.progress : -1)
    applyPath(s.conducting && !s.removed ? s.progress : -1)
    for (const pair of [branchLabels, inductors, switchLabels])
      pair.forEach((item, i) => (item.visible = i === e))
    sense.visible = s.energy && !s.integrated
    inside.visible = s.integrated
    nonInductive.visible = s.energy
    if (s.firing) lever.set(A, B, 1 - s.position)
    else if (s.charging) lever.set(B, A, s.position)
    else lever.set(B)
    chargeLed.material.color.set(s.status === 'A' ? 0xffc044 : 0x617482)
    fireLed.material.color.set(s.conducting ? 0xfe5e1f : 0x617482)
    const key = s.sign + '/' + Math.round(s.capV / 10)
    cfg.update(s.energy, s)
    positive.update(key, s)
    signal.update(key, s)
  })
  // Spread the two sense leads to opposite sides for tracing in the lesson.
  // Both still start at the separate load terminals, including after removal.
  const sensePaths = [
    [
      sensePlus,
      [-0.163, sensePlus[1], 0.046],
      [-0.236, 0.411, 0.029],
      [-0.358, 0.411, 0.022],
      [-0.392, 0.423, 0.021],
      [-0.392, 0.48, 0.017],
      [-0.392, 0.63, 0.017],
      [-0.392, 0.71, 0.016]
    ],
    [
      senseZero,
      [-0.131, 0.106, 0.034],
      [-0.074, 0.09, 0.023],
      [-0.019, 0.084, 0.021],
      [0.016, 0.053, 0.02],
      [0.071, 0.032, 0.021],
      [0.27, 0.032, 0.02],
      [0.365, 0.035, 0.02],
      [0.418, 0.071, 0.019],
      [0.432, 0.161, 0.018],
      [0.434, 0.318, 0.019],
      [0.432, 0.523, 0.017],
      [0.415, 0.63, 0.017],
      [0.387, 0.707, 0.016]
    ]
  ].map(path => path.map(p => world(deck, p)))
  return {
    out: world(board, out), earth: world(board, earth), sensePaths,
    inspect(inside) {
      cutaway = inside
    }
  }
}

function buildLeads(k, source, monitor) {
  const {
    root,
    group,
    pcb,
    world,
    color,
    ground,
    post,
    block,
    label,
    connect,
    trace,
    blade,
    steel,
    gold,
    movable,
    focus,
    highlight
  } = k
  const board = focus(pcb('患者连接切换', [-0.09, 0.051, 0.663], 0.827, 0.45, 1.277), 'leads')
  const live = group(root, '设备支路')
  const output = post(board, [0.361, 0.203], color.hot, 0.012)
  const reference = post(board, [0.339, 0.078], color.ref)
  k.mark('feed', board, output)
  k.mark('back', board, reference)
  const link = focus(group(root, '可拔除的设备支路'), 'source')
  const feed = connect(
    link,
    [
      source.out,
      [0.424, 0.354, 0.26],
      [0.33, 0.331, 0.3],
      [0.311, 0.26, 0.376],
      [0.309, 0.203, 0.441],
      [0.282, 0.175, 0.473],
      world(board, output)
    ],
    color.hot,
    0.006,
    '施加支路'
  )
  const plug = group(link, '设备支路插头', source.out)
  plug.rotation.x = -1.005
  k.bar(plug, [0, 0, -0.008], [0, 0, 0.007], 0.005, k.gold)
  k.bar(plug, [0, 0, 0.007], [0, 0, 0.026], 0.01, color.hot)
  const feedLight = highlight(link, feed)
  const { path, tubularSegments, radius, radialSegments } = feed.geometry.parameters
  const home = path.points.map(v => v.clone())
  let raised = 0
  function withdraw(amount) {
    if (amount === raised) return
    raised = amount
    const lift = Defib.clamp(amount * 2.8)
    const move = Defib.clamp((amount - 0.36) / 0.64)
    plug.position.copy(home[0])
    plug.position.x -= 0.081 * move
    plug.position.y += 0.053 * lift - 0.067 * move
    plug.position.z += 0.034 * lift + 0.078 * move
    path.points[0].copy(plug.position)
    path.points[1].copy(home[1]).add(plug.position).sub(home[0])
    path.points[2].copy(home[2])
    path.points[2].z += move * 0.094
    path.updateArcLengths()
    const old = feed.geometry
    feed.geometry = new k.T.TubeGeometry(path, tubularSegments, radius, radialSegments)
    old.dispose()
  }
  connect(
    root,
    [
      source.earth,
      [0.476, 0.155, 0.581],
      [0.399, 0.162, 0.59],
      [0.296, 0.145, 0.599],
      [0.255, 0.127, 0.6],
      world(board, reference)
    ],
    color.ref,
    0.005,
    '发生器参考地'
  )
  label(board, 'VT', [0.35, 0.25, 0.006], 0.072, 0.029, '#9e3619')
  label(board, 'REF', [0.331, 0.038, 0.006], 0.09, 0.029, '#1b6647')
  ground(board, 0.242, 0.062)
  const common = group(board, '共模桥接')
  const separate = group(board, '差模选择')
  const banner = ['同一功能并接', '逐线施加 · 其余接地', '移除设备支路'].map((v, i) =>
    label(board, v, [-0.067, 0.03, 0.007], 0.446, 0.038, '#fff', i === 2 ? '#627684' : '#244858')
  )
  const paths = []
  const coords = [-0.318, -0.156, 0.006, 0.168]
  trace(
    board,
    [
      [-0.366, 0.148],
      [0.361, 0.148],
      [0.361, 0.203]
    ],
    color.hot,
    0.0035
  )
  trace(
    board,
    [
      [-0.318, 0.078],
      [0.339, 0.078]
    ],
    color.ref,
    0.0035
  )
  const returnPin = post(board, [-0.318, 0.078], color.ref)
  coords.forEach((x, i) => {
    const p = k.action(group(board, '通道 ' + Defib.leads[i]), 'lead', i)
    const base = [x, 0.291],
      up = [x - 0.048, 0.193],
      down = [x + 0.048, 0.193]
    k.mark('channel-' + i, board, [x, 0.291, 0.022])
    const p1 = post(p, [x, 0.397], color.ink, 0.012)
    post(p, base, color.ink, 0.011)
    trace(p, [[x, 0.397], base])
    trace(p, [up, [up[0], 0.148]], color.hot)
    post(p, up, color.hot)
    const g = k.action(group(separate, '接地触点'), 'lead', i)
    trace(
      g,
      [
        down,
        [down[0], 0.168],
        [down[0], 0.16, 0.021],
        [down[0], 0.135, 0.021],
        [down[0], 0.126],
        [down[0], 0.078]
      ],
      color.return
    )
    post(g, down, color.return)
    const arm = blade(p, base, up, gold, 0.007)
    const tag = label(p, Defib.leads[i], [x + 0.054, 0.345, 0.005], 0.077, 0.032)
    const open = label(p, '分离', [x, 0.249, 0.006], 0.084, 0.03, '#516a7b')
    const covers = k.action(group(common, '并联桥'), 'lead', i)
    block(covers, [x - 0.024, 0.242, 0.021], [0.018, 0.11, 0.009], gold, 0.003).rotation.z = -Math.atan2(
      0.048,
      0.092
    )
    const from = monitor.leads[i],
      to = world(board, p1)
    // Stagger the first bend and arc height so each patient lead is traceable
    // past the next socket, including IBP in the four-lead exercise.
    const wire = connect(
      live,
      [
        from,
        [from[0], 0.066, -0.035 - 0.011 * i],
        [from[0] + 0.032, 0.077 + 0.003 * i, -0.003 - 0.012 * i],
        [from[0] * 0.74 + to[0] * 0.26, 0.105 + 0.011 * i, 0.058 - 0.01 * i],
        [from[0] * 0.42 + to[0] * 0.58, 0.146 + 0.014 * i, 0.135 - 0.006 * i],
        [to[0] - 0.077, 0.185 + 0.012 * i, 0.193],
        [to[0] - 0.022, 0.211 + 0.007 * i, 0.231],
        [to[0] - 0.004, 0.218 + 0.002 * i, 0.27],
        to
      ],
      color.hot,
      0.006,
      '患者线 ' + Defib.leads[i]
    )
    k.action(wire, 'lead', i)
    wire.material = wire.material.clone()
    const flash = highlight(live, wire)
    paths.push({ p, g, arm, covers, wire, flash, open, tag, base, up, down })
  })
  movable.push((s, c) => {
    const cm = c.fig === 9
    live.visible = !s.removed
    common.visible = cm
    separate.visible = !cm
    banner.forEach((b, i) => (b.visible = i === (s.removed ? 2 : cm ? 0 : 1)))
    link.visible = !s.removed || (s.key === 'remove' && s.unplug < 1)
    if (link.visible) withdraw(s.unplug)
    feedLight(s.conducting ? s.progress : s.key === 'connect' ? s.part : -1)
    paths.forEach(({ p, g, arm, covers, wire, flash, open, up, down }, i) => {
      const exists = i < 3 || c.shared
      const hit = s.active.includes(i),
        grounded = s.grounded.includes(i)
      p.visible = exists
      g.visible = exists
      arm.axis.visible = !cm && !s.removed
      arm.set(hit ? up : down)
      covers.visible = exists && hit
      wire.visible = exists && (hit || grounded)
      open.visible = !hit && !grounded
      wire.material.color.set(hit ? color.hot : color.return)
      wire.material.emissive.setHex(hit && s.conducting ? 0x79320e : 0)
      flash(hit && s.conducting ? s.progress : s.key === 'connect' && (hit || grounded) ? s.part : -1)
    })
  })
  return { ref: world(board, returnPin) }
}
