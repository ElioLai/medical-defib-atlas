/* The plotted voltage is always the voltage on 100 Ω. The detector output
   and manually entered energies do not determine an oscilloscope waveform. */
function waveChart(host) {
  let zoom = false,
    stamp = '',
    duration = 0,
    domain
  const fmt = Defib.round
  function plot(s, c) {
    const energy = s.energy,
      model = energy && c.branch !== null
    const baseline = Defib.response(c.fig)
    const input = model ? Defib.response(11, c.branch) : baseline
    const negative = s.sign < 0
    const axisY = volts => (negative ? 23 + volts * 0.025 : 148 - volts * 0.025)
    duration = zoom ? (energy ? 0.001 : 0.00005) : 0.016
    const x = t => 55 + (532 * t) / duration
    domain = { x, axisY }
    let svg =
      '<svg viewBox="0 0 628 192" font-size="13" fill="#486374" role="img" aria-label="100 欧负载参考波形"><text y="15" x="2">kV</text>'
    for (let i = 0; i <= 5; i++) {
      const at = x((duration * i) / 5),
        h = axisY(i * 1000)
      svg +=
        '<path d="M55 ' +
        h +
        'H587 M' +
        at +
        ' 23V148" stroke="#d9e5ec"/>' +
        '<text x="42" y="' +
        (h + 4) +
        '" text-anchor="end">' +
        (negative ? -i : i) +
        '</text>' +
        '<text x="' +
        at +
        '" y="170" text-anchor="middle">' +
        fmt((i * duration * (zoom ? 1e6 : 1000)) / 5) +
        '</text>'
    }
    function line(curve, color, dashed = false) {
      const coords = []
      for (let i = 0; i <= 700; i++) {
        const t = (i / 700) ** 2 * duration
        coords.push(fmt(x(t)) + ',' + fmt(axisY(curve.voltage(t))))
      }
      return (
        '<polyline points="' +
        coords.join(' ') +
        '" stroke="' +
        color +
        '" stroke-width="2.8" fill="none" ' +
        (dashed ? 'stroke-dasharray="7 4"' : '') +
        '/>'
      )
    }
    svg += line(baseline, '#008479')
    if (model) svg += line(input, '#dc6c28', true)
    svg += '<text x="602" y="170">' + (zoom ? 'µs' : 'ms') + '</text>'
    if (zoom) {
      for (const [pct, t] of [
        [30, baseline.t30],
        [90, baseline.t90]
      ]) {
        const tx = x(t),
          py = axisY(baseline.voltage(t))
        svg +=
          '<path d="M' +
          tx +
          ' ' +
          py +
          'V148" stroke="#457c8e" stroke-dasharray="3 3"/>' +
          '<circle r="4" fill="#057f79" cx="' +
          tx +
          '" cy="' +
          py +
          '"/>' +
          '<text x="' +
          (tx + 6) +
          '" y="' +
          (py + (negative ? -9 : 19)) +
          '" fill="#155269" font-weight="600">' +
          pct +
          '%</text>'
      }
    }
    svg +=
      '<g id="sweep" visibility="hidden"><path d="M0 18V150" stroke="#233c52" stroke-dasharray="4 3"/>' +
      '<circle r="5" fill="#ffc36a" stroke="#123849"/></g></svg>'
    host.innerHTML = svg
    $('traceName').textContent = '参考波形 · 100 Ω 端电压 · ' + (negative ? '负' : '正') + '极性'
    $('waveInfo').innerHTML =
      '<b style="color:#007369">绿色基准</b>　仅接 100 Ω，' +
      (energy ? '25 mH，串联共 11 Ω' : '500 µH，线圈按 5 Ω 示范') +
      '。峰值幅度约 ' +
      Math.round(baseline.peak) +
      ' V。30% 至 90% 为 ' +
      fmt(baseline.t30 * 1e6) +
      ' 至 ' +
      fmt(baseline.t90 * 1e6) +
      ' µs，间隔 ' +
      fmt(baseline.rise * 1e6) +
      ' µs。' +
      (model
        ? '<br><b style="color:#ae4811">橙色虚线</b>　设备接入后，等效负载 100 Ω ∥ (400 Ω + ' + c.branch + ' Ω)。'
        : energy
          ? '这里只列源模型基准。手填 E1、E2 不反推波形。'
          : '未建模被测设备内部耦合，Y1–Y2 峰值单独输入。')
    $('zoom').textContent = zoom ? '完整波形' : '放大前沿'
  }
  function draw(s, c) {
    const id = [zoom, c.fig, c.branch, s.sign].join('/')
    if (stamp !== id) {
      plot(s, c)
      stamp = id
    }
    const cursor = $('sweep')
    const show =
      s.firing && !s.transferring && s.pulseTime <= duration && !(s.energy && c.branch === null)
    cursor.setAttribute('visibility', show ? 'visible' : 'hidden')
    if (!show) return
    cursor.setAttribute('transform', 'translate(' + domain.x(s.pulseTime) + ' 0)')
    cursor.lastElementChild.setAttribute('cy', domain.axisY(s.trace.voltage(s.pulseTime)))
  }
  return {
    draw,
    toggle() {
      zoom = !zoom
    }
  }
}
