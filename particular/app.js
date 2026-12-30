const icons = {
  227: 'M3 4h18v14H3z M8 21h8 M12 18v3 M3 11h4l2-4 3 8 3-6 2 2h4',
  225: 'M5 2h10l4 4v16H5z M14 2v6h5 M2 14h6l2-4 3 8 2-4h7',
  234: 'M12 2C9 7 5 10 5 14a7 7 0 1 0 14 0c0-4-4-7-7-12z M8 14a4 4 0 0 0 4 4',
  249: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  247: 'M9 5V2h6v3 M9 19v3h6v-3 M7 5h10l2 2v10l-2 2H7l-2-2V7z M5 12h4l2-4 2 8 2-4h4',
  230: 'M4 16a9 9 0 1 1 16 0l-3 4H7z M12 13l5-6 M6 11h1 M12 6v1 M17 11h1 M10 15a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  261: 'M12 4a5 5 0 0 0-8 4v8a6 6 0 0 0 12 0V7a4 4 0 0 0-4-3z M4 11h7l2-4 3 8 2-4h4',
  play: 'M7 4l13 8-13 8z',
  pause: 'M6 5h3v14H6z M15 5h3v14h-3z',
  prev: 'M5 5v14 M19 5L7 12l12 7z',
  next: 'M19 5v14 M5 5l12 7-12 7z',
  reset: 'M3 12a9 9 0 1 0 3-6L3 9m0-6v6h6',
  camera: 'M2 7h5l2-3h6l2 3h5v13H2z M8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  move: 'M3 12h18 M12 3v18 M8 7l4-4 4 4 M8 17l4 4 4-4 M7 8l-4 4 4 4 M17 8l4 4-4 4',
  book: 'M3 4c4-1 7 0 9 2 2-2 5-3 9-2v15c-4-1-7 0-9 2-2-2-5-3-9-2z M12 6v15',
  zoom: 'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6'
}
function icon(name) {
  return (
    '<svg class="icon" viewBox="0 0 24 24" fill="' +
    (['play', 'pause'].includes(name) ? 'currentColor' : 'none') +
    '" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    icons[name] +
    '"/></svg>'
  )
}
const labels = {
  227: '心电监护',
  225: '诊断心电图机',
  234: '有创血压监测',
  249: '多参数监护仪',
  247: '动态心电系统',
  230: '自动无创血压计',
  261: '脉搏血氧设备'
}
const fields = {
  amp: ['记录信号相对幅度', 40, 125, 1, '%', 0],
  time: ['恢复用时', 0.5, 8, 0.1, ' s', 1],
  base: ['放电前输出', 20, 80, 1, '% FS', 0],
  ratio: ['恢复读数 / 初始输出', 60, 140, 1, '%', 0],
  hold: ['后续连续保持', 5, 45, 1, ' s', 0],
  pos: ['正向绝对峰值', 0.5, 1.5, 0.01, ' V', 2],
  neg: ['反向绝对峰值', 0.5, 1.5, 0.01, ' V', 2],
  pos1: ['正向 E₁ · 接入', 200, 380, 1, ' J', 0],
  pos2: ['正向 E₂ · 移去', 230, 380, 1, ' J', 0],
  neg1: ['负向 E₁ · 接入', 200, 380, 1, ' J', 0],
  neg2: ['负向 E₂ · 移去', 230, 380, 1, ' J', 0],
  length: ['导管实长（不含连接端）', 20, 150, 1, ' cm', 0]
}
const fieldsByMode = {
  cm: ['time', 'amp'],
  dm: ['time', 'amp'],
  press: ['base', 'time', 'ratio', 'hold'],
  energy: ['pos1', 'pos2', 'neg1', 'neg2'],
  barrier: ['pos', 'neg']
}
let bench = null
try {
  bench = makeBench($('#webgl'))
} catch (error) {
  console.error(error)
}
let view = bench ? '3d' : 'logic'
let s,
  steps = [],
  idx = 0,
  fraction = 0,
  playing = false,
  handle = 0,
  clockStart = 0,
  lastPaint = 0
