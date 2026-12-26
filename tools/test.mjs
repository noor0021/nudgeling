// Clicks through the landing page, every screen and every rule. Needs `npm run dev`.
// usage: npm test, or node tools/test.mjs <words or pattern> for some of them
import assert from 'node:assert/strict'
import { launch, SITE, URL } from './browser.mjs'

const KEY = 'nudgeling.v2'
const browser = await launch()
const tests = {}
const errors = []

/** The test clock also follows real time, so a busy computer may lose a few seconds. */
function near(got, want) {
  const s = (t) => t.split(':').reduce((m, x) => m * 60 + Number(x), 0)
  assert.ok(s(got) <= s(want) && s(got) >= s(want) - 6, `clock says ${got}, expected about ${want}`)
}

/** Runs in the page: window.level() is how loud the speakers are right now. */
function listenIn() {
  const connect = AudioNode.prototype.connect
  AudioNode.prototype.connect = function (to, ...rest) {
    if (to instanceof AudioDestinationNode) {
      if (window.ear?.context !== this.context) window.ear = new AnalyserNode(this.context, { fftSize: 2048 })
      connect.call(this, window.ear)
    }
    return connect.call(this, to, ...rest)
  }
  window.level = () => {
    if (!window.ear) return 0
    const d = new Float32Array(2048)
    window.ear.getFloatTimeDomainData(d)
    return Math.max(...d.map(Math.abs))
  }
}

async function open(name, { energy = 'Low', size = [1100, 920], url = URL, on = browser, ...opts } = {}) {
  const ctx = await on.newContext({ viewport: { width: size[0], height: size[1] }, ...opts })
  const p = await ctx.newPage()
  p.setDefaultTimeout(6000)
  p.on('pageerror', (e) => errors.push(`${name}: ${e.message}`))
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/AudioContext was not allowed/.test(m.text()) && errors.push(`${name}: ${m.text()}`))
  await p.clock.install({ time: new Date('2026-03-10T10:00:00') })
  await p.addInitScript(listenIn)
  await p.goto(url)
  const u = {
    p,
    tap: (label) => p.getByRole('button', { name: label, exact: typeof label === 'string' }).click(),
    see: (text) => p.getByText(text, { exact: typeof text === 'string' }).first().waitFor(),
    title: (t) => p.getByRole('heading', { level: 1, name: t, exact: true }).waitFor(),
    state: () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY),
    set: async (patch) => {
      await p.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k)), ...v })), [KEY, patch])
      await p.reload()
    },
    tasks: () => p.locator('.tasks').first().locator('.task-title').allTextContents(),
    nav: (label) => p.locator('.nav').getByRole('button', { name: label }).click(),
    clock: () => p.getByRole('timer').textContent().then((t) => t.trim()),
  }
  if (energy) await p.locator('.level', { hasText: energy }).click()
  return u
}

tests['energy decides how many tasks, once a day'] = async (n) => {
  for (const [level, count, title] of [['Low', 3, 'Three bones today'], ['Okay', 5, 'Five bones today'], ['High', 8, 'Eight bones today']]) {
    const u = await open(n, { energy: level })
    await u.title(title)
    assert.equal((await u.tasks()).length, count)
    await u.p.reload()
    await u.title(title)
    await u.tap('Next morning')
    await u.title('How’s your energy today?')
  }
}

tests['circle marks done and undone, survives refresh, gone next day'] = async (n) => {
  const u = await open(n)
  await u.tap('Read 2 pages: done')
  await u.p.reload()
  assert.equal(await u.p.getByRole('button', { name: 'Read 2 pages: done' }).getAttribute('aria-pressed'), 'true')
  assert.equal((await u.tasks()).length, 3)
  assert.equal((await u.state()).bones, 7)
  await u.tap('Next morning')
  await u.p.locator('.level', { hasText: 'Low' }).click()
  assert.deepEqual(await u.tasks(), ['Reply to one message', 'Fill your water bottle', 'Tidy one corner'])
}

