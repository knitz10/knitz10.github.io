const mascot = document.querySelector('#mascot')
const list = document.querySelector('#projects')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const switches = document.querySelectorAll('.languages button')
const localized = new Map()
let language
function translate(node, value) {
  if (typeof value === 'string') node.textContent = value
  else if (value) {
    localized.set(node,value)
    node.textContent = value[language] ?? value.pl ?? value.en
  }
}
function selectLanguage(lang) {
  language = lang
  document.documentElement.lang = lang
  for (const button of switches) button.setAttribute('aria-pressed',button.lang === lang)
  for (const [node,value] of localized) translate(node,value)
  mascot.title = lang === 'pl' ? 'Przywitaj się' : 'Say hi'
  mascot.setAttribute('aria-label',mascot.title)
  try { localStorage.setItem('language',lang) } catch {}
}
for (const node of document.querySelectorAll('[data-en]')) {
  localized.set(node,{pl:node.textContent,en:node.dataset.en})
}
for (const button of switches) button.onclick = () => selectLanguage(button.lang)
try { language = localStorage.getItem('language') } catch {}
if (!['pl','en'].includes(language)) {
  const preferred = navigator.languages?.[0] || navigator.language || 'pl'
  language = /^pl(-|_|$)/i.test(preferred) ? 'pl' : 'en'
}
selectLanguage(language)

function tiltTags(list) {
  let sign = Math.random() < .5 ? 1 : -1
  for (const tag of list.children) {
    tag.style.setProperty('--tilt', sign * (1.5 + Math.random() * 4) + 'deg')
    sign *= -1
  }
}
tiltTags(document.querySelector('.traits'))

const email = document.querySelector('.email')
if (window.publicEmail) {
  email.href = 'mailto:' + window.publicEmail
  email.querySelector('span').append(window.publicEmail)
  email.hidden = false
}
let direction = Math.random() < .5 ? -1 : 1
function tilt() {
  email.style.setProperty('--angle', direction * (2 + Math.random() * 4) + 'deg')
}
tilt()
email.addEventListener('pointerenter', event => {
  if (event.buttons || event.pointerType === 'touch') return
  direction *= -1
  tilt()
})
const cancelPress = () => email.classList.remove('pressed')
email.addEventListener('pointerdown', event => {
  if (event.isPrimary && event.button === 0) email.classList.add('pressed')
})
for (const type of ['pointerleave', 'pointercancel', 'dragstart']) {
  email.addEventListener(type, cancelPress)
}
window.addEventListener('blur', cancelPress)
window.addEventListener('pointerup', cancelPress, true)
email.addEventListener('click', () => {
  cancelPress()
  email.classList.toggle('inverted')
})

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const loader = () => {
  const img = new Image()
  img.src = 'assets/loading.svg'
  img.className = 'loader'
  img.alt = language === 'pl' ? 'Wczytywanie' : 'Loading'
  return img
}

let waving = false
mascot.onclick = async () => {
  if (waving || reduced.matches) return
  waving = true
  const wave = new Image()
  let url
  try {
    const response = await fetch("assets/mascot-wave.svg")
    if (!response.ok) throw Error(response.status)
    url = URL.createObjectURL(await response.blob())
    wave.src = url
    await wave.decode()
    const original = mascot.querySelector("img")
    original.replaceWith(wave)
    await sleep(2350)
    wave.replaceWith(original)
  } catch {
    console.warn("Could not load mascot wave")
  } finally {
    if (url) URL.revokeObjectURL(url)
    waving = false
  }
}

async function json(url) {
  const response = await fetch(url, {cache: 'no-cache', signal: AbortSignal.timeout(5000)})
  if (!response.ok) throw Error(response.status)
  return response.json()
}

function webURL(value) {
  if (!value) return
  try {
    const url = new URL(value, document.baseURI)
    if (['http:', 'https:'].includes(url.protocol)) return url.href
  } catch {}
}

