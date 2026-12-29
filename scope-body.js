/* Adapted DS-04 panel, knobs and feet from Medical Alarm Atlas.
   See Alarm-Atlas.LICENSE.txt and vendor/emc-atlas.LICENSE.txt. */
function scopeBody(kit, unit) {
  const { T, block, roundEdges, bar, contact, rubber, ink, steel, white } = kit
  const keyColors = [0xf3b52c, 0x169daf, 0xc34889, 0x506dbe]
  function knob(unit, x, y, z, r, length, color, mark = true) {
    const shaft = (a, b, radius, mat) => bar(unit, [x, y, z + a], [x, y, z + b], radius, mat, radius, 24)
    shaft(0, 0.003, r * 1.15, ink)
    shaft(0.003, length * 0.58, r, color)
    shaft(length * 0.58, length, r * 0.91, white)
    if (mark) block(unit, [x, y + r * 0.51, z + length], [r * 0.15, r * 0.62, 0.0015], ink)
  }

  function feet(parent, x, z, floor, h, r) {
    for (const a of [-x, x])
      for (const b of [-z, z]) {
        bar(parent, [a, floor, b], [a, floor + h, b], r, rubber, r * 1.08)
        contact(parent, [a, floor + 0.001, b], r * 5, r * 5)
      }
  }

  function scopeSkin(unit) {
    const { coat, tile, rect, round, cover, vent, label, screw, dial, socket, disc, badge } = EMCLab.atlas(
      1536,
      1024
    )
    const front = tile([0, 0, 1024, 576], () => {
      cover(1024, 576)
      round(26, 19, 970, 536, 23, '#fdfefe', '#e3eaf3', '#c2cfdc')
      badge('ATLAS', 54, 32, 99, 29)
      label('ATLAS    DIFF DISPLAY', 166, 55, 19, '#304f6e')
      round(49, 72, 516, 336, 12, '#677f92', '#ffffff')
      round(54, 77, 506, 326, 9, '#0c2637')
      for (let y = 96; y < 408; y += 43) {
        for (const x of [29, 589]) round(x - 14, y - 12, 29, 24, 6, '#688399', '#354a61')
      }
      for (let x = 72; x < 550; x += 64) round(x, 423, 47, 18, 5, '#f5f7f8', '#587593')
      round(44, 477, 277, 51, 7, '#bccad9', '#e1ebf8')
      badge('⏻', 60, 482, 45, 39, '#128e86')
      rect(142, 492, 62, 23, '#253444')
      rect(150, 497, 45, 4, '#f8f8fc')
      badge('USB', 221, 489, 58, 26, '#607386')
      round(623, 68, 343, 165, 8, '#b5c5d7', '#e3ecf6')
      label('TRIGGER', 660, 96, 16, '#345575')
      label('HORIZONTAL', 797, 96, 16, '#345575')
      for (const x of [644, 699, 754, 809, 864, 919]) {
        round(x, 189, 34, 24, 5, 'white', '#a0afbf')
        rect(x + 6, 200, 22, 2, '#4b6174')
      }
      for (let i = 0; i < 4; i++) {
        const x = 644 + 87 * i
        const c = ['#ffc33b', '#18a5bd', '#d64c94', '#5d65c6'][i]
        round(x - 24, 252, 80, 180, 8, '#f5f9fd', '#aebfd0')
        badge(['HI', 'REF', 'LO', 'AUX'][i], x - 15, 335, 62, 22, c)
        dial(x + 16, 296, 26, c)
        dial(x + 16, 397, 26, c)
        round(x - 26, 459, 79, 70, 11, c)
        socket(x + 14, 495, 27)
      }
      for (let i = 0; i < 4; i++) disc(804 + 43 * i, 44, 9, i === 0 ? '#239b80' : '#70869f')
      for (const x of [18, 1004]) for (const y of [18, 555]) screw(x, y, 6)
    })
    const side = tile([1024, 0, 512, 576], () => {
      cover(512, 576)
      rect(40, 42, 27, 493, '#7891ad')
      for (let x = 113; x < 455; x += 17) {
        vent(x, 122, 9, 122)
        vent(x, 280, 9, 127)
      }
      badge('DS-04', 340, 458, 115, 42)
    })
    const top = tile([0, 576, 1024, 448], () => {
      cover(1024, 448)
      for (let x = 56; x < 978; x += 17) vent(x, 44, 9, 110)
      rect(28, 393, 970, 4, '#8597a8')
      round(248, 182, 528, 138, 16, '#9eafc0', '#d2dce9')
    })
    const rear = tile([1024, 576, 512, 448], () => {
      cover(512, 448)
      for (let i = 0; i < 17; i++) vent(53, 62 + i * 13, 152, 7)
      round(252, 72, 188, 211, 8, '#314960')
      socket(292, 141, 25)
      socket(393, 141, 25)
      badge('SYNC', 285, 209, 117, 37)
      rect(58, 335, 59, 46, '#102331')
      badge('OSCILLOSCOPE', 267, 353, 169, 26)
    })
    const shell = block(unit, [0, 0.153, 0], [0.49, 0.276, 0.211], new T.MeshStandardMaterial())
    coat(shell, [side, side, top, top, front, rear], 'case')
    roundEdges(shell, 0.019, 4)
  }

  scopeSkin(unit)
  feet(unit, 0.178, 0.071, 0, 0.017, 0.019)
  for (const x of [0.087, 0.159]) knob(unit, x, 0.224, 0.105, 0.02, 0.027, steel)
  for (let i = 0; i < 4; i++) {
    const x = 0.49 * ((658 + 87 * i) / 1024 - 0.5)
    knob(unit, x, 0.149, 0.105, 0.012, 0.021, keyColors[i])
    knob(unit, x, 0.101, 0.105, 0.012, 0.019, steel)
  }
}
