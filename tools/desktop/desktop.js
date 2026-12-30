// The immutable shell comes from the parser, never from the rendered DOM.
// No local storage, form fields or URL parameters are inputs to the share copy.
const source = document.currentScript.textContent
const profile = 'defib-atlas.offline.v1:' + location.pathname + ':'
const readers = new Map()
const previous = new Map()
let ready = false
let resetting = false
let desktop = false
let storageOK = true
let shareUrl
const get = id => document.getElementById(id)

function read(key) {
  try {
    const value = localStorage.getItem(profile + key)
    if (value && value.length < 5000000) return JSON.parse(value)
  } catch (error) {
    if (!(error instanceof SyntaxError)) storageOK = false
  }
  return null
}
function register(key, takeSnapshot) {
  readers.set(key, takeSnapshot)
}
function storageStatus(ok) {
  storageOK = ok
  const line = get('portableState')
  if (!line) return
  line.textContent = ok ? '仅在本机保存' : '保存不可用'
  line.classList.toggle('failed', !ok)
  get('portableAlert').hidden = ok
  get('portableButton').classList.toggle('failed', !ok)
  for (const node of document.querySelectorAll('[data-portable-status]')) {
    node.textContent = ok ? '本机保存练习，分享副本不含进度。' : '本机存储不可用，离开前请导出。'
  }
}
function flush() {
  if (resetting || !ready) return true
  try {
    for (const [key, snapshot] of readers) {
      const encoded = JSON.stringify(snapshot())
      if (encoded !== previous.get(key)) {
        localStorage.setItem(profile + key, encoded)
        previous.set(key, encoded)
      }
    }
    if (!storageOK) storageStatus(true)
    return true
  } catch {
    storageStatus(false)
    return false
  }
}

const specialRoute = hash => /^#(?:records|particular|227|225|234|249|247|230|261)(?:\/|$)/.test(hash)
const playback = /^#11-(integrated|scope)$/.exec(location.hash)
const incoming = new URLSearchParams(location.search)
const special = specialRoute(location.hash) ||
  (!location.hash && !incoming.has('fig') && read('last') === 'special')
const section = special ? 'special' : 'lab'
const lesson = course[section]
const query = playback ? new URLSearchParams({ fig: 11, method: playback[1] }) : incoming
const share = 'Defib-Atlas.html'
register('last', () => section)

function addStyle(css) {
  const node = document.createElement('style')
  node.textContent = css
  document.head.append(node)
}
function loadScript(text) {
  const node = document.createElement('script')
  node.textContent = text
  document.body.append(node)
  node.remove()
}
function addIcon(rel, src) {
  const link = document.createElement('link')
  link.rel = rel
  link.href = src
  document.head.append(link)
}