tests['just 2 minutes: bone at once, timer survives refresh, one bone per day'] = async (n) => {
  const u = await open(n)
  await u.p.locator('.task-open').first().click()
  await u.see('Open your book to chapter 4')
  await u.tap('Start and fetch a bone')
  assert.equal((await u.state()).bones, 8)
  await u.p.clock.runFor(30_000)
  near(await u.clock(), '1:30')
  await u.p.reload()
  near(await u.clock(), '1:30')
  await u.tap('Back')
  await u.p.clock.runFor(20_000)
  await u.p.locator('.task-open').first().click()
  near(await u.clock(), '1:10')
  await u.p.clock.runFor(75_000)
  await u.see('That was 2 minutes')
  await u.tap('Keep going')
  near(await u.clock(), '2:00')
  await u.p.clock.runFor(121_000)
  await u.tap('Stop here, that is okay')
  await u.title('Three bones today')
  assert.equal((await u.state()).tasks[0].doneOn, undefined)
  await u.p.locator('.task-open').first().click()
  await u.tap('Start again')
  assert.equal((await u.state()).bones, 8, 'no second bone on the same day')
  await u.tap('I’m done')
  assert.ok((await u.state()).tasks[0].doneOn)
  await u.tap('Next morning')
  await u.p.locator('.level', { hasText: 'Low' }).click()
  await u.p.locator('.task-open').first().click()
  await u.tap('Start and fetch a bone')
  assert.equal((await u.state()).bones, 9)
}

tests['add, edit and delete a task'] = async (n) => {
  const u = await open(n)
  await u.tap('Add a task')
  await u.tap('Add it')
  await u.title('Add a task')
  await u.p.getByLabel('What is it?').fill('Email the tutor')
  await u.p.getByLabel(/First tiny step/).fill('Open your inbox and breathe')
  await u.tap('Add it')
  assert.equal((await u.tasks())[0], 'Email the tutor')
  await u.p.locator('.task-open').first().click()
  await u.see('Open your inbox and breathe')
  await u.tap('Edit')
  await u.p.getByLabel('What is it?').fill('Email the professor')
  await u.p.getByLabel(/First tiny step/).fill('')
  await u.tap('Save')
  await u.see('Get it in front of you')
  await u.p.reload()
  await u.tap('Edit')
  assert.equal(await u.p.getByLabel('What is it?').inputValue(), 'Email the professor')
  await u.tap('Delete this task')
  await u.tap('Keep it')
  await u.tap('Delete this task')
  await u.tap('Delete it')
  assert.equal((await u.tasks())[0], 'Read 2 pages')
}

tests['make it tiny opens the first unfinished task with a smaller step'] = async (n) => {
  const u = await open(n)
  await u.tap('Make it tiny')
  await u.see('Just open your book')
  await u.tap('Not now, that is okay')
  await u.tap('Read 2 pages: done')
  await u.tap('Make it tiny')
  await u.see('Just open the message')
  await u.p.reload()
  await u.see('Just open the message')
  await u.set({ tasks: [], route: { name: 'today' } })
  await u.see('Nothing is overdue.')
  await u.tap('Add one tiny task')
  await u.title('Add a task')
}

tests['resting tasks can be seen and opened'] = async (n) => {
  const u = await open(n)
  await u.see(/5 tasks are resting\. Nothing is overdue\./)
  await u.tap('See resting')
  assert.equal(await u.p.locator('.tasks-resting .task').count(), 5)
  await u.p.locator('.tasks-resting .task-open').last().click()
  await u.see('Put on your shoes')
}

tests['collection: 12 slots, kennel at 12, never resets'] = async (n) => {
  const u = await open(n)
  await u.nav('Bones')
  await u.see('5 more for a new kennel. Saved bones stay.')
  assert.equal(await u.p.locator('.slot').count(), 12)
  assert.equal(await u.p.locator('.slot.is-full').count(), 7)
  await u.set({ bones: 11, route: { name: 'today' } })
  await u.p.locator('.task-open').first().click()
  await u.tap('Start and fetch a bone')
  await u.tap('I’m done')
  await u.nav('Bones')
  await u.see('Biscuit has a new kennel. Saved bones stay.')
  await u.p.getByRole('img', { name: 'The new kennel' }).waitFor()
  await u.set({ bones: 13 })
  await u.see('bones and counting')
  assert.equal(await u.p.locator('.slot.is-full').count(), 12)
}

