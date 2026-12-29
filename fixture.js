/* Original enclosed instrument for the Fig. 11 alternative. The sloped face
   shares its two terminals with the functional cutaway. Everything from the
   charging supply to the 100-ohm measurement channel stays inside the housing. */
function buildFixture(k, board) {
  const { T, block, bar, group, root, label, screen, paint, focus, mark } = k
  const unit = focus(group(root, '集成工装', [board.position.x, 0, 0]), 'scope')
  const cover = focus(group(board, '工装封闭面板'), 'scope')
  const shell = new T.Shape()
  // Side profile from the bottom front lip around the upright readout.
  shell.moveTo(-0.606, 0.022)
  shell.lineTo(-0.606, 0.039)
  shell.lineTo(0.018, 0.436)
  shell.lineTo(0.053, 0.436)
  shell.lineTo(0.053, 0.718)
  shell.quadraticCurveTo(0.053, 0.744, 0.079, 0.744)
  shell.lineTo(0.468, 0.744)
  shell.quadraticCurveTo(0.5, 0.744, 0.5, 0.712)
  shell.lineTo(0.5, 0.022)
  shell.closePath()
  const body = new T.ExtrudeGeometry(shell, {
    depth: 0.815, bevelSegments: 3, bevelSize: 0.008, bevelThickness: 0.008, steps: 1
  })
  body.rotateY(Math.PI / 2)
  k.place(unit, new T.Mesh(body, paint(0xd6e1e8)), [-0.4075, 0, 0], '工装一体机壳')
  block(unit, [0, 0.018, 0.052], [0.818, 0.026, 1.1], 0x324c5e, 0.011)
  block(unit, [0, 0.443, -0.027], [0.821, 0.022, 0.068], 0x355266, 0.006)
  for (const side of [-1, 1]) {
    for (let j = 0; j < 8; j++)
      block(unit, [side * 0.416, 0.25, -0.413 + 0.035 * j], [0.002, 0.139, 0.013], 0x6b8392)
    for (const z of [-0.398, 0.494])
      block(unit, [side * 0.32, 0.007, z], [0.087, 0.014, 0.084], k.rubber, 0.005)
  }
  for (let j = 0; j < 23; j++)
    block(unit, [-0.32 + j * 0.029, 0.752, -0.34], [0.012, 0.002, 0.129], 0x859aa8, 0.0008)

  // Same display alternates between internal capacitor volts and captured load joules.
  block(unit, [0, 0.596, -0.041], [0.782, 0.275, 0.016], 0x123b4b, 0.008)
  const meter = screen(unit, [-0.139, 0.596, -0.031], 0.445, 0.25, 880,
    (ctx, w, h, state) => drawFixturePanel(ctx, w, h, state.record, state.fixture))
  label(unit, '集成工装', [0.233, 0.673, -0.032], 0.226, 0.058, '#effaff', '#123b4b')
  label(unit, '内置高压电源', [0.233, 0.595, -0.032], 0.237, 0.043, '#a3d6e7', '#123b4b')
  label(unit, '100 Ω  内置计量', [0.233, 0.523, -0.032], 0.248, 0.042, '#9ef6d2', '#123b4b')
  mark('internal', unit, [0.073, 0.711, -0.029])
  mark('built-in-supply', unit, [0.235, 0.592, -0.029])

  // The uncut face exposes only the equipment terminals and a status panel.
  const ink = '#143b4c'
  label(cover, '防除颤测试仪', [-0.195, 0.663, 0.006], 0.32, 0.058, ink)
  label(cover, '能量减少    /    图 11', [0.21, 0.661, 0.006], 0.31, 0.046, '#116b61')
  block(cover, [0, 0.608, 0.004], [0.737, 0.003, 0.001], 0x7b95a9)
  label(cover, '设备端', [-0.341, 0.532, 0.007], 0.107, 0.037, '#ad411d')
  label(cover, '返回端', [-0.32, 0.134, 0.007], 0.108, 0.037, '#12604d')
  mark('fixture-out', cover, [-0.369, 0.46, 0.018])
  mark('fixture-return', cover, [-0.32, 0.069, 0.017])
  block(cover, [0.045, 0.423, 0.01], [0.645, 0.286, 0.014], 0x29485c, 0.006)
  label(cover, '机内流程', [0.042, 0.512, 0.018], 0.224, 0.047, '#d2eff6', '#29485c')
  const lights = []
  for (const [i, name] of ['充电', '储能', '放电', '计量'].entries()) {
    const x = -0.181 + i * 0.151
    const led = new T.MeshBasicMaterial({ color: 0x648090 })
    bar(cover, [x, 0.422, 0.017], [x, 0.422, 0.026], 0.032, 0x092a3c)
    bar(cover, [x, 0.422, 0.026], [x, 0.422, 0.03], 0.023, led)
    lights.push(led)
    if (i < 3) label(cover, '›', [x + 0.076, 0.422, 0.019], 0.042, 0.055, '#9dc0d2', '#29485c')
    label(cover, name, [x, 0.338, 0.018], 0.111, 0.047, '#e5f2f7', '#29485c')
  }
  mark('fixture-flow', cover, [-0.181, 0.422, 0.032])
  label(cover, '充电电压   kV', [-0.099, 0.2, 0.007], 0.226, 0.043, ink)
  label(cover, '负载能量   J', [0.214, 0.2, 0.007], 0.22, 0.043, ink)
  label(cover, '高压   /   教学仿真', [0.053, 0.094, 0.007], 0.334, 0.048, '#734615', '#f7dea7')
  return {
    update(s, cutaway) {
      unit.visible = s.integrated
      cover.visible = s.integrated && !cutaway
      if (!s.integrated) return
      const f = s.fixture
      lights.forEach((light, i) => light.color.setHex(f.stage === i ? [0xffbe49, 0xffda71, 0xff855a, 0x60f8c4][i] : 0x547584))
      meter.update([f.phase, f.shot, f.value, s.sign, s.reading.valid, s.reading.computed].join('/'), s)
    }
  }
}
