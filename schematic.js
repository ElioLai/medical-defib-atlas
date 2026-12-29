/* Original functional redraw of the test network. Values come from IEC
   60601-1 Ed. 3.2, 8.5.5 and Table 5. Coordinates are schematic only. */
function circuitView(host, choose) {
  const ink = '#244258',
    faint = '#879cab',
    earth = '#196842',
    hot = '#c4471e',
    teal = '#006e70',
    blue = '#165da6'
  const frame = (x, y, w, h, fill = '#fff', r = 10, stroke = '#bfd2dd') =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`
  const line = (d, col = ink, width = 2, more = '') =>
    `<path d="${d}" stroke="${col}" stroke-width="${width}" stroke-linejoin="round" fill="none" ${more}/>`
  const txt = (x, y, value, col = ink, size = 17, anchor = 'middle') =>
    `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" fill="${col}">${value}</text>`
  const pin = (x, y, col = ink, r = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>`
  const gnd = (x, y) => line(`M${x} ${y}v9m-17 0h34m-27 6h20m-15 6h10`, earth, 2.5)
  function element(x, y, w, h, col = ink) {
    return frame(x, y, w, h, '#fff', 0, col)
  }
  function selector(s, c) {
    const items = Defib.targets(c),
      selected = items.indexOf(s.selected)
    let svg = frame(12, 12, 486, 304, '#f1f7fa')
    svg += txt(30, 40, '观察点 · 单选接入', ink, 20, 'start')
    items.forEach((id, i) => {
      const hit = i === selected,
        y = 63 + i * 25
      const text = hit ? Defib.pointName(c) : Defib.points[id][0]
      svg += '<g data-point="' + id + '" style="cursor:pointer">'
      svg +=
        frame(24, y - 17, 408, 23, hit ? '#cceee8' : '#ffffff', 4, 'none') +
        txt(34, y + 1, i + 1 + '  ' + text, hit ? teal : ink, 16, 'start') +
        pin(447, y - 5, hit ? teal : faint) +
        line('M416 ' + (y - 5) + 'h30', hit ? teal : faint) +
        '</g>'
    })
    svg += line('M447 ' + (58 + selected * 25) + ' L488 81 H585', teal, 3) + pin(488, 81, teal)
    return svg
  }
  function network(s, c) {
    let svg = selector(s, c)
    const diode = (y, name, lit) => {
      const col = lit && s.conducting && s.reading.peak > 0 ? hot : ink
      return line(`M880 ${y}h-14l14 22 14-22h-14m-15 22h30`, col, 2.5) + txt(839, y + 17, name, col)
    }
    // Two rails of the detector cross without a joint at x=760.
    svg += txt(695, 35, '检测网络', ink, 21)
    svg +=
      line('M585 81V129 M585 181V217 H746 Q760 197 774 217 H803 V167 H880', earth) +
      element(575, 129, 20, 52) +
      txt(548, 147, 'R1') +
      txt(546, 171, '1 kΩ') +
      gnd(585, 217) +
      txt(554, 237, 'R', earth)
    svg +=
      pin(585, 81, teal) +
      line('M585 81H636 M704 81H760 V46H880 V61 M760 81V282H880 V274', teal, 2.5) +
      element(636, 71, 68, 20) +
      txt(670, 115, 'R2 · 100 kΩ') +
      pin(760, 81, teal) +
      txt(780, 76, 'N', teal)
    svg += line('M746 217 Q760 197 774 217', '#fff', 7) + line('M746 217 Q760 197 774 217', earth)
    svg += line(
      'M880 83V141 M880 149V188 M880 196V252 M862 141H898 M862 149H898 M862 188H898 M862 196H898',
      ink,
      2.4
    )
    svg += diode(61, 'D1', s.sign === 1) + diode(252, 'D2', s.sign === -1)
    svg += txt(949, 150, 'C1  1 µF') + txt(949, 197, 'C2  1 µF')
    for (const [i, y] of [106, 167, 231].entries()) {
      const col = [hot, earth, '#784778'][i]
      svg +=
        pin(880, y, col) + line('M880 ' + y + 'H1016', col, 2.5) + txt(998, y - 8, ['Y1', 'R', 'Y2'][i], col, 17)
    }
    svg +=
      frame(1016, 55, 204, 227, '#0d3244', 11) +
      txt(1118, 93, '示波器', '#daf5ff', 21) +
      txt(1118, 132, 'Y1 − Y2', '#79ddcd', 24) +
      txt(1118, 183, s.held ? s.reading.peak.toFixed(2) + ' V' : '— —', '#fff', 38) +
      txt(1118, 219, '峰值 · 教学示例', '#b3d4e0') +
      txt(1118, 256, 'Zin > 1 MΩ', '#c0ebe6', 19)
    svg +=
      txt(665, 273, 'R1、R2  ±2% · ≥ 2 kV', ink, 16) +
      txt(868, 307, 'N 与参考节点 R 不相连 · 圆点表示电气连接', ink, 16)
    return svg
  }
  function energyHeader(s) {
    const v = s.reading
    let svg = frame(12, 12, 486, 304, '#f1f7fa') + txt(30, 45, '8.5.5.2 a)   设备侧连接', ink, 21, 'start')
    const rows = [
      '机壳及已接导联连接器',
      '信号输入 / 输出端',
      '底部箔及外壳接触箔',
      '其他应用部分的患者连接',
      '未用或断开的连接'
    ]
    rows.forEach((v, i) => {
      const y = 90 + 40 * i
      svg +=
        txt(37, y, v, s.removed ? faint : ink, 18, 'start') +
        pin(305, y - 6) +
        line(`M305 ${y - 6}H${s.removed ? 336 : 399}`, s.removed ? faint : earth)
    })
    svg += line('M399 84V257', earth) + gnd(399, 257) + txt(392, 60, s.removed ? '退出回路' : '接地汇接', earth)
    const title = s.integrated ? '集成工装 · 机内充电 → 储能 → 放电 → 计量'
      : '示波器 · 高压隔离采集 → E = ∫ u²(t) / 100 Ω dt'
    svg += frame(516, 12, 710, 304) + txt(545, 47, title, ink, 21, 'start')
    for (const i of [1, 2]) {
      const y = 104 + (i - 1) * 67,
        visible = s.pass > i || (s.pass === i && (s.key === 'compare' || (s.firing && s.progress >= 1)))
      const value = i === 1 ? v.e1 : v.e2
      const color = i === 1 ? hot : teal
      svg += txt(553, y, i === 1 ? 'E1  接入' : 'E2  移除', color, 19, 'start')
      svg += frame(665, y - 20, 400, 21, '#edf3f5', 3, 'none')
      if (visible && v.valid) svg += frame(665, y - 20, (value * 400) / v.scale, 21, color, 3, 'none')
      const active = s.conducting && s.pass === i
      if (active && v.computed && !s.integrated) {
        svg += '<rect id="activeFill" x="665" y="' + (y - 20) + '" height="21" rx="3" fill="' + color + '"/>'
        svg += '<text id="activeJ" x="1136" y="' + y + '" font-size="21" text-anchor="middle" fill="' + color + '"></text>'
      } else {
        const text = !v.valid ? '输入无效' : visible ? Defib.round(value, 3) + ' J' : active ? '采集中' : '待测'
        svg += txt(1136, y, text, color, 20)
      }
    }
    svg += txt(
      553,
      233,
      s.key === 'compare' && v.valid
        ? 'E1 / E2 = ' + Defib.round(v.ratio, 4) + '%'
        : s.integrated ? '电容电压 kV  /  负载能量 J' : '同一极性分别放电，先 E1 再 E2。',
      ink,
      21,
      'start'
    )
    if (s.integrated) svg += '<text id="fixtureMeter" x="1198" y="233" font-size="22" text-anchor="end" fill="' + teal + '"></text>'
    const note = !v.computed ? '手填示例 · 无原始采样。两种极性分别比较。' :
      s.integrated ? '仅移去受试设备与附件。第二次仍用机内充电和计量回路。' :
      '测无感负载电压，不使用图 9、10 的 Y1–Y2 网络。'
    svg += txt(553, 280, note, ink, 19, 'start')
    return svg
  }
  function patient(s, c) {
    let svg = frame(14, 337, 389, 316, '#ffffff', 9, ink)
    svg += txt(36, 369, '①  被测监护仪', ink, 22, 'start')
    if (!s.energy) {
      svg +=
        txt(36, 406, 'L / N   网电源运行', ink, 17, 'start') +
        txt(36, 441, 'FE1、FE2   外部移除', '#723691', 17, 'start') +
        line('M211 435h22m23 0h19', '#723691') +
        pin(233, 435, '#723691') +
        pin(256, 435, '#723691')
      svg += txt(36, 482, '机壳 PE', earth, 18, 'start') + line('M118 477H146', earth) + pin(146, 477, earth)
      svg +=
        line(c.pe ? 'M146 477L185 508' : 'M146 477L185 460', earth, 3) +
        pin(185, 460, teal) +
        pin(185, 508, earth)
      svg += line('M185 460H219', teal) + txt(225, 466, '选点端', teal, 16, 'start') + gnd(185, 508)
      svg += txt(36, 569, '③ SIP / SOP  ·  ⑤ 金属件', ink, 17, 'start')
      svg += frame(18, 584, 242, 32, '#c4d8df', 3) + txt(139, 606, '非导电外壳贴箔')
      svg += line('M17 660H400', teal, 5) + txt(206, 688, '底部箔 · 面积 ≥ 设备底面', teal)
    } else {
      svg += txt(36, 415, s.removed ? '设备已退出回路' : '规定部位接地，附件按说明书', earth, 18, 'start')
      svg += frame(34, 459, 186, 65, '#eff6f6') + txt(127, 497, '患者电路', ink, 20)
      if (!s.removed) svg += line('M127 524v40', earth) + gnd(127, 564)
      svg += txt(150, 616, s.removed ? '设备侧整体断开' : '此接地点见图 11', earth)
    }
    svg += txt(401, 378, '④  患者连接', ink, 17, 'end')
    const { available } = Defib.connections(c)
    for (const i of available) {
      const y = 443 + 54 * i,
        high = s.active.includes(i),
        low = s.grounded.includes(i)
      const col = high ? hot : low ? blue : faint
      svg +=
        txt(368, y + 6, Defib.leads[i], col, 19, 'end') + line('M372 ' + y + 'H419', col) + pin(419, y, col, 6)
      if (s.removed) continue
      if (c.fig === 9) {
        if (high) svg += line(`M419 ${y}H572`, hot, 3) + pin(572, y, hot)
        else svg += txt(498, y + 6, '另功能断开', teal)
      } else {
        svg += line('M419 ' + y + 'H460', col, 3) + pin(460, y, col)
        svg += pin(516, y - 16, hot) + pin(516, y + 16, blue)
        svg += line(`M460 ${y} L516 ${high ? y - 16 : y + 16}`, col, 4)
        svg += line('M516 ' + (y - 16) + 'H572', hot) + pin(572, y - 16, hot)
        svg += line('M516 ' + (y + 16) + 'H561q11 -15 22 0H632', blue) + pin(632, y + 16, blue)
      }
    }
    if (!s.removed) {
      const last = 443 + 54 * (c.fig === 9 ? Math.max(...s.active) : available.length - 1)
      svg += line('M572 405V' + (c.fig === 9 ? last : last - 16), hot, 3)
      if (c.fig !== 9) svg += line('M632 459V651', blue, 3) + gnd(632, 651)
      svg += txt(501, 694, c.fig === 9 ? '同功能桥接' : '逐个切换', ink, 18)
    }
    return '<g opacity="' + (s.removed ? 0.45 : 1) + '">' + svg + '</g>'
  }
  function generator(s) {
    const e = s.energy
    let svg = ''
    if (s.integrated) {
      svg += '<rect x="651" y="329" width="577" height="378" rx="14" fill="#f0faf8" stroke="' +
        teal + '" stroke-width="2.5" stroke-dasharray="8 5"/>' +
        txt(670, 354, '集成工装内部', teal, 17, 'start') +
        txt(1200, 354, '内置高压电源及充电支路', teal, 16, 'end')
    }
    svg +=
      line('M572 405H663 M747 405H903', hot, 3) +
      element(663, 394, 84, 22) +
      txt(705, 381, e ? '400 Ω' : '50 Ω', hot, 20) +
      pin(817, 405, hot, 5)
    svg +=
      line('M817 405V495 M817 578V663', ink, 3) +
      element(806, 495, 22, 83) +
      txt(e ? 875 : 753, 529, '100 Ω', ink, 19) +
      txt(e ? 875 : 753, 558, e ? '无感负载' : '负载', teal)
    if (e) {
      svg += line('M817 466H715V499 M715 573V625H817', teal, 2.5) +
        pin(817, 466, teal) + pin(817, 625, teal) + frame(658, 499, 114, 74, '#e2f5f1', 7, teal) +
        txt(715, 527, s.integrated ? '内置采集' : '高压隔离', teal, 17) +
        txt(715, 553, s.integrated ? '读 J' : '至示波器', ink, 17)
    }
    if (s.removed) svg += pin(572, 405, faint, 6) + txt(586, 383, '开路', ink, 16)
    svg += pin(903, 405, hot, 6) + pin(1013, 405, ink, 6) + pin(958, 477)
    svg +=
      txt(900, 380, e ? 'B · 放电' : '放电', hot, 18) +
      txt(1015, 380, e ? 'A · 充电' : '充电', ink, 18) +
      txt(932, 480, 'S', ink, 22)
    svg +=
      line('M1013 405H1056 M1128 405H1160 V479 M1160 567V663', ink, 2.5) +
      element(1056, 395, 72, 20) +
      txt(1092, 380, 'RCL') +
      frame(1108, 479, 104, 88, '#edf4f8', 6, ink) +
      txt(1160, 509, 'VT', ink, 19) +
      txt(1160, 541, (s.sign === 1 ? '+' : '−') + '5 kV', ink, 22)
    svg += '<path id="arm" d="M958 477L903 405" stroke="#ae7007" stroke-width="5"/>'
    svg += line(
      'M958 477V493q-26 8 0 16q-26 8 0 16q-26 8 0 16q-26 8 0 16V614 M938 614h40 M938 626h40 M958 626V663',
      ink,
      2.5
    )
    svg +=
      txt(979, 517, e ? '25 mH' : '500 µH', ink, 18, 'start') +
      txt(979, 542, e ? '线圈 RL' : 'RL ≤ 10 Ω', ink, 17, 'start')
    if (e) svg += element(949, 561, 18, 40) + txt(979, 587, '11 Ω − RL', ink, 17, 'start')
    svg += txt(990, 628, '32 µF', ink, 17, 'start') + line('M817 663H1160', earth, 3) + gnd(958, 663)
    svg += txt(1069, 695, '试验参考地 REF', earth, 18)
    return svg
  }
  let last = '',
    region = 'overview',
    extra = 1
  const views = {
    overview: [0, 0, 1240, 735],
    top: [0, 0, 1240, 735],
    earth: [0, 316, 680, 408],
    monitor: [0, 316, 680, 408],
    pickup: [0, 0, 535, 323],
    network: [500, 0, 736, 327],
    scope: [500, 0, 736, 327],
    source: [546, 319, 694, 409],
    leads: [275, 328, 606, 387]
  }
  function resize() {
    const [x, y, w, h] = views[region]
    const node = host.firstElementChild
    if (node)
      node.setAttribute(
        'viewBox',
        [x + (w * (1 - 1 / extra)) / 2, y + (h * (1 - 1 / extra)) / 2, w / extra, h / extra].join(' ')
      )
  }
  host.onclick = e => {
    const pick = e.target.closest('[data-point]')
    if (pick) choose(pick.dataset.point)
  }
  function draw(s, c) {
    const stamp = [
      Defib.groupKey(c),
      s.key,
      s.pass,
      s.sign,
      s.integrated,
      s.reading.computed,
      s.reading.valid,
      s.removed,
      s.conducting,
      s.progress >= 1,
      s.reading.peak,
      s.reading.e1,
      s.reading.e2
    ].join('/')
    if (stamp !== last) {
      last = stamp
      host.innerHTML =
        '<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="试验连接示意，图 ' +
        c.fig +
        '"><g font-family="Microsoft YaHei, sans-serif" font-weight="550">' +
        (s.energy ? energyHeader(s) : network(s, c)) +
        patient(s, c) +
        generator(s) +
        txt(26, 724, '同名 REF 为同一试验参考地，与供电网保护地分开。跨线无圆点处不连接。', earth, 16, 'start') +
        '</g></svg>'
      resize()
    }
    const fill = host.querySelector('#activeFill')
    if (s.integrated) {
      const f = s.fixture
      const meter = host.querySelector('#fixtureMeter')
      const text = f.name + ' · ' + f.value + ' ' + f.unit
      if (meter.textContent !== text) meter.textContent = text
    }
    if (fill) {
      const energy = s.trace.joules(s.pulseTime)
      fill.setAttribute('width', (400 * energy) / s.reading.scale)
      host.querySelector('#activeJ').textContent = energy.toFixed(2) + ' J'
    }
    const angle = (s.position * 2 * Math.atan2(55, 72) * 180) / Math.PI
    host.querySelector('#arm').setAttribute('transform', 'rotate(' + angle + ' 958 477)')
  }
  return {
    draw,
    look(key) {
      region = key
      extra = 1
      resize()
    },
    scale(f) {
      extra = Math.min(2.5, Math.max(0.85, extra * f))
      resize()
    }
  }
}
