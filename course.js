const $ = id => document.getElementById(id)
const localDocs = window.DefibPortable ? {} : window.localDocs || {}
const link = (p, title) =>
  localDocs.pdf
    ? '<a target="_blank" rel="noopener" href="' +
      localDocs.pdf +
      '#page=' +
      p +
      '">' +
      title +
      ' · PDF ' +
      p +
      ' ↗</a>'
    : '<small>' + title + ' · FV 第 ' + (p - 452) + ' 页</small>'

function mountLab() {
  const { names, leads, points, signText, lineName, round } = Defib
  const saved = [9, 10, 11].map(Defib.initial)
  const hints = [
    '请学员先指出底部箔与外壳箔，再断开 PE，观察新增的机壳侧选点。试把两个极性的峰值分别设为 1.00 V 和 1.01 V。',
    '先选择 LA，再沿蓝线寻找其余导联的参考地。切换共用 ECG / IBP 案例，核对同一应用部分的连接范围。',
    '在「读数回放」对比电压峰值时的部分积分和完整脉冲。再切到集成工装，比较同一组 E₁ 与 E₂。两种方式都测无感 100 Ω 负载上的能量。'
  ]
  const portable = window.DefibPortable
  const resume = portable?.prepareLab(saved)
  const query = portable?.query || new URLSearchParams(location.search)
  const start = saved.find(test => String(test.fig) === query.get('fig')) ||
    saved.find(test => test.fig === resume?.fig) || saved[0]
  if (start.fig === 11 && query.get('method') === 'integrated') start.method = 'integrated'
  if (start.fig === 11 && query.get('method') === 'scope') start.method = 'scope'
  let c = start,
    current,
    rig,
    view = 'overview',
    diagram = false
  let lastStamp = '',
    lastMeter = '',
    groups = [],
    index = 0
  const records = []
  const visited = new Set()
  const checks = [new Set(), new Set()]
  const drawing = circuitView($('diagram'), id => setControl({ type: 'point', value: id }))
  function setControl({ type, value }, preview = false) {
    let label, key, change
    if (type === 'point') {
      if (c.fig === 11) return false
      if (value === 'ibp' && c.line === 3) value = 'ecg'
      if (!Defib.targets(c).includes(value)) return false
      label = '选测 · ' + points[value][0]
      key = value === 'pe' ? 'earth' : 'pickup'
      change = () => {
        c.target = value
      }
    } else if (type === 'pe' && c.fig !== 11) {
      label = c.pe ? '切换到 PE 断开工况' : '切换到 PE 接通工况'
      key = 'earth'
      change = () => {
        c.pe = !c.pe
      }
    } else if (type === 'lead') {
      const line = c.fig === 9 && value < 3 ? 0 : value
      value = line
      if (!Defib.patterns(c).includes(line)) return false
      label = '选择 · ' + lineName({ ...c, line })
      key = 'leads'
      change = () => {
        c.line = line
      }
    } else return false
    if (preview) return label
    const follow = $('follow').checked
    $('follow').checked = false
    if (type === 'pe' || (type === 'lead' ? c.line : c.target) !== value) {
      // Always return to a de-energized setup before changing a connection.
      player.stop()
      change()
      restart()
    } else player.pause()
    if (!diagram) camera(key, true)
    else if (follow) camera('overview', false)
    return true
  }
  const chart = waveChart($('wave'))
  const player = createPlayer(draw, onEnd)
  const playback = capturePlayback(player, changeMethod)
  const methodButtons = document.querySelectorAll('#methods button')
  for (const button of methodButtons) button.onclick = () => changeMethod(button.dataset.method)
  function methodName() {
    if (c.fig !== 11) return '示波器峰值'
    return c.method === 'integrated' ? '集成工装' : '示波器积分'
  }
  function updateMethod() {
    $('methods').hidden = c.fig !== 11
    for (const b of methodButtons) b.setAttribute('aria-pressed', String(c.method === b.dataset.method))
    const integrated = c.fig === 11 && c.method === 'integrated'
    $('cameras').querySelector('[data-key="scope"]').textContent = integrated ? '工装面板' :
      c.fig === 11 ? methodName() : '示波器'
    $('cameras').querySelector('[data-key="source"]').textContent = integrated ? '机内剖视' : '脉冲源'
    if (c.fig === 11) $('methodHint').textContent = integrated
      ? '充电、储能、放电与计量均在工装内。点「工装面板」看 kV 与 J，点「机内剖视」看内部电路。'
      : '专用高压隔离前端采集 100 Ω 负载电压。点「读数回放」，查看示波器如何计算 J。'
  }
  function changeMethod(method) {
    if (c.fig !== 11 || c.method === method) return
    // A teaching view only. Preserve the clock, case, values and polarity.
    c.method = method
    updateMethod()
    if (!$('follow').checked && view === 'source') camera('scope', false)
    player.draw(true)
  }
  const btn = (title, action) => {
    const button = document.createElement('button')
    button.textContent = title
    button.onclick = action
    return button
  }
  function fail(message) {
    diagram = true
    $('scene').hidden = true
    $('labels').hidden = $('badge').hidden = true
    $('cameras').querySelector('[data-key="top"]')?.setAttribute('hidden', '')
    $('follow').checked = false
    $('diagram').hidden = false
    $('feedback').textContent = message
    $('feedback').hidden = false
    $('view').disabled = true
    $('view').textContent = '接线图'
    if (current) drawing.draw(current, c)
  }
  function manualView(key, move) {
    $('follow').checked = false
    if (move) camera(key)
  }
  try {
    rig = laboratory($('scene'), manualView, fail, setControl)
  } catch (e) {
    console.error(e)
  }
  if (!rig) fail('当前环境无法显示 WebGL，已切换到同步接线图。建议在支持硬件加速的 Chrome 或 Edge 打开。')
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) $('follow').checked = false
  function camera(key, smooth = true) {
    if (diagram && key === 'top') key = 'overview'
    view = key
    $('cameras')
      .querySelectorAll('button')
      .forEach(b => b.setAttribute('aria-pressed', String(b.dataset.key === view)))
    if (diagram) drawing.look(key)
    else rig.look(key, smooth)
  }
  function autoView(s) {
    if (s.integrated) {
      if (s.key === 'remove') return s.part < 0.14 ? 'scope' : 'overview'
      if (s.key === 'compare' && s.part > 0.57) return 'overview'
      if (s.charging || s.firing || s.camera === 'source' || s.key === 'compare') return 'scope'
    }
    if (s.key === 'prepare' && !s.reverse) return s.part < 0.46 ? 'overview' : 'earth'
    if (s.key === 'route' && s.part > 0.52) return 'network'
    // Show the pulse while the trace is still sweeping, not just the held value.
    if (s.key === 'pulse') return s.part < 0.12 ? 'source' : 'scope'
    if (s.key === 'remove' && s.part < 0.46) return 'source'
    if (s.key === 'route' && c.target === 'pe') return 'earth'
    if (s.key === 'route' && c.target === 'base') return 'pickup'
    if (s.key === 'read') return 'scope'
    return s.camera
  }
  for (const [key, [title]] of Object.entries(rigViews)) {
    const b = btn(title, () => manualView(key, true))
    b.dataset.key = key
    b.hidden = diagram && key === 'top'
    $('cameras').append(b)
  }
  $('follow').onchange = () => {
    if ($('follow').checked) camera(autoView(current))
  }
  $('reset').onclick = () => manualView('overview', true)
  $('plus').onclick = () => {
    manualView(view, false)
    ;(diagram ? drawing : rig).scale(1.18)
  }
  $('minus').onclick = () => {
    manualView(view, false)
    ;(diagram ? drawing : rig).scale(1 / 1.18)
  }
  $('view').onclick = () => {
    diagram = !diagram
    $('scene').hidden = diagram
    $('diagram').hidden = !diagram
    $('labels').hidden = $('badge').hidden = diagram
    $('view').textContent = diagram ? '三维台架' : '接线图'
    $('cameras').querySelector('[data-key="top"]').hidden = diagram
    camera(view, false)
    player.draw(true)
  }
  $('zoom').onclick = () => {
    chart.toggle()
    player.draw()
  }
  $('guide').onclick = () => ($('hint').hidden = !$('hint').hidden)
  $('full').hidden = !document.fullscreenEnabled
  $('full').onclick = () => {
    if (document.fullscreenEnabled) $('workbench').requestFullscreen().catch(failFullscreen)
  }
  function failFullscreen() {
    $('feedback').textContent = '浏览器未允许全屏。可继续在页面内操作，或按 F11 切换浏览器全屏。'
    $('feedback').hidden = false
  }
  $('exitFull').onclick = () => document.exitFullscreen()
  document.onfullscreenchange = () => {
    $('exitFull').hidden = !document.fullscreenElement
    const target = document.fullscreenElement ? $('workbench') : document.querySelector('.heading')
    target.prepend($('modes'), $('methods'))
  }
  const tabs = [...document.querySelectorAll('nav button')]
  function navigate(i) {
    player.pause()
    tabs.forEach((button, j) => button.classList.toggle('on', i === j))
    document.querySelectorAll('main>section').forEach((section, j) => (section.hidden = i !== j))
    if (i === 0) player.draw()
    window.scrollTo(0, 0)
  }
  tabs.forEach((button, i) => (button.onclick = () => navigate(i)))
  $('toLab').onclick = () => navigate(0)

  function select(id, title, items, value) {
    const opts = items
      .map(
        ([v, name]) => '<option value="' + v + '"' + (v === value ? ' selected' : '') + '>' + name + '</option>'
      )
      .join('')
    return '<label>' + title + '<select id="' + id + '">' + opts + '</select></label>'
  }
  function bind(id, fn) {
    $(id).onchange = e => fn(e.target.value)
  }
  function controls() {
    const energy = c.fig === 11,
      cm = c.fig === 9
    const selection = Defib.patterns(c).map(i => [i, cm && i === 0 ? 'ECG · 三线并接' : leads[i]])
    let panel = select(
      'case',
      '防除颤应用部分',
      [
        [0, 'ECG · RA、LA、LL'],
        [1, 'ECG 与 IBP 共用一个应用部分']
      ],
      Number(c.shared)
    )
    panel +=
      '<div class="pair">' +
      select(
        'pol',
        '起始极性',
        [
          [1, '正向 +'],
          [-1, '反向 −']
        ],
        c.first
      ) +
      select('lead', cm ? '本轮功能' : '施加导联', selection, c.line) +
      '</div>'
    if (energy) {
      panel += select(
        'shunt',
        '设备等效电阻 · 另串 400 Ω',
        [
          [0, '0 Ω · 强分流'],
          [500, '500 Ω'],
          [1000, '1 kΩ'],
          [5000, '5 kΩ · 弱分流'],
          ['', '手动输入两组示例能量']
        ],
        c.branch ?? ''
      )
      panel += '<p class="panelNote" id="methodHint"></p>'
    } else {
      panel += select(
        'pe',
        'Ⅰ 类 · 非永久安装　PE',
        [
          [1, '接通'],
          [0, '断开']
        ],
        Number(c.pe)
      )
      panel += select(
        'target',
        '测量网络选点',
        Defib.targets(c).map(key => [key, points[key][0]]),
        c.target
      )
      if (c.target === 'ecg')
        panel += select(
          'unused',
          '断开功能的观察连接',
          leads.slice(0, 3).map((v, i) => [i, v]),
          c.unusedLine
        )
      panel += '<p class="panelNote">示波器读取 Y₁−Y₂ 峰值。L / N 接网运行，外部 FE 移除，参考地与供电网保护地分开。</p>'
    }
    $('panel').innerHTML = panel
    bind('case', v => {
      for (const test of saved) {
        test.shared = v === '1'
        Defib.normalize(test)
      }
      restart()
    })
    bind('pol', v => {
      c.first = Number(v)
      restart()
    })
    bind('lead', v => {
      c.line = Number(v)
      restart()
    })
    if (energy)
      bind('shunt', v => {
        c.branch = v === '' ? null : Number(v)
        restart()
      })
    else {
      bind('pe', v => {
        c.pe = v === '1'
        restart()
      })
      bind('target', v => {
        c.target = v
        restart()
      })
      if (c.target === 'ecg')
        bind('unused', v => {
          c.unusedLine = Number(v)
          restart()
        })
    }
    let html = ''
    if (!energy)
      html +=
        '<label>随附文件声明的恢复时间（秒）<input id="delay" type="number" min="0" step="any" placeholder="未声明 · 立即核查" value="' +
        (c.delay ?? '') +
        '"></label>'
    for (const sign of [1, -1]) {
      const i = sign === 1 ? 0 : 1
      const data = Defib.readings(c, sign)
      html += '<fieldset id="set' + i + '"><legend>' + signText(sign) + '</legend>'
      if (energy) {
        html += '<div class="pair">'
        for (const key of ['e1', 'e2']) {
          const num = data.computed ? round(data[key], 3) : data[key]
          html +=
            '<label>' +
            key.toUpperCase() +
            ' / J<input type="number" id="' +
            key +
            i +
            '" min="' +
            (key === 'e2' ? 0.001 : 0) +
            '" step="' +
            (data.computed ? 'any' : '0.001') +
            '" value="' +
            (num ?? '') +
            '" ' +
            (data.computed ? 'readonly' : 'required') +
            '></label>'
        }
        html += '</div>'
      } else {
        html +=
          '<label class="valueHead" for="peak' +
          i +
          '">Y1–Y2 峰值 <b id="v' +
          i +
          '">' +
          c.peaks[i].toFixed(2) +
          ' V</b></label>' +
          '<input type="range" id="peak' +
          i +
          '" min="0" max="160" step="1" value="' +
          Math.round(c.peaks[i] * 100) +
          '">' +
          select(
            'recover' + i,
            '',
            Defib.recoveryCases.map((x, j) => [j, x.name]),
            c.recovery[i]
          )
      }
      html += '</fieldset>'
    }
    if (energy)
      html +=
        '<p class="panelNote">' +
        (c.branch === null ? '以焦耳为单位，最多三位小数。' : '按纯电阻支路计算，用未舍入值比较。') +
        '</p>'
    $('values').innerHTML = html
    if (!energy) {
      $('delay').oninput = () => {
        const delay = $('delay')
        c.delay = delay.value === '' ? null : delay.valueAsNumber
        if (!delay.validity.valid) c.delay = null
        sampleChanged()
      }
    }
    for (const i of [0, 1]) {
      if (energy) {
        for (const key of ['e1', 'e2']) {
          const el = $(key + i)
          el.setAttribute('aria-label', (i ? '负极性 ' : '正极性 ') + key.toUpperCase() + ' J')
          if (c.branch === null)
            el.oninput = () => {
              c[key][i] = el.validity.valid ? el.valueAsNumber : null
              sampleChanged()
            }
        }
      } else {
        const el = $('peak' + i)
        el.setAttribute('aria-label', (i ? '负极性' : '正极性') + '峰值，单位为百分之一伏')
        el.oninput = () => {
          c.peaks[i] = Number(el.value) / 100
          $('v' + i).textContent = c.peaks[i].toFixed(2) + ' V'
          sampleChanged()
        }
        $('recover' + i).setAttribute('aria-label', (i ? '负极性' : '正极性') + '恢复结果')
        bind('recover' + i, v => {
          c.recovery[i] = Number(v)
          sampleChanged()
          if (Number(v) >= 3) reviewRecovery(i)
        })
      }
    }
    $('sourceLinks').innerHTML = link(energy ? 543 : c.fig + 531, '图 ' + c.fig) + link(542, '程序') + link(559, '表 5')
    const titles = energy ? { earth: '设备接地', network: '接地汇接', monitor: '监护仪' } : {}
    for (const b of $('cameras').children) {
      const key = b.dataset.key
      b.textContent = titles[key] || rigViews[key][0]
    }
    $('alarms').hidden = energy
    $('alarmCase').hidden = energy
    updateMethod()
  }
  function reviewRecovery(i) {
    const sign = i === 0 ? 1 : -1
    const row = Defib.timeline(c).rows.find(step => step.key === 'recover' && step.sign === sign)
    if (!row) return
    player.stop()
    player.jump(row.start + 0.4)
    if (!$('follow').checked) camera('monitor', false)
  }
  function sampleChanged() {
    player.stop()
    lastStamp = ''
    lastMeter = ''
    result()
    player.draw(true)
  }
  function valid() {
    return (
      ![...$('values').querySelectorAll('input')].some(el => !el.validity.valid) &&
      [1, -1].every(s => Defib.readings(c, s).valid)
    )
  }
  function result() {
    const box = $('result')
    const blocked = !valid()
    for (const id of ['run', 'all', 'batchPlay', 'play']) $(id).disabled = blocked
    if (blocked) {
      box.className = 'bad'
      box.textContent =
        c.fig === 11 ? '请输入非负能量，最多三位小数，E2 必须大于零。' : '请填写非负时间，或留空表示未声明。'
      return
    }
    box.className = ''
    box.textContent =
      c.fig === 11 ? '每种极性分别核对 E1 ≥ 0.90 × E2。' : '峰值 ≤ 1 V 后，仍须核查恢复和相关要求。'
  }
  function restart(keepList = false) {
    Defib.normalize(c)
    checks.forEach(items => items.clear())
    groups = Defib.conditions(c)
    index = groups.findIndex(g => Defib.groupKey({ ...c, ...g }) === Defib.groupKey(c))
    $('figure').textContent = '图 ' + c.fig + '　' + names[c.fig - 9]
    $('trial').textContent = '第 ' + (index + 1) + ' / ' + groups.length + ' 组'
    $('hint').textContent = hints[c.fig - 9]
    ;[...$('modes').children].forEach((b, i) => b.classList.toggle('on', c.fig === 9 + i))
    controls()
    result()
    lastStamp = ''
    lastMeter = ''
    player.load(c, keepList)
    showGroups()
  }
  function choose(fig, keep = false) {
    c = saved[fig - 9]
    restart(keep)
  }
  names.forEach((title, i) => {
    const b = btn(title, () => choose(9 + i))
    b.innerHTML = '<small>图 ' + (9 + i) + '</small>' + title
    $('modes').append(b)
  })
  $('defaults').onclick = () => {
    const shared = c.shared
    Object.assign(c, Defib.initial(c.fig), { shared })
    restart()
  }
  function moveTo(j, keep = false) {
    if (!groups[j]) return
    Object.assign(c, groups[j])
    restart(keep)
  }
  function onEnd(type) {
    if (type === 'all' && c.fig < 11) {
      choose(c.fig + 1, true)
      return valid()
    }
    if (type === 'batch' && index + 1 < groups.length) {
      moveTo(index + 1, true)
      return true
    }
    return false
  }
  $('all').onclick = () => {
    if (player.kind() === 'all') {
      player.stop()
      return
    }
    choose(9)
    if (valid()) player.series('all')
  }
  $('batchPlay').onclick = () => {
    if (player.kind() === 'batch') {
      player.stop()
      return
    }
    player.jump(0)
    player.series('batch')
    $('workbench').scrollIntoView({ block: 'start' })
  }
  $('previous').onclick = () => moveTo(index - 1)
  $('next').onclick = () => moveTo(index + 1)
  $('missing').onclick = () => {
    const recorded = new Set(records.map(r => r.key))
    const next = groups.findIndex(g => !recorded.has(Defib.groupKey({ ...c, ...g })))
    if (next >= 0) moveTo(next)
  }

  function draw(s, cfg, changed) {
    current = s
    const stamp = [s.index, c.fig, c.line, c.target, s.sign, c.pe, s.removed].join('/')
    if (changed || lastStamp !== stamp) {
      $('explain').textContent = describe(s, cfg)
      $('set0').classList.toggle('active', s.sign === 1)
      $('set1').classList.toggle('active', s.sign === -1)
      if ($('follow').checked) camera(autoView(s), player.playing())
      if (!s.complete) $('badge').textContent = diagram ? '' : signText(s.sign) + ' · ' + s.title
      status(s, cfg)
      if (!s.energy) syncChecks(s)
      lastStamp = stamp
    }
    if ($('follow').checked && view !== autoView(s)) camera(autoView(s), player.playing())
    if (s.complete && !diagram) $('badge').textContent = '本组结束 · 两种极性'
    if (diagram) drawing.draw(s, cfg)
    else rig.update(s, cfg)
    chart.draw(s, cfg)
    updateLive(s)
    playback.draw(s, cfg)
    if (s.complete && !visited.has(Defib.groupKey(cfg)) && player.playing()) {
      visited.add(Defib.groupKey(cfg))
      showGroups()
    }
  }
  function status(s, cfg) {
    const rows = [
      [
        '设备支路',
        s.removed ? '已移除 · 400 Ω 支路开路' : lineName(cfg) + (s.energy ? ' · 串 400 Ω' : ' · 串 50 Ω')
      ],
      [
        '同一应用部分的其余连接',
        s.removed
          ? '设备已移除'
          : s.grounded.length
            ? s.grounded.map(i => leads[i]).join('、') + ' 接参考地'
            : s.apart.length
              ? s.apart.map(i => leads[i]).join('、') + ' 与激励分离'
              : '同功能并接，无其余连接'
      ],
      [
        s.energy ? '图 11 汇接' : 'PE / FE',
        s.removed
          ? '无设备侧回路'
          : s.energy
            ? '规定部位接地，患者电路见图 11'
            : 'PE ' + (cfg.pe ? '接通' : '断开') + ' · 外部 FE 移除'
      ],
      [
        methodName(),
        s.energy ? '无感 100 Ω · ' + (s.removed ? 'E2' : 'E1') : Defib.pointName(cfg)
      ]
    ]
    $('statusGrid').innerHTML = rows
      .map(([label, value]) => '<div><small>' + label + '</small><b>' + value + '</b></div>')
      .join('')
    $('liveTitle').textContent = s.energy ? '能量记录 · ' + signText(s.sign) : '连接核对 · ' + signText(s.sign)
    $('tip').textContent = s.integrated
      ? 'E₁ 和 E₂ 各有一次机内充电和放电。kV 表示储能电容电压，J 表示内置 100 Ω 负载获得的能量。'
      : s.energy
      ? '按说明书选附件并核对接地。图 11 测量 100 Ω 负载能量。示波器积分和内置计量均按每种极性分别比较。'
      : '测量网络的 R 为参考端。显示装置输入阻抗 > 1 MΩ。示波器读 Y₁−Y₂ 峰值，参考地与供电网保护地分开。'
    if (s.energy)
      $('meter').innerHTML = [1, 2]
        .map(n => '<div>E' + n + ' <span><i id="bar' + n + '"></i></span><b id="joule' + n + '">待测</b></div>')
        .join('')
    else $('meter').innerHTML = '<div id="hold"></div>'
    lastMeter = ''
  }
  function updateLive(s) {
    const scaled =
      s.pulseTime < 0.001 ? round(s.pulseTime * 1e6, 1) + ' µs' : round(s.pulseTime * 1000, 2) + ' ms'
    const live = s.transferring
      ? '开关 S 转换中'
      : s.charging
        ? '电容 ' + round((s.sign * s.capV) / 1000, 2) + ' kV'
        : s.firing
          ? '放电时标 ' + scaled
          : s.title
    // The voltage can already round to 5.00 kV just before the ready indication.
    const stamp = s.integrated ? [live, s.fixture.phase, s.fixture.value].join('/') : live
    if (stamp === lastMeter) return
    lastMeter = stamp
    $('liveClock').textContent = live
    const v = s.reading
    const instant = s.firing && !s.transferring
    const u = round((s.sign * s.trace.voltage(s.pulseTime)) / 1000, 2)
    let quick = live
    if (instant) {
      if (!s.energy) quick = '示波器 · Y1−Y2 峰值采集'
      else if (s.held && v.valid) quick = 'E' + s.pass + '　' + round(s.record.energy, 3) + ' J'
      else if (s.integrated || !v.computed) quick = methodName() + ' · 等待单次读数'
      else quick = scaled + ' · 100 Ω  ' + u + ' kV'
    } else if (s.energy && v.valid) {
      if (s.key === 'compare') quick = 'E1 / E2　' + round(v.ratio, 3) + '%'
      else if (s.key === 'remove') quick = 'E1　' + round(v.e1, 3) + ' J'
      else if (s.key === 'prepare') quick = '无感 100 Ω · 先 E1 后 E2'
    } else if (s.acquired && !s.energy)
      quick = 'Y1−Y2　' + v.peak.toFixed(2) + ' V　' + (v.pass ? '≤' : '＞') + ' 1 V'
    else if (s.key === 'prepare' && !s.energy) quick = 'PE ' + (c.pe ? '接通' : '断开') + '　外部 FE 移除'
    else if (s.key === 'route' && !s.energy) quick = '选测　' + Defib.pointName(c)
    else if (s.key === 'connect') quick = lineName(c) + '　' + (c.fig === 9 ? '并接' : '受激')
    if (s.integrated && (s.charging || s.firing))
      quick = s.fixture.name + ' · ' + s.fixture.value + ' ' + s.fixture.unit
    $('quick').textContent = quick
    if (!s.energy) {
      const held = s.acquired || (s.firing && s.progress === 1)
      $('hold').textContent = held
        ? 'Y1–Y2 峰值  ' + v.peak.toFixed(2) + ' V · ' + (v.pass ? '未超过' : '超过') + ' 1 V'
        : s.firing
          ? '同步采集 Y1–Y2 峰值…'
          : 'Y1–Y2 等待触发'
      return
    }
    for (const n of [1, 2]) {
      const done = s.pass > n || (s.pass === n && (s.key === 'compare' || s.progress === 1))
      const during = s.pass === n && s.firing
      const value = done ? v['e' + n] : during && !s.integrated && v.computed ? s.trace.joules(s.pulseTime) : null
      $('bar' + n).style.width = (v.valid && value !== null ? (100 * value) / v.scale : 0) + '%'
      $('joule' + n).textContent = !v.valid
        ? '输入无效'
        : value !== null
          ? round(value, s.integrated ? 3 : 2) + ' J'
          : during
            ? '采集中'
            : '待测'
    }
  }
  function table(host, headers, rows) {
    const table = document.createElement('table')
    const head = table.createTHead().insertRow()
    for (const label of headers) {
      const item = document.createElement('th')
      item.textContent = label
      head.append(item)
    }
    const body = table.createTBody()
    for (const values of rows) {
      const row = body.insertRow()
      for (const value of values) {
        const cell = row.insertCell()
        if (value instanceof Node) cell.append(value)
        else cell.textContent = value
      }
    }
    host.replaceChildren(table)
    return body
  }
  function showGroups() {
    const recorded = new Set(records.map(r => r.key))
    let seen = 0,
      count = 0
    const rows = groups.map((g, i) => {
      const item = { ...c, ...g },
        key = Defib.groupKey(item),
        has = recorded.has(key)
      if (has) count++
      if (visited.has(key)) seen++
      return [
        i + 1,
        lineName(item),
        item.fig === 11 ? '按图 11' : g.pe ? '接通' : '断开',
        Defib.pointName(item),
        item.fig === 11 ? '两种极性各 E1 / E2' : '正、负',
        visited.has(key) ? '播至末尾' : '—',
        has ? '已登记' : '未记录',
        btn(i === index ? '当前' : '载入', () => {
          moveTo(i)
          $('workbench').scrollIntoView({ block: 'start' })
        })
      ]
    })
    $('progress').textContent = '本例 ' + groups.length + ' 组 · 播至末尾 ' + seen + ' · 已记录 ' + count
    $('scopeNote').textContent =
      '本清单只针对选择的应用部分和本案例的端口。每组含两个极性。组数由设备结构决定，并非标准规定的固定次数。切换条件会复用教学参数，连播不自动登记。已独立划分的其他防除颤应用部分应另行验证。'
    $('previous').disabled = index === 0
    $('next').disabled = index === groups.length - 1
    $('missing').disabled = count === groups.length
    if (!$('batch').open) return
    const body = table(
      $('conditions'),
      ['组', '受激连接', 'PE', '对象', '本组覆盖', '演示', '练习', '操作'],
      rows
    )
    if (body.rows[index]) body.rows[index].className = 'selected'
  }
  $('batch').ontoggle = showGroups
  const headers = [
    '项目',
    '案例',
    '连接',
    'PE',
    '测量对象',
    '极性',
    '示例读数',
    '恢复时点',
    '恢复清单',
    '结果',
    '方式'
  ]
  function logRows() {
    $('count').textContent = records.length + ' 组'
    $('save').disabled = $('clear').disabled = !records.length
    table(
      $('log'),
      headers,
      records.flatMap(record => record.rows)
    )
  }
  $('run').onclick = () => {
    if (!valid()) {
      result()
      return
    }
    const choices = [c.first, -c.first]
    const states = choices.map(sign => Defib.decision(c, sign))
    const box = $('result')
    box.className = states.some(x => x.state === 'bad')
      ? 'bad'
      : states.some(x => x.state === 'pending')
        ? 'pending'
        : 'good'
    const report = choices.map((sign, i) => signText(sign) + '　' + states[i].text)
    box.innerHTML = report.join('<br>') + '<br><small>仅记录本组练习，不能代表整机合格。</small>'
    const mode = '教学判读 · ' + methodName() +
      (visited.has(Defib.groupKey(c)) ? ' · 该组曾播至末尾' : ' · 未完整播放')
    records.unshift({
      key: Defib.groupKey(c),
      rows: choices.map((sign, i) => {
        const v = Defib.readings(c, sign)
        const energy = c.fig === 11
        const reading = energy
          ? 'E1 ' +
            round(v.e1, 3) +
            ' J / E2 ' +
            round(v.e2, 3) +
            ' J · ' +
            (v.computed ? c.branch + ' Ω 模型' : '手填')
          : v.peak.toFixed(2) + ' V'
        return [
          '图 ' + c.fig + ' ' + names[c.fig - 9],
          c.shared ? 'ECG 与 IBP 共用' : 'ECG',
          lineName(c),
          energy ? '图 11 汇接' : c.pe ? '接通' : '断开',
          Defib.pointName(c),
          signText(sign),
          reading,
          energy ? '—' : c.delay === null ? '未声明 · 立即' : c.delay + ' s',
          energy ? '—' : checks[sign === 1 ? 0 : 1].size + ' / 4 已核对',
          states[i].text,
          mode
        ]
      })
    })
    logRows()
    showGroups()
  }
  $('save').onclick = () => {
    const data = [headers, ...records.flatMap(r => r.rows)]
    const csv = data
      .map(row => row.map(cell => '"' + String(cell).replaceAll('"', '""') + '"').join(','))
      .join('\r\n')
    const a = document.createElement('a')
    a.download = '防除颤-教学模拟.csv'
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  $('clear').onclick = () => {
    if (records.length && confirm('仅清空本页的练习记录？')) {
      records.length = 0
      logRows()
      showGroups()
    }
  }
  $('checklist').innerHTML = [
    '对照放电前的运行状态、设置和数据，检查基本安全及适用要求。',
    '用合适的模拟信号复核 ECG 基线、心率和趋势。信号恢复不等于所有功能恢复。',
    '对适用报警施加可复现的触发条件，复核报警状态、优先级及声光信号。',
    '检查音频暂停、信号停用、锁存、复位和限值是否符合预期，必要时核对远端传递。'
  ]
    .map(t => '<label><input type="checkbox"> ' + t + '</label>')
    .join('')
  const boxes = [...$('checklist').querySelectorAll('input')]
  boxes.forEach((box, i) => {
    box.onchange = () => {
      const set = checks[current.sign === 1 ? 0 : 1]
      if (box.checked) set.add(i)
      else set.delete(i)
      syncChecks(current)
    }
  })
  function syncChecks(s) {
    const set = checks[s.sign === 1 ? 0 : 1]
    boxes.forEach((box, i) => (box.checked = set.has(i)))
    $('checkCount').textContent = signText(s.sign) + ' · ' + set.size + ' / ' + boxes.length + ' 已核对'
    $('caseInfo').textContent = signText(s.sign) + ' · ' + Defib.recoveryCases[s.reading.recovery].detail
  }
  $('alarmCase').onclick = () => {
    $('alarms').open = true
    $('alarms').scrollIntoView({ block: 'start' })
  }
  for (const i of [3, 4, 5]) {
    const b = btn(['应响未响', '音频暂停', '触发与复位'][i - 3], () => {
      const at = current.sign === 1 ? 0 : 1
      $('recover' + at).value = i
      $('recover' + at).dispatchEvent(new Event('change'))
      $('workbench').scrollIntoView({ block: 'start' })
      if (i === 5) player.throughStep(current)
    })
    $('alarmOptions').append(b)
  }
  $('alarmLinks').innerHTML =
    link(713, '附录 A · 恢复') +
    '　<a href="https://webstore.iec.ch/en/publication/67388" target="_blank" rel="noopener">IEC 60601-1-8 版本信息</a>　<a target="_blank" rel="noopener" href="' +
    (localDocs.alarm || 'https://eliolai.github.io/medical-alarm-atlas/') +
    '">Alarm Atlas 报警课程 ↗</a>'
  function alarmIndex(source, id, label, pages) {
    if (!source) return
    const names = ['6.1 状态与优先级', '6.3 信号生成', '6.4 延迟', '6.8 非激活', '6.9 / 6.10 复位与锁存']
    const box = $(id)
    box.hidden = false
    box.append(label)
    pages.forEach((page, i) => {
      const a = document.createElement('a')
      a.href = source + '#page=' + page
      a.textContent = names[i] + ' ↗'
      a.target = '_blank'
      a.rel = 'noopener'
      box.append(a)
    })
  }
  alarmIndex(localDocs.alarmCN, 'alarmCN', '中文对读 · YY 9706.108-2021', [10, 11, 16, 20, 22])
  restart()
  portable?.connectLab({
    resume, saved, visited, records, checks, player, camera, navigate,
    snapshot: () => ({ fig: c.fig, time: player.at(), diagram, view }),
    refresh: () => {
      showGroups()
      player.draw(true)
    }
  })
  logRows()
}
mountLab()