let currentPreset = -1
const states = new Map(),
  modesUsed = new Map()
const sheet = $('#sheet')
const defaultMode = key => modesFor(key)[0] || 'review'
function identity() {
  return s.key + '/' + s.mode
}
function go(key, mode) {
  if (!subjects.includes(key)) key = '227'
  const target = modesFor(key).includes(mode) ? mode : modesUsed.get(key) || defaultMode(key)
  if (s && identity() === key + '/' + target) return
  pause()
  modesUsed.set(key, target)
  const returning = states.get(key + '/' + target)
  s = returning || fresh(key, target)
  states.set(identity(), s)
  currentPreset = -1
  idx = 0
  fraction = 0
  const hash = '#' + (target === defaultMode(key) ? key : key + '/' + target)
  if (location.hash !== hash) history.replaceState(null, '', hash)
  render()
  if (window.scrollY > $('#course').offsetTop) window.scrollTo(0, 0)
}
function fromHash() {
  const [key, mode] = location.hash.slice(1).split('/')
  go(key, mode || defaultMode(key))
}
function render() {
  $('#subjects').innerHTML = subjects
    .map(
      key =>
        '<button data-to="' +
        key +
        '" aria-pressed="' +
        (key === s.key) +
        '">' +
        icon(key) +
        national[key][0] +
        '</button>'
    )
    .join('')
  const tab = $('#subjects [aria-pressed=true]')
  const shelf = $('#subjects')
  if (shelf.scrollWidth > shelf.clientWidth)
    shelf.scrollLeft = tab.offsetLeft - shelf.offsetLeft - (shelf.clientWidth - tab.offsetWidth) / 2
  const lab = isBench(s.key)
  $('#lab').hidden = !lab
  $('#decisions').hidden = lab
  $('#below').hidden = !lab
  const modeButtons = lab
    ? '<div class="switch modes" aria-label="演示项目">' +
      modesFor(s.key)
        .map(
          m => '<button data-mode="' + m + '" aria-pressed="' + (m === s.mode) + '">' + modes[m][0] + '</button>'
        )
        .join('') +
      '</div>'
    : '<span class="decision-tag">适用性练习</span>'
  $('#heading').innerHTML =
    '<div class="title"><h1>' +
    labels[s.key] +
    '</h1>' +
    reference(s.key, national[s.key][3], national[s.key][1], 'code') +
    '</div>' +
    modeButtons
  if (!lab) {
    $('#decisions').innerHTML = otherLessons(s)
    return
  }
  steps = schedule(s)
  $('#decisions').innerHTML = ''
  renderInspector()
  renderBelow()
  renderPlayer()
}
function properties(key) {
  const data = fields[key].slice()
  if (key === 'time' && s.mode === 'press') data[2] = 15
  return data
}
const valueFor = k => fixed(s[k], properties(k)[5]) + properties(k)[4]
function slider(k) {
  const [title, lo, hi, step] = properties(k)
  return (
    '<label class="slider" for="range-' +
    k +
    '"><span>' +
    title +
    '</span><output id="value-' +
    k +
    '" for="range-' +
    k +
    '">' +
    valueFor(k) +
    '</output><input type="range" id="range-' +
    k +
    '" aria-label="' +
    title +
    '" data-field="' +
    k +
    '" min="' +
    lo +
    '" max="' +
    hi +
    '" step="' +
    step +
    '" value="' +
    s[k] +
    '"></label>'
  )
}
function paintRange(el) {
  el.style.setProperty('--progress', ((el.value - el.min) / (el.max - el.min)) * 100 + '%')
}
function renderInspector() {
  const m = s.mode
  let inside =
    '<div class="subtitle"><h2>模拟判读</h2><button data-action="defaults" class="quiet">' +
    icon('reset') +
    '重置</button></div>'
  inside +=
    '<div class="presets">' +
    presets(m)
      .map(
        ([name], i) =>
          '<button data-preset="' + i + '" aria-pressed="' + (currentPreset === i) + '">' + name + '</button>'
      )
      .join('') +
    '</div>'
  if (m === 'barrier')
    inside += options('sensor', '传感器结构', s.sensor, [
      ['dome', '可更换传压隔膜'],
      ['single', '一次性传感器'],
      ['tip', '导管顶端传感器']
    ])
  if (m === 'energy')
    inside += options('method', '测量方式', s.method, [
      ['scope', '示波器积分'],
      ['integrated', '集成工装 · 单次读数']
    ])
  inside +=
    '<div class="readings">' +
    fieldsByMode[m].map(slider).join('') +
    (m === 'barrier' && s.sensor === 'tip' ? slider('length') : '') +
    '</div>'
  if (m === 'cm' || m === 'dm')
    inside += options('integrity', '原模式、设置、数据和功能', s.integrity, Object.entries(condition))
  if (m === 'barrier' && s.sensor === 'dome')
    inside += options('bubbles', '隔膜查漏', s.bubbles, [
      ['no', '未见气泡'],
      ['yes', '出现气泡']
    ])
  $('#controls').innerHTML = inside + '<div id="verdict" role="status" aria-live="polite"></div>'
  $$('#controls input[type=range]').forEach(paintRange)
  syncVerdict()
}
function syncVerdict() {
  const { tests, ok, tip, invalid, review } = evaluate(s)
  const el = $('#verdict')
  el.className = invalid || review ? 'pending' : ok ? 'pass' : 'fail'
  const state = invalid
    ? '试验条件需调整'
    : review
      ? '能量配对需复核'
      : ok
        ? '本组记录满足判据'
        : '本组记录未满足判据'
  el.innerHTML =
    '<strong>' +
    state +
    '</strong><ul>' +
    tests
      .map(r => '<li class="' + (r.ok ? 'yes' : 'no') + '"><b>' + (r.ok ? '✓' : '×') + '</b>' + r.label + '</li>')
      .join('') +
    '</ul><p>' +
    tip +
    '</p>'
}
function renderBelow() {
  $('#below').innerHTML =
    '<div class="extras"><section class="panel setup"><h3>试验配置 <small>' +
    modes[s.mode][2] +
    '</small></h3><div id="config"></div><p id="earth"></p><p id="power"></p></section><div id="plotbox"></div></div><div class="study">' +
    lessonNotes(s) +
    sourcePanel(s) +
    '</div>'
  $('#config').innerHTML = config(s)
  $('#earth').textContent = grounding(s)
  $('#power').textContent =
    isEcg(s.key) && ['cm', 'dm'].includes(s.mode)
      ? s.supply === 'both'
        ? '可通过供电网充电且连接时能工作的设备，接网和脱网两种状态分别试验。'
        : '设备保持通电。按制造商规定和实际供电能力确定组合。'
      : ''
  syncChart()
}
function syncChart() {
  const el = $('#plotbox')
  if (s.mode === 'cm' || s.mode === 'dm' || s.mode === 'press') {
    el.innerHTML = profile(s)
  } else if (s.mode === 'energy') {
    el.innerHTML =
      '<article class="panel comparison"><h3>同极性能量比 <small>E₁ / E₂</small></h3>' +
      [1, -1]
        .map(pol => {
          const ratio = 100 * ratioFor(s, pol)
          return (
            '<div class="meter"><span>' +
            (pol > 0 ? '正' : '负') +
            '极性</span><div><i style="width:' +
            Math.min(100, ratio / 1.2) +
            '%;background:' +
            (ratio < 90 ? '#bd5736' : '#148478') +
            '"></i></div><strong>' +
            fixed(ratio, 2) +
            '%</strong></div>'
          )
        })
        .join('') +
      '<p>刻线表示 90%。这里用模拟的 J 值练习判读。按每个适用连接、每种极性分别比较。</p>' +
      '<a class="back" href="' + generalLesson(s.method) + '" target="_blank" rel="noopener">在通标台架查看' +
      (s.method === 'integrated' ? '集成工装读数' : '示波器积分回放') + ' ↗</a></article>'
  } else {
    el.innerHTML =
      '<article class="panel comparison"><h3>传感器准备</h3>' +
      (s.sensor === 'tip'
        ? callout(
            '生理盐水浸入长度 ' + targetDepth(s) + ' cm',
            '实长 ' +
              s.length +
              ' cm × 90% = ' +
              neat(s.length * 0.9) +
              ' cm，与 75 cm 取较小值。传感器和导管保持完整。'
          )
        : s.sensor === 'dome'
          ? callout(
              '可更换传压隔膜',
              '去膜试验后，换用完整膜片并重复试验，再核查是否刺破。图 201.102 在水中观察气泡。'
            )
          : callout('一次性传感器', '按完整组件整体试验。不要套用可换传压隔膜的拆膜步骤。')) +
      '<p>本组输入为各适用测点的最不利绝对峰值。两个方向都应检查。</p></article>'
  }
}