tests['safe corner note stays on this device'] = async (n) => {
  const u = await open(n)
  const sent = []
  u.p.on('request', (r) => r.method() !== 'GET' && sent.push(r.url()))
  await u.nav('Safe')
  await u.p.getByLabel('What’s on your mind?').fill('A long day.\nIt is okay.')
  await u.p.reload()
  assert.equal(await u.p.getByLabel('What’s on your mind?').inputValue(), 'A long day.\nIt is okay.')
  assert.deepEqual(sent, [])
}

tests['every toolbox tile opens its screen, and Back works'] = async (n) => {
  const u = await open(n)
  const go = { Music: 'Feeling down?', 'Focus timer': 'Focus time', 'Body double': 'Study buddy', 'Pick for me': 'Pick for me', 'Brain dump': 'Brain dump', Habits: 'Tiny habits', 'Welcome back': 'Good to see you', 'Make it tiny': 'Just 2 minutes', 'Safe Corner': 'Safe Corner' }
  for (const [tile, title] of Object.entries(go)) {
    await u.set({ route: { name: 'tools' } })
    await u.p.locator('.tile', { hasText: tile }).click()
    await u.title(title)
    await u.p.goBack()
    await u.title('Toolbox')
  }
}

tests['music plays, switches, pauses, and stops on leaving'] = async (n) => {
  const u = await open(n)
  const loud = () => u.p.waitForFunction(() => window.level() > 0.005, null, { polling: 50 })
  const silent = () => u.p.waitForFunction(() => window.level() < 0.00001, null, { polling: 50 })
  await u.nav('Tools')
  await u.p.locator('.tile', { hasText: 'Music' }).click()
  for (const t of ['Soft morning', 'Puppy steps', 'Rain on leaves']) {
    await u.p.getByRole('radio', { name: t }).click()
    await u.tap(`Play ${t}`)
    await loud()
    await u.tap(`Pause ${t}`)
    await silent()
  }
  await u.tap('Play Rain on leaves')
  await loud()
  await u.p.getByRole('radio', { name: 'Puppy steps' }).click()
  await u.p.getByRole('button', { name: 'Pause Puppy steps' }).waitFor()
  await loud()
  await u.nav('Today')
  await silent()
  await u.p.waitForTimeout(700)
  assert.ok((await u.p.evaluate(() => window.level())) < 0.00001, 'still silent after leaving')
  await u.set({ route: { name: 'down' } })
  await u.tap('Connect Spotify')
  await u.see(/Spotify is not in this prototype/)
}

tests['focus: start, pause, reset, break, refresh'] = async (n) => {
  const u = await open(n)
  await u.set({ route: { name: 'focus' } })
  await u.see('One thing: read 2 pages.')
  await u.tap('Start')
  await u.p.clock.runFor(60_000)
  near(await u.clock(), '24:00')
  await u.p.reload()
  near(await u.clock(), '24:00')
  await u.tap('Pause')
  const held = await u.clock()
  await u.p.clock.runFor(30_000)
  await u.p.reload()
  assert.equal(await u.clock(), held)
  await u.tap('Break 5')
  near(await u.clock(), '5:00')
  await u.p.clock.runFor(301_000)
  await u.see('Break is over, whenever you like.')
  await u.tap('Back to focus')
  assert.equal(await u.clock(), held)
  await u.tap('Reset')
  assert.equal(await u.clock(), '25:00')
  await u.tap('Start')
  await u.p.clock.fastForward(25 * 60_000 + 500)
  await u.see('25 minutes. That really counts.')
  await u.tap('Take a 5-minute break')
  await u.see('Break time. Biscuit is resting too.')
}

tests['brain dump: park, and do today'] = async (n) => {
  const u = await open(n)
  await u.set({ route: { name: 'dump' } })
  await u.tap('Park it')
  assert.equal((await u.state()).dumps.length, 2)
  await u.p.getByLabel('New thought').fill('Email the professor')
  await u.p.keyboard.press('Enter')
  await u.p.reload()
  assert.deepEqual(await u.p.locator('.thought span').allTextContents(), ['Email the professor', 'Buy a notebook', 'Call Dad'])
  await u.tap('Do today: Buy a notebook')
  await u.see('“Buy a notebook” is on today’s list.')
  await u.nav('Today')
  assert.equal((await u.tasks())[0], 'Buy a notebook')
}

