/* One drawing for the scope texture and the enlarged playback. The detector
   envelope is illustrative. Only the load channel uses physical RLC samples. */
function drawInstrument(ctx, width, height, record, point) {
  if (point.fixture) {
    drawFixturePanel(ctx, width, height, record, point.fixture)
    return
  }
  ctx.save()
  ctx.scale(width / 800, height / 450)
  const mint = '#71f1c2', amber = '#ffc165', blue = '#91dcef', pale = '#d4e9ee'
  const peak = record.kind === 'peak'
  const manual = !peak && !record.trace
  const ready = point.held
  const active = point.active || ready
  const polarity = record.sign === 1 ? 'VT +' : 'VT −'
  const cursor = ready ? 1 : point.fraction
  const seconds = ready ? Defib.pulseDuration : point.time
  const label = (x, y, text, size, color = pale, align = 'left', max = 740) => {
    ctx.textAlign = align
    ctx.font = 'bold ' + size + 'px Arial, "Microsoft YaHei", sans-serif'
    ctx.fillStyle = color
    ctx.fillText(text, x, y, max)
  }
  function line(x1, y1, x2, y2, color, thickness = 2) {
    ctx.beginPath()
    ctx.strokeStyle = color
    ctx.lineWidth = thickness
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.stroke()
  }
  ctx.fillStyle = '#072334'
  ctx.fillRect(0, 0, 800, 450)
  ctx.fillStyle = '#10374b'
  ctx.fillRect(0, 0, 800, 76)
  const title = peak ? 'Y₁ − Y₂   /   PEAK' : '100 Ω   /   MATH    E' + record.shot
  label(28, 53, title, 42, blue, 'left', 570)
  label(770, 53, polarity, 39, amber, 'right')
  if (manual) {
    label(400, 145, record.shot === 1 ? '接入设备' : '移去设备', 41, pale, 'center')
    const value = ready && record.energy !== null ? Defib.round(record.energy, 3) : '—'
    label(400, 285, value + ' J', 113, mint, 'center', 730)
    label(400, 393, '手填示例 · 无采样数据', 43, pale, 'center')
    ctx.restore()
    return
  }
  const x = u => 32 + 736 * u
  for (let i = 0; i <= 10; i++) line(x(i / 10), 89, x(i / 10), 344, '#1b4253')
  for (let i = 0; i <= 8; i++) line(32, 90 + i * 31, 768, 90 + i * 31, '#1b4253')
  function plot(at, stop, color, baseline) {
    if (!active) return
    const length = Math.max(1, Math.ceil(stop * 460))
    ctx.beginPath()
    for (let i = 0; i <= length; i++) {
      const u = (i * stop) / length
      ctx.lineTo(x(u), at(u))
    }
    ctx.lineWidth = 5.5
    ctx.lineJoin = 'round'
    ctx.strokeStyle = color
    ctx.stroke()
    if (baseline != null) {
      ctx.lineTo(x(stop), baseline)
      ctx.lineTo(x(0), baseline)
      ctx.fillStyle = color + '43'
      ctx.fill()
    }
  }
  if (peak) {
    const y = v => 330 - 141 * v
    ctx.setLineDash([13, 10])
    line(32, y(1), 768, y(1), amber, 3)
    ctx.setLineDash([])
    label(761, y(1) - 12, '1 V', 34, amber, 'right')
    // No physical time scale: the input coupling and the display impedance
    // are unknown. Changing VT does not negate the rectified peak reading.
    const envelope = u => u < 0.12 ? 0 : u < 0.17 ? (u - 0.12) / 0.05 : Math.exp(-0.83 * (u - 0.17))
    plot(u => y(record.peak * envelope(u)), cursor, mint)
    if (active && cursor >= 0.17) {
      ctx.beginPath()
      ctx.arc(x(0.17), y(record.peak), 9, 0, 2 * Math.PI)
      ctx.fillStyle = amber
      ctx.fill()
    }
    label(30, 416, ready ? '峰值示例' : active ? '采集中' : '等待触发', 41)
    label(768, 424, (ready ? record.peak.toFixed(2) : '—') + ' V', 74,
      ready && record.peak > 1 ? '#ffa689' : mint, 'right')
  } else {
    // Expand the first 12 ms on the small instrument. The energy channel
    // keeps integrating the tail even when it is outside the visible window.
    const span = point.span || 0.012
    const end = Defib.clamp(seconds / span)
    const base = record.sign > 0 ? 201 : 97
    const voltage = u => record.trace.voltage(u * span)
    line(32, base, 768, base, '#5891a9')
    line(32, 337, 768, 337, '#5891a9')
    const upper = u => base - record.sign * voltage(u) * 0.025
    const lower = u => 337 - voltage(u) ** 2 / 150000
    if (point.reference) {
      ctx.setLineDash([8, 9])
      plot(upper, 1, '#406d76')
      plot(lower, 1, '#7d6c50')
      ctx.setLineDash([])
    }
    plot(upper, end, mint)
    plot(lower, end, amber, 337)
    label(756, record.sign > 0 ? 139 : 192, 'u(t)', 39, mint, 'right')
    label(756, 269, 'u²/R', 39, amber, 'right')
    if (active && seconds <= span) line(x(end), 89, x(end), 344, '#e4f0f2', 2.5)
    const result = active ? (ready ? record.energy : Defib.sampleAt(record, seconds).joules) : null
    const time = (seconds * 1000).toFixed(2)
    label(30, 415, !active ? '等待触发' : ready ? '全脉冲积分' : time + ' ms', 40, pale, 'left', 305)
    label(768, 421, (result === null ? '—' : result.toFixed(2)) + ' J', 66, mint, 'right', 422)
  }
  ctx.restore()
}

