/* Replay is a second view of the lab clock, not a second set of measurements.
   Scrubbing a trace also moves the switch, probe and meters on the workbench. */
function capturePlayback(player, changeMethod) {
  const canvas = $('traceScreen')
  const ctx = canvas.getContext('2d')
  const signs = document.querySelectorAll('#playback [data-sign]')
  const shots = document.querySelectorAll('#playback [data-shot]')
  const cursor = $('cursor')
  const duration = Defib.pulseDuration
  cursor.max = duration * 1000
  let state, config, previous = '', lastFrame = ''
  let enlarged = false
  function pulse(sign, shot) {
    return Defib.timeline(config).rows.find(row =>
      row.key === 'pulse' && row.sign === sign && row.pass === (shot || 1))
  }
  function seek(seconds, sign = state.sign, shot = state.record.shot, detail = false) {
    const row = pulse(sign, shot)
    enlarged = detail
    player.stop()
    player.jump(Defib.seekPulse(row, seconds))
  }
  for (const button of signs)
    button.onclick = () => seek(duration, Number(button.dataset.sign))
  for (const button of shots)
    button.onclick = () => seek(duration, state.sign, Number(button.dataset.shot))
  $('inspect').onclick = () => $('playback').scrollIntoView({ block: 'center' })
  $('toBench').onclick = () => $('lab').scrollIntoView({ block: 'start' })
  $('otherMethod').onclick = () => changeMethod(state.integrated ? 'scope' : 'integrated')
  cursor.oninput = () => {
    const ms = cursor.valueAsNumber
    seek(ms / 1000, state.sign, state.record.shot, ms <= 4)
  }
  $('atPeak').onclick = () => seek(state.record.trace.peakTime, state.sign, state.record.shot, true)
  $('wholePulse').onclick = () => seek(duration)
  $('replayCapture').onclick = () => {
    if (player.playing() && (state.firing || state.charging) && !state.held) {
      player.pause()
      player.draw()
      return
    }
    enlarged = false
    const row = pulse(state.sign, state.record.shot)
    player.stop()
    const start = state.integrated
      ? Defib.timeline(config).rows.find(item => item.key === 'charge' && item.sign === row.sign && item.pass === row.pass)
      : row
    player.jump(start.start)
    player.throughStep(row)
  }
  function setUp(s, c, preview) {
    const integral = s.energy && !s.integrated && s.reading.computed
    const manual = s.energy && !s.reading.computed
    $('shotSelect').hidden = $('otherMethod').hidden = !s.energy
    $('integralStudy').hidden = !integral
    $('otherMethod').textContent = s.integrated ? '切回示波器积分' : '对照集成工装'
    $('playbackTitle').textContent = s.integrated ? '集成工装 · 机内充放电' : '示波器 · 读数回放'
    $('replayCapture').disabled = !s.reading.valid || $('play').disabled
    $('replayCapture').textContent = player.playing() && (s.firing || s.charging) && !s.held
      ? 'Ⅱ 暂停回放' : s.integrated ? '▶ 回放机内充放电' : '▶ 回看本次放电'
    for (const b of signs) b.setAttribute('aria-pressed', String(Number(b.dataset.sign) === s.sign))
    for (const b of shots) b.setAttribute('aria-pressed', String(Number(b.dataset.shot) === s.record.shot))
    $('recordState').textContent = !s.reading.valid ? '输入无效' : manual ? '手填示例' : s.integrated ? s.fixture.name :
      preview ? '示例预览' : s.held ? '捕获完成' : s.conducting ? (player.playing() ? '放电采集' : '暂停回看') : '等待触发'
    if (!s.energy) {
      $('pathName').textContent = '观察点 → 测量网络 → 示波器'
      $('methodNote').textContent = Defib.pointName(c) + '。示波器观察 Y₁ 与 Y₂ 之间的峰值电压，单位为 V。反转试验电压后，单独判读另一极性。'
      $('traceCaption').textContent = '整流后的包络示意 · 虚线为 1 V · 时间轴未标定'
      $('captureCue').textContent = '在「本组示例」调节峰值，比较 1.00 V 与 1.01 V。轮廓仅帮助辨认峰值，不能从 100 Ω 负载电压推得。峰值满足后还需核查恢复。'
    } else {
      $('pathName').textContent = s.integrated ? '机内充电 → 电容储能 → 放电计量' : '负载电压 → 瞬时功率 → 累积能量'
      $('methodNote').textContent = s.integrated
        ? '一台工装内置高压电源、限流充电、储能电容、放电整形、100 Ω 负载和计量电路。两次都先看电容电压（kV），再读负载能量（J）。动画自动换显，实际触发和调读方式以工装说明书为准。'
        : '用适配的高压隔离采集前端获取无感 100 Ω 两端的 u(t)。示波器按 P = u² / 100 Ω 计算功率，对完整脉冲积分得到 E。不能用 Y₁−Y₂ 或单个峰值替代。'
      $('traceCaption').textContent = manual ? '手填焦耳数 · 无原始波形，不能反推积分' : s.integrated
        ? '通用工装 · 充电看电容电压，放电后读单次能量'
        : '上轨电压 · 下轨阴影为功率积分 · ' + (enlarged ? '前沿放大 0.4 ms / 格' : '横轴 4 ms / 格')
    }
    const labels = !s.energy ? ['测量网络', '峰值限值', '本次峰值'] :
      integral ? ['电压 u(t)', '功率 P(t)', '累计能量'] : ['E₁ 接入', 'E₂ 移去', '能量保留比']
    $('sampleReadings').innerHTML = labels.map(name =>
      '<div><small>' + name + '</small><b></b></div>').join('')
  }
  function values(s, point, preview) {
    const v = s.reading
    const complete = point.held
    const shown = complete || point.active
    if (!s.energy) return ['Y₁ − Y₂', '1.00 V', complete ? v.peak.toFixed(2) + ' V' : '—']
    const sample = Defib.sampleAt(s.record, point.time)
    if (!sample) {
      const first = preview || s.pass === 2 || complete
      const second = s.key === 'compare' || (s.record.shot === 2 && complete)
      $('captureCue').textContent = !v.valid ? '检查两次能量输入，E₂ 必须大于零。' :
        '先接入设备测 E₁，移去设备后保持 100 Ω 负载和相同极性，再测 E₂。逐对核对 E₁ ≥ 0.90 × E₂。' +
        (s.integrated ? '未采集到脉冲应复核，不能填 0 J。' : '手填练习仅用于比较。选择等效电阻可查看积分。')
      return [
        first && v.valid ? Defib.round(v.e1, 3) + ' J' : '—',
        second && v.valid ? Defib.round(v.e2, 3) + ' J' : '—',
        second && v.valid ? Defib.round(v.ratio, 4) + '%' : '—'
      ]
    }
    const ms = 1000 * point.time
    cursor.value = ms
    $('cursorTime').textContent = ms.toFixed(2) + ' ms'
    const percent = Defib.round(100 * sample.joules / s.record.energy, 1)
    const cue = complete
      ? '试试「电压峰值处」，观察峰值之后还有多少能量。负极性下功率仍为非负。40 ms 是本例的显示范围。'
      : '积分到此处仅累计全脉冲的 ' + percent + '%。请用完整脉冲的 ' +
        (s.record.shot === 1 ? 'E₁' : 'E₂') + '（约 ' + s.record.energy.toFixed(2) + ' J）判读。'
    if ($('captureCue').textContent !== cue) $('captureCue').textContent = cue
    return shown
      ? [Defib.round(sample.volts / 1000, 3).toFixed(3) + ' kV',
         (sample.watts / 1000).toFixed(2) + ' kW',
         (complete ? s.record.energy : sample.joules).toFixed(2) + ' J']
      : ['—', '—', '—']
  }
  function draw(s, c) {
    state = s
    config = c
    const preview = !s.integrated && !player.playing() && s.key === 'prepare'
    if (!s.conducting || s.pulseTime > 0.00401 || player.playing()) enlarged = false
    const stamp = [Defib.groupKey(c), c.branch, s.sign, s.key, s.record.kind, s.record.shot,
      s.reading.valid, s.held, s.conducting, s.fixture?.phase, enlarged, player.playing(), $('play').disabled].join('/')
    if (stamp !== previous) {
      setUp(s, c, preview)
      previous = stamp
    }
    const frame = [stamp, s.reading.e1, s.reading.e2, s.reading.peak, s.pulseTime, s.fixture?.value].join('/')
    if (frame === lastFrame) return
    lastFrame = frame
    const point = preview || s.held
      ? { held: true, time: duration, fraction: 1 }
      : livePoint(s)
    point.span = enlarged ? 0.004 : duration
    point.fixture = s.fixture
    point.reference = enlarged
    drawInstrument(ctx, canvas.width, canvas.height, s.record, point)
    const readings = values(s, point, preview)
    const fields = $('sampleReadings').querySelectorAll('b')
    readings.forEach((text, i) => {
      if (fields[i].textContent !== text) fields[i].textContent = text
    })
    const panel = s.integrated ? s.fixture.name + ' ' + s.fixture.value + ' ' + s.fixture.unit + '。' : ''
    canvas.setAttribute('aria-label', $('traceCaption').textContent + '。' + panel + readings.join('，'))
  }
  return { draw }
}