tests['habits: tap when done, a new day is just a new day'] = async (n) => {
  const u = await open(n)
  await u.set({ route: { name: 'habits' } })
  await u.tap(/^Stretch/)
  await u.see(/2 of 4 today/)
  await u.p.reload()
  await u.see(/2 of 4 today/)
  await u.tap('Next morning')
  await u.p.locator('.level', { hasText: 'Okay' }).click()
  await u.set({ route: { name: 'habits' } })
  await u.see(/0 of 4 today. Every one counts/)
}

tests['study buddy timer'] = async (n) => {
  const u = await open(n)
  await u.set({ route: { name: 'buddy' } })
  await u.tap('Study together')
  await u.p.clock.runFor(90_000)
  near(await u.clock(), '23:30')
  await u.tap('Pause')
  await u.tap('Keep going')
  await u.tap('Reset')
  assert.equal(await u.clock(), '25:00')
  assert.ok(await u.p.getByRole('img', { name: /laptop/ }).isVisible())
}

tests['pick for me chooses from today, then starts it'] = async (n) => {
  const u = await open(n)
  await u.set({ route: { name: 'pick' } })
  await u.tap('Pick for me')
  const seen = new Set()
  for (let i = 0; i < 12; i++) {
    const t = await u.p.locator('.pick-card h2').textContent()
    seen.add(t)
    await u.tap('Pick again')
    assert.notEqual(await u.p.locator('.pick-card h2').textContent(), t)
  }
  assert.deepEqual([...seen].sort(), ['Fill your water bottle', 'Read 2 pages', 'Reply to one message'])
  await u.tap('Start this one')
  await u.title('Just 2 minutes')
}

tests['good to see you after 3 days, not after 2'] = async (n) => {
  const u = await open(n)
  await u.tap('Come back after 5 days')
  await u.title('Good to see you')
  await u.p.reload()
  await u.title('Good to see you')
  await u.tap('Just look at today')
  await u.title('How’s your energy today?')
  await u.p.locator('.level', { hasText: 'Low' }).click()
  await u.see(/Nothing is overdue/)
  await u.tap('Come back after 5 days')
  await u.tap('Try one tiny step')
  await u.see('Just open your book')
  for (const [days, title] of [[2, 'How’s your energy today?'], [3, 'Good to see you']]) {
    const v = await open(n)
    await v.p.clock.setFixedTime(new Date(`2026-03-${10 + days}T09:00:00`))
    await v.p.reload()
    await v.title(title)
  }
  await u.tap('Start over')
  await u.title('How’s your energy today?')
  assert.equal((await u.state()).bones, 7)
}

tests['broken saved data falls back to the sample day'] = async (n) => {
  const u = await open(n)
  await u.p.evaluate((k) => localStorage.setItem(k, '{oops'), KEY)
  await u.p.reload()
  await u.title('How’s your energy today?')
}

tests['reduced motion stops every animation'] = async (n) => {
  const count = (u) => u.p.evaluate(() => document.getAnimations().length)
  assert.ok((await count(await open(n))) > 0)
  assert.equal(await count(await open(n, { reducedMotion: 'reduce' })), 0)
}

