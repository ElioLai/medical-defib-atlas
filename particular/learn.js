// Decision exercises use the selected device and its declared configuration.
const h = (tag, cls, inside) => '<' + tag + ' class="' + cls + '">' + inside + '</' + tag + '>'
const options = (name, title, current, pairs) =>
  '<label class="choose"><span>' +
  title +
  '</span><select data-field="' +
  name +
  '" aria-label="' +
  title +
  '">' +
  pairs
    .map(
      ([k, t]) =>
        '<option value="' + k + '" ' + (String(current) === String(k) ? 'selected' : '') + '>' + t + '</option>'
    )
    .join('') +
  '</select></label>'
const toggle = (name, checked, label) =>
  '<label class="tick"><input type="checkbox" data-field="' +
  name +
  '" ' +
  (checked ? 'checked' : '') +
  '>' +
  label +
  '</label>'
const jump = (k, name, mode = '') =>
  '<button class="jump" data-to="' + k + '" data-exercise="' + mode + '">' + name + ' <span>→</span></button>'
const callout = (title, body, kind = '') => h('div', 'note ' + kind, h('strong', '', title) + h('p', '', body))
const generalReview =
  '先确认产品预期用途、指定附件和应用部分边界，再按适用通标和专标记录每个患者连接、运行配置与制造商声明。'
