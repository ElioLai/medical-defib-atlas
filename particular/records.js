// Synthetic teaching records only. Only the portable edition saves local drafts.
const forms = {
  peak: [
    '8.5.5.1 a）',
    '危险电能',
    '同一施压应用部分下分别记录模式、可触及部位、极性和 Y₁−Y₂ 绝对峰值。正负号表示试验电压的极性。'
  ],
  recovery: [
    '8.5.5.1 b）',
    '恢复时间',
    '将随机文件规定值与测得的时间分开填写，按适用专标增加观察项。文件限值留空时不能得出完整结论。'
  ],
  energy: [
    '8.5.5.2',
    '能量减少',
    '同一施加部位、同一极性配对。E₁ 为接入设备时的负载能量，E₂ 为移去设备后的参照能量。记录 100 Ω 负载读数。'
  ]
}
const sites = [
  '外壳和适用连接器',
  '信号输入／输出',
  '设备底部金属箔',
  '其他应用部分的患者连接',
  '未用或断开的适用连接器'
]
const recModules = {
  227: '心电监护 · ECG',
  225: '心电图机 · ECG',
  234: '有创血压 · IBP',
  230: '无创血压 · NIBP',
  261: '脉搏血氧 · SpO₂',
  247: '动态心电 · Holter',
  other: '其他应用部分'
}
const energySites = ['LA', 'RA', 'LL', 'RL', 'V', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'IBP', '其他患者连接']
const workbook = new Map()
const formChoice = new Map()
let rec, form, sourceState, undoRecord
const esc = v =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const recOptions = (key, label, values, selected) =>
  '<label>' +
  label +
  '<select data-record-option="' +
  key +
  '">' +
  values
    .map(([id, t]) => '<option value="' + id + '" ' + (id === selected ? 'selected' : '') + '>' + t + '</option>')
    .join('') +
  '</select></label>'