/* ---------- responsive: every screen at every size ---------- */
const SIZES = [
  [320, 568], [360, 640], [375, 553], [390, 664], [390, 844], [430, 932], // phones
  [667, 375], [844, 390], [932, 430], // phones on their side
  [600, 960], [768, 1024], [820, 1180], // tablets
  [900, 600], [1024, 768], [1180, 820], [1280, 640], [1440, 900], [1920, 1080], [2560, 1440], // wide
]
const SCREENS = ['energy', 'today', 'today-high', 'just2', 'just2-run', 'just2-end', 'form', 'bones', 'safe', 'tools', 'down', 'focus', 'dump', 'habits', 'buddy', 'pick', 'welcome']
for (const size of SIZES) {
  tests[`layout at ${size.join('x')}`] = async (n) => {
    const u = await open(n, { size, reducedMotion: 'reduce' })
    const base = await u.state()
    const day = base.energy.day
    for (const name of SCREENS) {
      const session = { taskId: 't1', tiny: false, day }
      const [route, extra] = {
        energy: [{ name: 'today' }, { energy: null }],
        'today-high': [{ name: 'today' }, { energy: { day, level: 'high' } }],
        just2: [{ name: 'just2', id: 't1' }, {}],
        'just2-run': [{ name: 'just2', id: 't1' }, { session, timers: { two: { endsAt: Date.parse('2026-03-10T10:01:58'), remaining: 0 } } }],
        'just2-end': [{ name: 'just2', id: 't1' }, { session, timers: { two: { endsAt: 1, remaining: 0 } } }],
        form: [{ name: 'taskform', id: 't1' }, {}],
      }[name] ?? [{ name }, {}]
      await u.set({ ...base, route, ...extra })
      await u.p.locator('h1').waitFor()
      const problems = await u.p.evaluate((mustShow) => {
        const out = []
        const phone = document.querySelector('.app')
        const page = document.querySelector('.page')
        const P = phone.getBoundingClientRect()
        const edge = phone.clientLeft
        if (document.documentElement.scrollWidth > innerWidth) out.push('page scrolls sideways')
        if (page.scrollWidth > page.clientWidth) out.push('screen scrolls sideways')
        if (P.width !== innerWidth || P.height !== innerHeight) out.push('app does not fill the window')
        for (const h of page.querySelectorAll('.hill')) {
          const b = h.getBoundingClientRect()
          if (b.width && (b.left > 0 || b.right < innerWidth)) out.push('hills stop short of the edge')
        }
        const box = (e) => e.getBoundingClientRect()
        const hit = (a, b, slack = 0) => a.left < b.right - slack && b.left < a.right - slack && a.top < b.bottom - slack && b.top < a.bottom - slack
        const bar = document.querySelector('.nav')?.getBoundingClientRect()
        const navBelow = bar && bar.top > innerHeight / 2
        const navTop = navBelow ? bar.top : P.bottom
        for (const b of mustShow ? page.querySelectorAll('.level, .btn-primary') : [])
          if (box(b).bottom > navTop) out.push(`needs a scroll: ${b.textContent}`)
        const words = []
        const w = document.createTreeWalker(page, NodeFilter.SHOW_TEXT)
        while (w.nextNode()) {
          if (!w.currentNode.data.trim()) continue
          const r = document.createRange()
          r.selectNodeContents(w.currentNode)
          for (const rect of r.getClientRects()) words.push([w.currentNode.data, rect])
        }
        for (const [t, r] of words) if (r.left < P.left + edge || r.right > P.right - edge) out.push(`cut off: ${t}`)
        const controls = [...page.querySelectorAll('button, input, textarea')]
        for (const b of page.querySelectorAll('button')) {
          if (b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1) out.push(`text spills: ${b.textContent}`)
          if (box(b).height < 43.5) out.push(`small target: ${b.textContent}`)
        }
        for (let i = 0; i < controls.length; i++)
          for (let j = i + 1; j < controls.length; j++)
            if (hit(box(controls[i]), box(controls[j]), 0.6)) out.push(`overlap: ${controls[i].textContent} / ${controls[j].textContent}`)
        for (const dog of page.querySelectorAll('.puppy, .tile-puppy svg')) {
          for (const [t, r] of words) if (hit(box(dog), r, 2)) out.push(`Biscuit covers: ${t}`)
          for (const c of controls) if (hit(box(dog), box(c), 3)) out.push(`Biscuit touches: ${c.textContent}`)
        }
        const sun = page.querySelector('.sun')
        if (sun) {
          const s = box(sun), cx = s.left + s.width / 2, cy = s.top + s.height / 2
          for (const [t, r] of words) {
            // ignore the empty line space above capital letters
            const top = r.top + r.height * 0.22
            const dx = Math.max(r.left - cx, 0, cx - r.right), dy = Math.max(top - cy, 0, cy - r.bottom)
            if (Math.hypot(dx, dy) < s.width / 2 - 1) out.push(`sun touches: ${t}`)
          }
        }
        // Nav, name and demo buttons must not sit on top of the page, before or after scrolling.
        const extras = [...document.querySelectorAll('.brand, .nav, .demo button')].filter((e) => box(e).width)
        for (const e of extras) {
          for (const [t, r] of words) if (e.className !== 'nav' && hit(box(e), r, 1)) out.push(`${e.textContent} covers: ${t}`)
          for (const o of extras) if (o !== e && hit(box(e), box(o))) out.push(`${e.textContent} / ${o.textContent} overlap`)
          for (const dog of page.querySelectorAll('.puppy')) if (!(navBelow && e.className === 'nav') && box(dog).width && hit(box(e), box(dog), 2)) out.push(`${e.textContent} covers Biscuit`)
        }
        page.scrollTop = 1e6
        const nav = document.querySelector('.nav')
        const last = [...page.querySelectorAll('.page-inner > :not(.stage, .sun, .nav-space)')].at(-1)
        if (box(last).bottom > innerHeight + 1) out.push('the end cannot be reached by scrolling')
        if (navBelow) for (const c of [...controls, ...page.querySelectorAll('p')]) if (c.textContent + c.id && hit(box(c), box(nav), 1)) out.push(`nav covers: ${c.textContent || c.id}`)
        return out
        // The main action shows without scrolling, even with a phone browser's bars taking space.
      }, (size[1] >= 640 || size[0] >= 840) && !['today-high', 'form'].includes(name) && !(size[1] < 450 && name === 'today'))
      assert.deepEqual(problems, [], `${name} at ${size.join('x')}`)
    }
  }
}

