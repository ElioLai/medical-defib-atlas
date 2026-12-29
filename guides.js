/* Project named 3D points through the live camera. Leader lines stop at
   physical terminals and components, including when the bench is resized. */
function rigGuides(host, anchors) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.classList.add('guides')
  svg.setAttribute('aria-hidden', 'true')
  host.append(svg)
  const pt = new THREE.Vector3()
  const button = document.getElementById('labels')
  const refs = '#11624d',
    ink = '#114461',
    pe = '#725399',
    hv = '#9c421d'
  let enabled = true,
    previous = ''
  function labels(key, s, c) {
    const list = []
    function add(node, text, side, level, color = ink) {
      list.push({ node, text, side, level, color })
    }
    const e = s.energy,
      off = s.removed
    const ground = c.pe ? 'PE 接通' : 'PE 断开'
    const peText = e ? '规定部位接地' : ground + ' · FE 移除'
    if (key === 'overview' || key === 'top') {
      if (!off) {
        add('case', '外壳接触箔', 'left', 0.24)
        add('bottom', '底部金属箔', 'left', 0.5)
        add(e ? 'ap-earth' : 'pe', peText, 'left', 0.87, refs)
      } else add('ecg', '设备已退出回路', 'left', 0.22)
      if (s.integrated) {
        add('built-in-supply', '集成工装', 'right', 0.13)
        add('fixture-flow', '机内充放电', 'right', 0.525, hv)
        add('fixture-return', '工装返回端', 'right', 0.9, refs)
      } else {
        add('screen', e ? '示波器 · 负载积分' : '示波器 · Y1 − Y2', 'right', 0.14)
        add('switch', s.charging ? 'S · 充电侧' : s.firing ? 'S · 放电侧' : '充放电开关 S', 'right', 0.414, hv)
        add('c', '32 µF 储能', 'right', 0.884)
      }
    }
    if (key === 'pickup') {
      if (!off) {
        add('case', '外壳贴箔', 'left', 0.18)
        add('bottom', '底部箔覆盖底面', 'left', 0.666)
        const id = c.target === 'ecg' ? 'ibp' : c.target
        const name =
          c.target === 'pe'
            ? '机壳侧'
            : c.target === 'ecg'
              ? Defib.leads[c.unusedLine]
              : Defib.points[c.target]?.[0]
        if (e) add('bridge', '汇接参考地', 'right', 0.61, refs)
        else add('tap-' + id, '选测 · ' + name, 'right', 0.62, refs)
      }
    }
    if (key === 'network' && !off) {
      if (e) {
        add('bridge', '所列部位接地', 'left', 0.55, refs)
        add('tap-base', '底部箔也接地', 'left', 0.21, refs)
      } else {
        add('r1', 'R1 对地取样', 'left', 0.62, refs)
        add('r2', '经 R2 至 N', 'left', 0.42)
        add('cross', '跨过 N · 两线绝缘', 'right', 0.425, refs)
        add('y', 'Y1 / R / Y2', 'right', 0.69)
      }
    }
    if (key === 'earth' && !off) {
      if (e) {
        add('ap-earth', '患者电路地', 'left', 0.74, refs)
        add('bond', '规定部位汇接', 'right', 0.453, refs)
      } else {
        add('open', '机侧 FE 端悬空', 'left', 0.235, pe)
        add('supply', 'L / N 保持接网', 'left', 0.69)
        add('pe', ground, 'right', 0.723, refs)
        add('fe', '外部 FE 拆离', 'right', 0.425, pe)
      }
      add('ref', '试验参考地', 'right', 0.895, refs)
    }
    if (key === 'source') {
      add('eut', off ? '设备端开路' : (e ? '400' : '50') + ' Ω 设备支路', 'left', 0.23, hv)
      add('load', e ? '无感 100 Ω' : '100 Ω 负载', 'left', s.integrated ? 0.675 : 0.57)
      add('choke', s.integrated ? '机内限流充电' : 'RCL 限流', 'right', 0.21, hv)
      add('inductor', e ? '25 mH · 总串阻 11 Ω' : '500 µH · RL ≤ 10 Ω', 'left', 0.396)
      add('c', '电容幅值 ' + (s.capV / 1000).toFixed(2) + ' kV', 'right', 0.846, refs)
    }
    if (key === 'leads' && !off) {
      add('channel-' + s.active[0], Defib.lineName(c) + ' 受激', 'left', 0.335, hv)
      if (s.grounded.length) add('back', '其余连接接地', 'right', 0.852, refs)
      else if (s.apart.length) add('channel-' + s.apart[0], '另一功能断开', 'right', 0.55, pe)
      else add('feed', '同功能并接', 'right', 0.728, hv)
    }
    if (key === 'scope' && s.integrated) {
      add('fixture-out', off ? '设备支路已退出' : '设备端', 'left', 0.44, hv)
      add('fixture-return', '返回端', 'left', 0.81, refs)
      add('internal', s.held ? '单次负载能量' : '机内电容电压', 'right', 0.122)
    }
    if (key === 'scope' && !s.integrated)
      add('scope-port', e ? '高压隔离采集前端' : 'Zin > 1 MΩ', 'right', e ? 0.76 : 0.84)
    if (key === 'monitor' && !e) add('ecg', s.key === 'recover' ? '核查基本性能' : '心电监护示例', 'left', 0.8)
    return list
  }
  function draw(camera, w, h, key, s, c, settled) {
    if (!s || !enabled || !settled || w < 570) {
      svg.style.display = 'none'
      return
    }
    svg.style.display = ''
    const font = w < 760 ? 11 : 13
    const elements = []
    for (const { node, text, side, level, color } of labels(key, s, c)) {
      if (!anchors[node]) continue
      pt.fromArray(anchors[node]).project(camera)
      if (Math.abs(pt.x) > 0.99 || Math.abs(pt.y) > 0.99 || pt.z > 1) continue
      const x = Math.round((pt.x + 1) * w * 0.5),
        y = Math.round((1 - pt.y) * h * 0.5)
      const chars = [...text].reduce((n, b) => n + (b.charCodeAt(0) > 255 ? 1 : 0.56), 0)
      const width = Math.ceil(18 + font * chars)
      const left = side === 'left',
        edge = left ? 12 : w - 12
      const join = left ? edge + width : edge - width
      const cy = Math.round(h * level),
        bend = join + (left ? 11 : -11)
      const path = 'M' + join + ' ' + cy + 'H' + bend + 'L' + x + ' ' + y
      if ((left ? x < join + 12 : x > join - 12) && Math.abs(cy - y) < 26) continue
      elements.push(
        '<g stroke="' +
          color +
          '"><path d="' +
          path +
          '" stroke="#fff" stroke-width="3.2" opacity=".9" fill="none"/>' +
          '<path d="' +
          path +
          '" stroke-width="1.3" fill="none"/>' +
          '<circle cx="' +
          x +
          '" cy="' +
          y +
          '" r="3.5" fill="' +
          color +
          '" stroke="#fff" stroke-width="1.4"/>' +
          '<rect x="' +
          Math.min(edge, join) +
          '" y="' +
          (cy - 13) +
          '" width="' +
          width +
          '" height="26" rx="6" fill="#ffffff" stroke-opacity=".31"/>' +
          '<text x="' +
          (join + edge) / 2 +
          '" y="' +
          (cy + font * 0.36) +
          '" fill="' +
          color +
          '" stroke="none" font-size="' +
          font +
          '" font-weight="600" text-anchor="middle">' +
          text +
          '</text></g>'
      )
    }
    const content = elements.join('')
    if (content !== previous) {
      svg.innerHTML = content
      previous = content
    }
  }
  function toggle(refresh) {
    if (!button) return
    button.onclick = () => {
      enabled = !enabled
      button.setAttribute('aria-pressed', String(enabled))
      refresh()
    }
  }
  return { draw, toggle }
}