function blankRow() {
  return {
    plus: '',
    minus: '',
    note: '',
    applies: 'yes',
    limit: '',
    time: '',
    prior: '',
    after: '',
    status: '',
    hold: '',
    e1: '',
    e2: ''
  }
}
function makeForm(key) {
  return {
    key,
    type: key === 'peak' ? 'mV' : key === 'energy' ? 'J' : 's',
    rows: Array.from({ length: key === 'peak' ? 5 : singleRecovery() ? 1 : 2 }, blankRow)
  }
}
function singleRecovery() {
  return rec.sheet === 'recovery' && rec.device === '234' && rec.mode === 'cm'
}
function activeSite() {
  if (rec.sheet === 'energy' || rec.mode === 'dm') return rec.site
  return isEcg(rec.device) ? '全部导联' : rec.device === '234' ? 'IBP' : '其他患者连接'
}
function recordKey() {
  return [
    rec.device,
    rec.sheet === 'energy' ? 'paired' : rec.mode,
    activeSite(),
    rec.sheet,
    singleRecovery() ? rec.polarity : 'both'
  ].join('/')
}
function selectForm() {
  const id = recordKey()
  if (!workbook.has(id)) workbook.set(id, makeForm(rec.sheet))
  form = workbook.get(id)
}
function openRecords(s) {
  sourceState = s
  const id = s.key + '/' + s.mode
  if (!formChoice.has(id)) {
    const e = s.mode === 'energy'
    const site =
      s.key === '234'
        ? 'IBP'
        : isEcg(s.key)
          ? s.mode === 'dm'
            ? leadRow(s).p1
            : e
              ? 'LA'
              : '全部导联'
          : '其他患者连接'
    formChoice.set(id, {
      device: recModules[s.key] ? s.key : 'other',
      polarity: '+',
      mode: s.mode === 'dm' ? 'dm' : 'cm',
      sheet: e ? 'energy' : s.mode === 'barrier' ? 'peak' : s.mode === 'press' ? 'recovery' : 'peak',
      site
    })
  }
  rec = formChoice.get(id)
  renderRecords()
}
function fieldSpec(key) {
  if (key === 'peak')
    return [
      ['plus', '+5 kV'],
      ['minus', '−5 kV']
    ]
  if (key === 'energy')
    return [
      ['e1', 'E₁ 接入'],
      ['e2', 'E₂ 移去']
    ]
  const columns = [
    ['limit', '文件限时 / s'],
    ['time', '测量用时 / s']
  ]
  if (isEcg(rec.device)) columns.push(['prior', '原幅 / 格'], ['after', '恢复 / 格'], ['status', '模式等核查'])
  if (rec.device === '234' && rec.mode === 'cm')
    columns.push(['prior', '初值 % FS'], ['after', '恢复 % FS'], ['hold', '保持 / s'])
  if (!isEcg(rec.device) && rec.device !== '234') columns.push(['status', '功能核查'])
  return columns
}
function cell(i, k, label) {
  const row = form.rows[i]
  const v = row[k]
  const attrs = ' data-cell="' + k + '" data-row="' + i + '" aria-label="' + esc(rowName(i) + ' ' + label) + '"'
  if (k === 'applies' || k === 'status') {
    const opts =
      k === 'applies'
        ? [
            ['yes', '适用'],
            ['na', '不适用']
          ]
        : [
            ['', '待查'],
            ['ok', '正常'],
            ['fail', '异常']
          ]
    return (
      '<select' +
      attrs +
      '>' +
      opts
        .map(
          ([val, name]) =>
            '<option value="' + val + '" ' + (v === val ? 'selected' : '') + '>' + name + '</option>'
        )
        .join('') +
      '</select>'
    )
  }
  const text = k === 'note'
  return (
    '<input type="text"' +
    attrs +
    ' value="' +
    esc(v) +
    '" maxlength="' +
    (text ? 60 : 22) +
    '" placeholder="' +
    (text ? '可选' : '—') +
    '" ' +
    (!text ? 'inputmode="decimal" autocomplete="off"' : '') +
    (row.applies === 'na' && !text ? ' disabled' : '') +
    '>'
  )
}
const rowName = i =>
  form.key === 'peak'
    ? sites[i]
    : singleRecovery()
      ? rec.polarity === '+'
        ? '+5 kV'
        : '−5 kV'
      : i === 0
        ? '+5 kV'
        : '−5 kV'