function otherLessons(s) {
  const key = s.key
  const host = options('host', '设备形态', s.host, [
    ['standalone', '独立设备'],
    ['integrated', '集成于多参数监护仪']
  ])
  const status = options('classified', '该应用部分的防除颤分类', s.classified, [
    ['unknown', '尚未核实'],
    ['yes', '已声明防除颤'],
    ['no', '未声明防除颤']
  ])
  const patient = options('connection', '是否有患者连接', s.connection, [
    ['unknown', '需核查结构与定义'],
    ['yes', '有患者连接'],
    ['no', '已确认无患者连接']
  ])
  let fields = '',
    result = '',
    label = '',
    intro = '',
    text = ''
  if (key === '249') {
    label = '选择同一台监护仪的模块'
    fields =
      '<div class="picks">' +
      ['227', '234', '230', '261']
        .map(
          k =>
            '<button data-module="' +
            k +
            '" aria-pressed="' +
            s.selected.includes(k) +
            '">' +
            icon(k) +
            '<span>' +
            national[k][0] +
            '</span><i>' +
            (s.selected.includes(k) ? '✓' : '+') +
            '</i></button>'
        )
        .join('') +
      '</div>'
    fields += toggle('wearable', s.wearable, '整机属于完全可穿戴设备')
    fields += options('exception', '某一模块提出防除颤例外', s.exception, [
      ['none', '没有例外'],
      ['claim', '仅声明不具备防护'],
      ['other', '另一适用专标明确允许'],
      ['technical', '存在可证实的技术限制']
    ])
    intro = '选择配置后逐项展开。模块的恢复判据分别保留，整机还须验证其他相关要求。'
    result = h('h3', '', s.selected.length ? '整机与 ' + s.selected.length + ' 个模块分别核查' : '先选择监护模块')
    result += callout(
      '整机 · YY 9706.249-2023',
      '共模和差模都应通电。恢复原运行模式并正常工作，保留操作者设置和存储数据，继续提供基本安全和基本性能。'
    )
    result += callout(
      s.wearable ? '完全可穿戴 · 只豁免本项连接器检查' : '将空置或断开的应用部分连接器纳入检查',
      s.wearable
        ? '豁免仅对应 201.8.5.5.1 a）替换的最后一项。其余适用要求继续核查。'
        : '按 201.8.5.5.1 a）核对监护仪上用于连接应用部分的未使用或断开的连接器。'
    )
    if (s.exception !== 'none')
      result += callout(
        s.exception === 'claim' ? '声明本身无法证明例外成立' : '例外需要明确范围与证据',
        s.exception === 'technical'
          ? '记录妨碍防护设计的技术限制、风险管理证据、涉及模块与说明书预防措施，仍要逐项核查其他适用专标。'
          : s.exception === 'other'
            ? '标明允许该生理监护单元不具备防除颤防护的具体条款并验证适用性。不得将例外扩展到整机。'
            : '核对其他专标是否允许，或是否有妨碍防护设计的技术限制。查验风险管理记录和随机文件。',
        'warn'
      )
    const summary = {
      227: '5 s 内恢复，信号幅度 ≥ 原输出 80%，同时验证设置、数据与功能。',
      234: '维持试验压力，10 s 内回到初始输出 ±20% 范围，并再保持至少 30 s。',
      230: '先核对是否有患者连接，再结合整机要求确认防除颤分类。',
      261: '核对 BF／CF 分类、主机防护和探头配置。不能直接套用心电时间。'
    }
    result += ['227', '234', '230', '261']
      .filter(k => s.selected.includes(k))
      .map(
        k =>
          '<div class="module-row"><div><strong>' +
          national[k][0] +
          ' · ' +
          national[k][1] +
          '</strong><p>' +
          summary[k] +
          '</p></div>' +
          jump(k, '进入练习') +
          '</div>'
      )
      .join('')
    text =
      '各相关专标同时适用，冲突按风险管理过程处理。应用部分为 BF 或 CF 型，原则上要求防除颤，例外见 201.6.2。恢复时间可由其他专标规定。'
  } else {
    const multi = s.host === 'integrated'
    label = key === '247' ? '核对记录系统用途' : key === '230' ? '先核对患者连接' : '从探头与主机开始'
    fields = host + (key === '230' ? patient : '') + status
    if (key === '247') fields += toggle('wearable', s.wearable, '整机完全由身体佩戴')
    const title =
      key === '247'
        ? '动态心电与床旁监护分开判读'
        : key === '230'
          ? '查明患者连接后再判断'
          : '应用部分分类与防除颤分别核查'
    const note =
      key === '247'
        ? '201.6.2 允许 BF 或 CF 型。201.8 引用通标第 8 章，未给出心电监护的 5 s 与 80% 组合。'
        : key === '230'
          ? '201.8.5.5.101 将自动无创血压计的防除颤要求与患者连接挂钩。按通标定义和连接路径核查，不能仅据袖带接触皮肤作结论。'
          : '201.8.3.101 要求 BF 或 CF 型。该条没有给出单独的除颤恢复时间。结合设备用途、主机、传感器及指定电缆继续核查。'
    result = h('h3', '', title) + callout(national[key][1], note)
    if (key === '230') {
      if (s.connection === 'yes')
        result += callout(
          '存在患者连接 · 要求防除颤',
          s.classified === 'yes'
            ? '记录防除颤分类及对应试验证据。'
            : '应分类为防除颤应用部分。当前分类需要补证或纠正。',
          s.classified === 'yes' ? '' : 'warn'
        )
      else if (s.connection === 'no')
        result += callout('未触发本增补条款的条件', '仍需核查已声明的分类、其他适用条款和主机要求。')
      else result += callout('条件待确认', '核对患者回路和连接定义，记录结构证据后再判断本项适用性。', 'warn')
    }
    if (multi)
      result += callout(
        '集成配置 · 叠加整机要求',
        '另查 YY 9706.249 的分类、例外条件、通电试验和恢复要求，明确模块与共用患者电路的边界。'
      )
    if (s.classified === 'yes')
      result += callout(
        '已声明防除颤',
        '回到 GB 9706.1 的 8.5.5，核对适用共模、差模、恢复及能量减少要求，并叠加相关专标。'
      )
    else if (key !== '230' || s.connection !== 'yes')
      result += callout(
        '不能直接判为免试',
        '核对适用专标、说明书、分类标识和风险管理依据。' + (multi ? '主机的分类例外必须有依据。' : ''),
        'warn'
      )
    if (s.wearable)
      result += callout(
        '完全可穿戴只影响特定检查',
        '核查适用条文中明确列明的连接器例外，不能免除全部 8.5.5 评估。'
      )
    intro = '切换设备形态和分类，观察接下来要查哪些证据。'
    text = generalReview
    result +=
      '<div class="related">' +
      (multi ? jump('249', '查看整机与模块') : '') +
      link(generalLesson(), '打开通标台架', 'ref') +
      '</div>'
  }
  return (
    '<div class="review"><article class="panel settings"><h3>' +
    label +
    '</h3><p>' +
    intro +
    '</p>' +
    fields +
    '<button data-action="defaults" class="reset-all">恢复默认配置</button></article><article class="panel path">' +
    result +
    '</article></div>' +
    '<div class="study"><article class="panel concept"><h3>适用性提示</h3><p>' +
    text +
    '</p><p>本练习用于识别应核查的条件，不自动给出整机符合性结论。</p></article>' +
    sourcePanel(s) +
    '</div>'
  )
}
function config(s) {
  let out = ''
  const l = leadRow(s),
    isPressure = s.mode === 'press'
  if (isEcg(s.key)) {
    const counts = s.key === '225' ? [10, 5, 3, 2] : [5, 3, 2]
    if (s.mode === 'dm') {
      out += options(
        'leads',
        '导联线数量',
        s.leads,
        counts.map(n => [n, n + ' 导联线'])
      )
      if (s.leads === 3)
        out += options('terminal', '第三根导联', s.terminal, [
          ['LL', 'LL'],
          ['RL', 'RL'],
          ...(s.key === '225' ? [['LL+RL', 'LL，另有独立中性线 RL']] : [])
        ])
      out +=
        '<div class="pins">' +
        l.list
          .map(
            (name, i) => '<button data-pin="' + i + '" aria-pressed="' + (s.pin === i) + '">' + name + '</button>'
          )
          .join('') +
        '</div>'
      out += h(
        'div',
        'mapping',
        '<span>P₁ <b>' +
          l.p1 +
          '</b></span><span>P₂ <b>' +
          l.p2 +
          '</b></span><span>导联 <b>' +
          l.display +
          '</b></span>'
      )
      out += h('p', 'rule', l.count + '。表中次数仅用于除颤防护。')
    }
    if (s.mode === 'cm' || s.mode === 'energy') {
      out += options('pol', '演示极性', s.pol, [
        [1, '正极性'],
        [-1, '负极性']
      ])
      out += h('p', 'rule', l.count + '。每轮动画展示一次。')
    }
    if (s.mode === 'cm' || s.mode === 'dm')
      out += options('supply', '供电条件', s.supply, [
        ['both', '可连接供电网运行并充电'],
        ['fixed', '其他供电配置']
      ])
  }
  if (isPressure || s.mode === 'cm')
    out += options('device', '防电击类别', s.device, [
      ['I', 'Ⅰ 类'],
      ['II', 'Ⅱ 类或内部电源']
    ])
  return out
}
function lessonNotes(s) {
  const k = s.key,
    m = s.mode,
    ecg = isEcg(k)
  let notes = ''
  if (ecg) {
    const timing =
      k === '227'
        ? '先于 8.7、8.8、201.11.6.5 及 201.12.1.101。具体项目和顺序见 201.5.8。'
        : '201.8.5.5.1 先于通标附录 B 的 B.20、B.22 漏电流与电介质强度试验。'
    notes += callout('试验前 · CF 型防除颤应用部分', '使用制造商指定的患者电缆和导联线。' + timing)
    if (m !== 'energy') {
      notes += callout(
        m === 'dm' ? '差模 · 表 201.103' : '共模 · 正负极性各 5 次',
        m === 'dm'
          ? '从 LA 开始逐行选择。三导联每行两次，间隔 20 s。两导联只列 LA 对 RA 一行。' +
              (k === '225' ? '三导联有独立中性线时按表注 2 将 RL 并入 P₂。' : '')
          : '设备通电，参考信号接入时 S₂ 闭合、S₃ 断开。施加试验电压时 S₂ 断开、S₃ 闭合。'
      )
      notes += callout(
        '记录点 · 输入与输出分开',
        '参考输入为 10 Hz、5 mV 峰峰值。检查恢复幅度时与放电前的记录信号比较。原图的 G 标注与输入值分属不同位置。' +
          (k === '225'
            ? '该标准图中串联 R 的单位与监护专标有差异，图示以 R * 标出，请按本标准受控图和勘误核对，勿跨标套值。'
            : ''),
        'hint'
      )
    } else
      notes += callout(
        '图 201.104 · 连接和移去设备',
        '图 201.104 替换通标图 11。继续按 8.5.5.2 逐一检查适用的患者连接。E、F 测量 100 Ω 负载能量，可演示示波器积分或集成工装读数。差模表的重复次数不套用到能量试验。'
      )
    if (k === '227')
      notes += callout(
        '报警复核 · 另行计时',
        '放电后核验原报警设置和功能。另按 208.6.6.2.103 核查停搏的报警信号产生延迟 ≤ 10 s，心率高、低报警的状态延迟与信号产生延迟之和 ≤ 10 s。YY 9706.108 的 6.4、6.8 分别用于核查延迟说明和非激活状况。'
      )
  } else {
    notes += callout(
      '试验前 · CF 型防除颤应用部分',
      '按 201.5.8，在 8.7、8.8 及 201.12.1.101 的试验前完成相应除颤试验。传感器及传压隔膜按制造商指定组合配套。'
    )
    notes += callout(
      '共模 a） · 各适用测点的防护',
      '图 201.101 采用绝缘容器、生理盐水与适用传感器组件。按图核对 50 Ω 模拟阻抗及测量网络，逐点检查 Y₁−Y₂ 峰值并反向复测。完整的一次性传感器与导管顶端传感器整体试验。'
    )
    notes += callout(
      '共模 b） · 保压与保持',
      '压力不变，初始偏转为满量程的 30%～70%。放电后 10 s 内回到初值的 ±20% 以内，再连续保持至少 30 s。两段计时分别记录。'
    )
    notes += callout(
      '隔膜 · 复试与查漏',
      '有可换膜片的结构按规定去膜、换完整隔膜复测。适用时还按图 201.102 检查气泡。带压恢复与隔膜查漏的时间分别核对。'
    )
  }
  notes += callout(
    '与通标合并检查',
    '8.5.5.1 a）另查外壳、信号输入／输出、设备底部金属箔、其他应用部分患者连接及适用连接器。底箔面积至少覆盖设备底面。b）验证恢复。专标增补项目不能覆盖所有通标检查。'
  )
  return '<article class="panel concept"><h3>讲解要点</h3>' + notes + '</article>'
}

