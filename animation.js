function createPlayer(onFrame, onEnd) {
  const seek = $('seek'),
    play = $('play')
  let plan,
    cfg,
    time = 0,
    id = 0,
    last = 0,
    lastDate = '',
    lastSection = ''
  let playlist = '',
    stopAt = null
  const stamp = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
  function stopSeries() {
    playlist = ''
    $('all').textContent = '三项连播'
    $('all').setAttribute('aria-pressed', 'false')
    $('batchPlay').textContent = '顺序演示剩余组'
  }
  function pause() {
    cancelAnimationFrame(id)
    id = 0
    stopAt = null
    play.textContent = plan && time >= plan.duration ? '↻ 重播' : '▶ 播放'
    play.setAttribute('aria-pressed', 'false')
  }
  function buttons(box, items) {
    box.replaceChildren()
    for (const row of items) {
      const b = document.createElement('button')
      b.textContent = Defib.stageTitle(cfg, row)
      b.dataset.start = row.start
      const integrated = cfg.fig === 11 && cfg.method === 'integrated'
      const offset = { pulse: 1.76, charge: integrated ? 1.24 : 2.55, remove: 2.55, connect: 2.1, route: 2.35 }
      // A manual E1/E2 selection should show the captured joules. Playback
      // still traverses the entire charge, transfer and discharge interval.
      const sample = integrated && row.key === 'pulse'
        ? Defib.seekPulse(row, Defib.pulseDuration)
        : row.start + (offset[row.key] ?? 0.05)
      b.onclick = () => jump(sample)
      box.append(b)
    }
  }
  function highlight(box, start) {
    for (const b of box.children) {
      const active = Number(b.dataset.start) === start
      b.classList.toggle('current', active)
      b.setAttribute('aria-pressed', String(active))
    }
  }
  function draw(force = false) {
    const state = Defib.snapshot(cfg, plan, time)
    const signStart = plan.rows.find(row => row.sign === state.sign).start
    if (lastDate !== signStart || force) {
      lastDate = signStart
      buttons(
        $('steps'),
        plan.rows.filter(row => row.sign === state.sign)
      )
      highlight($('polarity'), signStart)
    }
    const change = state.index !== lastSection || force
    if (change) {
      highlight($('steps'), state.start)
      lastSection = state.index
    }
    $('timer').textContent = stamp(time) + ' / ' + stamp(plan.duration)
    seek.value = time
    onFrame(state, cfg, change)
  }
  function jump(t) {
    time = Math.min(plan.duration, Math.max(t, 0))
    pause()
    draw(true)
  }
  function tick(now) {
    const delta = Math.max(0, now - last)
    last = now
    time = Math.min(stopAt ?? plan.duration, time + (delta * Number($('rate').value)) / 1000)
    if (stopAt !== null && time >= stopAt) {
      pause()
      draw()
      return
    }
    draw()
    if (time === plan.duration) {
      pause()
      if (playlist && onEnd(playlist)) start()
      else stopSeries()
    } else id = requestAnimationFrame(tick)
  }
  function start() {
    if (id) return
    if (time >= plan.duration) time = 0
    play.textContent = 'Ⅱ 暂停'
    play.setAttribute('aria-pressed', 'true')
    last = performance.now()
    id = requestAnimationFrame(tick)
  }
  function series(kind) {
    stopSeries()
    playlist = kind
    if (kind === 'all') {
      $('all').textContent = '停止连播'
      $('all').setAttribute('aria-pressed', 'true')
    } else $('batchPlay').textContent = '停止工况连播'
    start()
  }
  function load(c, keepList = false) {
    pause()
    if (!keepList) stopSeries()
    cfg = c
    plan = Defib.timeline(c)
    seek.max = plan.duration
    buttons(
      $('polarity'),
      plan.rows
        .filter(r => r.key === 'prepare')
        .map((r, i) => ({
          ...r,
          title: (i === 0 ? '① ' : '② ') + Defib.signText(r.sign)
        }))
    )
    jump(0)
  }
  play.onclick = () => {
    if (id) {
      pause()
      draw()
    } else start()
  }
  $('rewind').onclick = () => jump(0)
  seek.oninput = () => jump(Number(seek.value))
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  return {
    load,
    draw,
    jump,
    pause,
    start,
    stopSeries,
    series,
    throughStep(row) {
      stopAt = row.end - 0.01
      start()
    },
    stop() {
      pause()
      stopSeries()
    },
    kind() {
      return playlist
    },
    playing() {
      return Boolean(id)
    },
    at() {
      return time
    }
  }
}

