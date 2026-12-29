const mascot = document.querySelector('#mascot')
const laptopMascot = document.querySelector('#laptop-mascot')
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
  laptopMascot.setAttribute('aria-label',lang === 'pl' ? 'Zmień minę' : 'Change expression')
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

// Update the SVG attribute directly so the drawing also moves in Safari.
const underline = document.querySelector('h1 span path')
const scribbles = [
  underline.getAttribute('d'),
  'M5 24Q119 3 291 5Q154 13 40 30Q164 15 278 20',
  'M3 27Q105 0 296 8Q141 10 47 32Q176 12 270 17',
  'M6 28Q127 -2 287 7Q162 14 51 30Q153 11 283 19',
  'M7 25Q114 4 293 6Q149 12 42 29Q169 16 276 19',
  'M4 28Q111 1 295 9Q157 10 45 31Q173 12 272 16',
  'M4 23Q96 5 296 4Q134 15 37 29Q182 11 266 21',
  'M3 25Q116 2 290 6Q144 13 39 32Q167 14 279 18'
]
let scribbleTimer
function animateUnderline() {
  clearInterval(scribbleTimer)
  let frame = 0
  underline.setAttribute('d', scribbles[frame])
  if (reduced.matches || document.hidden) return
  scribbleTimer = setInterval(() => {
    if (document.body.classList.contains('erm')) return
    frame = (frame + 1) % scribbles.length
    underline.setAttribute('d', scribbles[frame])
  }, 1600 / 3)
}
reduced.addEventListener('change', animateUnderline)
document.addEventListener('visibilitychange', animateUnderline)
animateUnderline()