/* ---------- landing page ---------- */
const landing = (n, opts) => open(n, { url: SITE, energy: null, ...opts })

tests['landing: opens the app, and is not itself a visit'] = async (n) => {
  const u = await open(n)
  const before = await u.state()
  await u.p.clock.setFixedTime(new Date('2026-03-15T09:00:00'))
  await u.p.goto(SITE)
  await u.title('Nudgeling')
  assert.deepEqual(await u.state(), before)
  assert.equal(await u.p.getByRole('link', { name: 'Open Nudgeling' }).count(), 2)
  await u.p.getByRole('link', { name: 'Open Nudgeling' }).last().click()
  await u.title('Good to see you')
  assert.equal(u.p.url(), URL)
  await u.p.goBack()
  await u.title('Nudgeling')
}

/** What the visitor can see of Biscuit, sampled every frame of the arrival. */
const watch = (p) => p.evaluate(() => new Promise((done) => {
  const q = (s) => document.querySelector(s)
  const seen = (s) => getComputedStyle(q(s)).visibility === 'visible'
  const alpha = (s) => Number(getComputedStyle(q(s)).opacity)
  const frames = []
  const from = performance.now()
  const look = () => {
    const word = q('h1').getBoundingClientRect(), dog = q('.seat').getBoundingClientRect()
    frames.push({
      word: alpha('h1') && [...document.querySelectorAll('h1 span')].every((l) => l.getBoundingClientRect().height > word.height * 0.95),
      dog: alpha('.seat') > 0 && dog.left < innerWidth, gap: dog.left - word.right, running: seen('.seat .as-run'),
      woof: alpha('.woof') > 0.9, mouth: alpha('.seat .as-run .biscuit-bark') > 0.9, sound: window.level(),
      sitting: seen('.seat .as-sit'), tongue: alpha('.seat .as-sit .biscuit-tongue') > 0.9, more: alpha('.hero-words'),
    })
    if (performance.now() - from < 4600) requestAnimationFrame(look)
    else done(frames)
  }
  look()
}))

const withSound = await launch(['--autoplay-policy=no-user-gesture-required'])
const noSound = await launch(['--autoplay-policy=document-user-activation-required'])

