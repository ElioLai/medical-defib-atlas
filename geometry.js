/* Model units are metres. The teaching boards expose nodes inside an enclosed
   test instrument. A board's local X/Y plane faces +Z. Coordinates passed to
   connect() are always in rig space, so probes stay on their posts when tilted. */
function rigGeometry(root) {
  const kit = createModelKit(root)
  const { T, group, block, bar, ball, texture, panel, route, paint, contact, vec } = kit
  const color = {
    ink: 0x153047,
    slate: 0x456076,
    core: 0x091f2e,
    ivory: 0xe7edf0,
    white: 0xfffefa,
    hot: 0xec5228,
    return: 0x1767b2,
    measure: 0x007f77,
    ref: 0x186248,
    earth: 0x108054,
    yellow: 0xffd43a,
    fe: 0x854ba8,
    charge: 0xd18016,
    scope: 0x0d3748,
    grey: 0x82919d,
    neutral: 0x4088bd,
    line: 0x8b4836,
    signal: 0x408998
  }
  const movable = [],
    anchors = {},
    textures = new Map()
  function world(obj, xyz = [0, 0, 0]) {
    return obj.localToWorld(vec(...xyz)).toArray()
  }
  function mark(name, obj, xyz) {
    anchors[name] = world(obj, xyz)
  }
  function label(parent, text, xyz, w, h, fg = '#17354b', bg = '', bold = 650) {
    const id = JSON.stringify([text, w / h, fg, bg, bold])
    if (!textures.has(id)) {
      const height = 76,
        width = Math.ceil((height * w) / h)
      textures.set(
        id,
        texture(width, height, c => {
          if (bg) {
            c.fillStyle = bg
            c.fillRect(0, 0, width, height)
          }
          c.fillStyle = fg
          c.font = bold + ' 55px "Microsoft YaHei","Segoe UI",sans-serif'
          c.textAlign = 'center'
          c.textBaseline = 'middle'
          c.fillText(text, width * 0.5, height * 0.51, width * 0.95)
        })
      )
    }
    const o = panel(parent, xyz, [w, h], textures.get(id), true)
    o.material.transparent = !bg
    o.material.depthWrite = !!bg
    o.name = text
    return o
  }
  function screen(parent, xyz, w, h, pixels, draw) {
    const map = texture(pixels, Math.round((pixels * h) / w))
    const face = panel(parent, xyz, [w, h], map, true)
    let previous = null
    return {
      face,
      update(key, state) {
        if (key === previous) return
        const ctx = map.image.getContext('2d')
        ctx.save()
        draw(ctx, map.image.width, map.image.height, state)
        ctx.restore()
        map.needsUpdate = true
        previous = key
      }
    }
  }
  function pcb(name, pos, w, h, angle, material = color.ivory, stand = root) {
    const board = group(root, name, pos)
    board.rotation.x = -angle
    block(board, [0, h / 2, -0.019], [w, h, 0.038], color.ink, 0.009)
    block(board, [0, h / 2, 0.0001], [w - 0.012, h - 0.012, 0.004], material, 0.002)
    for (const x of [-w / 2 + 0.016, w / 2 - 0.016]) {
      for (const y of [0.016, h - 0.016]) {
        bar(board, [x, y, 0.002], [x, y, 0.005], 0.0055, kit.steel)
        block(board, [x, y, 0.0051], [0.008, 0.0013, 0.0005], color.ink)
      }
      const top = world(board, [x, h * 0.84, -0.039])
      if (top[1] > 0.04) {
        bar(stand, [top[0], 0.005, top[2]], top, 0.012, kit.steel)
        block(stand, [top[0], 0.008, top[2]], [0.064, 0.016, 0.078], kit.rubber, 0.005)
      }
    }
    contact(root, [pos[0], 0.001, pos[2] - h * Math.sin(angle) * 0.5], w * 1.15, h * Math.sin(angle) + 0.16, 0.55)
    return board
  }
  function post(g, p, col = color.ink, r = 0.01) {
    const [x, y, z = 0.003] = p
    bar(g, [x, y, z], [x, y, z + 0.006], r * 1.25, col, r * 1.25, 12)
    bar(g, [x, y, z + 0.006], [x, y, z + 0.012], r, kit.gold, r, 14)
    bar(g, [x, y, z + 0.012], [x, y, z + 0.013], r * 0.61, color.core, r * 0.61, 14)
    return [x, y, z + 0.013]
  }
  function dot(g, x, y, c = color.ink, z = 0.007) {
    return ball(g, [x, y, z], 0.0055, c)
  }
  function trace(g, points, c = color.slate, r = 0.00265, z = 0.005) {
    const line = group(g, 'trace')
    function to3(p) {
      return p.length === 2 ? [...p, z] : p
    }
    for (let i = 1; i < points.length; i++) {
      bar(line, to3(points[i - 1]), to3(points[i]), r, c, r, 8)
      if (i < points.length - 1) ball(line, to3(points[i]), r, c)
    }
    return line
  }
  function ground(g, x, y, scale = 1) {
    const s = scale
    const lines = group(g, '参考地', [x, y, 0.001])
    trace(
      lines,
      [
        [0, 0.016 * s],
        [0, 0]
      ],
      color.ref
    )
    for (let j = 0; j < 3; j++) {
      const w = (0.025 - 0.007 * j) * s
      trace(
        lines,
        [
          [-w, -j * 0.009 * s],
          [w, -j * 0.009 * s]
        ],
        color.ref,
        0.0019
      )
    }
    return lines
  }
  // Physical blade pivots with its centre at the pivot post; a gap is shown
  // while transferring. At the two stable positions the endpoints coincide.
  function blade(parent, from, to, material = kit.gold, r = 0.006) {
    const axis = group(parent, '触刀', [from[0], from[1], 0.021])
    const length = Math.hypot(to[0] - from[0], to[1] - from[1])
    bar(axis, [0, 0, 0], [length, 0, 0], r, material, r, 12)
    bar(axis, [length, 0, -0.006], [length, 0, 0.003], r * 1.14, material)
    bar(axis, [0, 0, -0.006], [0, 0, 0.003], r * 1.14, material)
    const aim = pt => Math.atan2(pt[1] - from[1], pt[0] - from[0])
    const set = (p, q = p, t = 0) => {
      const a = aim(p),
        b = aim(q)
      axis.rotation.z = a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t
    }
    set(to)
    return { axis, set }
  }
  function element(g, a, b, body, kind) {
    const end = vec(...b),
      start = vec(...a)
    const length = end.distanceTo(start)
    const unit = group(g, kind, start.lerp(end, 0.5).toArray())
    unit.quaternion.setFromUnitVectors(vec(1, 0, 0), end.sub(vec(...a)).normalize())
    // Vertical leads land on the copper, even when the body is raised.
    for (const [x, y, z] of [a, b]) {
      if (z > 0.005) bar(g, [x, y, 0.005], [x, y, z], 0.0026, kit.alloy)
    }
    const half = length / 2
    bar(unit, [-half, 0, 0], [-body / 2, 0, 0], 0.0025, kit.alloy)
    bar(unit, [half, 0, 0], [body / 2, 0, 0], 0.0025, kit.alloy)
    return unit
  }
  function resistor(g, a, b, body = 0.068, tint = 0x85b9ca) {
    const core = element(g, a, b, body, '电阻')
    const r = Math.min(0.012, body * 0.2)
    if (body > 0.1) {
      block(core, [0, 0, 0], [body, 0.034, 0.033], tint, 0.004)
      for (let i = -4; i <= 4; i++) block(core, [i * 0.009, 0, 0], [0.003, 0.036, 0.035], 0xbdc8ca, 0.001)
    } else {
      bar(core, [-body / 2, 0, 0], [body / 2, 0, 0], r, tint)
      for (const i of [-1, 1]) {
        const at = i * body * 0.39
        bar(core, [at - body * 0.06, 0, 0], [at + body * 0.06, 0, 0], r * 1.08, kit.steel)
      }
    }
    return core
  }
  // The band is the cathode. Both devices face down in the circuit view.
  function diode(g, anode, cathode) {
    const d = element(g, anode, cathode, 0.052, '小信号硅二极管')
    bar(d, [-0.026, 0, 0], [0.026, 0, 0], 0.0095, 0xe27636)
    bar(d, [0.013, 0, 0], [0.021, 0, 0], 0.01, 0x172335)
    return d
  }
  function cap(g, a, b) {
    const u = element(g, a, b, 0.053, '薄膜电容')
    block(u, [0, 0, 0], [0.053, 0.04, 0.028], 0xe2b644, 0.004)
    return u
  }
  function connect(parent, path, shade, r = 0.004, title = '连接线') {
    const wire = route(parent, path, r, shade, title)
    wire.castShadow = false
    return wire
  }
  function peCord(g, path) {
    const cord = connect(g, path, color.earth, 0.006, 'PE 保护导体')
    const curve = cord.geometry.parameters.path
    const count = 16
    for (let i = 0; i < count; i++) {
      const p = curve.getPointAt(i / count),
        q = curve.getPointAt((i + 0.32) / count)
      bar(g, p.toArray(), q.toArray(), 0.0065, color.yellow, 0.0065, 9)
    }
    return cord
  }
  function highlight(parent, wire, hex = 0xffdb72) {
    return trail(parent, wire.geometry.parameters.path, hex)
  }
  function flow(parent, points, hex = 0xffdb72) {
    const path = new T.CurvePath()
    for (let i = 1; i < points.length; i++) {
      path.add(new T.LineCurve3(vec(...points[i - 1]), vec(...points[i])))
    }
    return trail(parent, path, hex)
  }
  function trail(parent, path, hex) {
    const chain = group(parent, '路径提示')
    const bead = new T.SphereGeometry(0.0085, 10, 8)
    const light = new T.MeshBasicMaterial({ color: hex })
    const dots = Array.from({ length: 6 }, (_, i) => {
      const o = kit.place(chain, new T.Mesh(bead, light))
      o.scale.setScalar(1 - i * 0.105)
      return o
    })
    chain.visible = false
    return f => {
      chain.visible = f >= 0 && f < 1
      if (!chain.visible) return
      dots.forEach((o, i) => {
        const t = f * 1.105 - i * 0.021
        o.visible = t >= 0 && t <= 1
        if (o.visible) path.getPointAt(t, o.position)
      })
    }
  }
  function action(owner, type, value) {
    owner.userData.control = { type, value }
    return owner
  }
  function focus(owner, key) {
    owner.userData.focus = key
    return owner
  }
  function update(s, c) {
    for (const fn of movable) fn(s, c)
  }
  return {
    ...kit,
    world,
    label,
    screen,
    pcb,
    post,
    dot,
    trace,
    ground,
    blade,
    resistor,
    diode,
    cap,
    connect,
    peCord,
    highlight,
    flow,
    focus,
    action,
    update,
    color,
    movable,
    mark,
    anchors
  }
}
