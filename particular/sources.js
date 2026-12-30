// The catalogue identifies editions. Only locally reviewed text supplies exercise rules.
const $ = s => document.querySelector(s)
const $$ = s => [...document.querySelectorAll(s)]
function generalLesson(method) {
  if (globalThis.DefibPortable) return method ? '#11-' + method : '#general'
  return '../index.html' + (method ? '?fig=11&amp;method=' + method + '#playback' : '')
}
const link = (href, label, cls = '') =>
  '<a target="_blank" rel="noopener noreferrer" class="' + cls + '" href="' + href + '">' + label + ' ↗</a>'
const subjects = ['227', '225', '234', '249', '247', '230', '261']
const national = {
  cn: ['通用要求', 'GB 9706.1-2020', 'A327FCEA3046B9B7E05397BE0A0A8A97', 59, '8.5.5.1、8.5.5.2 · 图 9～11'],
  227: ['心电监护', 'GB 9706.227-2021', 'Cli06s5lRoE%3D&mode=p', 17, '201.8.5.5 · 图 201.102～104'],
  225: ['心电图机', 'GB 9706.225-2021', 'D275887A544D7721E05397BE0A0AFB27', 15, '201.8.5.5 · 表 201.103'],
  234: ['有创血压', 'YY 9706.234-2021', 'D7B65558A87195E0E05397BE0A0AEA40', 11, '201.8.5.5.1 · 图 201.101、102'],
  249: [
    '多参数监护',
    'YY 9706.249-2023',
    'F51E8B4A88C60451E05397BE0A0ACBDC',
    13,
    '201.4.5、201.6.2、201.8.5.5.1'
  ],
  247: ['动态心电', 'YY 9706.247-2021', 'D7B65558A87295E0E05397BE0A0AEA40', 15, '201.6.2、201.8'],
  230: ['无创血压', 'YY 9706.230-2023', 'F51E8B4A88C40451E05397BE0A0ACBDC', 16, '201.8.5.5.101'],
  261: ['脉搏血氧', 'YY 9706.261-2023', 'F51E8B4A88C70451E05397BE0A0ACBDC', 19, '201.8.3.101'],
  108: ['报警系统', 'YY 9706.108-2021', 'BFEAFC933D045285E05397BE0A0A7BFB', 16, '6.4 延迟说明、6.8 非激活状况']
}
const international = [
  ['cn', 'IEC 60601-1 Ed.3.2 · 2020', 67497, '已核 FINAL VERSION 8.5.5', 'fv', 539],
  ['227', 'IEC 60601-2-27:2011 + COR1:2012', 2638, '查阅时须包含勘误，尤其是图 201.103'],
  ['225', 'IEC 60601-2-25:2011', 2636, '版本索引'],
  ['234', 'IEC 60601-2-34:2024', 68609, '已核 201.8.5.5.1 与两幅试验图', 'ibp', 17],
  ['249', 'IEC 80601-2-49:2018 + AMD1:2024', 100456, '待核含 AMD1 的合并正文'],
  ['247', 'IEC 60601-2-47:2012', 2666, '版本索引'],
  ['230', 'IEC 80601-2-30:2018', 29812, '版本索引'],
  ['261', 'ISO 80601-2-61:2026', 'https://www.iso.org/standard/84595.html', '待核第 3 版正文'],
  ['108', 'IEC 60601-1-8 Ed.2.2 · 2020', 67388, '待核含 AMD2 的合并正文']
]
// Convert our verified working copy positions to each standard's printed pagination.
const offsets = { cn: 5, 225: 7, 227: 8, 234: 5, 247: 8, 249: 6, 230: 8, 261: 8, 108: 4, fv: 452, ibp: 2 }
function official(k) {
  if (k === 'ibp' || k === 'fv')
    return 'https://webstore.iec.ch/en/publication/' + (k === 'ibp' ? '68609' : '67497')
  const [, code, id] = national[k]
  return (
    'https://std.samr.gov.cn/' +
    (code.startsWith('GB') ? 'gb/search/gbDetailed' : 'hb/search/stdHBDetailed') +
    '?id=' +
    id
  )
}
const reference = (k, page, title, cls = 'ref') => {
  const printed = page - offsets[k]
  if (!Number.isFinite(printed) || printed < 1) throw new Error('条款定位错误 ' + k + ' ' + page)
  return (
    '<a href="' +
    official(k) +
    '" class="' +
    cls +
    '" target="_blank" rel="noopener noreferrer" title="打开官方版本目录 · 标准印刷第 ' +
    printed +
    ' 页">' +
    (title || '第 ' + printed + ' 页') +
    ' ↗</a>'
  )
}
function sourceRow(k, page, label) {
  return '<div class="source-row"><span>' + label + '</span>' + reference(k, page) + '</div>'
}
function catalogue() {
  const list = ['cn', ...subjects, '108'].map(k => {
    const [name, code, id, page, part] = national[k]
    const prefix = code.startsWith('GB') ? 'gb/search/gbDetailed' : 'hb/search/stdHBDetailed'
    return (
      '<div class="edition"><strong>' +
      name +
      '</strong><div>' +
      link('https://std.samr.gov.cn/' + prefix + '?id=' + id, code) +
      '<small>' +
      part +
      '</small></div>' +
      reference(k, page) +
      '</div>'
    )
  })
  const global = international.map(([k, code, id, note, file, page]) => {
    const url = typeof id === 'number' ? 'https://webstore.iec.ch/en/publication/' + id : id
    return (
      '<div class="edition"><strong>' +
      national[k][0] +
      '</strong><div>' +
      link(url, code) +
      '<small>' +
      note +
      '</small></div>' +
      (file ? reference(file, page) : '<small>仅目录</small>') +
      '</div>'
    )
  })
  return (
    '<div class="intro">版本核对日 2026-12-29。每个体系按各自最新已发布版本列示，列出的是标准印刷页码。外链打开官方出版目录，请使用受控原文对照相应页。</div>' +
    '<h3>国内 · 本次练习依据</h3>' +
    list.join('') +
    '<h3>国际 · 单独核对</h3><p>国际版的年份和修订件独立核对。官方目录说明出版信息，未核到相应正文的项目不提供国际版限值。项目适用版本还需结合准入市场与注册要求确认。</p>' +
    global.join('') +
    '<p>IEC 60601-1 使用 FINAL VERSION 的印刷页码。图 9、10、11 分别见第 88、89、91 页。心电监护另查 ' +
    link('https://webstore.iec.ch/en/publication/2639', 'IEC 勘误') +
    '。正式试验须复核受控文本和勘误。</p>'
  )
}
function sourcePanel(s) {
  const k = s.key
  const rows = []
  const row = (key, p, txt) => rows.push(sourceRow(key, p, txt))
  if (isEcg(k)) {
    const monitor = k === '227'
    row(k, 12, '201.5.8 · 试验顺序')
    row(k, monitor ? 17 : 15, '201.8.5.5.1 · 防护与恢复')
    row(k, monitor ? 18 : 16, '表 201.103 · 差模导联组合')
    row(k, monitor ? 19 : 17, '图 201.102 · 差模')
    row(k, monitor ? 20 : 18, '图 201.103 · 共模与图 11 替换说明')
    row(k, monitor ? 21 : 19, '图 201.104 · 能量减少')
    if (monitor) {
      row(k, 14, '201.7.9.2.9.101 · 说明书与附件')
      row(k, 46, '208.6.6.2.103～104 · 报警时间')
      row(k, 47, '208.6.8.101 · 技术报警')
      row('108', 16, 'YY 9706.108 · 6.4 报警系统延迟')
      row('108', 20, 'YY 9706.108 · 6.8 报警非激活')
    }
  } else if (k === '234') {
    row(k, 9, '201.5.8 · 试验顺序')
    row(k, 11, '201.8.5.5.1 · 共模 a）与 b）')
    row(k, 12, '图 201.101 · 动态试验与恢复')
    row(k, 13, '图 201.102 · 隔膜泄漏')
    row('ibp', 17, 'IEC 60601-2-34:2024 · 国际版对读')
    row('ibp', 18, '国际版 · 带压恢复与观察时间')
  } else if (k === '249') {
    row(k, 10, '201.4.5、201.6.2 · 多专标与分类')
    row(k, 11, '201.7.9.2.9.101 · 运行说明')
    row(k, 12, '图 201.101 · 患者电路与模块')
    row(k, 13, '201.8.5.5.1 · 连接器与恢复')
  } else if (k === '247') {
    row(k, 13, '201.6.2 · 应用部分分类')
    row(k, 15, '201.8 · 通用标准第 8 章适用')
  } else if (k === '230') {
    row(k, 16, '201.8.5.5.101 · 患者连接')
    row(k, 37, '附录 AA · 患者连接的说明')
  } else row(k, 19, '201.8.3.101 · 应用部分分类')
  row('cn', 59, 'GB 9706.1 · 8.5.5.1 防护与恢复')
  row('cn', 61, 'GB 9706.1 · 8.5.5.2 能量减少')
  row('fv', 539, 'IEC 60601-1 · FV 8.5.5 国际版对读')
  return (
    '<section class="panel reading"><h3>条款定位 <small>印刷页码 · 链接至官方目录</small></h3>' +
    rows.join('') +
    '</section>'
  )
}
