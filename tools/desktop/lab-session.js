// Portable hooks operate on the existing lab state. Playback always resumes paused.
;(() => {
  const portable = window.DefibPortable
  const array = value => Array.isArray(value) ? value : []
  const nonnegative = n => Number.isFinite(n) && n >= 0
  const allowedValue = (v, list, fallback) => list.includes(v) ? v : fallback

  portable.prepareLab = saved => {
    const previous = portable.read('lab') || {}
    for (const test of saved) {
      const old = array(previous.saved).find(item => item?.fig === test.fig)
      if (!old) continue
      test.shared = old.shared === true
      test.pe = old.pe !== false
      test.line = allowedValue(old.line, Defib.patterns(test), 0)
      test.target = allowedValue(old.target, Defib.targets(test), 'base')
      test.unusedLine = allowedValue(old.unusedLine, [0, 1, 2], 0)
      test.first = old.first === -1 ? -1 : 1
      test.method = test.fig === 11 && old.method === 'integrated' ? 'integrated' : 'scope'
      test.branch = allowedValue(old.branch, [null, 0, 500, 1000, 5000], test.branch)
      test.delay = nonnegative(old.delay) ? old.delay : null
      for (const index of [0, 1]) {
        const peak = old.peaks?.[index]
        if (nonnegative(peak) && peak <= 1.6) test.peaks[index] = peak
        const result = old.recovery?.[index]
        if (Number.isInteger(result) && Defib.recoveryCases[result]) test.recovery[index] = result
        for (const name of ['e1', 'e2']) {
          const n = old[name]?.[index]
          if (nonnegative(n) || n === null) test[name][index] = n
        }
      }
      Defib.normalize(test)
    }
    return previous
  }

  portable.connectLab = lab => {
    const { resume, saved, visited, records, checks, player } = lab
    const groups = new Set()
    for (const config of saved) {
      for (const shared of [true, false]) {
        const example = { ...config, shared }
        for (const connection of Defib.conditions(example))
          groups.add(Defib.groupKey({ ...example, ...connection }))
      }
    }
    for (const group of array(resume.visited)) if (groups.has(group)) visited.add(group)
    for (const record of array(resume.records)) {
      const validRow = row => Array.isArray(row) && row.length === 11 &&
        row.every(cell => typeof cell === 'string' && cell.length < 2048 && !/^\s*[=+@-]/.test(cell))
      if (groups.has(record?.key) && Array.isArray(record.rows) &&
          record.rows.length === 2 && record.rows.every(validRow)) records.push(record)
    }
    const byId = id => document.getElementById(id)
    const panels = ['batch', 'alarms', 'history']
    const tabs = [...document.querySelectorAll('header nav button')]
    const direct = portable.query.has('fig') || location.hash === '#playback'
    if (['.5', '1', '1.5', '2', '4'].includes(resume.speed)) byId('rate').value = resume.speed
    if (!byId('view').disabled) {
      if (typeof resume.follow === 'boolean') byId('follow').checked = resume.follow
      if (resume.labels === false) byId('labels').click()
      if (resume.diagram === true && !direct) byId('view').click()
    }
    if (resume.hint === true) byId('hint').hidden = false
    if (resume.zoom === true) byId('zoom').click()
    for (const id of panels) if (array(resume.panels).includes(id)) byId(id).open = true
    if (!direct && resume.fig === lab.snapshot().fig) {
      checks.forEach((set, i) => {
        for (const item of array(resume.checks?.[i])) if ([0, 1, 2, 3].includes(item)) set.add(item)
      })
      if (nonnegative(resume.time)) player.jump(resume.time)
      if (!byId('follow').checked && Object.hasOwn(rigViews, resume.view)) lab.camera(resume.view, false)
      if ([1, 2].includes(resume.tab)) lab.navigate(resume.tab)
    }
    lab.refresh()
    portable.register('lab', () => ({
      ...lab.snapshot(), saved, records, visited: [...visited],
      checks: checks.map(set => [...set]),
      speed: byId('rate').value, follow: byId('follow').checked,
      labels: byId('labels').getAttribute('aria-pressed') !== 'false',
      hint: !byId('hint').hidden, zoom: byId('zoom').textContent === '完整波形',
      panels: panels.filter(id => byId(id).open),
      tab: tabs.findIndex(tab => tab.classList.contains('on'))
    }))
  }
})()
