'use strict'

const root = document.documentElement
const $ = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const cases = all('article')
const theme = $('#theme')
const system = matchMedia('(prefers-color-scheme: dark)')
const viewer = $('dialog')
const activeCase = () => cases.find(el => '#' + el.id === location.hash)
const english = () => root.lang === 'en'

function remember(key, value) {
  try { localStorage.setItem('marb11e-' + key, value) } catch {}
}

function syncTheme() {
  const dark = root.dataset.acMode ? root.dataset.acMode === 'dark' : system.matches
  theme.setAttribute('aria-pressed', dark)
}
system.addEventListener('change', syncTheme)
theme.onclick = () => {
  root.dataset.acMode = theme.getAttribute('aria-pressed') === 'true' ? 'light' : 'dark'
  remember('mode', root.dataset.acMode)
  syncTheme()
}
syncTheme()

function setTitle() {
  const main = english() ? 'Digital construction & app development' : '工程数字化与应用开发'
  document.title = 'Marb11e · ' + (activeCase()?.querySelector('h2').textContent || main)
}

// Keep the complete Chinese text and original links available without scripting.
function switchLanguage() {
  root.lang = english() ? 'zh-CN' : 'en'
  for (const [key, attr] of [['en', 'textContent'], ['alt', 'alt'], ['label', 'ariaLabel']]) {
    for (const el of all('[data-' + key + ']')) {
      const old = attr === 'ariaLabel' ? el.getAttribute('aria-label') : el[attr]
      if (attr === 'ariaLabel') el.setAttribute('aria-label', el.dataset[key])
      else el[attr] = el.dataset[key]
      el.dataset[key] = old
    }
  }
  const button = $('#language')
  button.lang = english() ? 'zh-CN' : 'en'
  button.textContent = english() ? '中' : 'EN'
  button.setAttribute('aria-label', english() ? '切换到中文' : 'Switch to English')
  setTitle()
}
try { if (localStorage.getItem('marb11e-lang') === 'en') switchLanguage() } catch {}
$('#language').onclick = () => {
  switchLanguage()
  remember('lang', root.lang)
}

function filterBy(type) {
  for (const button of all('[data-filter]')) {
    button.setAttribute('aria-pressed', type === button.dataset.filter)
  }
  for (const item of all('.project')) item.hidden = type !== 'all' && type !== item.dataset.type
}
for (const button of all('[data-filter]')) button.onclick = () => filterBy(button.dataset.filter)

const links = all('nav a[href^="#"]:not(.brand)')
function markSection() {
  const bottom = scrollY + innerHeight >= root.scrollHeight - 3 &&
    (location.hash === '#contact' || $('#work').getBoundingClientRect().top < 0)
  const work = activeCase() || $('#work').getBoundingClientRect().top < innerHeight * 0.4
  const current = bottom ? '#contact' : work ? '#work' : '#top'
  for (const link of links) {
    if (link.hash === current) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
}

function route(initial, behavior = "instant") {
  if (viewer.open) viewer.close()
  const article = activeCase()
  $('.hero').hidden = $('#work').hidden = Boolean(article)
  for (const item of cases) item.hidden = item !== article
  const previous = history.state?.project
  const origin = previous && all('.project').find(link => link.hash === previous)
  if (article) {
    window.scrollTo({top:0, behavior:'instant'})
    article.focus({preventScroll:true})
  } else if (!initial && origin) {
    if (origin.hidden) filterBy('all')
    origin.focus({preventScroll:true})
    origin.scrollIntoView({block:'center', behavior:'instant'})
  } else if (location.hash === '#work' || location.hash === '#contact') {
    const dest = $(location.hash)
    dest.tabIndex = -1
    dest.focus({preventScroll:true})
    dest.scrollIntoView({behavior})
  } else if (!initial) window.scrollTo({top:0, behavior})
  setTitle()
  markSection()
}
// Smooth scrolling is limited to pointer navigation within the same document view.
// A new project, browser history and keyboard navigation always settle immediately.
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]')
  if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const local = !activeCase() && ['#work', '#contact', '#top'].includes(link.hash)
  const smooth = local && event.detail > 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches
  if (link.hash !== location.hash) history.pushState(null, '', link.hash)
  event.preventDefault()
  route(false, smooth ? 'smooth' : 'instant')
})

// Restore the originating card on browser Back, including a filtered grid.
$('#work').addEventListener('click', event => {
  const project = event.target.closest('.project')
  if (project && !event.metaKey && !event.ctrlKey && !event.shiftKey) {
    history.replaceState({project:project.hash}, '')
  }
})
window.addEventListener('hashchange', () => route(false))
window.addEventListener('scroll', markSection, {passive:true})
window.addEventListener('resize', markSection)
$('.cases').addEventListener('click', e => {
  if (e.target.closest('.return')) filterBy('all')
})
route(true)

const frame = $('.viewport')
const photo = $('.viewport img')
let shots = []
let index = 0
function showImage(position) {
  index = (position + shots.length) % shots.length
  const shot = shots[index]
  const img = shot.querySelector('img')
  frame.classList.remove('actual')
  photo.src = img.src
  photo.alt = img.alt
  $('#photo-title').textContent = img.alt
  $('.original').href = shot.href
  $('.controls span').textContent = (index + 1) + ' / ' + shots.length
  $('#zoom-toggle').setAttribute('aria-pressed', 'false')
}
for (const shot of all('.shot')) {
  shot.addEventListener('click', event => {
    if (!viewer.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    shots = [...shot.closest('article').querySelectorAll('.shot')]
    showImage(shots.indexOf(shot))
    viewer.showModal()
    $('#dismiss').focus()
  })
}
$('#dismiss').onclick = () => viewer.close()
$('#following').onclick = () => showImage(index + 1)
$('#previous').onclick = () => showImage(index - 1)
$('#zoom-toggle').onclick = photo.onclick = () => {
  const actual = frame.classList.toggle('actual')
  $('#zoom-toggle').setAttribute('aria-pressed', actual)
  frame.scrollTo((frame.scrollWidth - frame.clientWidth) / 2, 0)
}
viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close()
})
viewer.addEventListener('keydown', event => {
  if (frame.classList.contains('actual') || event.altKey) return
  if (event.key === 'ArrowLeft') showImage(index - 1)
  if (event.key === 'ArrowRight') showImage(index + 1)
})
document.addEventListener('keydown', () => root.classList.add('keyboard'))
document.addEventListener('pointerdown', () => root.classList.remove('keyboard'), {passive:true})
root.classList.add('ready')