function livePoint(s) {
  return { active: s.conducting, held: s.held, time: s.pulseTime, fraction: s.progress, fixture: s.fixture }
}

// The large replay and the instrument on the bench share the same indication.
function drawFixturePanel(ctx, width, height, record, fixture) {
  ctx.save()
  ctx.scale(width / 800, height / 450)
  const held = fixture.phase === 'held'
  const accent = held ? '#75efc2' : '#ffcc75'
  const { stage } = fixture
  const label = (x, y, text, size, color, align = 'center', limit = 730) => {
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.font = 'bold ' + size + 'px Arial, "Microsoft YaHei", sans-serif'
    ctx.fillText(text, x, y, limit)
  }
  ctx.fillStyle = '#072334'
  ctx.fillRect(0, 0, 800, 450)
  ctx.fillStyle = '#10374b'
  ctx.fillRect(0, 0, 800, 78)
  label(31, 54, fixture.name + '   /   E' + fixture.shot, 44, '#c1f0f9', 'left')
  label(764, 54, record.sign === 1 ? '正极性' : '负极性', 39, '#e0f0fb', 'right')
  label(400, 142, held ? '100 Ω 负载能量' : '机内电容电压', 45, '#d6e7ed')
  label(400, 278, fixture.value + ' ' + fixture.unit, 127, accent, 'center', 724)
  if (held) {
    const source = !record.trace ? '手填示例' : fixture.shot === 1 ? '接入设备' : '移去设备'
    label(400, 340, source + '  ·  单次读数', 36, '#a4c8d7')
  } else {
    for (let i = 0; i < 32; i++) {
      ctx.fillStyle = i < Math.round(fixture.level * 32) ? accent : '#214456'
      ctx.fillRect(49 + i * 22, 308, 17, 23)
    }
  }
  const phases = ['充电', '储能', '放电', '计量']
  phases.forEach((title, index) => {
    const x = 19 + 192 * index
    ctx.fillStyle = stage === index ? accent : '#173b4c'
    ctx.fillRect(x, 369, 184, 65)
    label(x + 92, 415, title, 39, index === stage ? '#092839' : '#acd1da')
  })
  ctx.restore()
}