tests['landing: the name, then Biscuit runs in, barks, and sits by it with tongue out'] = async (n) => {
  for (const [on, aloud] of [[withSound, true], [noSound, false]]) {
    const u = await landing(n, { on })
    const f = await watch(u.p)
    const first = (test) => f.findIndex(test)
    const order = [
      ['the whole name shows', first((x) => x.word)],
      ['Biscuit appears', first((x) => x.dog)],
      ['Biscuit reaches the name', first((x) => x.dog && x.gap < 20)],
      ['Biscuit barks', first((x) => x.woof && x.mouth && x.running)],
      ['Biscuit sits', first((x) => x.sitting && x.dog && x.gap < 20)],
    ]
    for (const [i, [what, at]] of order.entries()) {
      assert.ok(at >= 0, `never happened: ${what}`)
      if (i) assert.ok(at > order[i - 1][1], `${what} before: ${order[i - 1][0]}`)
    }
    assert.ok(!f.some((x) => x.running && x.sitting), 'one Biscuit at a time')
    const end = f.at(-1)
    assert.ok(end.sitting && end.tongue && !end.running && !end.woof && end.more === 1, JSON.stringify(end))
    const noisy = f.filter((x) => x.sound > 0.02)
    assert.equal(noisy.length > 0, aloud, aloud ? 'bark is heard' : 'silent until a click')
    if (aloud) assert.ok(noisy.every((x) => x.woof || x.running), 'heard while barking')
    else {
      await u.p.locator('.lead').click() // the first click anywhere up here
      await u.p.waitForFunction(() => window.level() > 0.02, null, { polling: 20 })
    }
    await u.p.locator('.is-barking').waitFor({ state: 'detached' })
    await u.p.waitForFunction(() => window.level() < 0.0001, null, { polling: 20 })
    await u.p.locator('.lead').click()
    await u.p.waitForTimeout(400)
    assert.equal(await u.p.locator('.is-barking').count(), 0, 'barks by itself only once')
    await u.tap('Hear Biscuit bark')
    await u.p.waitForFunction(() => window.level() > 0.02, null, { polling: 20 })
    await u.p.locator('.is-barking').waitFor()
  }
}

tests['landing: scrolling or a key skips the arrival, reduced motion never plays it'] = async (n) => {
  const u = await landing(n)
  await u.p.locator('.is-arriving').waitFor()
  await u.p.mouse.wheel(0, 300)
  await u.p.locator('.hero.is-here').waitFor({ timeout: 1000 })
  assert.equal(await u.p.locator('.hero-words').evaluate((e) => getComputedStyle(e).opacity), '1')
  const v = await landing(n, { reducedMotion: 'reduce' })
  await v.p.locator('.hero.is-here').waitFor({ timeout: 1000 })
  assert.equal(await v.p.evaluate(() => document.getAnimations().length), 0)
  assert.ok(await v.p.locator('.seat .as-sit').isVisible())
}

tests['landing: starting fetches the bone'] = async (n) => {
  const shown = (u, c) => u.p.locator(c).evaluate((e) => getComputedStyle(e).opacity)
  for (const reducedMotion of ['reduce', 'no-preference']) {
    const u = await landing(n, { reducedMotion })
    await u.see('Starting earns the bone.')
    assert.deepEqual([await shown(u, '.dog-bone'), await shown(u, '.grass-bone')], ['0', '1'])
    await u.tap('Start and fetch a bone')
    await u.see('You started. That earned the bone.')
    if (reducedMotion !== 'reduce') {
      assert.equal(await shown(u, '.dog-bone'), '0', 'still on the grass while Biscuit runs')
      await u.p.locator('.dog').evaluate((e) => Promise.all(e.getAnimations().map((a) => a.finished)))
    }
    assert.deepEqual([await shown(u, '.dog-bone'), await shown(u, '.grass-bone')], ['1', '0'])
    await u.tap('Fetch another bone')
  }
}

tests['landing: energy sets the list'] = async (n) => {
  const u = await landing(n)
  for (const [level, count, title, line] of [['High', 8, 'Eight bones today', 'Nothing is overdue.'], ['Okay', 5, 'Five bones today', /3 tasks are resting/], ['Low', 3, 'Three bones today', /5 tasks are resting/]]) {
    await u.tap(level)
    await u.p.getByRole('heading', { name: title }).waitFor()
    await u.see(line)
    assert.equal(await u.p.locator('.day-task:not(.is-resting)').count(), count)
  }
}