function openPanel(licences = false) {
  flush()
  const panel = get('portableCard')
  get('portableLicences').open = licences
  panel.showModal()
  panel.scrollTop = 0
  if (licences) get('portableLicences').scrollIntoView({ block: 'start' })
}
function prepareDownload() {
  if (desktop) return
  if (!shareUrl) shareUrl = URL.createObjectURL(new Blob([prefix, source, suffix], { type: 'text/html;charset=utf-8' }))
  get('saveOfflineHtml').href = shareUrl
}
function attachDesktop(notices) {
  if (!ready || location.origin !== 'https://defib-atlas.invalid') return false
  desktop = true
  get('portableEdition').textContent = 'Windows 离线版'
  get('portableNotices').textContent = course.notices + '\n\n' + notices
  const save = get('saveOfflineHtml')
  save.removeAttribute('download')
  save.href = '/' + share
  save.target = '_blank'
  return true
}
function setupPanel() {
  const button = document.createElement('button')
  button.id = 'portableButton'
  button.type = 'button'
  button.setAttribute('aria-haspopup', 'dialog')
  button.setAttribute('aria-controls', 'portableCard')
  button.title = '离线版与分享'
  button.innerHTML = `<svg viewBox="0 0 24 24" width="17" height="17" stroke="currentColor" stroke-width="1.9"
    fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4M8 10l3 3 5-6"/></svg>离线版`
  if (special) document.querySelector('.topline .local').after(button)
  else document.querySelector('header strong').append(button)
  const alert = document.createElement('div')
  alert.id = 'portableAlert'
  alert.hidden = true
  alert.setAttribute('role', 'status')
  alert.textContent = '本机存储不可用，请在切换课程或关闭前导出练习 CSV。'
  document.querySelector('header').after(alert)
  const panel = document.createElement('dialog')
  panel.id = 'portableCard'
  panel.setAttribute('aria-labelledby', 'portableTitle')
  panel.innerHTML = `
    <div class="pcHead">
      <img data-atlas-icon alt="" width="48" height="48">
      <div><h2 id="portableTitle">Defib Atlas</h2>
        <div><span id="portableEdition">单文件网页版</span> · <span id="portableVersion"></span></div>
      </div>
      <button id="portableClose" aria-label="关闭" autofocus>×</button>
    </div>
    <div class="pcBody">
      <section class="pcShare"><h3>分享离线课程</h3>
        <p>包含图 9～11、七类专标演练、随堂练习和三张模拟记录表。副本不含你的进度、设置或填写内容。</p>
        <a id="saveOfflineHtml" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"
            stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
            <path d="M12 3v12m-5-5 5 5 5-5M3 16v4h18v-4"/></svg>另存单文件网页</a>
      </section>
      <div class="pcRow"><h3>学习进度</h3><span id="portableState"></span></div>
      <p>进度、设置和模拟记录保留在当前用户的本机存储。请勿输入患者或客户资料。使用公用电脑时，离开前请导出需要的 CSV，并清除进度。</p>
      <button id="portableClear">清除本机进度与模拟记录</button>
      <div class="pcUpdates"><h3>版本与更新说明</h3>
        <ul id="portableChanges"></ul>
        <p>先导出重要练习并关闭程序，再用可信新版替换原文件。网页版请保持原路径和浏览器。网页版与 EXE 各自保存，互不同步。</p>
        <p>学习全程可断网。只有主动打开外部参考网站时才需要联网。</p>
      </div>
      <details id="portableLicences"><summary>许可与第三方声明</summary><pre id="portableNotices"></pre></details>
    </div>`
  document.body.append(panel)
  get('portableVersion').textContent = course.version
  get('portableNotices').textContent = course.notices
  for (const item of course.changes) {
    const li = document.createElement('li')
    li.textContent = item
    get('portableChanges').append(li)
  }
  button.onclick = () => openPanel()
  get('portableClose').onclick = () => panel.close()
  const save = get('saveOfflineHtml')
  save.download = share
  save.href = '#save'
  save.onclick = prepareDownload
  // Native "save page" can serialize filled controls and the active lesson.
  document.addEventListener('keydown', event => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.key.toLowerCase() !== 's') return
    event.preventDefault()
    if (!event.repeat) save.click()
  })
  get('portableClear').onclick = () => {
    if (!confirm('清除此应用在本机保存的通标、专标进度、设置和模拟记录？已导出的 CSV 保留。')) return
    try {
      resetting = true
      for (const name of ['last', 'lab', 'special', 'quiz']) localStorage.removeItem(profile + name)
      history.replaceState(null, '', '#general')
      location.reload()
    } catch {
      resetting = false
      storageStatus(false)
    }
  }
  for (const img of document.querySelectorAll('[data-atlas-icon]')) img.src = course.logo
  storageStatus(storageOK)
}

// Internal course links always navigate the current file, even after renaming it.
// A new document keeps independent global names and WebGL contexts for each lab.
document.addEventListener('click', event => {
  const link = event.target.closest('a[href]')
  if (!link || link.id === 'saveOfflineHtml') return
  const ref = link.getAttribute('href')
  if (ref === '#licences') {
    event.preventDefault()
    openPanel(true)
  } else if (/^#(?:general|particular|records|11-(?:scope|integrated))$/.test(ref)) {
    event.preventDefault()
    if (flush() || confirm('当前进度无法保存，仍要切换课程吗？')) location.hash = ref
  } else if (ref.startsWith('https://')) {
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
  }
}, true)
window.addEventListener('hashchange', event => {
  const next = location.hash
  if ((special && (!specialRoute(next) || next === '#particular')) ||
      (!special && (specialRoute(next) || /^#11-/.test(next)))) {
    event.stopImmediatePropagation()
    flush()
    location.reload()
  }
}, true)

window.DefibPortable = { read, register, flush, attachDesktop, query }
document.title = lesson.title
addIcon('icon', course.logo)
addIcon('apple-touch-icon', course.touch)
addStyle(lesson.css)
addStyle(course.css)
const container = document.createElement('template')
container.innerHTML = lesson.markup
document.body.append(container.content)
setupPanel()
for (const code of [...course.common, ...lesson.scripts]) loadScript(code)
// Make Back from a specialist lesson distinguishable from a fresh launch
// with no fragment. This update never exposes any learner data in the URL.
if (!special && !location.hash) history.replaceState(null, '', '#general')
ready = true
flush()

// Save after controls update, when the document is hidden, and during playback.
// Do not let an old page in the back/forward cache overwrite the current lesson.
// Run after the lab's document handlers, in the same event. A debounce can
// lose the final keystroke when the browser process is closed immediately.
for (const name of ['input', 'change', 'click']) window.addEventListener(name, flush)
for (const name of ['close', 'toggle']) document.addEventListener(name, flush, true)
document.addEventListener('visibilitychange', () => { if (document.hidden) flush() })
window.addEventListener('pagehide', flush)
window.addEventListener('pageshow', event => { if (event.persisted) location.reload() })
setInterval(() => {
  if (!document.hidden && document.querySelector('#play[aria-pressed="true"], [data-action="play"][aria-label="暂停"]')) flush()
}, 1250)
if (playback || location.hash === '#playback') {
  requestAnimationFrame(() => get('playback')?.scrollIntoView({ block: 'center' }))
}
