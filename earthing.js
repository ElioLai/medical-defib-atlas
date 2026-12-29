/* Earth and power are deliberately distinct. The legend for the three-bar
   symbol is Table 5 of the FV. Never bridge REF to the incoming building PE. */
function buildEarth(k, monitor, bank) {
  const {
    root,
    pcb,
    focus,
    post,
    group,
    block,
    world,
    label,
    trace,
    connect,
    peCord,
    blade,
    ground,
    color,
    movable,
    bar,
    steel,
    alloy
  } = k
  const board = focus(pcb('电源与参考地', [-0.902, 0.047, 0.67], 0.654, 0.41, 1.32), 'earth')
  const ac = group(board, '网电源 L / N')
  const wiring = focus(group(root, 'Ⅰ 类设备供电'), 'earth')
  const off = group(board, '图 11 接地示意')
  const refNode = post(board, [0.273, 0.07], color.ref)
  const output = post(ac, [0.046, 0.29], color.measure)
  const entry = [-0.065, 0.29]
  const earthContact = [-0.065, 0.179]
  post(ac, entry, color.earth, 0.012)
  post(ac, earthContact, color.ref)
  trace(ac, [earthContact, [-0.065, 0.07]], color.ref)
  trace(
    board,
    [
      [-0.065, 0.07],
      [0.273, 0.07]
    ],
    color.ref
  )
  ground(board, 0.057, 0.054)
  label(board, 'REF', [0.157, 0.035, 0.007], 0.106, 0.03, '#13623f')
  const reference = world(board, refNode)
  connect(
    root,
    [reference, [-0.551, 0.12, 0.598], [-0.477, 0.111, 0.594], bank.ref],
    color.ref,
    0.0047,
    '试验参考地'
  )
  label(ac, 'PE', [-0.065, 0.35, 0.005], 0.068, 0.035, '#186540')
  label(ac, '选点', [0.049, 0.348, 0.005], 0.082, 0.031, '#076860')
  k.mark('pe', board, [...entry, 0.024])
  k.mark('fe', board, [0.213, 0.27, 0.018])
  k.mark('supply', board, [-0.223, 0.213, 0.02])
  k.mark('ap-earth', board, [-0.063, 0.236, 0.022])
  k.mark('bond', board, [0.166, 0.236, 0.022])
  k.anchors.ref = reference
  const peSwitch = blade(ac, entry, earthContact)
  k.action(peSwitch.axis, 'pe')
  const stateLabel = ['PE 接通', 'PE 断开'].map((v, i) =>
    label(ac, v, [0.03, 0.134, 0.006], 0.137, 0.034, '#fff', i ? '#884131' : '#147059')
  )
  stateLabel.forEach(tag => k.action(tag, 'pe'))
  const pe = monitor.terminals.PE
  peCord(wiring, [
    pe,
    [-1.13, 0.145, pe[2]],
    [-1.14, 0.064, 0.068],
    [-1.113, 0.17, 0.203],
    [-1.037, 0.214, 0.297],
    world(board, [...entry, 0.016])
  ])
  block(ac, [-0.226, 0.189, 0.009], [0.145, 0.255, 0.012], 0x28445b, 0.006)
  label(ac, 'AC', [-0.228, 0.213, 0.016], 0.084, 0.037, '#ffe6a0')
  label(ac, 'L    N', [-0.226, 0.35, 0.006], 0.127, 0.035)
  label(ac, '供电 PE', [-0.225, 0.137, 0.016], 0.131, 0.027, '#f2f7ff')
  label(ac, '与 REF 分离', [-0.226, 0.095, 0.016], 0.138, 0.023, '#f2f7ff')
  for (const [i, key] of ['L', 'N'].entries()) {
    const shade = i ? color.neutral : color.line
    const end = post(ac, [-0.26 + i * 0.068, 0.284, 0.017], shade, 0.012)
    const start = monitor.terminals[key]
    const x = -1.225 + 0.039 * i
    connect(
      wiring,
      [
        start,
        [x, 0.157, start[2]],
        [x, 0.055, 0.08],
        [x, 0.197, 0.205],
        [x + 0.029, 0.223, 0.314],
        world(board, end)
      ],
      shade,
      0.0056,
      key
    )
  }
  // Both external FE leads are absent during the protection test. Parking
  // clips are insulated, and neither violet cable touches the equipment.
  for (let i = 0; i < 2; i++) {
    const x = 0.172 + 0.083 * i
    const park = post(ac, [x, 0.27], color.fe, 0.01)
    label(ac, 'FE' + (i + 1), [x, 0.35, 0.005], 0.076, 0.029, '#733795')
    const tip = world(board, park)
    const cord = connect(
      wiring,
      [
        tip,
        [tip[0] - 0.025, 0.19, 0.436 + i * 0.028],
        [tip[0] - 0.015, 0.144, 0.485 + i * 0.023],
        [tip[0] + 0.029, 0.128, 0.473 + i * 0.02]
      ],
      color.fe,
      0.0033,
      'FE 外线 · 停放'
    )
    const end = cord.geometry.parameters.path.getPoint(1)
    bar(wiring, end.toArray(), [end.x + 0.016, end.y + 0.002, end.z], 0.0064, color.fe)
  }
  label(ac, '外线移除', [0.207, 0.116, 0.008], 0.156, 0.032, '#733795')
  const groundLead = focus(group(root, '图 11 设备地'), 'earth')
  const bonds = [
    ['PE', -0.227, '机壳'],
    ['circuit', -0.063, '患者电路'],
    ['all', 0.166, '规定部位']
  ]
  const ends = {}
  for (const [key, x, caption] of bonds) {
    ends[key] = world(board, post(off, [x, 0.236], color.ref))
    trace(
      off,
      [
        [x, 0.236],
        [x, 0.07],
        [0.057, 0.07]
      ],
      color.ref
    )
    label(off, caption, [x, 0.287, 0.007], 0.15, 0.037)
  }
  connect(
    groundLead,
    [monitor.terminals.PE, [-1.15, 0.128, -0.156], [-1.168, 0.028, 0.164], [-1.158, 0.215, 0.3], ends.PE],
    color.ref,
    0.0052,
    '机壳接地'
  )
  connect(
    groundLead,
    [
      monitor.terminals.circuit,
      [-0.4, 0.06, 0.006],
      [-0.54, 0.015, 0.169],
      [-0.916, 0.021, 0.19],
      [-0.948, 0.205, 0.312],
      ends.circuit
    ],
    color.ref,
    0.0043,
    '患者电路地'
  )
  label(off, '图 11  ·  接地汇接', [0, 0.355, 0.006], 0.476, 0.04, '#135f4a')
  const removed = label(board, 'E2  ·  设备支路移除', [0, 0.24, 0.005], 0.58, 0.057, '#fff', '#48627b')
  movable.push((s, c) => {
    ac.visible = wiring.visible = !s.energy
    off.visible = groundLead.visible = s.energy && !s.removed
    removed.visible = s.removed
    peSwitch.set(c.pe ? earthContact : output)
    stateLabel[0].visible = c.pe
    stateLabel[1].visible = !c.pe
  })
  return { pe: world(board, output), ref: reference, bond: ends.all }
}
