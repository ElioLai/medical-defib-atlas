// Close-up teaching rig. Per-mode electrical nodes are shown independently in diagram.js.
function makeBench(container) {
  if (!window.THREE || !window.EMCLab) return null
  const T = THREE
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true })
  if (!gl) return null
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  canvas.setAttribute('aria-hidden', 'true')
  container.append(canvas)
  const scene = new T.Scene()
  scene.add(new T.HemisphereLight(0xf8feff, 0xa0baca, 1.98))
  const sun = new T.DirectionalLight(0xfffdf9, 2.18)
  sun.position.set(-3, 5, 4)
  const rim = new T.DirectionalLight(0x9cd5ff, 2.25)
  rim.position.set(1, 3, -4)
  scene.add(sun, rim)
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.05, 20)
  const root = new T.Group()
  scene.add(root)
  const kit = createModelKit(root)
  const {
    block,
    bar,
    ball,
    route,
    group,
    jack,
    texture,
    panel,
    contact,
    paint,
    vec,
    steel,
    alloy,
    gold,
    ink,
    white
  } = kit
  const dark = 0x122a3c,
    seam = 0x526d7c,
    aqua = 0x098d88,
    yellow = 0xf6a82a
  const lcd = 0x061b29
  function sticker(parent, label, x, y, z, w, h, fg = '#203b52', bg = '#e7eef6') {
    const map = texture(Math.round((128 * w) / h), 128, ctx => {
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, ctx.canvas.width, 128)
      ctx.fillStyle = fg
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = 'bold 81px Arial, Microsoft YaHei'
      ctx.fillText(label, ctx.canvas.width / 2, 66, ctx.canvas.width - 12)
    })
    return panel(parent, [x, y, z], [w, h], map, true)
  }
  function bolts(parent, x1, y1, z) {
    for (const x of [-x1, x1])
      for (const y of [-y1, y1]) {
        bar(parent, [x, y, z], [x, y, z + 0.0025], 0.0055, steel, 0.0055, 10)
        block(parent, [x, y, z + 0.0026], [0.006, 0.001, 0.0004], ink)
      }
  }
  function vents(parent, x, y, z, n) {
    for (let i = 0; i < n; i++) block(parent, [x + i * 0.009, y, z], [0.003, 0.026, 0.002], seam, 0.0009)
  }
  function dial(parent, x, y, z, r) {
    bar(parent, [x, y, z], [x, y, z + 0.009], r * 1.22, ink, r * 1.22, 36)
    bar(parent, [x, y, z + 0.009], [x, y, z + 0.028], r, alloy, r, 32)
    bar(parent, [x, y, z + 0.028], [x, y, z + 0.031], r * 0.9, white, r * 0.9, 32)
    block(parent, [x, y + r * 0.59, z + 0.0312], [0.003, r * 0.55, 0.001], aqua)
  }
  const left = group(root, '试验仪', [-0.595, 0.218, -0.07])
  const monitor = group(root, '受试设备与概念读数', [0.48, 0.295, -0.075])
  const front = [0, 0, 1]
  // The foil follows the underside of the enclosure and is separate from the bench.
  block(root, [0, -0.032, 0], [1.88, 0.063, 0.86], 0x5b7687, 0.027)
  block(root, [0, -0.007, 0], [1.874, 0.025, 0.854], 0xb9cbd3, 0.011)
  block(root, [0, -0.051, 0.425], [1.74, 0.008, 0.004], 0x2b5164)
  block(root, [-0.737, -0.051, 0.428], [0.14, 0.008, 0.003], 0x30c8aa)
  for (const x of [-0.77, 0.77])
    for (const z of [-0.312, 0.312]) bar(root, [x, -0.087, z], [x, -0.059, z], 0.036, dark)
  contact(root, [-0.59, 0.006, -0.06], 0.78, 0.7, 0.8)
  contact(root, [0.48, 0.006, -0.05], 0.92, 0.65, 0.88)
  contact(root, [-0.08, 0.006, 0.02], 0.56, 0.53, 0.63)
  for (const x of [-0.185, 0.185])
    for (const z of [-0.12, 0.12]) block(left, [x, -0.194, z], [0.066, 0.039, 0.062], dark, 0.007)
  block(left, [0, 0, 0], [0.476, 0.354, 0.37], white, 0.026)
  block(left, [0, 0.002, 0.178], [0.453, 0.335, 0.03], seam, 0.014)
  block(left, [0, 0.002, 0.193], [0.438, 0.321, 0.013], 0xe4edf3, 0.006)
  bolts(left, 0.203, 0.141, 0.2)
  block(left, [-0.037, 0.041, 0.202], [0.308, 0.148, 0.018], dark, 0.008)
  const hv = texture(640, 280)
  panel(left, [-0.037, 0.041, 0.212], [0.293, 0.133], hv, true)
  dial(left, 0.159, 0.046, 0.2, 0.031)
  vents(left, 0.128, -0.01, 0.2, 8)
  sticker(left, 'ATLAS   /   SIM', -0.098, 0.135, 0.2004, 0.145, 0.021)
  const light = ball(left, [0.111, 0.13, 0.199], 0.009, 0x14b68b)
  for (const x of [-0.14, -0.021]) {
    bar(left, [x, -0.087, 0.199], [x, -0.087, 0.207], 0.023, x < -0.1 ? yellow : ink)
    sticker(left, x < -0.1 ? 'A' : 'B', x, -0.131, 0.2004, 0.027, 0.022)
  }
  const out1 = jack(left, [-0.14, -0.087, 0.207], front, yellow)
  const out2 = jack(left, [-0.021, -0.087, 0.207], front, ink)
  sticker(left, 'TRAINING', 0.133, -0.093, 0.2004, 0.115, 0.026, '#0b524f', '#cdebe7')
  for (let j = 0; j < 7; j++)
    block(left, [-0.121 + j * 0.04, 0.177, -0.079], [0.016, 0.002, 0.109], 0x859ca9, 0.0009)
  const foil = group(root, '设备底部紧贴箔')
  const pe = group(root, 'PE 标识')
  block(monitor, [0, -0.258, -0.01], [0.406, 0.045, 0.247], seam, 0.02)
  block(monitor, [0, -0.207, -0.024], [0.201, 0.111, 0.13], alloy, 0.016)
  block(monitor, [0, 0, 0], [0.64, 0.405, 0.225], white, 0.036)
  for (const x of [-0.174, 0.174])
    for (const z of [-0.083, 0.06]) block(monitor, [x, -0.285, z], [0.043, 0.012, 0.038], dark, 0.004)
  block(foil, [0.48, 0.091, -0.075], [0.576, 0.002, 0.195], alloy, 0.0009)
  block(foil, [0.48, 0.109, 0.0345], [0.576, 0.035, 0.003], alloy, 0.001)
  sticker(foil, 'FOIL', 0.678, 0.109, 0.037, 0.075, 0.026, '#18374b', '#b8cbdc')
  sticker(pe, 'PE', 0.595, 0.108, 0.039, 0.046, 0.023, '#d7faf3', '#157a73')
  block(monitor, [0, 0.012, 0.109], [0.607, 0.339, 0.032], dark, 0.014)
  const screen = texture(1200, 605)
  panel(monitor, [-0.006, 0.013, 0.126], [0.578, 0.301], screen, true)
  block(monitor, [0.027, 0.205, -0.026], [0.235, 0.012, 0.029], 0x0a7a77, 0.004)
  for (let j = 0; j < 4; j++)
    block(monitor, [0.044 + j * 0.037, -0.175, 0.113], [0.026, 0.012, 0.005], j === 0 ? aqua : seam, 0.002)
  dial(monitor, 0.235, -0.173, 0.113, 0.019)

  for (let j = 0; j < 7; j++)
    block(monitor, [0.32, -0.031 + j * 0.011, -0.01], [0.0015, 0.005, 0.088], seam, 0.0005)
  sticker(monitor, 'DEFIB  /  LAB', -0.07, -0.175, 0.114, 0.161, 0.023)
  const monPlug = group(monitor, '接入设备的插头'),
    monEmpty = group(monitor, '空置插口')
  const monJack = jack(monPlug, [-0.235, -0.173, 0.112], front, aqua)
  jack(monEmpty, [-0.235, -0.173, 0.112], front, aqua, false)
  const card = group(root, '导联分配与采集面板', [-0.098, 0.132, -0.005])
  block(card, [0, 0, 0], [0.328, 0.237, 0.257], seam, 0.02)
  block(card, [0, 0.003, 0.127], [0.319, 0.223, 0.024], white, 0.012)
  block(card, [0, -0.119, 0], [0.3, 0.017, 0.226], dark, 0.005)
  const mux = texture(608, 302)
  panel(card, [0, 0.038, 0.141], [0.284, 0.141], mux, true)
  const cardPlug = group(card, '设备通道插头'),
    cardEmpty = group(card, '空置设备通道')
  jack(cardEmpty, [0.106, -0.069, 0.14], front, aqua, false)
  const taps = [-0.106, -0.023, 0.106].map((x, i) =>
    jack(i === 2 ? cardPlug : card, [x, -0.069, 0.14], front, [yellow, ink, aqua][i])
  )
  const world = (node, p) => node.localToWorld(vec(...p)).toArray()
  const water = group(root, '传压传感器和绝缘容器', [-0.098, 0.006, -0.005])
  block(water, [0, 0.042, 0], [0.337, 0.084, 0.284], 0xe3eff3, 0.012)
  const waterDisplay = texture(600, 102)
  panel(water, [0, 0.041, 0.143], [0.164, 0.032], waterDisplay, true)
  const vessel = group(water, '液体路径')
  const glass = new T.MeshPhysicalMaterial({
    color: 0xb9f8ff,
    opacity: 0.24,
    transparent: true,
    roughness: 0.12,
    depthWrite: false
  })
  const saline = new T.MeshPhysicalMaterial({
    color: 0x20b4d3,
    opacity: 0.48,
    transparent: true,
    roughness: 0.25,
    depthWrite: false
  })
  function cylinder(parent, x, y, z, r, h, material) {
    const m = new T.Mesh(new T.CylinderGeometry(r, r, h, 52), material)
    m.position.set(x, y, z)
    parent.add(m)
    return m
  }
  cylinder(vessel, -0.052, 0.199, -0.009, 0.089, 0.23, glass)
  cylinder(vessel, -0.052, 0.167, -0.009, 0.086, 0.166, saline)
  cylinder(vessel, -0.052, 0.087, -0.009, 0.09, 0.009, steel)
  const rimRing = new T.Mesh(new T.TorusGeometry(0.089, 0.003, 12, 56), paint(0xc8f7fc))
  rimRing.position.set(-0.052, 0.314, -0.009)
  rimRing.rotation.x = Math.PI / 2
  vessel.add(rimRing)
  for (let i = 0; i < 8; i++)
    block(vessel, [-0.052, 0.115 + 0.024 * i, 0.081], [i % 2 ? 0.016 : 0.032, 0.003, 0.002], white)
  const transducer = group(water, '传感器')
  bar(transducer, [0.104, 0.084, 0], [0.104, 0.226, 0], 0.012, alloy)
  block(transducer, [0.104, 0.216, 0], [0.075, 0.085, 0.073], white, 0.01)
  cylinder(transducer, 0.104, 0.265, 0, 0.04, 0.019, paint(aqua))
  bar(transducer, [0.104, 0.271, 0], [0.104, 0.298, 0], 0.039, white, 0.009, 36)
  sticker(transducer, 'P', 0.104, 0.217, 0.039, 0.039, 0.039, '#fff', '#117b7e')
  const hose = route(
    water,
    [
      [0.104, 0.298, 0],
      [0.104, 0.35, 0],
      [0.078, 0.37, 0],
      [-0.026, 0.37, 0],
      [-0.052, 0.345, 0],
      [-0.052, 0.145, 0]
    ],
    0.007,
    0xf0f9fa,
    '液体管'
  )
  const tip = bar(water, [-0.052, 0.12, 0], [-0.052, 0.145, 0], 0.009, steel)
  const testDome = group(water, '水下传压隔膜')
  bar(testDome, [-0.052, 0.125, 0], [-0.052, 0.148, 0], 0.037, white, 0.009, 36)
  bar(testDome, [-0.052, 0.124, 0], [-0.052, 0.125, 0], 0.037, aqua, 0.037, 36)
  bar(testDome, [-0.041, 0.146, 0], [-0.022, 0.166, 0], 0.004, white)
  bar(testDome, [-0.029, 0.168, 0], [-0.022, 0.16, 0], 0.003, aqua)
  const bubbles = Array.from({ length: 7 }, () => ball(water, [-0.042, 0.17, 0.017], 0.006, 0xdcf9ff))
  const gauge = group(water, '稳压源')
  bar(gauge, [-0.055, 0.085, -0.03], [-0.055, 0.19, -0.03], 0.019, steel)
  bar(gauge, [-0.055, 0.216, -0.052], [-0.055, 0.216, 0.04], 0.092, dark, 0.092, 60)
  const pressureDial = texture(384, 384)
  const face = new T.Mesh(new T.CircleGeometry(0.084, 64), new T.MeshBasicMaterial({ map: pressureDial }))
  face.position.set(-0.055, 0.216, 0.041)
  gauge.add(face)
  route(
    gauge,
    [
      [0.104, 0.298, 0],
      [0.104, 0.337, 0],
      [0.044, 0.337, 0],
      [-0.055, 0.337, 0],
      [-0.055, 0.304, 0]
    ],
    0.007,
    0x276d88,
    '保压管'
  )
  const fluidTaps = [-0.131, -0.09, 0.128].map((x, i) =>
    jack(water, [x, 0.04, 0.141], front, [yellow, ink, aqua][i])
  )
  const traces = []
  function lead(parent, points, color, name, kind) {
    const wire = route(parent, points, 0.006, color, name)
    const marker = ball(
      parent,
      points[0],
      0.011,
      new T.MeshBasicMaterial({ color: kind === 'out' ? 0x73ffdc : 0xffda85 })
    )
    traces.push({ marker, path: wire.geometry.parameters.path, kind })
  }
  const ecgPath = group(root, '电缆分组'),
    ibpPath = group(root, '压力通道')
  function wireSet(parent, in1, in2, out) {
    const start1 = world(left, out1),
      start2 = world(left, out2),
      end = world(monitor, monJack)
    // Nested bends: outer left jack meets the inner return-side destination.
    lead(
      parent,
      [
        start1,
        [-0.735, 0.131, 0.248],
        [-0.69, 0.079, 0.343],
        [-0.556, 0.026, 0.387],
        [-0.275, 0.026, 0.387],
        [in2[0] - 0.02, 0.044, 0.335],
        [in2[0], in2[1], 0.247],
        in2
      ],
      yellow,
      '试验仪通道 A',
      'in'
    )
    lead(
      parent,
      [
        start2,
        [-0.616, 0.131, 0.235],
        [-0.582, 0.08, 0.28],
        [-0.49, 0.033, 0.308],
        [in1[0] - 0.083, 0.033, 0.308],
        [in1[0], in1[1], 0.242],
        in1
      ],
      0x253744,
      '试验仪通道 B',
      'in'
    )
    lead(
      parent,
      [
        out,
        [out[0], out[1], 0.236],
        [0.083, 0.04, 0.312],
        [0.204, 0.04, 0.298],
        [end[0], 0.08, 0.234],
        [end[0], end[1], 0.152],
        end
      ],
      0x0c968a,
      '受试设备线束',
      'out'
    )
  }
  wireSet(ecgPath, ...taps.map(p => world(card, p)))
  wireSet(ibpPath, ...fluidTaps.map(p => world(water, p)))
  // Keep the whole base and rear housings inside frame, even at a high oblique angle.
  const envelope = []
  for (const [xmin, xmax, y, z] of [
    [-0.94, 0.94, -0.087, 0.43],
    [-0.834, -0.357, 0.397, 0.26],
    [0.16, 0.8, 0.505, 0.19],
    [-0.27, 0.07, 0.38, 0.138]
  ]) {
    for (const x of [xmin, xmax]) for (const depth of [-z, z]) envelope.push(vec(x, y, depth))
  }
  let pitch = 0.275,
    yaw = 0.15,
    width = 0,
    height = 0,
    active = null,
    redraw = null
  function frame() {
    const w = container.clientWidth,
      h = container.clientHeight
    if (!w || !h) return
    if (w !== width || h !== height) {
      renderer.setSize(w, h, false)
      width = w
      height = h
    }
    const focus = vec(0, 0.215, 0)
    let span = Math.max(0.92, (2.07 * h) / w)
    camera.position
      .copy(focus)
      .add(
        vec(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(4)
      )
    camera.lookAt(focus)
    camera.updateMatrixWorld()
    for (const p of envelope) {
      const local = p.clone().applyMatrix4(camera.matrixWorldInverse)
      span = Math.max(span, Math.abs(local.y) * 2.12, (Math.abs(local.x) * 2.06 * h) / w)
    }
    camera.left = (-span * w) / (2 * h)
    camera.right = -camera.left
    camera.top = span / 2
    camera.bottom = -span / 2
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
  }
  container.onpointerdown = e => {
    if (e.button !== 0) return
    active = [e.clientX, e.clientY, yaw, pitch, e.pointerId]
    container.setPointerCapture(e.pointerId)
  }
  container.onpointermove = e => {
    if (!active || active[4] !== e.pointerId) return
    yaw = clamp(active[2] - (e.clientX - active[0]) * 0.006, -0.62, 0.62)
    pitch = clamp(active[3] + (e.clientY - active[1]) * 0.005, 0.08, 0.71)
    frame()
  }
  container.onlostpointercapture = () => {
    active = null
  }
  new ResizeObserver(() => {
    if (redraw) frame()
  }).observe(container)

  function repaint(map, bg, paintFn) {
    const ctx = map.image.getContext('2d')
    const { width: w, height: h } = map.image
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)
    const text = (t, x, y, size, color = '#f2fcff', align = 'left', max = w - x - 15) => {
      ctx.font = '600 ' + size + 'px "Segoe UI","Microsoft YaHei",sans-serif'
      ctx.fillStyle = color
      ctx.textAlign = align
      ctx.textBaseline = 'middle'
      ctx.fillText(t, x, y, Math.max(1, max))
    }
    paintFn(ctx, text, w, h)
    map.needsUpdate = true
  }
  function draw(s, step, progress) {
    const id = step[3],
      ibp = s.key === '234',
      energy = s.mode === 'energy',
      pressure = s.mode === 'press'
    const l = leadRow(s),
      pulse = ['pulse', 'e1', 'e2', 'reverse'].includes(id)
    const disconnected = energy && ['remove', 'charge2', 'e2', 'read'].includes(id)
    const integrated = energy && s.method === 'integrated'
    const charging = id === 'charge1' || id === 'charge2'
    const discharging = pulse && (!integrated || progress < 0.58)
    const ecg = isEcg(s.key) && !energy
    const final = ['read', 'leak'].includes(id)
    const output = ['read', 'restore'].includes(id)
    const amount = id === 'restore' ? progress : 1
    const leakage = id === 'leak'
    const mint = '#59f6c5',
      yellowText = '#ffc866',
      blue = '#9ad9ff',
      dim = '#95b3c8',
      alert = '#ff8d77'
    water.visible = ibp
    card.visible = !ibp
    ecgPath.visible = !ibp
    ibpPath.visible = ibp
    gauge.visible = pressure
    vessel.visible = !pressure
    hose.visible = !pressure
    tip.visible = !pressure && s.sensor === 'tip'
    testDome.visible = leakage
    foil.visible = (s.mode === 'cm' || ibp) && s.device === 'II'
    pe.visible = pressure && s.device === 'I'
    for (const child of ecgPath.children) {
      if (child.name === '受试设备线束') child.visible = !disconnected
    }
    monPlug.visible = cardPlug.visible = !disconnected
    monEmpty.visible = cardEmpty.visible = disconnected
    light.material.color.set(charging || discharging ? yellow : aqua)
    bubbles.forEach((b, i) => {
      b.visible = leakage && s.bubbles === 'yes'
      const q = (progress * 1.3 + i / 7) % 1
      b.position.set(-0.046 + Math.sin(15 * q + i) * 0.011, 0.138 + q * 0.107, 0.027)
    })
    for (const { marker, path, kind } of traces) {
      marker.visible = (discharging && (!disconnected || (!integrated && kind === 'in'))) ||
        (ecg && ['base', 'restore'].includes(id) && kind === 'out')
      marker.position.copy(path.getPointAt((progress * 2) % 1))
    }
    const switchState = ecg
      ? id === 'charge'
        ? 'S1   A'
        : pulse
          ? 'S1   B'
          : 'S1   ○'
      : energy
        ? disconnected
          ? 'C D   OFF'
          : 'C D   ON'
        : leakage
          ? 'AIR'
          : 'S1'
    const sign = ibp ? (id === 'reverse' ? '−' : '') : s.mode === 'dm' ? '' : s.pol === 1 ? '+' : '−'
    repaint(hv, '#0a2130', (ctx, txt) => {
      if (integrated) {
        const first = id === 'e1' || id === 'remove'
        const pair = s.pol === 1 ? [s.pos1, s.pos2] : [s.neg1, s.neg2]
        const ready = charging && progress >= 0.82
        const volts = 5 * (1 - Math.pow(1 - Math.min(1, progress / 0.82), 3))
        const value = charging ? volts.toFixed(2) + ' kV' : id === 'load' ? '0.00 kV'
          : discharging ? '采集中' : pair[first ? 0 : 1] + ' J'
        const status = charging ? (ready ? '储能就绪' : '机内充电') : id === 'load' ? '待充电'
          : discharging ? '机内放电' : '内置计量'
        txt('集成工装', 30, 46, 42, blue)
        txt(status, 610, 46, 42, mint, 'right', 256)
        txt(value, 30, 142, 97, charging || discharging ? yellowText : mint)
        txt((charging || id === 'load' ? '电容电压' : first ? 'E₁   /   100 Ω' : 'E₂   /   100 Ω') +
          '    ·    ' + sign + ' 极性', 31, 232, 42, blue)
        return
      }
      txt(energy ? 'ENERGY' : ibp ? (leakage ? 'LEAK TEST' : 'PRESSURE') : 'DEFIB SIM', 30, 45, 37, blue)
      txt(switchState, 607, 46, 35, mint, 'right', 203)
      const value = leakage
        ? '+50 kPa'
        : id === 'charge'
          ? fixed(5 * progress, 1) + ' kV'
          : pulse
            ? sign + '5 kV'
            : ecg && ['base', 'restore', 'read'].includes(id)
              ? '10 Hz'
              : pressure
                ? s.base + '% FS'
                : energy
                  ? '100 Ω'
                  : 'STANDBY'
      txt(value, 30, 137, 88, pulse ? yellowText : '#effafc')
      txt(
        step[0] +
          '   /   ' +
          (ibp ? (pressure ? 'IBP  ·  b' : 'IBP  ·  a') : energy ? 'E / F' : s.mode === 'cm' ? 'CM' : 'DM'),
        31,
        232,
        43,
        pulse ? yellowText : mint
      )
    })
    if (!ibp)
      repaint(mux, '#193446', (ctx, txt) => {
        txt(energy ? (integrated ? '设备支路' : '高压隔离采集') : s.mode === 'cm' ? 'COMMON' : 'DIFF', 27, 47, 40, blue)
        txt(
          energy
            ? disconnected
              ? 'C / D    OFF'
              : 'C / D    ON'
            : s.mode === 'dm'
              ? 'P1   ' + l.p1
              : s.leads + '   LEADS',
          27,
          139,
          79,
          disconnected ? dim : mint
        )
        txt(
          energy
            ? integrated ? '患者电缆' : 'E − F    /    u(t)'
            : s.mode === 'cm'
              ? 'S3    ' + (['isolate', 'charge', 'pulse'].includes(id) ? 'CLOSED' : 'OPEN')
              : 'LEAD    ' + l.display,
          27,
          242,
          47
        )
      })
    else {
      repaint(waterDisplay, '#0d4858', (ctx, txt) =>
        txt(
          pressure
            ? 'PRESSURE'
            : leakage
              ? 'DOME'
              : s.sensor === 'tip'
                ? 'TIP  ' + targetDepth(s) + ' cm'
                : 'SALINE',
          300,
          50,
          64,
          '#f1ffff',
          'center',
          564
        )
      )
      if (pressure)
        repaint(pressureDial, '#e9f1f5', (ctx, txt) => {
          ctx.lineWidth = 5
          ctx.strokeStyle = '#385968'
          for (let i = 0; i <= 20; i++) {
            const a = Math.PI * (0.8 + i * 0.07)
            const p = r => [192 + Math.cos(a) * r, 192 + Math.sin(a) * r]
            ctx.beginPath()
            ctx.moveTo(...p(i % 5 ? 143 : 130))
            ctx.lineTo(...p(162))
            ctx.stroke()
          }
          const a = Math.PI * (0.8 + s.base * 0.014)
          ctx.strokeStyle = '#087f74'
          ctx.lineWidth = 13
          ctx.beginPath()
          ctx.moveTo(192, 192)
          ctx.lineTo(192 + Math.cos(a) * 116, 192 + Math.sin(a) * 116)
          ctx.stroke()
          txt(s.base + '% FS', 192, 269, 58, '#11384a', 'center', 300)
        })
    }
    repaint(screen, '#071c2a', (ctx, txt) => {
      if (integrated) {
        // The receiver cannot be the meter, especially with its cable removed.
        txt('受试设备', 52, 69, 59, blue)
        txt('SIM  ·  ' + step[0], 1150, 69, 47, blue, 'right', 470)
        txt(disconnected ? '已移出回路' : '设备已接入', 600, 261, 112,
          disconnected ? dim : mint, 'center', 1040)
        txt(disconnected ? 'C、D 断开' : 'C、D 接入', 600, 396, 59, dim, 'center', 1030)
        txt('读数见左侧工装', 50, 535, 49, blue)
        return
      }
      const result = evaluate(s)
      const primary = ibp
        ? pressure
          ? 'IBP   /   带压恢复'
          : leakage
            ? 'DOME   /   隔膜泄漏'
            : '示波器   /   Y₁ − Y₂ 峰值'
        : energy
          ? '示波器积分   /   100 Ω'
          : s.key === '225'
            ? 'ECG   /   诊断'
            : 'ECG   /   监护'
      txt(primary, 45, 62, 50)
      txt('SIM   ·   ' + step[0], 1155, 63, 44, blue, 'right', 410)
      ctx.lineWidth = 2
      ctx.strokeStyle = '#183748'
      ctx.beginPath()
      for (let x = 46; x <= 802; x += 42) {
        ctx.moveTo(x, 140)
        ctx.lineTo(x, 454)
      }
      for (let y = 140; y <= 454; y += 39) {
        ctx.moveTo(46, y)
        ctx.lineTo(802, y)
      }
      ctx.stroke()
      const color = pulse || result.review ? yellowText : (output || leakage) && !result.ok ? alert : mint
      let big = '',
        unit = '',
        small = '',
        bottom = ''
      if (ecg) {
        const sourceOn = id === 'base' || output
        const amplitude = id === 'base' ? 100 : output ? s.amp * amount : 0
        big = sourceOn ? Math.round(amplitude) + '%' : '—'
        unit = '相对幅度'
        small = output ? fixed(s.time * amount) + ' s' : '5 mV p-p'
        bottom = sourceOn ? 'S2 闭合   ·   10 Hz' : pulse ? 'S1 → B    ·    放电' : 'S2 断开   ·   参考源隔离'
        if (!pulse && sourceOn)
          drawLine(q => 297 - Math.sin(2 * Math.PI * (q * 6 - progress * 2)) * 1.17 * amplitude)
        else if (!pulse) txt('参考信号已隔离', 420, 299, 52, dim, 'center', 664)
      } else if (pressure) {
        const ratio = output ? s.ratio : 100
        const y = r => 297 - 4 * (r - 100)
        ctx.fillStyle = '#134138'
        ctx.fillRect(46, y(120), 756, 160)
        ctx.setLineDash([13, 10])
        for (const edge of [80, 120]) drawLine(() => y(edge), 3, '#55d6ad')
        ctx.setLineDash([])
        if (!pulse)
          drawLine(q =>
            output
              ? q < 0.2
                ? y(100)
                : q < 0.48
                  ? y(44 + ((ratio - 44) * (q - 0.2)) / 0.28)
                  : y(id === 'read' && s.hold < 30 && q > 0.88 ? 71 : ratio)
              : y(100)
          )
        big = ratio + '%'
        unit = '相对输出'
        small = id === 'read' ? s.hold + ' s' : output ? fixed(s.time * amount) + ' s' : s.base + '% FS'
        bottom = id === 'read' ? '保持时间   ·   目标 ≥ 30 s' : '参考带   ·   80% – 120%'
      } else if (energy) {
        const a = s.pol === 1 ? s.pos1 : s.neg1,
          b = s.pol === 1 ? s.pos2 : s.neg2
        const shown = id === 'load' ? 0 : id === 'e1' || id === 'remove' ? 1 : 2
        const max = Math.max(a, b)
        for (let i = 0; i < 2; i++) {
          const v = [a, b][i],
            y = 191 + 130 * i
          ctx.fillStyle = '#204354'
          ctx.fillRect(153, y, 612, 69)
          if (i < shown) {
            ctx.fillStyle = i ? blue : mint
            ctx.fillRect(153, y, (v / max) * 612, 69)
          }
          txt(i ? 'E₂' : 'E₁', 54, y + 31, 56)
        }
        big = final ? fixed((100 * a) / b, 1) + '%' : shown ? (shown === 2 ? b : a) + ' J' : '—'
        unit = final ? 'E₁ / E₂' : shown === 2 ? 'E₂' : 'E₁'
        small = sign + ' 极性'
        bottom = disconnected ? '断开 C、D    ·    保留 E、F' : '设备接入    ·    E、F 测量'
      } else {
        const reverse = ['reverse', 'read', 'replace'].includes(id)
        const peak = reverse ? s.neg : s.pos
        big = leakage ? (s.bubbles === 'yes' ? '漏气' : '无气泡') : pulse || reverse ? fixed(peak, 2) : '—'
        unit = leakage ? '气泡观察' : '峰值  /  V'
        small = leakage ? '约 10 s' : '≤ 1 V'
        bottom = leakage ? '空气加压    ·    水中观察' : 'S2 选点    ·    检查测量网络'
        if (leakage) txt('隔膜检查', 422, 304, 69, blue, 'center', 650)
        else if (!pulse) drawLine(q => (reverse ? 307 - 131 * peak * Math.exp(-5 * q) : 305))
      }
      if (pulse && !energy)
        drawLine(
          q => 307 - 139 * Math.exp(-6 * Math.max(0, q - 0.27)) * Math.sin(Math.max(0, q - 0.27) * 32),
          8,
          yellowText
        )
      txt(unit, 854, 171, 45, dim)
      txt(big, 855, 290, 92, color)
      txt(small, 855, 404, 58, blue)
      txt(bottom, 47, 530, 44, blue, 'left', 818)
      txt(
        final ? (result.invalid || result.review ? '条件待查' : result.ok ? '满足' : '未满足') : '模拟',
        1150,
        532,
        47,
        color,
        'right',
        290
      )
      function drawLine(getY, width = 8, stroke = color) {
        ctx.strokeStyle = stroke
        ctx.lineWidth = width
        ctx.beginPath()
        for (let i = 0; i <= 378; i++) {
          const x = 46 + 2 * i,
            y = clamp(getY(i / 378), 140, 454)
          if (!i) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
    })
    redraw = step
    frame()
  }
  return {
    draw,
    reset() {
      yaw = 0.15
      pitch = 0.275
      frame()
    }
  }
}