for (const size of SIZES) {
  tests[`landing layout at ${size.join('x')}`] = async (n) => {
    const u = await landing(n, { size, reducedMotion: 'reduce' })
    await u.p.evaluate(() => document.fonts.ready)
    await u.p.locator('.hero.is-here').waitFor()
    for (const moment of ['at rest', 'barking', 'at the bone']) {
      if (moment === 'barking') await u.tap('Hear Biscuit bark')
      if (moment === 'at the bone') {
        await u.p.locator('.is-barking').waitFor({ state: 'detached' })
        await u.p.emulateMedia({ reducedMotion: 'no-preference' })
        await u.tap('Start and fetch a bone')
        await u.p.evaluate(() => {
          for (const a of document.getAnimations()) {
            a.pause()
            if (document.querySelector('.field').contains(a.effect.target)) a.currentTime = 1250
          }
        })
      }
      const problems = await u.p.evaluate(() => {
        scrollTo(0, 0)
        const out = []
        const box = (e) => e.getBoundingClientRect()
        const hit = (a, b, slack = 0) => a.left < b.right - slack && b.left < a.right - slack && a.top < b.bottom - slack && b.top < a.bottom - slack
        const visible = (e) => box(e).width && getComputedStyle(e).visibility === 'visible' && getComputedStyle(e).opacity !== '0'
        if (document.documentElement.scrollWidth > innerWidth) out.push('page scrolls sideways')
        const words = []
        const w = document.createTreeWalker(document.querySelector('#root'), NodeFilter.SHOW_TEXT)
        while (w.nextNode()) {
          const el = w.currentNode.parentElement
          if (!visible(el)) continue
          const r = document.createRange()
          r.selectNodeContents(w.currentNode)
          for (const rect of r.getClientRects()) words.push([w.currentNode.data, rect, el])
        }
        for (const [t, r] of words) if (r.left < 16 || r.right > innerWidth - 16) out.push(`cut off: ${t}`)
        const controls = [...document.querySelectorAll('button, a')]
        for (const c of controls) {
          if (c.matches('.btn, .level') && c.scrollWidth > c.clientWidth + 1) out.push(`text spills: ${c.textContent}`)
          if (box(c).height < 43.5) out.push(`small target: ${c.textContent}`)
        }
        if (box(document.querySelector('.hero .btn')).bottom > innerHeight) out.push('hero button needs a scroll')
        const boxes = [...controls.filter((c) => !c.matches('.seat')), ...document.querySelectorAll('.day-task:not(.is-resting), .helper, .shrink li:last-child')]
        const art = [...document.querySelectorAll('.biscuit, .grass-bone, .home-cast > svg, .woof')].filter(visible)
        for (const a of art) {
          const name = a.getAttribute('class') ?? 'kennel'
          for (const [t, r, el] of words) if (!(a.closest('.seat') && el.closest('.seat')) && hit(box(a), r, 2)) out.push(`${name} covers: ${t}`)
          for (const c of boxes) if (hit(box(a), box(c), 2)) out.push(`${name} touches: ${c.textContent}`)
          if (box(a).left < 0 || box(a).right > innerWidth) out.push(`${name} leaves the page`)
          for (let e = a.parentElement; e; e = e.parentElement)
            if (getComputedStyle(e).overflowY !== 'visible' && e !== document.body && (box(a).top < box(e).top - 1 || box(a).bottom > box(e).bottom + 1)) out.push(`${name} is cut off by ${e.className}`)
        }
        const s = box(document.querySelector('.sun')), cx = s.left + s.width / 2, cy = s.top + s.height / 2
        if (s.top < 0) out.push('sun is cut off')
        for (const r of [...words.map((x) => x[1]), ...art.map(box)]) {
          const dx = Math.max(r.left - cx, 0, cx - r.right), dy = Math.max(r.top + r.height * 0.22 - cy, 0, cy - r.bottom)
          if (Math.hypot(dx, dy) < s.width / 2 - 1) out.push('sun touches something')
        }
        return [...new Set(out)]
      })
      assert.deepEqual(problems, [], `${size.join('x')} ${moment}`)
    }
  }
}

/* ---------- run, a few at a time ---------- */
const only = process.argv[2]
const queue = Object.entries(tests).filter(([n]) => !only || new RegExp(only).test(n))
const total = queue.length
let failed = 0
await Promise.all(
  Array.from({ length: 5 }, async () => {
    for (let job; (job = queue.shift()); ) {
      const [name, fn] = job
      try {
        await fn(name)
        console.log(`ok    ${name}`)
      } catch (e) {
        failed++
        console.log(`FAIL  ${name}\n      ${String(e.message).split('\n').slice(0, 14).join('\n      ')}`)
      }
    }
  }),
)
await Promise.all([browser, withSound, noSound].map((b) => b.close()))
if (errors.length) console.log(`\nconsole errors:\n${[...new Set(errors)].join('\n')}`)
console.log(`\n${total - failed}/${total} passed, ${errors.length} console errors`)
process.exit(failed || errors.length ? 1 : 0)
