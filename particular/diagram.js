// A functional diagram, drawn from connection relationships. It is not a construction drawing.
function diagram(s, step) {
  const id = step[3],
    energy = s.mode === 'energy',
    cm = s.mode === 'cm',
    ibp = s.key === '234'
  const row = leadRow(s)
  const on = ['base', 'restore', 'read'].includes(id),
    pulse = ['pulse', 'reverse', 'e1', 'e2'].includes(id),
    charging = ['charge', 'charge1', 'charge2'].includes(id)
  const integrated = energy && s.method === 'integrated'
  const removed = energy && ['remove', 'charge2', 'e2', 'read'].includes(id)
  const fg = '#d6e8f6',
    muted = '#99b5c9',
    accent = '#55e6c2',
    amber = '#ffd17b',
    wire = pulse ? amber : fg,
    source = on ? accent : muted
  const paper = '#0d273a'
  let out = ''
  const path = (d, c = fg, width = 2.3, dash = '') => {
    out +=
      '<path d="' +
      d +
      '" stroke="' +
      c +
      '" stroke-width="' +
      width +
      '" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="' +
      dash +
      '"/>'
  }
  const node = (x, y, c = fg, r = 4, fill = c) => {
    out +=
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="' +
      r +
      '" fill="' +
      fill +
      '" stroke="' +
      c +
      '" stroke-width="2"/>'
  }
  const box = (x, y, w, h, c = muted, fill = paper, r = 7) => {
    out +=
      '<rect x="' +
      x +
      '" y="' +
      y +
      '" width="' +
      w +
      '" height="' +
      h +
      '" rx="' +
      r +
      '" stroke="' +
      c +
      '" fill="' +
      fill +
      '" stroke-width="2"/>'
  }
  const text = (x, y, t, c = fg, size = 18, align = 'middle') => {
    out +=
      '<text x="' +
      x +
      '" y="' +
      y +
      '" fill="' +
      c +
      '" font-size="' +
      size +
      '" font-weight="550" text-anchor="' +
      align +
      '">' +
      t +
      '</text>'
  }
  function unit(x, y, w, h, title, sub, c = fg) {
    box(x, y, w, h, c)
    text(x + w / 2, y + h * 0.45, title, c, 20)
    text(x + w / 2, y + h * 0.79, sub, muted, 16)
  }
  function earth(x, y) {
    path('M' + x + ' ' + y + 'v10m-14 0h28m-23 6h18m-13 6h8', muted)
  }
  if (ibp) {
    if (id === 'leak') {
      unit(53, 65, 180, 88, '空气压力源', '+50 kPa', amber)
      path('M233 103 H358 L436 180 M464 180 L518 124', fg, 6)
      path('M333 128 V261 H583 V128')
      box(336, 159, 244, 98, '#275777', '#124962', 0)
      path('M415 207 Q450 140 485 207Z', fg, 4)
      text(427, 109, '旋塞关闭', muted, 17)
      text(460, 241, '完整隔膜浸水', fg, 18)
      if (s.bubbles === 'yes')
        for (let i = 0; i < 4; i++) node(485 + i * 7, 190 - i * 9, accent, 3 + i * 0.4, 'none')
      text(142, 193, '约 0.5 s 升压', amber)
      text(142, 226, '约 10 s 保压')
      unit(
        624,
        125,
        190,
        84,
        '观察气泡',
        s.bubbles === 'yes' ? '发现气泡' : '未见气泡',
        s.bubbles === 'yes' ? amber : accent
      )
      text(430, 304, '图 201.102   ·   泄漏检查与 10 s 输出恢复分开记录', muted, 17)
    } else {
      const pressure = s.mode === 'press'
      unit(16, 113, 134, 76, '试验脉冲', id === 'reverse' ? '反向 5 kV' : 'S₁  /  5 kV', wire)
      path('M150 149H222', wire, 3)
      box(161, 138, 48, 22, wire, paper, 0)
      text(185, 127, '50 Ω', wire, 16)
      const tag = s.sensor === 'tip' ? '浸入 ' + targetDepth(s) + ' cm' : '生理盐水'
      unit(
        222,
        113,
        144,
        76,
        pressure ? '传压通路' : tag,
        pressure ? '保持试验压力' : s.sensor === 'tip' ? '导管顶端' : '绝缘容器',
        accent
      )
      path('M366 149H413 M553 149H612', accent, 3)
      unit(
        413,
        113,
        140,
        76,
        '传感器',
        pressure ? '稳压' : s.sensor === 'dome' ? (id === 'replace' ? '换完整隔膜' : '可换隔膜') : '完整试验',
        accent
      )
      unit(612, 113, 206, 76, '有创血压设备', pressure ? '带压持续观察' : '外壳及其他测点', fg)
      if (pressure) {
        unit(38, 224, 238, 68, '初始 ' + s.base + '% FS', '满量程的 30%～70%', muted)
        unit(320, 224, 213, 68, fixed(s.time) + ' s  /  ' + s.ratio + '%', '相对初始输出', fg)
        unit(577, 224, 230, 68, '保持 ' + s.hold + ' s', '从恢复入带后计时', accent)
        path('M276 258 H320 M533 258 H577', muted)
        const note =
          s.device === 'I'
            ? 'Ⅰ 类  ·  PE 和全部 FE → 试验电路 PE'
            : 'Ⅱ 类 / 内部电源  ·  贴箔、非 FE 导电可触及部分和 FE → 试验电路 PE'
        text(430, 52, note, amber, 19)
        path('M717 113V75H782', amber)
        earth(782, 75)
      } else {
        text(
          430,
          47,
          '输入侧   ·   ' +
            (s.sensor === 'tip' ? '导管长度不含连接端' : '按结构核对隔膜') +
            '     /     测量侧   ·   选点检查 Y₁ 与 Y₂ 之间的峰值',
          muted,
          18
        )
        path('M724 189V232H657 M627 247L657 232 M627 247H537 M326 247H263', fg)
        node(657, 232, fg, 3, paper)
        node(627, 247, fg, 3, paper)
        text(683, 261, 'S₂ 选点', amber)
        unit(326, 208, 211, 77, '测量网络', 'R₁ / R₂ · D₁ D₂ · C₁ C₂', fg)
        unit(
          40,
          208,
          223,
          77,
          'Y₁ − Y₂',
          id === 'reverse' ? fixed(s.neg, 2) + ' V · 反向' : fixed(s.pos, 2) + ' V · 正向',
          accent
        )
        text(430, 316, '按适用测点逐一验证   ·   峰值 ≤ 1 V', muted, 17)
      }
    }
  } else {
    // The patient return is isolated from the reference lead during common-mode injection.
    const s1 = energy ? 'S' : 'S₁'
    const chargeColor = charging ? amber : muted
    if (integrated) {
      path('M6 70H603V293H6Z', '#59b7ac', 1.7, '7 6')
      text(310, 94, '集成工装内部  ·  充电 / 储能 / 放电 / 计量', accent, 16)
    }
    unit(16, 97, 119, 74, integrated ? '内置高压源' : '高压源', (s.mode === 'dm' ? '' : s.pol === 1 ? '+' : '−') + '5 kV', chargeColor)
    path('M135 130H211', chargeColor)
    box(151, 121, 39, 18, chargeColor, paper, 0)
    text(170, 111, 'Rᵥ', chargeColor, 16)
    path('M76 171V274H' + (energy ? 624 : cm ? 683 : 665), muted)
    earth(76, 274)
    const atB = pulse,
      atA = charging
    path('M237 164L' + (atA ? '211 130' : atB ? '263 130' : '237 123'), atA || atB ? amber : fg, 3.4)
    node(211, 130, chargeColor, 4, paper)
    node(263, 130, wire, 4, paper)
    node(237, 164)
    text(210, 115, 'A', chargeColor, 16)
    text(261, 115, 'B', wire, 16)
    text(209, 175, s1, fg, 19)
    path(
      'M237 164 V182 c-13 0 -13 12 0 12 c-13 0 -13 12 0 12 c-13 0 -13 12 0 12 V235 M219 235 H255 M219 244 H255 M237 244 V274'
    )
    text(211, 207, energy ? '25 mH' : '500 µH', muted, 16, 'end')
    text(202, 247, '32 µF', muted, 16, 'end')
    path('M263 130H610 M395 130V274', wire)
    node(395, 130, wire)
    node(395, 274, muted)
    box(384, 183, 22, 49, wire, paper, 0)
    text(energy ? 415 : 376, 213, '100 Ω', fg, 17, energy ? 'start' : 'end')
    box(516, 120, 55, 20, wire, paper, 0)
    text(544, 111, energy ? '400 Ω' : '50 Ω', wire, 17)
    const deviceColor = removed ? muted : fg
    box(704, 92, 138, 178, deviceColor)
    text(773, 172, s.key === '225' ? '心电图机' : '心电监护', deviceColor, 19)
    text(773, 202, energy ? (removed ? '已移去' : '已接入') : s.leads + ' 导联线', muted, 17)
    if (energy) {
      const c = removed ? muted : wire
      path('M326 130V190 M326 234V274', accent)
      node(326, 212, accent, 22, paper)
      text(326, 219, s.method === 'integrated' ? 'J' : 'u(t)', accent, 17)
      node(326, 130, accent)
      node(326, 274, accent)
      text(310, 117, 'E', accent)
      text(307, 263, 'F', accent)
      path('M610 130H624 M650 130H704 M650 231H704 M624 231V274', c)
      path('M624 130L650 ' + (removed ? 110 : 130) + ' M624 231L650 ' + (removed ? 211 : 231), c, 3)
      for (const y of [130, 231]) for (const x of [624, 650]) node(x, y, c, 3, paper)
      text(615, 113, 'C', fg)
      text(616, 218, 'D', fg)
      text(
        430,
        47,
        charging ? (removed ? 'E₂ · 同机再充电，受试设备已移去' : 'E₁ · 机内充电，受试设备接入') :
          removed ? 'E₂   ·   移去设备，测量支路保留' : 'E₁   ·   包含患者电缆的设备支路接入',
        accent,
        21
      )
      text(
        430,
        315,
        '正向 ' +
          fixed(100 * ratioFor(s, 1), 2) +
          '%     /     负向 ' +
          fixed(100 * ratioFor(s, -1), 2) +
          (s.method === 'integrated' ? '%     ·     集成工装读 J' : '%     ·     示波器积分 ∫ u² / R dt'),
        muted,
        17
      )
    } else {
      box(295, 3, 200, 31, source)
      text(395, 25, 'G   ·   10 Hz', source, 17)
      for (const x of [316, 470]) {
        path('M' + x + ' 34V48 M' + x + ' 74V91', source)
        path('M' + x + ' 48l' + (on ? '0 26' : '17 21'), source, 3)
        for (const y of [48, 74]) node(x, y, source, 3, paper)
      }
      text(392, 69, on ? 'S₂ 闭合' : 'S₂ 断开', source, 17)
      path('M316 91V130', source)
      node(316, 130, source)
      box(307, 88, 18, 31, source, paper, 0)
      text(336, 108, s.key === '225' ? 'R *' : '390 kΩ', muted, 15, 'start')
      path('M470 91 V120 Q487 130 470 140 V' + (cm ? 222 : 274), source)
      if (!cm) node(470, 274, source)
      path('M610 130H704 M665 222H704', wire)
      node(610, 130, wire, 4, paper)
      text(608, 112, 'P₁', fg)
      text(673, 112, cm ? 'LA' : row.p1, amber)
      if (cm) {
        path('M470 222H665 M665 130V155 M665 195V222', wire)
        node(665, 130, wire)
        node(665, 155, wire, 3, paper)
        node(665, 195, wire, 3, paper)
        path('M665 195L' + (on ? '644 161' : '665 155'), on ? muted : amber, 3)
        text(635, 182, on ? 'S₃ 断' : 'S₃ 合', on ? muted : amber, 15, 'end')
        text(622, 244, '其余导联', muted, 16)
        path('M683 274H704V254', muted, 2, s.device === 'II' ? '5 4' : '')
        node(518, 274, muted, 4, paper)
        text(523, 262, 'P₂', fg)
        text(745, 300, s.device === 'I' ? 'FE' : 'FE 和／或贴箔', muted, 17)
      } else {
        path('M665 222V274', wire)
        node(665, 274, wire)
        text(641, 254, 'P₂', fg)
        text(565, 209, '其余导联', muted, 16)
      }
      text(
        431,
        316,
        cm
          ? 'S₃ 在放电时桥接全部导联，参考信号测量时断开'
          : 'P₁  ' + row.p1 + '     /     P₂  ' + row.p2 + '     /     导联 ' + row.display,
        accent,
        17
      )
    }
  }
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 860 330" role="img" aria-label="试验功能关系，' +
    step[1] +
    '">' +
    out +
    '</svg>'
  )
}
