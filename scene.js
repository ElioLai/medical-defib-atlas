/* One scene, one renderer. Both the narrated camera and manual inspection
   use the same orbit coordinates. A user gesture always cancels the tour. */
const rigViews = {
  overview: ['全台', 0, 0.232, -0.003, 0.035, 0.711, 2.82, 1.78],
  pickup: ['贴箔与选点', -0.55, 0.234, -0.078, 0.06, 0.71, 1.57, 1.15],
  earth: ['PE / FE', -0.967, 0.144, 0.175, -0.71, 0.805, 1.35, 1.2],
  leads: ['患者连接', -0.335, 0.155, 0.273, -0.045, 1.185, 1.64, 1.02],
  source: ['脉冲源', 0.805, 0.252, 0.309, 0, 1.064, 1.04, 0.895],
  network: ['测量网络', 0.01, 0.34, -0.238, 0, 0.51, 1.01, 0.75],
  scope: ['示波器', 0.784, 0.573, -0.379, 0.08, 0.277, 1.15, 0.629],
  monitor: ['监护恢复', -0.761, 0.283, -0.163, 0.02, 0.639, 0.983, 0.766],
  top: ['俯视', 0, 0.12, 0, 0, 1.568, 2.84, 1.68]
}
// Keep both the upright readout and the sloping deck in frame in either view.
const fixtureViews = {
  scope: [0.805, 0.390, 0.195, 0.035, 0.67, 1.35, 1.22],
  source: [0.805, 0.372, 0.221, 0, 1.0, 1.08, 1.12]
}
function laboratory(host, notifyView, fail, control) {
  if (!window.THREE || !window.EMCLab) return null
  const T = THREE,
    scene = new T.Scene(),
    root = new T.Group()
  scene.add(root)
  const camera = new T.PerspectiveCamera(23, 1, 0.009, 35)
  // Reuse the canvas that probed support. A managed or software-only browser may
  // expose the WebGL types while returning null for all context requests.
  const canvas = document.createElement('canvas')
  const options = { antialias: true, alpha: true, powerPreference: 'high-performance' }
  const context = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options)
  if (!context) return null
  const renderer = new T.WebGLRenderer({ canvas, context, ...options })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  canvas.tabIndex = 0
  canvas.setAttribute('aria-label', '三维台架。拖动旋转，双指或滚轮缩放，方向键旋转，Home 回全台。点设备可特写。')
  canvas.title = '点箔片、测点、PE 触刀或患者连接可切换工况。拖动旋转，滚轮缩放。'
  host.append(canvas)
  const k = rigGeometry(root)
  const table = k.assets.table({
    center: [0, -0.028, 0],
    size: [2.554, 0.056, 1.465],
    legSize: [0.08, 0.76, 0.08],
    legY: -0.436,
    legX: [-1.17, 1.17],
    legZ: [-0.648, 0.648],
    wood: 'wood'
  })
  root.add(table)
  const monitor = buildMonitor(k)
  const source = buildGenerator(k)
  const bank = buildLeads(k, source, monitor)
  const earth = buildEarth(k, monitor, bank)
  const detector = buildDetector(k, monitor, earth)
  buildReadout(k, detector, source)
  const guides = rigGuides(host, k.anchors)
  let state,
    config,
    rotated = false
  guides.toggle(schedule)
  k.prepareShadows()
  EMCLab.lightLab(scene)
  const light = scene.children.find(o => o.isDirectionalLight && o.castShadow)
  if (light) {
    light.shadow.mapSize.set(1024, 1024)
    light.shadow.normalBias = 0.0014
  }
  // Keep the work surface still while the small contacts and indicators move.
  const ray = new T.Raycaster()
  const pointers = new Map()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const clamp = T.MathUtils.clamp
  let view = 'overview',
    pose = rigViews.overview.slice(1),
    zoom = 1,
    tween = null
  let drag,
    frame = 0,
    dead = false,
    lastW = 0,
    lastH = 0
  function schedule() {
    if (!frame && !dead) frame = requestAnimationFrame(render)
  }
  function render(now) {
    frame = 0
    const w = host.clientWidth,
      h = host.clientHeight
    if (dead || !w || !h) return
    if (tween) {
      const ratio = clamp((now - tween.start) / 620, 0, 1)
      const t = ratio * ratio * (3 - 2 * ratio)
      pose = tween.from.map((v, i) => v + (tween.to[i] - v) * t)
      if (ratio < 1) schedule()
      else tween = null
    }
    if (w !== lastW || h !== lastH) {
      renderer.setSize(w, h)
      lastW = w
      lastH = h
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    const [x, y, z, yaw, pitch, width, height] = pose
    const radius = Math.max(width / camera.aspect, height) / (2 * Math.tan((camera.fov * Math.PI) / 360) * zoom)
    camera.position.set(
      x + radius * Math.sin(yaw) * Math.cos(pitch),
      y + radius * Math.sin(pitch),
      z + radius * Math.cos(yaw) * Math.cos(pitch)
    )
    camera.lookAt(x, y, z)
    renderer.render(scene, camera)
    guides.draw(camera, w, h, view, state, config, !tween && !rotated && zoom <= 1.15)
  }
  function look(next, smooth = true) {
    if (!rigViews[next]) return
    // "Source" explicitly selects the internal view of the closed fixture.
    // The automatic tour always shows its exterior and real panel milestones.
    source.inspect(next === 'source')
    if (state?.integrated) k.update(state, config)
    const to = state?.integrated && fixtureViews[next] ? [...fixtureViews[next]] : rigViews[next].slice(1)
    const from = [...pose]
    from[5] /= zoom
    from[6] /= zoom
    from[3] = to[3] + Math.atan2(Math.sin(from[3] - to[3]), Math.cos(from[3] - to[3]))
    zoom = 1
    view = next
    rotated = false
    if (smooth && !reduced.matches) tween = { from, to, start: performance.now() }
    else {
      tween = null
      pose = to
    }
    schedule()
  }
  function manual() {
    tween = null
    notifyView(view, false)
  }
  function scale(factor) {
    manual()
    zoom = clamp(zoom * factor, 0.68, 3.25)
    schedule()
  }
  function orbit(x, y) {
    manual()
    rotated = true
    pose[3] += x
    pose[4] = clamp(pose[4] + y, 0.065, 1.568)
    schedule()
  }
  function hit(e) {
    const box = canvas.getBoundingClientRect()
    ray.setFromCamera(
      { x: ((e.clientX - box.left) / box.width) * 2 - 1, y: 1 - ((e.clientY - box.top) / box.height) * 2 },
      camera
    )
    for (const { object } of ray.intersectObjects(root.children, true)) {
      let key,
        action,
        visible = true
      for (let n = object; n; n = n.parent) {
        if (!n.visible) {
          visible = false
          break
        }
        if (!key) key = n.userData.focus
        if (!action) action = n.userData.control
      }
      if (visible && (key || action)) return { key, action }
    }
  }
  function distance() {
    const [a, b] = [...pointers.values()]
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
  }
  canvas.onpointerdown = e => {
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.size === 1) drag = { x: e.clientX, y: e.clientY, moved: false }
    if (pointers.size > 1) drag.moved = true
  }
  canvas.onpointermove = e => {
    const old = pointers.get(e.pointerId)
    if (!old) {
      if (e.pointerType !== 'mouse' || pointers.size || !control) return
      const target = hit(e)
      const text = target?.action ? control(target.action, true) : null
      canvas.style.cursor = text ? 'pointer' : ''
      canvas.title = text || '点仪器看特写，拖动旋转，滚轮缩放。'
      return
    }
    const pinch = pointers.size === 2
    const before = pinch ? distance() : 0
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pinch) scale(distance() / before)
    else if (pointers.size === 1) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4) drag.moved = true
      if (drag.moved) orbit((old.x - e.clientX) * 0.007, (e.clientY - old.y) * 0.007)
    }
  }
  canvas.onpointerup = e => {
    if (pointers.has(e.pointerId) && !drag.moved) {
      const target = hit(e)
      const handled = target?.action && control?.(target.action, false)
      if (!handled && target?.key) notifyView(target.key, true)
    }
    pointers.delete(e.pointerId)
  }
  canvas.onlostpointercapture = canvas.onpointercancel = e => pointers.delete(e.pointerId)
  canvas.addEventListener(
    'wheel',
    e => {
      e.preventDefault()
      scale(Math.exp(-clamp(e.deltaY, -180, 180) * 0.0015))
    },
    { passive: false }
  )
  canvas.onkeydown = e => {
    const actions = {
      ArrowLeft: () => orbit(-0.1, 0),
      ArrowRight: () => orbit(0.1, 0),
      ArrowUp: () => orbit(0, 0.09),
      ArrowDown: () => orbit(0, -0.09),
      '+': () => scale(1.16),
      '-': () => scale(0.86),
      Home: () => notifyView('overview', true)
    }
    if (actions[e.key]) {
      e.preventDefault()
      actions[e.key]()
    }
  }
  canvas.addEventListener('webglcontextlost', () => {
    dead = true
    fail('显卡上下文中断，已切到接线图。刷新页面可重试。')
  })
  new ResizeObserver(schedule).observe(host)
  return {
    look,
    scale,
    update(s, c) {
      const resizePanel = state?.integrated !== s.integrated && view === 'scope'
      state = s
      config = c
      k.update(s, c)
      if (resizePanel) look(view, false)
      schedule()
    },
    render: schedule
  }
}
