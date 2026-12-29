// Check the rendered tubes in world coordinates. The tube mesh uses equally
// spaced rings along the curve. Treat each pair of rings as a short capsule.
verbose => {
  const T = THREE
  const root = new T.Group(),
    k = rigGeometry(root)
  const monitor = buildMonitor(k)
  const generator = buildGenerator(k)
  const bank = buildLeads(k, generator, monitor)
  const earth = buildEarth(k, monitor, bank)
  const detector = buildDetector(k, monitor, earth)
  buildReadout(k, detector, generator)
  const pairs = {},
    solids = {}
  let poses = 0
  const checked = new Set()
  const near = 0.001
  const v = () => new T.Vector3()
  const axis = v(),
    other = v(),
    delta = v()
  const clamp = n => Math.max(0, Math.min(1, n))
  function closest(p, q, a, b, out) {
    const u = axis.subVectors(q, p),
      w = other.subVectors(b, a)
    delta.subVectors(p, a)
    const uu = u.dot(u),
      uw = u.dot(w),
      ww = w.dot(w),
      up = u.dot(delta),
      wp = w.dot(delta)
    const det = uu * ww - uw * uw
    let s = det > 1e-18 ? clamp((uw * wp - ww * up) / det) : 0
    const t = (uw * s + wp) / ww
    if (t <= 0) s = clamp(-up / uu)
    if (t >= 1) s = clamp((uw - up) / uu)
    out.copy(p).addScaledVector(u, s)
    return delta.addScaledVector(u, s).addScaledVector(w, -clamp(t)).length()
  }
  function report(set, key, separation, point) {
    const d = Math.round(separation * 10000) / 10
    if (separation < near && (!set[key] || d < set[key][0])) {
      set[key] = [
        d,
        point
          .toArray()
          .map(x => Math.round(1000 * x))
          .join(',')
      ]
    }
  }
  function tube(node) {
    const { path, radius, tubularSegments } = node.geometry.parameters
    const r = node.name === 'PE 保护导体' ? 0.0065 : radius
    const points = path.getSpacedPoints(tubularSegments).map(p => p.applyMatrix4(node.matrixWorld))
    const name = node.name
    const bounds = new T.Box3().setFromPoints(points).expandByScalar(r + near)
    const segments = points
      .slice(1)
      .map((p, i) => new T.Box3().setFromPoints([points[i], p]).expandByScalar(r + near))
    return { node, name, points, bounds, segments, r }
  }
  function checkPair(a, b) {
    const key = a.node.geometry.id + '/' + b.node.geometry.id
    if (checked.has(key) || !a.bounds.intersectsBox(b.bounds)) return
    checked.add(key)
    const point = v()
    for (let i = 0; i < a.segments.length; i++) {
      if (!a.segments[i].intersectsBox(b.bounds)) continue
      for (let j = 0; j < b.segments.length; j++) {
        if (!a.segments[i].intersectsBox(b.segments[j])) continue
        const gap = closest(a.points[i], a.points[i + 1], b.points[j], b.points[j + 1], point) - a.r - b.r
        if (gap < near) report(pairs, a.name + ' / ' + b.name, gap, point)
      }
    }
  }
  // Ignore neighboring tube rings. Test separated stretches of the same
  // cable too, especially the moving section behind the withdrawing plug.
  function checkBends(w) {
    if (checked.has(w)) return
    checked.add(w)
    const point = v()
    const distance = [0]
    w.segments.forEach((_, i) => distance.push(distance[i] + w.points[i].distanceTo(w.points[i + 1])))
    for (let i = 0; i < w.segments.length; i++) {
      for (let j = i + 2; j < w.segments.length; j++) {
        if (distance[j] - distance[i + 1] < 4 * w.r) continue
        if (!w.segments[i].intersectsBox(w.segments[j])) continue
        const gap = closest(w.points[i], w.points[i + 1], w.points[j], w.points[j + 1], point) - 2 * w.r
        if (gap < near) report(pairs, w.name + ' / self', gap, point)
      }
    }
  }
  function shape(node) {
    const g = node.geometry
    if (!g.boundingBox) g.computeBoundingBox()
    const box = g.boundingBox
    const { radiusTop, radiusBottom, height } = g.parameters
    const radius = Math.max(radiusTop, radiusBottom)
    const scale = node.getWorldScale(v()).x
    const isCylinder = g.type === 'CylinderGeometry'
    const inverse = node.matrixWorld.clone().invert()
    const local = v()
    const distance = p => {
      local.copy(p).applyMatrix4(inverse)
      if (!isCylinder) return scale * box.distanceToPoint(local)
      const dr = Math.max(0, Math.hypot(local.x, local.z) - radius)
      const dy = Math.max(0, Math.abs(local.y) - height * 0.5)
      return scale * Math.hypot(dr, dy)
    }
    let parent = node
    while (!parent.name && parent.parent) parent = parent.parent
    return {
      plug: node.parent.name === '设备支路插头',
      bounds: box.clone().applyMatrix4(node.matrixWorld),
      distance,
      name: parent.name + ':' + g.type.slice(0, 3) + Math.round(box.getSize(v()).length() * 1000)
    }
  }
  function checkSolid(w, obstacle) {
    if (!w.bounds.intersectsBox(obstacle.bounds)) return
    if (obstacle.plug && w.name === '施加支路') return
    const p = v()
    for (let i = 0; i < w.segments.length; i++) {
      if (!w.segments[i].intersectsBox(obstacle.bounds)) continue
      const start = w.points[i],
        end = w.points[i + 1]
      const steps = Math.max(1, Math.ceil(start.distanceTo(end) / 0.001))
      for (let j = 0; j <= steps; j++) {
        p.lerpVectors(start, end, j / steps)
        if (p.distanceTo(w.points[0]) < 0.011 || p.distanceTo(w.points.at(-1)) < 0.011) continue
        const gap = obstacle.distance(p) - w.r
        if (gap < near) report(solids, w.name + ' / ' + obstacle.name, gap, p)
      }
    }
  }
  // Spatially separate leads can still hide each other in a lesson. Project
  // the busiest configuration through the stock cameras, without zoom/orbit.
  // Only parallel bundles are compared. Unrelated paths may cross in a view.
  function checkViews(wires, energy) {
    const at = name => wires.find(w => w.name === name)
    const top = ['foil', 'in', 'out', 'unused', 'temp'].map(at)
    const patient = Defib.leads.map(id => at('患者线 ' + id))
    const readout = energy
      ? wires.filter(w => w.name === '无感负载两端的隔离采集示意')
      : ['Y1', 'R', 'Y2'].map(at)
    const views = energy
      ? ['scope', 'source', 'overview', 'top']
      : ['overview', 'pickup', 'monitor', 'leads', 'top', 'scope']
    for (const view of views) {
      const [, x, y, z, yaw, pitch, width, height] = rigViews[view]
      for (const aspect of [2, 4 / 3]) {
        const camera = new T.PerspectiveCamera(23, aspect, 0.009, 35)
        const focal = 250 / Math.tan((camera.fov * Math.PI) / 360)
        const d = (Math.max(width / aspect, height) * focal) / 500
        camera.position.set(
          x + d * Math.sin(yaw) * Math.cos(pitch),
          y + d * Math.sin(pitch),
          z + d * Math.cos(yaw) * Math.cos(pitch)
        )
        camera.lookAt(x, y, z)
        camera.updateMatrixWorld()
        function project(w) {
          const dots = w.points.map(p => {
            const q = p.clone().applyMatrix4(camera.matrixWorldInverse)
            const scale = -focal / q.z
            return { p: q.multiplyScalar(scale).setZ(0), r: w.r * scale }
          })
          return dots.slice(1).map(({ p, r }, i) => ({ from: dots[i].p, to: p, r: Math.max(r, dots[i].r) }))
        }
        const bundles =
          energy || view === 'scope' ? [readout] : view === 'overview' ? [top, patient, readout] : [top, patient]
        const point = v()
        for (const bundle of bundles) {
          const paths = bundle.map(project)
          for (let i = 1; i < paths.length; i++) {
            for (const a of paths[i - 1])
              for (const b of paths[i]) {
                const gap = closest(a.from, a.to, b.from, b.to, point) - a.r - b.r
                if (gap < 0)
                  throw new Error(
                    'Overlapping leads in ' +
                      view +
                      ' at ' +
                      aspect +
                      ': ' +
                      bundle[i - 1].name +
                      ' and ' +
                      bundle[i].name
                  )
              }
          }
        }
      }
    }
  }
  const staticWires = new Map()
  function inspect(s, c) {
    k.update(s, c)
    root.updateMatrixWorld(true)
    const wires = [],
      obstacles = []
    root.traverseVisible(node => {
      if (!node.isMesh) return
      const kind = node.geometry.type
      if (kind === 'TubeGeometry' && node.name !== '电感 L') {
        if (!staticWires.has(node.geometry)) staticWires.set(node.geometry, tube(node))
        wires.push(staticWires.get(node.geometry))
      }
      if (kind === 'BoxGeometry' || kind === 'CylinderGeometry') {
        if (node.parent.name === 'Ⅰ 类设备供电' && node.material.color.getHex() === k.color.yellow) return
        obstacles.push(shape(node))
      }
    })
    if (c.shared && c.line === 0 && (s.energy || (c.fig === 10 && c.pe))) checkViews(wires, s.energy)
    for (const [i, w] of wires.entries()) {
      checkBends(w)
      for (const p of w.points) report(solids, w.name + ' / 桌面', p.y - w.r, p)
      for (const b of wires.slice(i + 1)) checkPair(w, b)
      for (const obstacle of obstacles) checkSolid(w, obstacle)
    }
    poses++
  }
  for (const fig of [9, 10, 11])
    for (const shared of [false, true]) {
      const base = { ...Defib.initial(fig), shared }
      for (const line of Defib.patterns(base)) {
        for (const pe of fig === 11 ? [null] : [true, false]) {
          for (const unusedLine of fig === 9 && line === 3 ? [0, 1, 2] : [0]) {
            const c = Defib.normalize({ ...base, line, pe, target: unusedLine ? 'ecg' : 'base', unusedLine })
            const plan = Defib.timeline(c)
            const pulse = plan.rows.find(row => row.key === 'pulse')
            const inspectAt = time => {
              inspect(Defib.snapshot(c, plan, time), c)
              if (fig === 11) {
                const integrated = { ...c, method: 'integrated' }
                const state = Defib.snapshot(integrated, plan, time)
                inspect(state, integrated)
                generator.inspect(true)
                inspect(state, integrated)
                generator.inspect(false)
              }
            }
            inspectAt(pulse.start + 1.3)
            if (fig === 11 && line === 0 && !shared) {
              const release = plan.rows.find(row => row.key === 'remove')
              for (let sample = 0; sample <= 20; sample++) {
                const t = release.start + (release.end - release.start) * (0.14 + (0.48 * sample) / 20)
                inspectAt(t)
              }
            }
          }
        }
      }
    }
  k.detach(root)
  if (!verbose && (Object.keys(pairs).length || Object.keys(solids).length))
    throw new Error(JSON.stringify({ pairs, solids }))
  return { poses, pairs, solids }
}
