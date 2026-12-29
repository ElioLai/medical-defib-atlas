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
  // Land both leads on fixed lugs beside the moving switch, clear of its sweep.
  const entry = [-0.065, 0.29]
  const peLug = post(ac, [-0.125, 0.29], color.earth, 0.009)
  const pickLug = post(ac, [0.101, 0.29], color.measure, 0.009)
  trace(ac, [[-0.125, 0.29], entry], color.earth)
  trace(
    ac,
    [
      [0.046, 0.29],
      [0.101, 0.29]
    ],
    color.measure
  )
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
  // Two separate jacks on the same REF bar keep the return leads distinct.
  const detectorRef = world(board, post(ac, [0.273, 0.152], color.ref, 0.008))
  trace(
    ac,
    [
      [0.273, 0.152],
      [0.273, 0.07]
    ],
    color.ref
  )

  connect(
    root,
    [
      reference,
      [-0.619, 0.108, 0.615],
      [-0.549, 0.129, 0.615],
      [-0.457, 0.131, 0.61],
      [-0.415, 0.116, 0.6],
      bank.ref
    ],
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
    [-1.145, 0.162, pe[2]],
    [-1.161, 0.127, -0.122],
    [-1.136, 0.062, 0.044],
    [-1.102, 0.087, 0.149],
    [-1.067, 0.205, 0.269],
    [-1.033, 0.191, 0.372],
    [-1.027, 0.163, 0.394],
    world(board, peLug)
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
        [-1.162 + i * 0.068, 0.193, 0.392],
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
    label(off, caption, [x + (key === 'PE' ? 0.054 : 0.081), 0.169, 0.007], key === 'PE' ? 0.079 : 0.14, 0.037)
  }
  connect(
    groundLead,
    [
      monitor.terminals.PE,
      [-1.157, 0.153, -0.215],
      [-1.192, 0.068, 0.018],
      [-1.205, 0.113, 0.122],
      [-1.209, 0.182, 0.213],
      [-1.197, 0.203, 0.31],
      [-1.174, 0.191, 0.389],
      [-1.131, 0.167, 0.444],
      ends.PE
    ],
    color.ref,
    0.0052,
    '机壳接地'
  )
  connect(
    groundLead,
    [
      monitor.terminals.circuit,
      [-0.477, 0.12, -0.222],
      [-0.464, 0.092, -0.222],
      [-0.482, 0.032, -0.181],
      [-0.51, 0.014, -0.105],
      [-0.552, 0.012, -0.014],
      [-0.58, 0.011, 0.032],
      [-0.741, 0.01, 0.054],
      [-0.843, 0.043, 0.078],
      [-0.927, 0.089, 0.125],
      [-0.993, 0.152, 0.194],
      [-1.034, 0.196, 0.275],
      [-1.043, 0.206, 0.354],
      [-1.013, 0.189, 0.405],
      [-0.969, 0.165, 0.444],
      ends.circuit
    ],
    color.ref,
    0.0043,
    '患者电路地'
  )
  label(off, '图 11  ·  接地汇接', [-0.161, 0.036, 0.007], 0.275, 0.034, '#e1fffa', '#185a53')
  const removed = label(board, 'E2  ·  设备支路移除', [0, 0.24, 0.005], 0.58, 0.057, '#fff', '#48627b')
  movable.push((s, c) => {
    ac.visible = wiring.visible = !s.energy
    off.visible = groundLead.visible = s.energy && !s.removed
    removed.visible = s.removed
    peSwitch.set(c.pe ? earthContact : output)
    stateLabel[0].visible = c.pe
    stateLabel[1].visible = !c.pe
  })
  return { pe: world(board, pickLug), ref: reference, detectorRef, bond: ends.all }
}