function describe(s, c) {
  const lines = Defib.lineName(c)
  const v = s.reading
  const sign = Defib.signText(s.sign)
  const omitted = c.shared && c.fig === 9 ? '另一功能与激励端断开。' : ''
  const other = s.grounded.map(i => Defib.leads[i]).join('、')
  if (s.key === 'prepare') {
    if (s.reverse)
      return (
        '本组首次测试结束。示意回路在无储能状态反转 VT 至' +
        sign +
        '，' +
        (s.energy ? '重新接入设备，从 E1 开始。' : '保持原选点和 PE 条件，重新测试。')
      )
    return s.energy
      ? '按说明书选附件。先接设备测 E₁，移去设备再测 E₂。' +
        (s.integrated ? '工装内置高压电源、充电电路、储能电容、放电回路和计量模块。' : '示波器经专用高压隔离前端采集无感 100 Ω 负载电压。')
      : '确认防除颤应用部分及附件。监护仪接网运行，记录基线。PE ' +
          (c.pe ? '接通' : '断开') +
          '，移除外部 FE 连接。'
  }
  if (s.key === 'route') {
    if (s.energy) return '将 8.5.5.1 a) 所列部位按要求接地。核对图 11 的患者电路接地，停用 Y1–Y2 网络。'
    return (
      '本次选测「' + Defib.pointName(c) + '」。未保护接地的规定部位逐一接入检测网络。' + Defib.points[c.target][1]
    )
  }
  if (s.key === 'connect') {
    if (c.fig === 9) return '把本功能的 ' + lines + ' 接到同一施加端。排除已保护接地或功能接地的连接。' + omitted
    return (
      '向 ' +
      lines +
      ' 施加，' +
      other +
      ' 接地。设备支路串入 ' +
      (s.energy ? '400' : '50') +
      ' Ω，100 Ω 负载跨接在放电节点与参考地之间。'
    )
  }
  if (s.key === 'charge') {
    if (s.integrated)
      return (s.pass === 2 ? '设备已移去，原工装保持同一极性，再次' : '工装内部') +
        '经限流支路给 32 µF 电容充电。面板的 kV 表示电容电压幅值。此时尚未取得本次负载能量。'
    return (
      (s.removed ? '设备已经退出。' : '') +
      'S 在充电侧' +
      (s.energy ? ' A' : '') +
      '，经 RCL 限流，32 µF 电容充至' +
      sign +
      ' 5 kV。标称储能 400 J。'
    )
  }
  if (s.key === 'pulse') {
    if (s.integrated)
      return '机内切换断开充电源，储能电容经整形回路放电。' +
        (s.removed ? '受试设备已移去，' : '受试设备仍接入，') +
        '工装对内置 100 Ω 负载计量，结束后读 ' + (s.pass === 1 ? 'E₁' : 'E₂') + '（J）。'
    if (s.energy)
      return (
        'S 从 A 转至 B，断开充电源。' +
        (s.removed ? '设备支路开路，只保留负载。' : '设备支路与 100 Ω 负载并联。') +
        (!v.computed ? '使用手填的示例能量 ' : '示波器采集 u(t)，对 u²(t) / 100 Ω 积分，取得 ') +
        (s.removed ? 'E2' : 'E1') +
        '。'
      )
    return (
      'S 转到放电侧。' +
      (c.fig === 9 ? '同一功能同时受激。' : '本轮只有 ' + lines + ' 受激。') +
      '示波器同步捕获 Y1–Y2 峰值。暴露结束即开始核查恢复，读表不增加等待时间。'
    )
  }
  if (s.key === 'read')
    return (
      '回看示波器上的 Y₁−Y₂ 峰值。R1 取样，R2 和二极管、电容网络形成检测输出。示例 ' +
      v.peak.toFixed(2) +
      ' V，' +
      (v.pass ? '未超过' : '超过') +
      ' 1 V。'
    )
  if (s.key === 'recover')
    return (
      (c.delay === null
        ? '未声明恢复时间，按附录 A 立即核查。'
        : '按随附文件示例，在暴露后 ' + c.delay + ' s 核查。') +
      Defib.recoveryCases[v.recovery].detail +
      (s.reverse ? '汇总两种极性，再换工况。' : '下一轮反转 VT。')
    )
  if (s.key === 'remove' && s.integrated)
    return '面板保持 E₁。确认储能释放后，仅移去受试设备及其附件。充电电路、100 Ω 负载与计量模块都留在同一台工装内。'
  if (s.key === 'remove')
    return '保留已采集的 E1。确认储能释放后，移除设备支路及其接地连接。保留原 100 Ω 负载和极性。'
  return (
    sign +
    ' · ' +
    Defib.decision(c, s.sign).text +
    '。' +
    (s.reverse ? '本组两种极性分别判读，不能取平均。' : '下一轮反向，重新接入设备并重测 E1、E2。')
  )
}