async function project(item) {
  let data = {}
  if (item.source === 'github') {
    data = await json('https://api.github.com/repos/' + item.repo).catch(() => ({}))
  }
  const link = webURL(item.url ?? data.html_url ??
    (item.repo && 'https://github.com/' + item.repo))
  const card = document.createElement(link ? 'a' : 'div')
  card.className = 'project'
  if (link) card.href = link
  const image = webURL(item.image?.path && item.repo
    ? 'https://raw.githubusercontent.com/' + item.repo + '/' +
      (item.image.ref || data.default_branch || 'HEAD') + '/' + item.image.path
    : item.image)
  if (image) {
    const img = new Image()
    img.alt = ''
    img.onerror = () => img.remove()
    img.src = image
    card.append(img)
  }
  const body = document.createElement('div')
  const title = document.createElement('b')
  translate(title,item.title ?? data.name ?? item.repo?.split('/').pop())
  body.append(title)
  const description = item.description ?? data.description
  if (description) {
    const p = document.createElement('p')
    translate(p,description)
    body.append(p)
  }
  const topics = item.topics ?? data.topics ?? item.fallbackTopics
  if (topics?.length) {
    const tags = document.createElement('ul')
    tags.className = 'topics'
    for (const topic of topics) {
      const tag = document.createElement('li')
      tag.textContent = topic
      tags.append(tag)
    }
    tiltTags(tags)
    body.append(tags)
  }
  card.append(body)
  if (link) {
    const arrow = document.createElement('i')
    arrow.className = 'out'
    arrow.setAttribute('aria-hidden','true')
    card.append(arrow)
  }
  return card
}

async function projects() {
  list.replaceChildren(loader())
  try {
    const items = await json('projects.json')
    const cards = await Promise.all(items.map(project))
    list.replaceChildren(...cards)
  } catch { translate(list,{pl:'Nie udało się wczytać projektów. Zajrzyj na GitHuba.',en:'Couldn’t load projects. Try the GitHub link above.'}) }
}

async function intro(ready) {
  if (reduced.matches) return
  try { if (localStorage.getItem('metMascot')) return } catch {}
  const overlay = document.createElement('div')
  overlay.className = 'intro'
  overlay.innerHTML = '<div><img src="assets/mascot.svg" alt="" style="opacity:0"></div>'
  const box = overlay.firstChild
  const face = box.firstChild
  document.body.append(overlay)
  try {
    const source = await fetch('assets/loading.svg',{signal:AbortSignal.timeout(2000)})
    const outline = new DOMParser().parseFromString(await source.text(),'image/svg+xml').documentElement
    for (const animation of outline.querySelectorAll('animate')) {
      animation.setAttribute('dur', '2.3s')
      animation.setAttribute('keyTimes', '0;0.39;0.43;0.81;1')
    }
    box.prepend(outline)
    outline.setCurrentTime(0)
    await Promise.all([ready, face.decode()])
    const cycle = outline.querySelector('animate').getSimpleDuration()
    while (outline.getCurrentTime() % cycle < cycle * .75) {
      await new Promise(requestAnimationFrame)
    }
    const fade = face.animate([{opacity:0},{opacity:1}], {
      duration:480, easing:'ease-in-out', fill:'forwards'
    })
    while (outline.getCurrentTime() % cycle < cycle * .81) {
      await new Promise(requestAnimationFrame)
    }
    outline.pauseAnimations()
    await fade.finished
    outline.remove()
    await sleep(80)
    const a = box.getBoundingClientRect()
    const b = mascot.getBoundingClientRect()
    mascot.style.opacity = 0
    overlay.animate([{background:'white'},{background:'transparent'}],{duration:400,fill:'forwards'})
    const transform = `translate(${b.x-a.x}px,${b.y-a.y}px) scale(${b.width/a.width})`
    await box.animate([{transform:'none'},{transform}],{duration:780,easing:'ease-in-out',fill:'forwards'}).finished
    try { localStorage.setItem('metMascot','1') } catch {}
  } finally {
    mascot.style.opacity = ''
    overlay.remove()
  }
}
intro(projects()).catch(console.warn)