function formTable() {
  const def = fieldSpec(form.key)
  const peak = form.key === 'peak'
  const headers = [
    peak ? '可触及部位' : '极性',
    ...(peak ? ['适用性'] : []),
    ...def.map(([, label]) => label),
    form.key === 'energy' ? 'E₁ / E₂' : '判读',
    '备注'
  ]
  return (
    '<div class="table-wrap"><table class="form-table ' +
    form.key +
    '"><thead><tr>' +
    headers.map(h => '<th>' + h + '</th>').join('') +
    '</tr></thead><tbody>' +
    form.rows
      .map(
        (row, i) =>
          '<tr><th>' +
          rowName(i) +
          '</th>' +
          (peak ? '<td data-title="适用性">' + cell(i, 'applies', '适用性') + '</td>' : '') +
          def.map(([k, n]) => '<td data-title="' + n + '">' + cell(i, k, n) + '</td>').join('') +
          '<td data-title="本行判读" id="row-result-' +
          i +
          '"></td><td data-title="备注">' +
          cell(i, 'note', '备注') +
          '</td></tr>'
      )
      .join('') +
    '</tbody></table></div>'
  )
}
function renderRecords() {
  selectForm()
  const [code, title, desc] = forms[form.key]
  const energy = form.key === 'energy'
  const recovery = form.key === 'recovery'
  const baseSite = rec.device === '234' ? 'IBP' : rec.device === 'other' ? '其他患者连接' : '全部导联'
  const selectable = energy || rec.mode === 'dm'
  const options = isEcg(rec.device)
    ? energySites.filter(t => t !== 'IBP' && (rec.device === '225' || !/^V\d$/.test(t)))
    : rec.device === '234'
      ? ['IBP', '其他患者连接']
      : ['其他患者连接']
  const ap = recOptions('device', '施压应用部分', Object.entries(recModules), rec.device)
  const mode = energy
    ? ''
    : recOptions(
        'mode',
        '试验模式',
        [
          ['cm', '共模'],
          ['dm', '差模']
        ],
        rec.mode
      )
  const location = selectable
    ? recOptions(
        'site',
        '施加部位',
        options.map(t => [t, t]),
        rec.site
      )
    : '<span class="location">' + baseSite + '</span>'
  const units = recovery
    ? singleRecovery()
      ? recOptions(
          'polarity',
          '本次放电极性',
          [
            ['+', '正向'],
            ['-', '反向']
          ],
          rec.polarity
        )
      : ''
    : recOptions(
        'unit',
        energy ? '能量单位' : '峰值单位',
        (energy ? ['J', 'mJ'] : ['mV', 'V']).map(t => [t, t]),
        form.type
      )
  const rule = energy
    ? '切换单位会换算已有数字。1 J = 1 000 mJ。核对 E₁ ≥ 0.90 E₂，超过 100% 的结果请复核配对与原读数。'
    : !recovery
      ? '上限为 1 V，即 1 000 mV。未测留空，只有确认不适用时才选择“不适用”并在备注说明原因。'
      : isEcg(rec.device)
        ? '幅度使用同一量程的格数计算，核对 ≥ 80%、≤ 5 s。模式、设置、数据及预期功能合并核查。'
        : rec.device === '234'
          ? rec.mode === 'cm'
            ? '共模 b）保持压力承受一次放电，按本次极性记录。初值与恢复值都填满量程百分数，偏差以初始输出为基准。'
            : '本页的带压恢复判据针对共模 b）。请核对差模适用条件，不直接套用该判据。'
          : '本表只核对随机文件限时与功能。适用的其他专标要求另查。'
  const header =
    '<div class="record-nav">' +
    Object.entries(forms)
      .map(
        ([key, [clause, name]]) =>
          '<button data-record="' +
          key +
          '" aria-pressed="' +
          (key === form.key) +
          '"><small>' +
          clause +
          '</small>' +
          name +
          '</button>'
      )
      .join('') +
    '</div>'
  const inputTitle = recovery
    ? '填写时间和观察结果'
    : energy
      ? '填写负载能量 / ' + form.type
      : '填写 Y₁ − Y₂ 峰值 / ' + form.type
  const extra = recovery
    ? '时间栏支持“&lt;1”等上界。示例中的文件限时为假设值，实际按随机文件与适用专标分别核对。'
    : ''
  const canImport =
    ((energy && sourceState.mode === 'energy') ||
      (recovery && ['cm', 'dm', 'press'].includes(sourceState.mode))) &&
    rec.device === sourceState.key &&
    (energy || rec.mode === sourceState.mode || (sourceState.mode === 'press' && rec.mode === 'cm')) &&
    (sourceState.mode !== 'dm' || leadRow(sourceState).p1 === rec.site)
  const body =
    header +
    '<p>' +
    desc +
    '</p><div class="record-options">' +
    ap +
    mode +
    location +
    units +
    '</div>' +
    '<div class="record-sub"><b>' +
    inputTitle +
    '</b><div>' +
    (canImport ? '<button data-record="import">带入当前演练</button>' : '') +
    '<button data-record="example">填入教学示例</button><button data-record="blank">清空本表</button>' +
    (undoRecord?.key === recordKey() ? '<button data-record="undo">撤销</button>' : '') +
    '</div></div>' +
    formTable() +
    '<p class="rule">' +
    rule +
    extra +
    '</p><div id="record-result" role="status"></div>' +
    '<div class="record-footer"><span>模拟练习 · 请勿输入个人或客户信息。' +
    (globalThis.DefibPortable ? '<span data-portable-status>本机保存练习，分享副本不含进度。</span>' : '只保存在本页，刷新即清空。') +
    '</span><button class="solid" data-record="export">导出本表 CSV</button></div>'
  openSheet('原始记录练习', body, 'records')
  checkRecord()
}
// Relative tolerance protects exact decimal boundaries from binary floating point noise.
const atLeast = (a, b) => a >= b - 1e-10
const atMost = (a, b) => a <= b + 1e-10
const numberText = /^(?:\d+(?:\.\d*)?|\.\d+)$/
function assessRow(row) {
  const done = (status, label, desc = '') => ({ status, label, desc })
  const fail = t => done('bad', '未满足', t)
  if (row.applies === 'na') return row.note.trim() ? done('na', '不适用') : done('incomplete', '补充原因')
  if (form.key === 'recovery' && rec.device === '234' && rec.mode !== 'cm')
    return done('check', '待核适用性', '共模 b）条件不能直接用于差模。')
  const raw = fieldSpec(form.key).map(([k]) => [k, row[k].trim()])
  const absent = raw.filter(([, v]) => v === '').length
  const n = {}
  for (const [k, value] of raw) {
    if (k === 'status' || value === '') continue
    const number = k === 'time' ? value.replace(/^[<＜]\s*/, '') : value
    if (!numberText.test(number) || !Number.isFinite(+number))
      return done('bad', '格式有误', '请填写非负数，单位按表头。')
    n[k] = Number(number)
    if (['limit', 'prior', 'e2'].includes(k) && n[k] === 0)
      return done('bad', '分母或限时无效', '限时、原幅和参照能量须大于零。')
  }
  if (absent) return done('incomplete', '缺 ' + absent + ' 项')
  if (form.key === 'peak') {
    const max = Math.max(n.plus, n.minus)
    return max > (form.type === 'mV' ? 1000 : 1) ? fail('峰值超过 1 V。') : done('good', '≤ 1 V')
  }
  if (form.key === 'energy') {
    const ratio = n.e1 / n.e2
    const text = (ratio < 0.9 && fixed(ratio * 100, 2) === '90.00' ? '<90.00' : fixed(ratio * 100, 2)) + '%'
    if (ratio > 1) return done('check', text + ' · 复核', '大于 100%。请核对 E₁ / E₂ 顺序、单位和条件。')
    return atLeast(n.e1, 0.9 * n.e2) ? done('good', text + ' ✓') : done('bad', text + ' ×', '未达到 90%。')
  }
  const failures = []
  const ceiling = isEcg(rec.device) ? 5 : rec.device === '234' ? 10 : Infinity
  const uncertain = /^[<＜]/.test(row.time.trim())
  if (uncertain && n.time === 0) return done('bad', '上界无效', '恢复时间不能小于零。')
  const late = n.time > Math.min(n.limit, ceiling)
  if (!uncertain && n.time > n.limit) failures.push('超过随机文件限时')
  if (!uncertain && n.time > ceiling) failures.push('超过适用专标限时')
  if (row.status === 'fail') failures.push('功能或数据核查异常')
  let display = '时间满足'
  if (rec.device === '234') {
    if (n.prior < 30 || n.prior > 70) return done('check', '初值无效', '先将初始输出调整到 30%～70% FS。')
    if (n.hold < 30) failures.push('保持不足 30 s')
    if (!atLeast(n.after, 0.8 * n.prior) || !atMost(n.after, 1.2 * n.prior)) failures.push('输出超出初值 ±20%')
    display = '偏差 ' + fixed((n.after / n.prior - 1) * 100) + '%'
  } else if (isEcg(rec.device)) {
    if (!atLeast(n.after, 0.8 * n.prior)) failures.push('幅度不足 80%')
    display = '幅度 ' + fixed((n.after / n.prior) * 100) + '%'
  }
  if (failures.length) return fail(failures.join('，') + '。')
  if (late) return done('check', '上界待核', '该上界不能证明在规定时间内恢复。')
  return done('good', display + ' ✓')
}
function checkRecord() {
  const verdicts = form.rows.map(assessRow)
  const text = []
  const count = status => verdicts.filter(v => v.status === status).length
  verdicts.forEach((v, i) => {
    const td = $('#row-result-' + i)
    td.textContent = v.label
    td.className = v.status
    if (v.desc) text.push(rowName(i) + ' · ' + v.desc)
  })
  const missing = count('incomplete'),
    bad = count('bad'),
    check = count('check'),
    ok = count('good')
  const summary = [
    ok + ' 行满足',
    missing + ' 行待填',
    bad + ' 行未满足或有误',
    check + ' 行需复核',
    count('na') + ' 行不适用'
  ].filter(t => !t.startsWith('0 '))
  const node = $('#record-result')
  node.className = bad ? 'bad' : check || missing || !ok ? 'check' : 'good'
  node.innerHTML =
    '<b>' +
    summary.join('　') +
    '</b>' +
    text.map(v => '<div>' + v + '</div>').join('') +
    '<small>仅核对当前表中已输入的项目。其他模式、供电状态、重复次数和测点另查。</small>'
}