const quizItems = [
  [
    '227',
    'cm',
    17,
    '心电监护在 4.6 s 恢复，信号为原来的 84%，但报警限值被重置。怎么判读？',
    ['满足恢复要求', '设置丢失，未满足', '等到 10 s 再判断'],
    1,
    '原运行模式、设置、数据和预期功能都要核对。信号幅度和时间只覆盖其中一部分。'
  ],
  [
    '225',
    'dm',
    16,
    '诊断心电图机采用十导联线时，差模试验第一行的 P₁ 接到哪里？',
    ['LA', 'RA', 'V1'],
    0,
    '按表 201.103 从 L（LA）开始，其余导联组成 P₂。'
  ],
  [
    '227',
    'dm',
    18,
    '三导联线配置的防护试验，同一行应怎样重复？',
    ['只做一次', '两次，间隔 5 s', '两次，间隔 20 s'],
    2,
    '表中次数针对除颤防护。该重复数不直接用于能量减少试验。'
  ],
  [
    '234',
    'press',
    11,
    '有创压初始读数为 50% FS。放电后 9 s 回到 59% FS，持续 29 s 后越界。各项都满足吗？',
    ['满足，9 s 已恢复', '未满足，还需连续保持至少 30 s', '未满足，必须恰好回到 50% FS'],
    1,
    '偏差以初始输出为基准，允许范围是 40%～60% FS。恢复后只保持 29 s 仍不足。'
  ],
  [
    '234',
    'barrier',
    11,
    '导管顶端传感器的导管实长为 60 cm，已扣除连接端。盐水浸入多长？',
    ['54 cm', '60 cm', '75 cm'],
    0,
    '取 75 cm 与导管实长 90% 中较小的值，保持组件完整。'
  ],
  [
    '227',
    'energy',
    21,
    '心电监护能量减少试验，测量 E₂ 时应如何处理？',
    ['移走 100 Ω 负载', '调换 E、F 极性', '断开 C、D 对应的设备，保留 E、F 的测量'],
    2,
    '设备移去后按同一极性测量 100 Ω 负载的能量。判据为 E₁ ≥ 0.90 E₂，反转极性后重复比较。'
  ],
  [
    '249',
    'review',
    13,
    '一台完全可穿戴的多参数监护仪，201.8.5.5.1 a）的例外意味着什么？',
    ['所有防除颤要求免除', '只豁免该条列明的连接器检查', '只需核对报警'],
    1,
    '豁免范围对应 a）的最后一项。整机恢复和其他适用要求仍需逐项处理。'
  ],
  [
    '230',
    'review',
    16,
    '自动无创血压计出现哪项条件会触发 201.8.5.5.101？',
    ['袖带接触皮肤', '应用部分有患者连接', '电池供电'],
    1,
    '先核查患者连接，再结合整机适用性判断。'
  ],
  [
    '247',
    'review',
    15,
    '动态心电系统与心电监护设备都采集心电，可以直接共用 5 s 和 80% 吗？',
    ['不可以，先核适用范围和通标', '可以，信号类型相同', '只要 CF 型就可以'],
    0,
    'YY 9706.247 的 201.8 引用通用标准第 8 章，不能直接移用 GB 9706.227 的组合判据。'
  ],
  [
    '261',
    'review',
    19,
    '脉搏血氧探头标记为 BF 型，这一项信息能确定防除颤分类吗？',
    ['一定具备防护', '一定无需防护', '还需核对主机、分类和其他适用要求'],
    2,
    'BF／CF 分类与防除颤防护分别核实。'
  ],
  [
    '227',
    'cm',
    46,
    '心电监护在第 7 s 才恢复。能否借用心率报警的 10 s 限值判定满足？',
    ['可以，两项都是计时', '不能，防除颤恢复有独立的 5 s 要求', '只有停搏时可以'],
    1,
    '报警延迟和放电后的恢复是两个独立项目。分别按 208.6.6.2.103 与 201.8.5.5.1 检验。'
  ]
]
let question = 0
const answers = new Map()
function quizView() {
  if (question === quizItems.length) {
    const score = quizItems.filter((item, i) => answers.get(i) === item[5]).length
    return (
      '<h3>答对 ' +
      score +
      ' / ' +
      quizItems.length +
      ' 题</h3><p>选择条目可查看题目、解析与标准出处。</p>' +
      quizItems
        .map(
          (q, i) =>
            '<button class="review-item" data-question="' +
            i +
            '"><b>' +
            (answers.get(i) === q[5] ? '✓' : '×') +
            ' ' +
            (i + 1) +
            '</b>' +
            q[3] +
            '</button>'
        )
        .join('') +
      '<button class="solid" data-action="restart">再练一轮</button>'
    )
  }
  const [key, mode, page, prompt, options, correct, why] = quizItems[question]
  const chosen = answers.get(question)
  const done = chosen !== undefined
  const result = done ? (chosen === correct ? '回答正确' : '再看一下判据') : ''
  return (
    '<small>' +
    national[key][0] +
    '　/　' +
    (question + 1) +
    ' · ' +
    quizItems.length +
    '</small><h3>' +
    prompt +
    '</h3>' +
    options
      .map(
        (t, i) =>
          '<button class="answer ' +
          (done ? (i === correct ? 'correct' : chosen === i ? 'wrong' : '') : '') +
          '" data-answer="' +
          i +
          '" ' +
          (done ? 'disabled' : '') +
          '>' +
          String.fromCharCode(65 + i) +
          '　' +
          t +
          '</button>'
      )
      .join('') +
    (done
      ? callout(result, why, chosen === correct ? '' : 'warn') +
        '<div class="related">' +
        reference(key, page, national[key][1] + ' · 第 ' + (page - offsets[key]) + ' 页') +
        jump(key, '回到演练', mode) +
        '</div>'
      : '') +
    '<div class="quiznav"><button data-question="' +
    (question - 1) +
    '" ' +
    (!question ? 'disabled' : '') +
    '>上一题</button><button class="solid" data-question="' +
    (question + 1) +
    '" ' +
    (!done ? 'disabled' : '') +
    '>' +
    (question === quizItems.length - 1 ? '查看结果' : '下一题') +
    '</button></div>'
  )
}
function profile(s) {
  const pressure = s.mode === 'press'
  const limit = pressure ? 10 : 5
  const width = 584
  const end = pressure ? Math.max(48, s.time + s.hold + 3) : 8
  const x = t => 60 + (t / end) * width
  const y = p => 184 - p
  const v = pressure ? s.ratio : s.amp
  let line = 'M20 84 H60 V160 H' + (x(s.time) - 4) + ' L' + x(s.time) + ' ' + y(v)
  if (pressure && s.hold < 30) line += ' H' + x(s.time + s.hold) + ' v' + (y(64) - y(v))
  line += ' H644'
  const ticks = pressure ? [0, 10, 20, 30, 40] : [0, 1, 2, 3, 4, 5, 6, 7, 8]
  const bands = pressure ? [80, 120] : [80, 145]
  const notes = pressure
    ? '绿色区间为初值的 80%～120%。本案例以阶跃简化回稳，保持不足 30 s 的预设会再次越界。'
    : '绿色区间为原输出的 80% 及以上。曲线仅表示幅度比例，模式、设置和数据另查。'
  const label = pressure ? '回稳与保持' : '恢复幅度'
  return (
    '<section class="panel plot"><h3>' +
    label +
    ' <small>模拟记录 · 以放电时刻为零点</small></h3>' +
    '<svg viewBox="0 0 674 220" role="img" aria-label="' +
    label +
    '，限时 ' +
    limit +
    ' 秒，模拟恢复 ' +
    s.time +
    ' 秒">' +
    '<rect x="60" width="' +
    width +
    '" y="' +
    y(bands[1]) +
    '" height="' +
    (bands[1] - bands[0]) +
    '" rx="4" fill="#dbf3ea"/>' +
    [0, 40, 80, 100, 120]
      .map(
        n =>
          '<path d="M60 ' +
          y(n) +
          'H644" stroke="#c8dadf" stroke-dasharray="4 4"/><text x="50" y="' +
          (y(n) + 5) +
          '" text-anchor="end">' +
          n +
          '%</text>'
      )
      .join('') +
    ticks.map(t => '<text x="' + x(t) + '" y="207" text-anchor="middle">' + t + ' s</text>').join('') +
    '<path d="M60 31V184H644" fill="none" stroke="#88a6af"/>' +
    '<path d="M' +
    x(limit) +
    ' 30V184" stroke="#b96a05" stroke-width="2" stroke-dasharray="5 4"/>' +
    '<text x="' +
    x(limit) +
    '" y="19" fill="#975100" text-anchor="middle">' +
    limit +
    ' s 限时</text>' +
    '<path d="' +
    line +
    '" stroke="#047f79" stroke-width="3.5" fill="none" stroke-linejoin="round"/>' +
    '<circle fill="#006e68" stroke="#fff" stroke-width="2" cx="' +
    x(s.time) +
    '" cy="' +
    y(v) +
    '" r="6"/>' +
    (pressure
      ? '<path d="M' +
        x(s.time) +
        ' 148v7 H' +
        x(s.time + s.hold) +
        ' v-7" stroke="#267084" stroke-width="2" fill="none"/><text x="' +
        x(s.time + s.hold / 2) +
        '" text-anchor="middle" y="142">' +
        s.hold +
        ' s</text>'
      : '') +
    '</svg><p>' +
    notes +
    '</p></section>'
  )
}
