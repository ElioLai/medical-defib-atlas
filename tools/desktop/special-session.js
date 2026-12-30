// Keep offline storage untrusted. Restore only known lesson IDs, fields, table
// dimensions and plain cell values. Use the normal renderers for all decisions.
window.DefibPortable.connectSpecial = function () {
  const portable = window.DefibPortable
  const data = portable.read('special') || {}
  const list = value => Array.isArray(value) ? value : []
  const pick = (value, allowed, otherwise) => allowed.includes(value) ? value : otherwise
  const number = (value, min, max, fallback = 0) =>
    Number.isFinite(value) && min <= value && value <= max ? value : fallback
  const index = (value, max) => Number.isInteger(value) ? number(value, 0, max) : 0
  const choices = {
    pol: [1, -1], method: ['scope', 'integrated'], device: ['I', 'II'],
    supply: ['both', 'fixed'], leads: [2, 3, 5, 10], terminal: ['LL', 'RL', 'LL+RL'],
    classified: ['unknown', 'yes', 'no'], connection: ['unknown', 'yes', 'no'],
    host: ['standalone', 'integrated'], exception: ['none', 'claim', 'other', 'technical'],
    sensor: ['tip', 'dome', 'single'], bubbles: ['no', 'yes'],
    integrity: Object.keys(condition), wearable: [true, false]
  }
  const valid = new Set()
  for (const key of subjects) {
    const available = modesFor(key)
    for (const mode of available.length ? available : ['review']) valid.add(key + '/' + mode)
  }
  for (const old of list(data.states)) {
    if (!old || !subjects.includes(old.key) || typeof old.mode !== 'string' || !valid.has(old.key + '/' + old.mode))
      continue
    const lesson = fresh(old.key, old.mode)
    for (const key of Object.keys(lesson)) {
      if (Object.hasOwn(choices, key)) lesson[key] = pick(old[key], choices[key], lesson[key])
      if (Object.hasOwn(fields, key)) {
        const [, min, max] = fields[key]
        lesson[key] = number(old[key], min, key === 'time' && old.mode === 'press' ? 15 : max, lesson[key])
      }
    }
    if (lesson.key !== '225' && lesson.leads === 10) lesson.leads = 5
    if (lesson.key !== '225' && lesson.terminal === 'LL+RL') lesson.terminal = 'LL'
    lesson.pin = index(old.pin, leadRow(lesson).list.length - 1)
    lesson.selected = ['227', '234', '230', '261'].filter(k => list(old.selected).includes(k))
    states.set(lesson.key + '/' + lesson.mode, lesson)
  }
  for (const item of list(data.modes)) {
    if (Array.isArray(item) && subjects.includes(item[0]) && modesFor(item[0]).includes(item[1]))
      modesUsed.set(item[0], item[1])
  }
  for (const pair of list(data.answers)) {
    if (Array.isArray(pair) && Number.isInteger(pair[0]) && Number.isInteger(pair[1]) &&
        quizItems[pair[0]]?.[4]?.[pair[1]]) answers.set(pair[0], pair[1])
  }
  question = index(data.question, quizItems.length)
  if (data.view === 'logic' || !bench) view = 'logic'

  const sitesAllowed = [...energySites, '全部导联']
  const deviceIDs = Object.keys(recModules)
  for (const entry of list(data.choices)) {
    if (!Array.isArray(entry) || !valid.has(entry[0])) continue
    const [id, old] = entry
    if (!old || !deviceIDs.includes(old.device) || !Object.hasOwn(forms, old.sheet) ||
        !['dm', 'cm'].includes(old.mode) || !sitesAllowed.includes(old.site)) continue
    formChoice.set(id, {
      device: old.device, sheet: old.sheet, mode: old.mode, site: old.site,
      polarity: old.polarity === '-' ? '-' : '+'
    })
  }
  const units = { peak: ['mV', 'V'], energy: ['J', 'mJ'], recovery: ['s'] }
  for (const entry of list(data.tables)) {
    if (!Array.isArray(entry) || typeof entry[0] !== 'string' || !entry[1]) continue
    const [id, table] = entry
    const [device, mode, site, key, polarity] = id.split('/')
    const single = device === '234' && mode === 'cm' && key === 'recovery'
    if (!deviceIDs.includes(device) || !sitesAllowed.includes(site) || !Object.hasOwn(units, key) ||
        !units[key].includes(table.type) || table.key !== key ||
        !(key === 'energy' ? mode === 'paired' : ['dm', 'cm'].includes(mode)) ||
        !(single ? ['+', '-'].includes(polarity) : polarity === 'both') ||
        list(table.rows).length !== (key === 'peak' ? 5 : single ? 1 : 2)) continue
    const rows = table.rows.map(old => {
      const clean = blankRow()
      for (const field of Object.keys(clean)) {
        if (typeof old?.[field] === 'string') clean[field] = old[field].slice(0, field === 'note' ? 60 : 256)
      }
      clean.applies = pick(clean.applies, ['yes', 'na'], 'yes')
      clean.status = pick(clean.status, ['ok', 'fail'], '')
      return clean
    })
    workbook.set(id, { key, type: table.type, rows })
  }

  const hash = location.hash
  if (/^#\d{3}/.test(hash)) fromHash()
  else if (valid.has(data.lesson)) go(...data.lesson.split('/'))
  else go('227', 'cm')
  if (identity() === data.lesson && isBench(s.key)) {
    idx = index(data.step, steps.length - 1)
    fraction = number(data.fraction, 0, 1)
    currentPreset = pick(data.preset, [0, 1, 2], -1)
    render()
  }
  const reopen = !hash || hash === '#' + s.key || hash === '#' + identity()
  if (hash === '#records' || (reopen && data.dialog === 'records')) openRecords(s)
  else if (reopen && data.dialog === 'quiz') openQuiz()

  portable.register('special', () => ({
    lesson: identity(), step: idx, fraction, preset: currentPreset, view,
    states: [...states.values()], modes: [...modesUsed], answers: [...answers], question,
    dialog: sheet.open ? sheet.dataset.type : '', choices: [...formChoice], tables: [...workbook]
  }))
}
