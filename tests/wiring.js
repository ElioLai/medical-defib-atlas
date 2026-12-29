// Build the same Three.js hierarchy in the browser and inspect real mesh
// endpoints and switch states, separately from the pure numerical tests.
;() => {
  const root = new THREE.Group()
  const k = rigGeometry(root)
  const monitor = buildMonitor(k)
  const generator = buildGenerator(k)
  const bank = buildLeads(k, generator, monitor)
  const earth = buildEarth(k, monitor, bank)
  const detector = buildDetector(k, monitor, earth)
  const inputs = buildReadout(k, detector, generator)
  let count = 0
  const check = (v, msg) => {
    if (!v) throw new Error(msg)
  }
  const terminal = (wire, side) => wire.geometry.parameters.path.getPoint(side)
  function closeTo(wire, side, at) {
    const v = terminal(wire, side)
    check(v.distanceTo(new THREE.Vector3(...at)) < 1e-6, 'Open end on ' + wire.name)
  }
  function checkRig(s, c) {
    k.update(s, c)
    const wires = []
    root.traverseVisible(obj => {
      if (obj.geometry?.type === 'TubeGeometry') wires.push(obj)
    })
    const named = name => wires.filter(w => w.name === name)
    const visible = name => root.getObjectByName(name).visible
    check(visible('集成工装') === s.integrated, 'Integrated instrument mismatch')
    check(visible('独立脉冲源支架') === !s.integrated, 'Separate source stand in integrated view')
    check(visible('脉冲发生器') === !s.integrated, 'Exposed charging circuit in exterior view')
    check(visible('工装封闭面板') === s.integrated, 'Tester cover mismatch')
    if (s.integrated) {
      check(!named('电感 L').length, 'Charging deck visible through the tester cover')
      generator.inspect(true)
      k.update(s, c)
      check(visible('集成工装') && !visible('工装封闭面板'), 'Cutaway lost the tester housing')
      const inside = []
      root.traverseVisible(obj => inside.push(obj.name))
      for (const part of ['脉冲发生器', '电感 L', '无感负载内置采集'])
        check(inside.includes(part), 'Missing internal component ' + part)
      generator.inspect(false)
      k.update(s, c)
    }
    check(visible('示波器') === !s.integrated, 'Scope still present on self-contained rig')
    check(visible('专用高压隔离采集前端') === (s.energy && !s.integrated), 'HV module mismatch')
    check(visible('无感负载内置采集') === s.integrated, 'Internal acquisition mismatch')
    check(visible('100 Ω 两端的能量采集') === (s.energy && !s.integrated), 'External terminals mismatch')
    const only = name => {
      const matching = named(name)
      check(matching.length === 1, 'Missing or duplicate ' + name)
      return matching[0]
    }
    if (s.energy) {
      check(!named('Y1').length && !named('R').length && !named('Y2').length, 'Detector still connected')
      const sense = named('无感负载两端的隔离采集示意')
      check(sense.length === (s.integrated ? 0 : 2), 'Incorrect count of isolated external sense leads')
      sense.forEach((wire, i) => {
        closeTo(wire, 0, generator.sensePaths[i][0])
        closeTo(wire, 1, inputs[i * 2])
      })
      check(!named('PE 保护导体').length, 'PE test harness still attached')
      if (s.removed) {
        for (const key of ['设备支路', '图 11 设备地', '外部测量引线', '可拔除的设备支路']) {
          check(!root.getObjectByName(key).visible, key + ' left connected at E2')
        }
        check(!named('规定部位汇接地').length, 'E2 ground attached')
      } else {
        closeTo(only('规定部位汇接地'), 1, earth.bond)
        closeTo(only('患者电路地'), 0, monitor.terminals.circuit)
        closeTo(only('机壳接地'), 0, monitor.terminals.PE)
      }
    } else {
      closeTo(only('L'), 0, monitor.terminals.L)
      closeTo(only('N'), 0, monitor.terminals.N)
      closeTo(only('PE 保护导体'), 0, monitor.terminals.PE)
      const isolated = named('FE 外线 · 停放')
      check(isolated.length === 2, 'FE parking leads missing')
      for (const cable of isolated)
        for (const t of [0, 1])
          for (const key of ['FE1', 'FE2']) {
            const pin = new THREE.Vector3(...monitor.terminals[key])
            check(terminal(cable, t).distanceTo(pin) > 0.05, 'External FE connected')
          }
      detector.forEach((p, i) => {
        const lead = only(['Y1', 'R', 'Y2'][i])
        closeTo(lead, 0, p)
        closeTo(lead, 1, inputs[i])
      })
      closeTo(only('测量参考 R'), 1, earth.detectorRef)
      const tap = s.selected === 'ecg' ? 'ibp' : s.selected
      const selected = only(tap)
      const end =
        s.selected === 'pe'
          ? earth.pe
          : s.selected === 'ecg'
            ? monitor.points.ecg[c.unusedLine]
            : monitor.points[s.selected]
      closeTo(selected, 0, end)
      closeTo(selected, 1, k.anchors['tap-' + tap])
      check(
        wires.filter(w => w.userData.control?.type === 'point' && w.material.color.getHex() === 0x008672)
          .length === 1,
        'More than one point selected'
      )
    }
    if (!s.removed) {
      closeTo(only('施加支路'), 0, generator.out)
      // All visible take-offs must still land on their own jacks even when
      // not selected. In Fig. 11 they share a return, not a single socket.
      for (const id of ['foil', 'in', 'out', 'unused', 'temp', 'metal', 'shell', 'base']) {
        const lead = only(id)
        const connector = Math.max(...s.active, ...s.grounded)
        const source = id === 'shell' ? monitor.connectorShells[connector] : monitor.points[id]
        closeTo(lead, 0, source)
        closeTo(lead, 1, k.anchors['tap-' + id])
      }
      if (c.fig === 9 && c.shared) {
        const pin = c.line === 3 ? monitor.points.ecg[c.unusedLine] : monitor.points.ibp
        closeTo(only('ibp'), 0, pin)
        closeTo(only('ibp'), 1, k.anchors['tap-ibp'])
      } else check(!named('ibp').length, 'Unused function lead attached')
      if (!s.energy && !c.pe) {
        closeTo(only('pe'), 0, earth.pe)
        closeTo(only('pe'), 1, k.anchors['tap-pe'])
      } else check(!named('pe').length, 'Unexpected PE measurement lead')
    }
    Defib.leads.forEach((id, i) => {
      const name = '患者线 ' + id
      if (s.active.includes(i) || s.grounded.includes(i)) {
        const wire = only(name)
        closeTo(wire, 0, monitor.leads[i])
        const color = s.active.includes(i) ? k.color.hot : k.color.return
        check(wire.material.color.getHex() === color, 'Wrong lead selection ' + name)
      } else check(!named(name).length, 'Extra lead ' + name)
    })
    count++
  }
  for (const fig of [9, 10, 11])
    for (const shared of [false, true]) {
      const base = { ...Defib.initial(fig), shared }
      const plan = Defib.timeline(base)
      for (const group of Defib.conditions(base)) {
        const c = { ...base, ...group }
        for (const row of plan.rows.filter(x => x.key === 'pulse')) {
          checkRig(Defib.snapshot(c, plan, row.start + 1.8), c)
          if (fig === 11) {
            const integrated = { ...c, method: 'integrated' }
            checkRig(Defib.snapshot(integrated, plan, row.start + 1.8), integrated)
          }
        }
      }
    }
  k.detach(root)
  return count
}