const player = $('.play'),
  seek = $('#seek')
const duration = id => ({ pulse: 1250, charge: 2660, restore: 2300, read: 2350, leak: 2900 })[id] || 2240
function playButton() {
  const name = playing ? '暂停' : idx === steps.length - 1 && fraction >= 1 ? '重播' : '播放'
  player.innerHTML = icon(playing ? 'pause' : 'play') + '<span>' + name + '</span>'
  player.setAttribute('aria-label', name)
}
function renderPlayer() {
  const m = s.mode
  $('#fig').innerHTML =
    reference(s.key, figPage(s.key, m), '图 ' + modes[m][1], 'figure') + ' <span>' + modes[m][2] + '</span>'
  $('.next').innerHTML = icon('next')
  $('.repeat').innerHTML = icon('reset')
  const cam = $('[data-action=camera]')
  cam.innerHTML = icon('camera')
  const flat = view === 'logic'
  cam.hidden = flat
  $('#webgl').hidden = flat
  $('#logic').hidden = !flat
  $('#stage').classList.toggle('flat', flat)
  const tag =
    m === 'dm'
      ? 'P₁ ' + leadRow(s).p1 + ' · ' + s.leads + ' 导联'
      : m === 'energy' || m === 'cm'
        ? s.pol === 1
          ? '正极性'
          : '负极性'
        : m === 'press'
          ? s.device === 'I'
            ? 'Ⅰ 类'
            : 'Ⅱ 类 / 内部电源'
          : '传感器'
  $('#drag').innerHTML =
    '<button data-action="configure">' +
    tag +
    '　配置 ↓</button><span>' +
    (flat ? '功能关系示意，接线以原图为准' : icon('move') + ' 拖动旋转 · 线束示意') +
    '</span>'
  if (flat) $('#drag').innerHTML += '<button data-action="enlarge">' + icon('zoom') + ' 放大</button>'
  $$('[data-view]').forEach(b => {
    b.setAttribute('aria-pressed', b.dataset.view === view)
    b.disabled = !bench && b.dataset.view === '3d'
  })
  if (!bench) $('#drag span').textContent = 'WebGL 不可用 · 接线示意'
  $('#stepLabels').innerHTML = steps
    .map((item, i) => '<button data-step="' + i + '">' + item[0] + '</button>')
    .join('')
  seek.max = 1000 * steps.length
  playButton()
  paintStep(true)
}
function paintStep(newPhase = false) {
  const step = steps[idx]
  seek.value = Math.round((idx + fraction) * 1000)
  paintRange(seek)
  if (newPhase) {
    $$('#stepLabels button').forEach((b, i) => b.setAttribute('aria-current', i === idx ? 'step' : 'false'))
    $('#caption').innerHTML =
      '<span class="index">' +
      String(idx + 1).padStart(2, '0') +
      ' / ' +
      String(steps.length).padStart(2, '0') +
      '</span><div><strong>' +
      step[1] +
      '</strong><p>' +
      step[2] +
      '</p></div>'
    $('.next').disabled = idx === steps.length - 1
    if (s.mode === 'barrier') {
      const leak = step[3] === 'leak'
      $('#fig').innerHTML =
        reference(s.key, leak ? 13 : 12, leak ? '图 201.102' : '图 201.101', 'figure') +
        ' <span>' +
        (leak ? '隔膜查漏' : '共模 a）') +
        '</span>'
    }
    if (view === 'logic') $('#logic').innerHTML = diagram(s, step)
  }
  if (view === '3d' && bench) bench.draw(s, step, fraction)
}
function pause() {
  playing = false
  cancelAnimationFrame(handle)
  playButton()
}
function jumpStep(i, progress) {
  pause()
  idx = clamp(i, 0, steps.length - 1)
  const sample = { charge1: 0.35, charge2: 0.35, e1: 0.8, e2: 0.8 }
  const preview = s.mode === 'energy' && s.method === 'integrated' ? sample[steps[idx][3]] : 0
  fraction = clamp(progress ?? preview ?? 0, 0, 1)
  paintStep(true)
  playButton()
}
function play() {
  if (playing) {
    pause()
    return
  }
  if (idx === steps.length - 1 && fraction >= 1) jumpStep(0)
  playing = true
  playButton()
  clockStart = performance.now() - duration(steps[idx][3]) * fraction
  lastPaint = 0
  handle = requestAnimationFrame(tick)
}
function tick(now) {
  if (!playing) return
  let changed = false
  const elapsed = now - clockStart
  fraction = clamp(elapsed / duration(steps[idx][3]), 0, 1)
  if (fraction >= 1) {
    if (idx === steps.length - 1) {
      paintStep()
      pause()
      return
    }
    idx++
    fraction = 0
    clockStart = now
    changed = true
  }
  if (changed || now - lastPaint > 42) {
    lastPaint = now
    paintStep(changed)
  }
  handle = requestAnimationFrame(tick)
}
function changeField(el) {
  const name = el.dataset.field
  s[name] = el.type === 'checkbox' ? el.checked : typeof s[name] === 'number' ? Number(el.value) : el.value
  if (name === 'method') {
    pause()
    const current = steps[idx][3]
    steps = schedule(s)
    const target = ({ charge1: 'load', charge2: 'remove' })[current] || current
    idx = steps.findIndex(step => step[3] === target)
    if (target !== current) fraction = 0
    syncChart()
    renderPlayer()
    return
  }
  currentPreset = -1
  if (el.type === 'range') {
    paintRange(el)
    el.parentElement.querySelector('output').textContent = valueFor(name)
    $$('[data-preset]').forEach(b => b.setAttribute('aria-pressed', 'false'))
    syncVerdict()
    syncChart()
    steps = schedule(s)
    paintStep(true)
  } else {
    if (name === 'leads') {
      s.pin = 0
      s.terminal = 'LL'
    }
    pause()
    if (['sensor', 'leads', 'terminal', 'device', 'pol', 'supply'].includes(name)) {
      idx = 0
      fraction = 0
    }
    render()
    const replacement = $('[data-field=' + name + ']')
    if (replacement) replacement.focus({ preventScroll: true })
  }
}
function openSheet(title, body, type = '') {
  pause()
  $('#dialog-title').textContent = title
  $('#detail').innerHTML = body
  sheet.dataset.type = type
  if (!sheet.open) sheet.showModal()
  $('#detail').scrollTop = 0
}
function openQuiz() {
  openSheet('随堂练习', quizView(), 'quiz')
}
function closeSheet() {
  sheet.close()
  sheet.dataset.type = ''
}
function handleAction(action) {
  switch (action) {
    case 'close':
      closeSheet()
      break
    case 'sources':
      openSheet('版本与依据', catalogue())
      break
    case 'credits':
      openSheet('关于 Defib Atlas', $('#credits').innerHTML)
      break
    case 'cases':
      openQuiz()
      break
    case 'restart':
      question = 0
      answers.clear()
      openQuiz()
      break
    case 'defaults': {
      pause()
      s = fresh(s.key, s.mode)
      states.set(identity(), s)
      currentPreset = -1
      idx = 0
      fraction = 0
      render()
      break
    }
    case 'play':
      play()
      break
    case 'camera':
      bench?.reset()
      break
    case 'next':
      jumpStep(idx + 1)
      break
    case 'resetplay':
      jumpStep(0)
      break
    case 'configure': {
      const target = $(s.mode === 'barrier' ? '#controls' : '.setup')
      target.scrollIntoView({ block: 'center' })
      target.querySelector('select')?.focus({ preventScroll: true })
      break
    }
    case 'enlarge':
      openSheet(
        '接线逻辑 · ' + steps[idx][0],
        '<div class="big-diagram">' +
          diagram(s, steps[idx]) +
          '</div><p>' +
          steps[idx][2] +
          '</p><small>图示简化展示功能关系。参数、节点及开关操作均按适用标准原图和受控试验程序复核。</small>',
        'diagram'
      )
      break
    case 'records':
      openRecords(s)
      break
  }
}
document.addEventListener('click', e => {
  const b = e.target.closest('button')
  if (!b || b.disabled) return
  const d = b.dataset
  if (d.record !== undefined) {
    handleRecordClick(b, s)
    return
  }
  if (d.action) {
    handleAction(d.action)
    return
  }
  if (d.to) {
    if (sheet.open) closeSheet()
    if (s.key === '249' && ['230', '261'].includes(d.to) && b.classList.contains('jump')) {
      const k = d.to + '/review'
      const module = states.get(k) || fresh(d.to)
      module.host = 'integrated'
      states.set(k, module)
    }
    go(d.to, d.exercise)
    return
  }
  if (d.mode) {
    go(s.key, d.mode)
    return
  }
  if (d.view) {
    view = d.view
    renderPlayer()
    return
  }
  if (d.step !== undefined) {
    jumpStep(+d.step)
    return
  }
  if (d.pin !== undefined) {
    pause()
    s.pin = +d.pin
    idx = 0
    fraction = 0
    render()
    return
  }
  if (d.preset !== undefined) {
    currentPreset = +d.preset
    const chosen = presets(s.mode)[currentPreset][1]
    const sensor = s.mode === 'barrier' && currentPreset !== 2 ? { sensor: s.sensor, length: s.length } : {}
    Object.assign(s, fieldDefaults[s.mode], chosen, sensor)
    renderInspector()
    renderBelow()
    steps = schedule(s)
    jumpStep(steps.length - 1, 1)
    return
  }
  if (d.module) {
    s.selected = s.selected.includes(d.module)
      ? s.selected.filter(k => k !== d.module)
      : [...s.selected, d.module]
    render()
    $('[data-module="' + d.module + '"]').focus({ preventScroll: true })
    return
  }
  if (d.answer !== undefined) {
    if (!answers.has(question)) {
      answers.set(question, +d.answer)
      openQuiz()
    }
    return
  }
  if (d.question !== undefined) {
    question = clamp(+d.question, 0, quizItems.length)
    openQuiz()
  }
})
document.addEventListener('input', e => {
  const el = e.target
  if (el === seek) {
    const point = Number(el.value) / 1000,
      i = Math.min(Math.floor(point), steps.length - 1)
    jumpStep(i, point - i)
  } else if (el.dataset.field && el.type === 'range') changeField(el)
  else if (el.dataset.cell) updateCell(el)
})
document.addEventListener('change', e => {
  const el = e.target
  if (el.dataset.field && el.type !== 'range') changeField(el)
  else if (el.dataset.recordOption) changeRecordOption(el)
})
window.addEventListener('hashchange', () => {
  if (sheet.open) closeSheet()
  if (location.hash === '#records') openRecords(s)
  else fromHash()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
sheet.addEventListener('click', e => {
  if (e.target !== sheet) return
  const b = sheet.getBoundingClientRect()
  if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) closeSheet()
})
$('#webgl canvas')?.addEventListener('webglcontextlost', e => {
  e.preventDefault()
  bench = null
  view = 'logic'
  if (isBench(s.key)) renderPlayer()
})
if (window.DefibPortable) window.DefibPortable.connectSpecial()
else {
  const startRecords = location.hash === '#records'
  fromHash()
  if (startRecords) openRecords(s)
}