function updateCell(el) {
  const row = form.rows[+el.dataset.row]
  const key = el.dataset.cell
  row[key] = el.value
  if (key === 'applies') {
    for (const field of el.closest('tr').querySelectorAll('[data-cell=plus],[data-cell=minus]')) {
      field.disabled = el.value === 'na'
      if (field.disabled) {
        field.value = ''
        row[field.dataset.cell] = ''
      }
    }
  }
  checkRecord()
}
// Move the decimal point without rounding the value or emitting exponent notation.
function scaleDecimal(input, power) {
  const [whole, frac = ''] = input.split('.')
  const digits = '000' + whole + frac + '000'
  const position = 3 + whole.length + power
  const left = digits.slice(0, position).replace(/^0+/, '') || '0'
  const right = digits.slice(position).replace(/0+$/, '')
  return left + (right ? '.' + right : '')
}
function changeRecordOption(el) {
  const key = el.dataset.recordOption
  if (key === 'unit') {
    if (form.type !== el.value) {
      const keys = form.key === 'peak' ? ['plus', 'minus'] : ['e1', 'e2']
      if (form.rows.some(row => keys.some(k => row[k].trim() && !numberText.test(row[k].trim())))) {
        el.value = form.type
        $('#record-result').textContent = '请先更正非数字读数，再转换单位。'
        return
      }
      const shift = el.value === 'mV' || el.value === 'mJ' ? 3 : -3
      for (const row of form.rows)
        for (const k of keys) if (row[k].trim()) row[k] = scaleDecimal(row[k].trim(), shift)
      form.type = el.value
    }
  } else {
    rec[key] = el.value
    if (key === 'mode' || key === 'device')
      rec.site = rec.device === '234' ? 'IBP' : isEcg(rec.device) ? 'LA' : '其他患者连接'
  }
  renderRecords()
}
function exampleFromSimulation() {
  const force = sourceState
  if (form.key === 'energy') {
    for (const [i, v] of [
      [0, [force.pos1, force.pos2]],
      [1, [force.neg1, force.neg2]]
    ]) {
      const scale = form.type === 'J' ? 1 : 1000
      Object.assign(form.rows[i], {
        e1: String(v[0] * scale),
        e2: String(v[1] * scale),
        note: '演练模拟值 · ' + (force.method === 'integrated' ? '集成工装' : '示波器积分')
      })
    }
  } else if (form.key === 'recovery') {
    const row = form.rows[force.mode === 'cm' && force.pol === -1 ? 1 : 0]
    row.time = String(force.time)
    row.note = '模拟，文件限时另填'
    if (force.mode === 'press') {
      Object.assign(row, {
        prior: String(force.base),
        after: String(neat((force.base * force.ratio) / 100)),
        hold: String(force.hold)
      })
    } else {
      // A 10-division example converts the simulated amplitude percentage back to trace divisions.
      Object.assign(row, {
        prior: '10',
        after: String(neat(force.amp / 10)),
        status: force.integrity === 'ok' ? 'ok' : 'fail'
      })
    }
  }
}
function exampleRecord() {
  const factor = ['mJ', 'mV'].includes(form.type) ? 1000 : 1
  for (const [i, row] of form.rows.entries()) {
    row.note = '教学示例'
    if (form.key === 'peak') {
      const a = [0.216, 0.426, 0.182, 0.384, 0.262][i],
        b = [0.245, 0.358, 0.198, 0.421, 0.301][i]
      row.plus = String(neatPeak(a * factor))
      row.minus = String(neatPeak(b * factor))
    } else if (form.key === 'energy') {
      row.e1 = String([306, 301][i] * factor)
      row.e2 = String([340, 336][i] * factor)
    } else {
      const ibp = rec.device === '234'
      const ecg = isEcg(rec.device)
      row.limit = ecg ? '5' : ibp ? '10' : '8'
      row.time = ecg ? ['4.3', '4.8'][i] : ibp ? ['9.2', '8.8'][i] : ['<1', '3.5'][i]
      row.status = 'ok'
      if (ecg) {
        row.prior = '10'
        row.after = i ? '7.9' : '8.4'
      }
      if (ibp) {
        row.prior = '50'
        row.after = '60'
        row.hold = '29'
      }
    }
  }
  function neatPeak(n) {
    return Number(n.toFixed(5))
  }
}
function handleRecordClick(b) {
  const key = b.dataset.record
  if (forms[key]) {
    rec.sheet = key
    if (key === 'energy' && rec.site === '全部导联') rec.site = 'LA'
  } else if (key === 'export') {
    downloadRecord()
    return
  } else if (key === 'undo' && undoRecord?.key === recordKey()) {
    workbook.set(recordKey(), undoRecord.data)
    undoRecord = null
  } else if (['blank', 'example', 'import'].includes(key)) {
    undoRecord = { key: recordKey(), data: form }
    const prior = form
    form = makeForm(rec.sheet)
    form.type = prior.type
    workbook.set(recordKey(), form)
    if (key === 'example') exampleRecord()
    if (key === 'import') {
      if (form.key === 'recovery') {
        form.rows = prior.rows.map(row => ({ ...row }))
      }
      exampleFromSimulation()
    }
  }
  renderRecords()
}
function downloadRecord() {
  const cols = fieldSpec(form.key)
  const unit = form.type
  const site = activeSite()
  const name = forms[form.key].slice(0, 2).join(' ')
  const header = [
    '性质',
    '项目',
    '施压应用部分',
    '模式',
    '施加部位',
    '测点或电压极性',
    '适用性',
    ...cols.map(([, l]) => l + (form.key === 'recovery' ? '' : ' / ' + unit)),
    '本行判读',
    '说明',
    '备注'
  ]
  const lines = form.rows.map((row, i) => {
    const result = assessRow(row)
    return [
      '培训模拟，非实测',
      name,
      recModules[rec.device],
      form.key === 'energy' ? '能量减少' : rec.mode === 'cm' ? '共模' : '差模',
      site,
      rowName(i),
      row.applies === 'na' ? '不适用' : '适用',
      ...cols.map(([k]) => (k === 'status' ? { ok: '正常', fail: '异常' }[row[k]] || '待查' : row[k])),
      result.label,
      result.desc,
      row.note
    ]
  })
  const quoteCell = value => {
    let t = String(value)
    if (/^[\s\u0000-\u001f]*[=+@-]/.test(t)) t = "'" + t
    return '"' + t.replaceAll('"', '""') + '"'
  }
  const file = new Blob(['\ufeff' + [header, ...lines].map(line => line.map(quoteCell).join(',')).join('\r\n')], {
    type: 'text/csv;charset=utf-8'
  })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = '培训模拟_' + forms[form.key][0] + '_' + rec.device + '_' + site + '.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