function tiltTags(list) {
  let sign = Math.random() < .5 ? 1 : -1
  for (const tag of list.children) {
    tag.style.setProperty('--tilt', sign * (1.5 + Math.random() * 4) + 'deg')
    tag.style.setProperty('--beat', (3 + Math.random() * 2) + 's')
    tag.style.setProperty('--phase', -Math.random() * 5 + 's')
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
let mailAngle = (Math.random() < .5 ? -1 : 1) * (2.1 + Math.random() * 1.9)
email.style.setProperty('--angle', mailAngle + 'deg')
email.addEventListener('animationiteration', event => {
  if (event.animationName !== 'email-jitter' || document.body.classList.contains('erm')) return
  const inward = Math.random() < .65
  const step = inward ? 1 + Math.random() * 1.6 : .5 + Math.random() * 1.5
  const delta = inward || Math.abs(mailAngle) + step > 5 ? -step : step
  const next = mailAngle + Math.sign(mailAngle) * delta
  // Toss a coin only when the next tilt would be too close to level.
  mailAngle = Math.abs(next) <= 1
    ? (Math.random() < .5 ? -1 : 1) * (2.1 + Math.random() * 1.9)
    : next
  email.style.setProperty('--angle', mailAngle + 'deg')
  email.style.setProperty('--offset', Math.floor(Math.random() * 3) - 1 + 'px')
})

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const loader = () => {
  const img = new Image()
  img.src = 'assets/loading.svg'
  img.className = 'loader'
  img.alt = language === 'pl' ? 'Wczytywanie' : 'Loading'
  return img
}

// Each entry has one chance, even when it contains multiple poses.
const expressions = [
  {poses: ['assets/mascot_XD.svg'], ids: ['path7','path8','path13'], xd: true},
  {poses: ['assets/mascot_wink.svg'], ids: ['path2','path11','path12']},
  {poses: ['assets/mascot_mischevious.svg'], ids: ['path10','path11','path12'], brows: ['path3','path4']},
  {poses: ['assets/mascot.svg'], ids: ['path10','path11','path12'], closedEyes: true},
  {poses: ['assets/mascot_erm1.svg','assets/mascot_erm2.svg'], ids: ['path10','path11','path4']}
]
async function artwork(url) {
  const response = await fetch(url)
  if (!response.ok) throw Error(response.status)
  return new DOMParser().parseFromString(await response.text(), 'image/svg+xml').documentElement
}

function shape(path) {
  const length = path.getTotalLength()
  return {
    d: path.getAttribute('d'),
    width: parseFloat(path.style.strokeWidth),
    points: Array.from({length: 81}, (_, i) => path.getPointAtLength(length * i / 80))
  }
}

async function loadFace({poses, ids, xd, closedEyes, brows = []}) {
  const [svg, ...faces] = await Promise.all(['assets/mascot.svg', ...poses].map(artwork))
  svg.setAttribute('aria-hidden', 'true')
  if (closedEyes) {
    // The smiling eyes from the wave, in the resting mascot's coordinates.
    faces[0].querySelector('#path10').setAttribute('d', 'M205 196 C215 182.09 222 167.11 231 158.55 C233 168.18 234 185.3 236 200.28')
    faces[0].querySelector('#path11').setAttribute('d', 'M297 213 C306 201.23 319 185.18 326 179.83 C331 184.11 331 208.72 333 223.7')
  }
  const eyebrows = brows.map(id => faces[0].querySelector('#' + id))
  svg.append(...eyebrows)
  const features = ['path10','path11','path12'].map((id,i) => {
    const path = svg.querySelector('#' + id)
    const shapes = [shape(path), ...faces.map(face => shape(face.querySelector('#' + ids[i])))]
    const shift = xd && [[1,21],[-52,23]][i]
    return {path, shapes, shift}
  })
  return {svg, draw(from, to, progress) {
    for (const brow of eyebrows) brow.style.opacity = from ? 1-progress : progress
    for (const {path, shapes, shift} of features) {
      const start = shapes[from], end = shapes[to]
      if (start.d === end.d) continue
      const travel = shift ? Math.min(1, progress/.42) : 0
      const morph = xd ? Math.max(0, (progress-.36)/.64) : progress
      const mix = (a,b) => a + (b-a)*morph
      const [dx,dy] = shift || [0,0]
      const d = progress === 0 ? start.d : progress === 1 ? end.d :
        'M' + start.points.map(({x,y},i) =>
          mix(x+dx*travel,end.points[i].x) + ' ' + mix(y+dy*travel,end.points[i].y)).join('L')
      path.setAttribute('d', d)
      path.style.strokeWidth = mix(start.width,end.width)
    }
  }}
}

let reacting = false
laptopMascot.onclick = async () => {
  if (reacting) return
  reacting = true
  const choice = expressions[Math.floor(Math.random()*expressions.length)]
  const illustration = laptopMascot.querySelector('span')
  const isErm = choice.poses.length === 2
  if (isErm) document.body.classList.add('erm')
  try {
    choice.face ??= await loadFace(choice)
    const {svg, draw} = choice.face
    illustration.replaceChildren(svg)
    const transition = (from, to, duration = 295, reverse = false) => new Promise(resolve => {
      const began = performance.now()
      function step(now) {
        const t = reduced.matches ? 1 : Math.min(1, (now-began)/duration)
        const progress = from === 1 && to === 2 ? t*t*(6-8*t+3*t*t) : t*t*(3-2*t)
        draw(from, to, reverse ? 1-progress : progress)
        if (t < 1) requestAnimationFrame(step)
        else resolve()
      }
      step(began)
    })
    await transition(0, 1)
    if (isErm) {
      await sleep(450)
      await transition(1, 2, 1600)
      await sleep(600)
    } else {
      await sleep(1400)
    }
    await transition(0, choice.poses.length, 295, true)
    if (isErm && !reduced.matches) {
      await sleep(200)
      const sway = illustration.getAnimations()[0]
      if (sway) {
        const beat = sway.effect.getTiming().duration / 2
        sway.currentTime = (Math.floor(sway.currentTime / beat) + 1) * beat
      }
    }
  } catch {
    console.warn('Could not load expression')
  } finally {
    document.body.classList.remove('erm')
    reacting = false
  }
}

let waving = false
mascot.onclick = async () => {
  if (waving || reduced.matches) return
  waving = true
  const wave = new Image()
  wave.className = 'wave'
  wave.alt = ''
  let url
  try {
    const response = await fetch('assets/mascot-wave.svg', {cache: 'no-cache'})
    if (!response.ok) throw Error(response.status)
    url = URL.createObjectURL(await response.blob())
    wave.src = url
    await wave.decode()
    // The SVG holds its last frame. Only replace it when replaying.
    mascot.replaceChildren(wave)
    await sleep(2350)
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
