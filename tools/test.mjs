// Clicks through the landing page, every screen and every rule. Needs `npm run dev`.
// usage: npm test, or node tools/test.mjs <words or pattern> for some of them
//        PART=1/3 runs every third test, so three terminals can share the work. WORKERS=5 is how many at once.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { APP, launch, SITE, URL } from './browser.mjs'

const DEMO_KEY = 'nudgeling.demo'
const REAL_KEY = 'nudgeling.v2'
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

async function open(name, { energy = 'Low', size = [1100, 920], url = URL, on = browser, saved, loud = true, greet = false, tour = false, ...opts } = {}) {
  const KEY = url === URL ? DEMO_KEY : REAL_KEY
  const ctx = await on.newContext({ viewport: { width: size[0], height: size[1] }, ...opts })
  const p = await ctx.newPage()
  p.setDefaultTimeout(6000)
  if (loud) p.on('pageerror', (e) => errors.push(`${name}: ${e.message}`))
  if (loud) p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/AudioContext was not allowed/.test(m.text()) && errors.push(`${name}: ${m.text()}`))
  await p.clock.install({ time: new Date('2026-03-10T10:00:00') })
  await p.addInitScript(listenIn)
  if (!tour) await p.addInitScript(() => localStorage.setItem('nudgeling.toured', '1'))
  if (!greet) await p.addInitScript(() => sessionStorage.setItem('nudgeling.sample', 'said'))
  if (saved !== undefined) await p.addInitScript(([k, v]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, v) }, [KEY, typeof saved === 'string' ? saved : JSON.stringify(saved)])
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
    fill: (label, text) => p.getByLabel(label).fill(text),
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
  await u.p.evaluate((k) => localStorage.setItem(k, '{oops'), DEMO_KEY)
  await u.p.reload()
  await u.title('How’s your energy today?')
  assert.equal(await u.p.evaluate((k) => localStorage.getItem(`${k}.unreadable`), DEMO_KEY), '{oops', 'kept aside, not thrown away')
}

tests['reduced motion stops every animation'] = async (n) => {
  const count = (u) => u.p.evaluate(() => document.getAnimations().length)
  assert.ok((await count(await open(n))) > 0)
  assert.equal(await count(await open(n, { reducedMotion: 'reduce' })), 0)
}

/* ---------- real use: /app/, apart from the sample day ---------- */

/** Someone who uses the app: their own three things, saved by the first version of it. */
const REAL = {
  tasks: [{ id: 'a', title: 'Read notes', note: '', step: 'Open the notebook' }, { id: 'b', title: 'Call mum', note: '' }],
  dumps: [], habits: [{ id: 'h', name: 'Water' }], bones: 2, boneGiven: {}, note: 'mine', energy: null, lastVisit: '2026-03-10', route: { name: 'today' }, timers: {}, dayOffset: 0,
}
const real = (n, opts) => open(n, { url: APP, energy: 'Low', saved: REAL, ...opts })
const morning = async (u, date) => {
  await u.p.clock.setFixedTime(new Date(`${date}T09:00:00`))
  await u.set({ energy: null })
  const back = u.p.getByRole('button', { name: 'Just look at today' })
  const high = u.p.locator('.level', { hasText: 'High' })
  await back.or(high).waitFor()
  if (await back.isVisible()) await back.click()
  await high.click()
}

tests['first run: one thing becomes tiny steps, and starts'] = async (n) => {
  const u = await open(n, { url: APP, energy: null, size: [390, 844] })
  await u.title('Hi, I’m Biscuit')
  await u.tap('Nice to meet you')
  await u.tap('Make it tiny')
  await u.title('What’s been waiting?')
  await u.p.keyboard.type('Write my history essay')
  await u.p.keyboard.press('Enter')
  await u.see('Open the document and type a title')
  await u.tap('Show me other steps')
  await u.see('Get it in front of you')
  await u.p.goBack()
  await u.title('What’s been waiting?')
  assert.equal(await u.p.getByLabel('The thing you keep not starting').inputValue(), 'Write my history essay')
  await u.p.goBack()
  await u.title('Hi, I’m Biscuit')
  await u.tap('Nice to meet you')
  await u.fill('The thing you keep not starting', 'Essay')
  await u.fill('The thing you keep not starting', 'Write my history essay')
  await u.tap('Make it tiny')
  await u.tap('Start with the first one')
  await u.title('Just 2 minutes')
  await u.see('Step 1 of 4')
  await u.tap('Start and fetch a bone')
  assert.equal((await u.state()).bones, 1)
  await u.tap('Next tiny step')
  await u.see('Write one messy sentence')
  await u.tap('I’m done')
  await u.title('How’s your energy today?')
  await u.p.locator('.level', { hasText: 'Okay' }).click()
  await u.title('One bone today')
  await u.see('That is everything. Rest counts too.')
  await u.p.goBack()
  await u.p.goBack()
  await u.p.waitForTimeout(200)
  assert.equal(await u.p.getByText('What’s been waiting?').count(), 0, 'Back goes past the first run')
  await u.title('One bone today')
  assert.equal(await u.p.locator('.demo').count(), 0, 'no demo buttons in real use')
}

tests['first run can be skipped, and the sample day stays apart'] = async (n) => {
  const u = await open(n, { url: APP, energy: null })
  await u.p.getByRole('link', { name: 'Show me a sample day' }).click()
  await u.p.locator('.level', { hasText: 'Low' }).click()
  assert.equal((await u.tasks())[0], 'Read 2 pages')
  await u.tap('Read 2 pages: done')
  await u.p.goto(APP)
  await u.title('Hi, I’m Biscuit')
  await u.tap('Nice to meet you')
  await u.tap('Nothing right now')
  await u.p.locator('.level', { hasText: 'Low' }).click()
  await u.title('A clear day')
  assert.deepEqual([(await u.state()).tasks, (await u.state()).bones], [[], 0])
}

tests['data from the first version is all still there'] = async (n) => {
  const u = await real(n)
  assert.deepEqual(await u.tasks(), ['Read notes', 'Call mum'])
  await u.p.locator('.task-open').first().click()
  await u.see('Open the notebook')
  const s = await u.state()
  assert.deepEqual([s.bones, s.note, s.habits[0].name], [2, 'mine', 'Water'])
}

tests['steps go one by one and are kept'] = async (n) => {
  const u = await real(n)
  await u.p.locator('.task-open').last().click()
  await u.tap('Edit')
  await u.tap('Break it down for me')
  assert.equal(await u.p.getByLabel(/First tiny step/).inputValue(), 'Find the number and put it on screen')
  assert.equal(await u.p.locator('.step-input').count(), 4)
  await u.tap('Other ideas')
  assert.notEqual(await u.p.getByLabel(/First tiny step/).inputValue(), 'Find the number and put it on screen')
  await u.fill(/First tiny step/, 'Find the phone')
  await u.fill('Step 2', 'Unlock it')
  await u.fill('Step 3', '')
  await u.fill('Step 4', 'Press call')
  await u.tap('Save')
  await u.see('Step 1 of 3')
  await u.tap('Start and fetch a bone')
  await u.p.clock.runFor(121_000)
  await u.see('That was 2 minutes')
  await u.tap('Next tiny step')
  await u.see('Unlock it')
  near(await u.clock(), '2:00')
  await u.p.reload()
  await u.see('Step 2 of 3')
  await u.tap('Stop here, that is okay')
  await u.p.locator('.task-open').last().click()
  await u.see('Unlock it')
  await u.tap('Start again')
  await u.tap('Next tiny step')
  await u.see('Press call')
  assert.equal(await u.p.getByRole('button', { name: 'Next tiny step' }).count(), 0)
  assert.equal((await u.state()).bones, 3, 'steps do not give extra bones')
}

tests['repeating tasks come back by themselves'] = async (n) => {
  // 10 March 2026 is a Tuesday.
  const u = await real(n, { saved: { ...REAL, tasks: [], habits: [] } })
  for (const [title, how] of [['Walk', 'Every day'], ['Lecture', 'Weekdays'], ['Bins', 'Every week'], ['Once', null]]) {
    await u.tap('Add a task')
    await u.fill('What is it?', title)
    if (how) {
      await u.tap('Repeat it, or let it rest first')
      await u.p.getByRole('radio', { name: how }).click()
    }
    await u.tap('Add it')
  }
  await morning(u, '2026-03-10')
  for (const t of ['Walk', 'Lecture', 'Bins', 'Once']) await u.tap(`${t}: done`)
  await morning(u, '2026-03-11')
  assert.deepEqual(await u.tasks(), ['Lecture', 'Walk'])
  await u.see('1 task is resting. Nothing is overdue.')
  await u.tap('See resting')
  await u.see('Back on Tuesday')
  await morning(u, '2026-03-13') // Friday: nothing was done on Wednesday, nothing piled up
  assert.deepEqual(await u.tasks(), ['Lecture', 'Walk'])
  await u.tap('Lecture: done')
  await morning(u, '2026-03-14')
  assert.deepEqual(await u.tasks(), ['Walk'])
  await u.tap('See resting')
  await u.tap('Do today: Lecture') // on a Saturday, because you asked
  assert.deepEqual(await u.tasks(), ['Lecture', 'Walk'])
  await morning(u, '2026-03-17')
  assert.deepEqual((await u.tasks()).sort(), ['Bins', 'Lecture', 'Walk'])
}

tests['rest until a day, or until tomorrow, and undo'] = async (n) => {
  const u = await real(n)
  await u.p.locator('.task-open').first().click()
  await u.tap('Edit')
  await u.tap('Repeat it, or let it rest first')
  await u.p.getByLabel(/Let it rest until/).fill('2026-03-20')
  await u.tap('Save')
  await u.tap('Back')
  assert.deepEqual(await u.tasks(), ['Call mum'])
  await u.tap('See resting')
  await u.see('Back on 20 March')
  await u.p.locator('.task-open').first().click()
  await u.tap('Edit')
  await u.tap('Rest until tomorrow')
  await u.see('It comes back tomorrow.')
  await u.title('A clear day')
  await u.tap('Undo')
  assert.deepEqual(await u.tasks(), ['Call mum'])
  await morning(u, '2026-03-20')
  assert.deepEqual(await u.tasks(), ['Read notes', 'Call mum'])
}

tests['deleting a task can be undone'] = async (n) => {
  const u = await real(n)
  await u.p.locator('.task-open').first().click()
  await u.tap('Edit')
  await u.tap('Delete this task')
  await u.tap('Delete it')
  assert.deepEqual(await u.tasks(), ['Call mum'])
  await u.tap('Undo')
  assert.deepEqual(await u.tasks(), ['Read notes', 'Call mum'])
  await u.p.clock.runFor(100)
  assert.equal(await u.p.locator('.toast').count(), 0)
}

tests['habits can be added, renamed and removed'] = async (n) => {
  const u = await real(n, { saved: { ...REAL, habits: [], route: { name: 'habits' } } })
  await u.set({ route: { name: 'habits' } })
  await u.tap('Drink water')
  await u.fill('New habit', 'Feed the cat')
  await u.p.keyboard.press('Enter')
  await u.fill('Rename Drink water', 'Drink tea')
  await u.p.getByLabel('Rename Feed the cat').press('Control+A')
  for (let i = 0; i < 14; i++) await u.p.keyboard.press('Backspace')
  await u.p.keyboard.press('Tab')
  await u.tap('Done')
  assert.deepEqual(await u.p.locator('.habit .row-name').allTextContents(), ['Drink tea', 'Feed the cat'])
  await u.tap(/^Feed the cat/)
  await u.see('1 of 2 today. Every one counts.')
  await u.tap('Change')
  await u.tap('Remove Feed the cat')
  await u.tap('Undo')
  await u.tap('Done')
  await u.see('1 of 2 today. Every one counts.')
}

tests['a pasted list becomes thoughts, and thoughts can go'] = async (n) => {
  const u = await open(n)
  await u.set({ route: { name: 'dump' }, dumps: [] })
  await u.p.getByLabel('New thought').focus()
  await u.p.evaluate(() => {
    const data = new DataTransfer()
    data.setData('text', '- Print essay\n2. Buy milk\n\n[ ] Text Sam\n')
    document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }))
  })
  await u.see('3 thoughts parked.')
  assert.deepEqual(await u.p.locator('.thought span').allTextContents(), ['Print essay', 'Buy milk', 'Text Sam'])
  await u.tap('Tidy up')
  await u.tap('Let it go: Buy milk')
  assert.equal(await u.p.locator('.thought').count(), 2)
  await u.tap('Undo')
  assert.equal(await u.p.locator('.thought').count(), 3)
}

tests['the end of a timer: a chime, the tab, one line in the log'] = async (n) => {
  const u = await open(n)
  await u.set({ route: { name: 'focus' } })
  await u.tap('Start')
  await u.p.clock.runFor(1500)
  assert.match(await u.p.title(), /^24:\d\d · Focus$/)
  await u.nav('Today')
  await u.p.evaluate(() => (window.rang = 0) || setInterval(() => (window.rang = Math.max(window.rang, window.level())), 10))
  await u.p.clock.fastForward(25 * 60_000)
  await u.p.waitForFunction(() => window.level() > 0.01, null, { polling: 20 })
  assert.equal(await u.p.title(), 'Nudgeling')
  const today = '2026-03-10'
  assert.equal((await u.state()).log[today].focus, 25)
  await u.p.reload()
  await u.p.clock.runFor(3000)
  assert.equal((await u.state()).log[today].focus, 25, 'counted once')
}

tests['a timer that ended while away is counted quietly'] = async (n) => {
  const u = await open(n)
  await u.set({ settings: { sound: true, focusLength: 25, nudgeAt: '09:00', notify: false }, log: {}, timers: { focus: { endsAt: Date.parse('2026-03-10T09:30:00'), remaining: 0, total: 900_000 } } })
  await u.p.mouse.click(5, 400)
  await u.p.waitForTimeout(400)
  assert.equal(await u.p.evaluate(() => window.level()), 0)
  assert.equal((await u.state()).log['2026-03-10'].focus, 15)
}

tests['focus minutes can be changed, a paused timer keeps its own'] = async (n) => {
  const u = await open(n)
  await u.nav('Tools')
  await u.tap('Settings')
  await u.p.getByRole('radio', { name: '15' }).click()
  await u.set({ route: { name: 'focus' } })
  assert.equal(await u.clock(), '15:00')
  await u.tap('Start')
  await u.p.clock.runFor(60_000)
  await u.tap('Pause')
  const held = await u.clock()
  await u.set({ route: { name: 'settings' } })
  await u.p.getByRole('radio', { name: '45' }).click()
  await u.set({ route: { name: 'focus' } })
  assert.equal(await u.clock(), held)
  await u.tap('Keep going')
  await u.p.clock.fastForward(15 * 60_000)
  await u.see('15 minutes. That really counts.')
  await u.tap('Take a 5-minute break')
  await u.tap('Focus 45')
  assert.equal(await u.clock(), '45:00')
}

tests['rain while you work, and it stops on leaving'] = async (n) => {
  const u = await open(n)
  for (const name of ['focus', 'buddy']) {
    await u.set({ route: { name } })
    await u.tap('Add rain')
    await u.p.waitForFunction(() => window.level() > 0.005, null, { polling: 50 })
    await u.tap('Stop the rain')
    await u.p.waitForFunction(() => window.level() < 0.00001, null, { polling: 50 })
    await u.tap('Add rain')
    await u.p.waitForFunction(() => window.level() > 0.005, null, { polling: 50 })
    await u.nav('Today')
    await u.p.waitForFunction(() => window.level() < 0.00001, null, { polling: 50 })
  }
}

tests['petting Biscuit: a heart, and a bark unless sounds are off'] = async (n) => {
  const u = await open(n)
  await u.tap('Pet Biscuit')
  await u.p.locator('.heart').waitFor()
  await u.p.waitForFunction(() => window.level() > 0.01, null, { polling: 20 })
  await u.p.clock.runFor(1500)
  assert.equal(await u.p.locator('.heart').count(), 0)
  await u.nav('Tools')
  await u.tap('Settings')
  await u.p.getByRole('switch', { name: /Little sounds/ }).click()
  await u.p.waitForFunction(() => window.level() < 0.0001, null, { polling: 20 })
  await u.tap('Pet Biscuit')
  await u.p.locator('.heart').waitFor()
  await u.p.waitForTimeout(500)
  assert.ok((await u.p.evaluate(() => window.level())) < 0.0001)
}

tests['dressing up: what the bones brought, on every screen'] = async (n) => {
  const u = await open(n)
  await u.set({ bones: 8 })
  await u.p.locator('.task-open').first().click()
  await u.tap('Start and fetch a bone')
  await u.see('You started. Biscuit got a bow tie!')
  await u.tap('I’m done')
  await u.nav('Bones')
  await u.tap('Dress up Biscuit')
  assert.equal(await u.p.locator('.gift:enabled').count(), 3)
  assert.ok(await u.p.getByRole('button', { name: /Glasses.*At 16 bones/ }).isDisabled())
  const art = () => u.p.locator('.puppy .biscuit').first().innerHTML()
  const plain = await art()
  await u.tap(/^Bow tie/)
  const dressed = await art()
  assert.notEqual(dressed, plain)
  await u.p.reload()
  await u.nav('Today')
  assert.equal(await art(), dressed)
  await u.set({ route: { name: 'wardrobe' } })
  await u.tap(/^Bow tie/)
  assert.equal(await art(), plain)
}

tests['looking back shows what happened and nothing else'] = async (n) => {
  const u = await open(n)
  await u.set({ route: { name: 'lookback' } })
  await u.see('You started 7 times this week.')
  await u.see('5 things finished · 75 quiet minutes')
  assert.equal(await u.p.locator('.day').count(), 4, 'only days with something')
  assert.doesNotMatch(await u.p.locator('.page').innerText(), /\b0\b|missed|streak|nothing/i)
  await u.set({ route: { name: 'today' } })
  await u.tap('Fill your water bottle: done')
  await u.set({ route: { name: 'lookback' } })
  await u.see('6 things finished · 75 quiet minutes')
  await u.set({ log: {} })
  await u.see('A quiet week. Those count too.')
}

tests['breathe for one minute, and back'] = async (n) => {
  const u = await open(n)
  await u.nav('Safe')
  await u.tap('Breathe')
  await u.tap('Start')
  const word = u.p.locator('.breath-word')
  for (let i = 0; i < 6; i++) {
    assert.equal(await word.textContent(), 'Breathe in')
    await u.p.clock.runFor(4000)
    assert.equal(await word.textContent(), 'Breathe out')
    await u.p.clock.runFor(6000)
  }
  await u.see('That was a minute')
  await u.tap('One more minute')
  await u.tap('Stop here, that is okay')
  await u.tap('Back to Safe Corner')
  await u.title('Safe Corner')
}

tests['a note can be let go, and taken back'] = async (n) => {
  const u = await open(n)
  await u.nav('Safe')
  assert.equal(await u.p.getByRole('button', { name: 'Let it go' }).count(), 0)
  await u.fill('What’s on your mind?', 'Too much.')
  await u.tap('Let it go')
  assert.equal((await u.state()).note, '')
  await u.tap('Undo')
  assert.equal(await u.p.getByLabel('What’s on your mind?').inputValue(), 'Too much.')
  assert.match(await u.p.getByRole('link', { name: 'Talk to someone' }).getAttribute('href'), /^https:\/\/findahelpline\.com/)
}

tests['spotify opens from a pasted link, and only when asked'] = async (n) => {
  const u = await open(n)
  const asked = []
  await u.p.route('https://open.spotify.com/**', (r) => (asked.push(r.request().url()), r.fulfill({ contentType: 'text/html', body: '<p>player' })))
  await u.set({ route: { name: 'down' } })
  await u.tap('Connect Spotify')
  await u.fill('Paste a Spotify link', 'https://example.com/song')
  await u.tap('Open it')
  await u.see('That one did not open. In Spotify: Share, then Copy link.')
  await u.fill('Paste a Spotify link', 'https://open.spotify.com/playlist/37i9dQZF1DWZeKCadgRdKQ?si=x')
  await u.tap('Open it')
  await u.p.frameLocator('iframe').getByText('player').waitFor()
  assert.deepEqual(asked, ['https://open.spotify.com/embed/playlist/37i9dQZF1DWZeKCadgRdKQ'])
  await u.p.reload()
  await u.tap('Open my Spotify')
  await u.p.locator('iframe').waitFor()
}

tests['backup, delete everything, and bring it back'] = async (n) => {
  const u = await real(n)
  await u.nav('Tools')
  await u.tap('Settings')
  const [file] = await Promise.all([u.p.waitForEvent('download'), u.tap('Save a backup')])
  assert.match(file.suggestedFilename(), /^nudgeling-\d{4}-\d\d-\d\d\.json$/)
  const path = await file.path()
  assert.equal(JSON.parse(readFileSync(path, 'utf8')).data.note, 'mine')
  await u.tap('Delete everything')
  await u.tap('Keep it')
  assert.equal((await u.state()).note, 'mine')
  await u.tap('Delete everything')
  await u.tap('Delete it all')
  await u.title('Hi, I’m Biscuit')
  assert.equal((await u.state()).note, '')
  const choose = (files) => u.p.locator('input[type=file]').setInputFiles(files)
  await choose({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') })
  await u.see('That file is not a Nudgeling backup.')
  await choose(path)
  await u.see('Welcome back. Everything is here.')
  assert.deepEqual(await u.tasks(), ['Read notes', 'Call mum'])
  assert.equal((await u.state()).note, 'mine')
}

tests['the daily nudge is a calendar file at your time'] = async (n) => {
  const u = await real(n)
  await u.nav('Tools')
  await u.tap('Settings')
  await u.fill('Time of the nudge', '18:30')
  const [file] = await Promise.all([u.p.waitForEvent('download'), u.tap('Add to calendar')])
  const text = readFileSync(await file.path(), 'utf8')
  assert.match(text, /DTSTART:20260310T183000/)
  assert.match(text, /RRULE:FREQ=DAILY/)
}

tests['two tabs share the data, not the screen'] = async (n) => {
  const u = await real(n)
  const other = await u.p.context().newPage()
  await other.clock.install({ time: new Date('2026-03-10T10:00:00') })
  await other.goto(APP)
  await other.locator('.nav').getByRole('button', { name: 'Safe' }).click()
  await other.getByLabel('What’s on your mind?').fill('from the other tab')
  await u.title('Two bones today')
  await u.nav('Safe')
  assert.equal(await u.p.getByLabel('What’s on your mind?').inputValue(), 'from the other tab')
}

tests['a screen that breaks says so and offers a way back'] = async (n) => {
  const u = await open(n, { loud: false })
  await u.p.addInitScript(() => (Date.prototype.toLocaleDateString = () => { throw new Error('test') }))
  await u.set({ route: { name: 'lookback' } })
  await u.title('Biscuit tripped')
  await u.tap('Back to today')
  await u.title('Three bones today')
  assert.equal((await u.state()).bones, 7)
}

/* ---------- what the reviewers broke, kept fixed ---------- */

tests['undo gives back the one thing, and keeps what came after'] = async (n) => {
  const u = await real(n)
  await u.p.locator('.task-open').first().click()
  await u.tap('Edit')
  await u.tap('Delete this task')
  await u.tap('Delete it')
  await u.tap('Call mum: done')
  await u.tap('Add a task')
  await u.fill('What is it?', 'Brand new')
  await u.tap('Add it')
  await u.tap('Undo')
  assert.deepEqual((await u.tasks()).sort(), ['Brand new', 'Call mum', 'Read notes'])
  assert.ok((await u.state()).tasks.find((t) => t.title === 'Call mum').doneOn)
  await u.nav('Safe')
  await u.tap('Let it go')
  await u.fill('What’s on your mind?', 'newer')
  await u.tap('Undo')
  assert.equal(await u.p.getByLabel('What’s on your mind?').inputValue(), 'mine\n\nnewer')
}

tests['delete everything leaves no undo and no copy behind'] = async (n) => {
  const u = await real(n)
  await u.p.evaluate(() => localStorage.setItem('nudgeling.v2.unreadable', 'private'))
  await u.nav('Safe')
  await u.tap('Let it go')
  await u.nav('Tools')
  await u.tap('Settings')
  await u.tap('Delete everything')
  await u.tap('Delete it all')
  await u.title('Hi, I’m Biscuit')
  assert.equal(await u.p.getByRole('button', { name: 'Undo' }).count(), 0)
  assert.equal(await u.p.evaluate(() => localStorage.getItem('nudgeling.v2.unreadable')), null)
}

tests['your own steps survive the suggestions'] = async (n) => {
  const u = await real(n)
  await u.tap('Add a task')
  await u.fill('What is it?', 'Write essay')
  await u.fill(/First tiny step/, 'Find the brief')
  await u.tap('Break it down for me')
  assert.equal(await u.p.getByLabel(/First tiny step/).inputValue(), 'Find the brief')
  assert.equal(await u.p.locator('.step-input').count(), 5)
  await u.tap('Other ideas')
  assert.equal(await u.p.getByLabel(/First tiny step/).inputValue(), 'Find the brief')
  assert.equal(await u.p.locator('.step-input').count(), 5)
  await u.tap('Add a step')
  assert.equal(await u.p.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Step 6')
}

tests['a changed task never disappears'] = async (n) => {
  const daily = (id, title) => ({ id, title, note: '', steps: ['one', 'two', 'three'], stepAt: 1, repeat: 'daily', doneOn: '2026-03-09' })
  const u = await real(n, { saved: { ...REAL, tasks: [daily('a', 'Walk'), daily('b', 'Read')] } })
  await u.nav('Tools')
  await u.p.locator('.tile', { hasText: 'Pick for me' }).click()
  await u.see('Which one first?') // repeating tasks count on their second day too
  await u.nav('Today')
  await u.p.locator('.task-open').first().click()
  await u.tap('Edit')
  await u.p.getByRole('radio', { name: 'Just once' }).click()
  await u.tap('Save')
  await u.tap('Back')
  assert.deepEqual(await u.tasks(), ['Walk', 'Read'])
  // Done, then sent to tomorrow: it comes back, and stays until it is done.
  await u.tap('Walk: done')
  await u.p.locator('.task-open').first().click()
  await u.tap('Edit')
  await u.tap('Rest until tomorrow')
  await morning(u, '2026-03-12')
  assert.deepEqual(await u.tasks(), ['Walk', 'Read'])
}

tests['editing steps keeps your place'] = async (n) => {
  const u = await real(n, { saved: { ...REAL, tasks: [{ id: 'a', title: 'Essay', note: '', steps: ['S1', 'S2', 'S3'], stepAt: 1 }] } })
  await u.p.locator('.task-open').first().click()
  await u.see('S2')
  await u.tap('Edit')
  await u.fill(/First tiny step/, '')
  await u.tap('Save')
  await u.see('S2')
  await u.see('Step 1 of 2')
}

tests['do today survives an edit, also at the weekend'] = async (n) => {
  const u = await real(n, { saved: { ...REAL, tasks: [{ id: 'a', title: 'Lecture', note: '', steps: [], stepAt: 0, repeat: 'weekdays' }] } })
  await morning(u, '2026-03-13') // Friday
  await u.p.locator('.task-open').first().click()
  await u.tap('Edit')
  await u.tap('Rest until tomorrow')
  await u.see('It comes back on Monday.')
  await morning(u, '2026-03-14')
  assert.equal(await u.p.locator('.task').count(), 0)
  await u.tap('See resting')
  await u.tap('Do today: Lecture')
  await u.p.locator('.task-open').first().click()
  await u.tap('Edit')
  await u.fill(/A little note/, 'Room 4')
  await u.tap('Save')
  await u.tap('Back')
  assert.deepEqual(await u.tasks(), ['Lecture'])
  await u.tap('Lecture: done')
  await u.tap('Lecture: done')
  assert.deepEqual(await u.tasks(), ['Lecture'])
}

tests['a day turns at four, and never takes the screen away'] = async (n) => {
  const u = await real(n)
  await u.p.clock.setSystemTime(new Date('2026-03-11T01:30:00'))
  await u.p.reload()
  await u.title('Two bones today') // still tonight
  await u.nav('Tools')
  await u.p.locator('.tile', { hasText: 'Brain dump' }).click()
  await u.fill('New thought', 'half a thou')
  await u.p.clock.setSystemTime(new Date('2026-03-11T03:59:00'))
  await u.p.clock.runFor(120_000)
  await u.title('Brain dump')
  assert.equal(await u.p.getByLabel('New thought').inputValue(), 'half a thou')
  await u.nav('Tools')
  await u.title('How’s your energy today?')
  await u.set({ route: { name: 'settings' }, lastVisit: '2026-03-10' })
  await u.p.locator('.level', { hasText: 'Low' }).click()
  await u.title('Two bones today') // a new day starts at Today, not where you left off
}

tests['one timer at a time, and it speaks up on other screens'] = async (n) => {
  const u = await open(n)
  await u.set({ route: { name: 'focus' }, log: {} })
  await u.tap('Start')
  await u.p.clock.runFor(60_000)
  await u.set({ route: { name: 'buddy' } })
  await u.tap('Study together')
  const { timers } = await u.state()
  assert.ok(!timers.focus.endsAt && timers.focus.remaining > 0 && timers.buddy.endsAt)
  await u.nav('Bones')
  await u.p.clock.fastForward(26 * 60_000)
  await u.see('You worked, side by side.')
  assert.equal((await u.state()).log['2026-03-10'].focus, 25)
}

tests['ticking a task ends its two minutes; a new day is a new bone'] = async (n) => {
  const u = await open(n)
  await u.p.locator('.task-open').first().click()
  await u.tap('Start and fetch a bone')
  await u.tap('Back')
  await u.see('You are on this one')
  await u.tap('Read 2 pages: done')
  assert.deepEqual([(await u.state()).session, (await u.state()).timers.two], [null, undefined])
  await u.p.locator('.task-open').nth(1).click()
  await u.tap('Start and fetch a bone')
  await u.set({ session: { taskId: 't2', tiny: false, day: '2026-03-09' }, boneGiven: { t2: '2026-03-09' }, timers: { two: { endsAt: Date.parse('2026-03-10T09:59:00'), remaining: 0, total: 120000, told: true } } })
  await u.p.locator('.task-open').nth(1).click()
  await u.p.getByRole('button', { name: 'Start and fetch a bone' }).waitFor()
}

tests['a double tap presses one button, not two'] = async (n) => {
  const u = await open(n, { size: [390, 844] })
  const twice = async (button) => {
    const b = await button.boundingBox()
    for (let i = 0; i < 2; i++) {
      await u.p.mouse.click(b.x + b.width / 2, b.y + b.height / 2)
      await u.p.waitForTimeout(120)
    }
  }
  await u.p.locator('.task-open').first().click()
  await u.p.waitForTimeout(500)
  await twice(u.p.getByRole('button', { name: 'Start and fetch a bone' }))
  await u.title('Just 2 minutes')
  assert.equal((await u.state()).tasks[0].doneOn, undefined)
  await u.set({ session: null, timers: {}, route: { name: 'dump' }, dumps: ['A', 'B', 'C'].map((text) => ({ id: text, text })) })
  await twice(u.p.getByRole('button', { name: 'Do today: A' }))
  assert.deepEqual((await u.state()).dumps.map((d) => d.text), ['B', 'C'])
  await u.tap('Do today: B') // and the next one works as usual
  assert.equal((await u.state()).dumps.length, 1)
}

tests['first run: a refresh asks again and waits for the button'] = async (n) => {
  const u = await open(n, { url: APP, energy: null })
  await u.tap('Nice to meet you')
  await u.p.keyboard.type('Essay')
  await u.tap('Make it tiny')
  await u.title('Here’s a tiny way in')
  await u.p.reload()
  await u.title('What’s been waiting?')
  await u.p.getByLabel('The thing you keep not starting').pressSequentially('Read chapter 4')
  await u.title('What’s been waiting?')
  await u.tap('Make it tiny')
  await u.tap('Start with the first one')
  await u.tap('Edit')
  await u.tap('Break it down for me') // the first ideas are already there
  assert.equal(await u.p.locator('.step-input').count(), 6)
}

tests['holding Enter presses once'] = async (n) => {
  const u = await open(n)
  await u.set({ route: { name: 'dump' }, dumps: ['A', 'B', 'C', 'D'].map((text) => ({ id: text, text })) })
  await u.tap('Tidy up')
  await u.p.getByRole('button', { name: 'Let it go: A' }).focus()
  for (let i = 0; i < 6; i++) await u.p.keyboard.down('Enter')
  await u.p.keyboard.up('Enter')
  assert.deepEqual((await u.state()).dumps.map((d) => d.text), ['B', 'C', 'D'])
}

tests['an old ending is not news, and never takes away an undo'] = async (n) => {
  const u = await open(n)
  await u.set({ log: {}, focusMode: 'break', lastVisit: '2026-03-09', timers: { break: { endsAt: Date.parse('2026-03-09T22:00:00'), remaining: 0, total: 300_000 }, buddy: { endsAt: Date.parse('2026-03-09T21:00:00'), remaining: 0, total: 900_000 } } })
  const s = await u.state()
  assert.deepEqual([s.timers, s.focusMode, s.log['2026-03-09'].focus], [{}, 'focus', 15])
  await u.set({ route: { name: 'today' }, timers: { focus: { endsAt: Date.parse('2026-03-10T10:01:00'), remaining: 0, total: 900_000 } } })
  await u.p.clock.runFor(45_000)
  await u.p.locator('.task-open').first().click()
  await u.tap('Edit')
  await u.tap('Rest until tomorrow')
  await u.p.getByRole('button', { name: 'Undo' }).focus() // keeps it past its ten seconds
  const left = Date.parse('2026-03-10T10:01:02') - (await u.p.evaluate(() => Date.now()))
  await u.p.clock.runFor(Math.max(0, left))
  assert.equal((await u.state()).timers.focus.told, true)
  await u.tap('Undo')
}

tests['a repeating task keeps its place between days'] = async (n) => {
  const task = { id: 'a', title: 'Essay', note: '', steps: ['one', 'two', 'three'], stepAt: 2, repeat: 'weekly' }
  const u = await real(n, { saved: { ...REAL, tasks: [{ ...task, doneOn: '2026-03-01' }], lastVisit: '2026-03-09' } })
  assert.equal((await u.state()).tasks[0].stepAt, 2, 'in the middle of this round')
  const v = await real(n, { saved: { ...REAL, tasks: [{ ...task, repeat: 'daily', doneOn: '2026-03-09' }], lastVisit: '2026-03-09' } })
  assert.equal((await v.state()).tasks[0].stepAt, 0, 'a new round')
}

tests['works with storage blocked, the sample day too'] = async (n) => {
  const u = await open(n, { energy: null, greet: true, size: [390, 844] })
  await u.p.addInitScript(() => {
    for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { get() { throw new DOMException('blocked', 'SecurityError') } })
  })
  await u.p.reload()
  await u.see(/This browser is not saving/)
  await u.p.locator('.level', { hasText: 'Low' }).click()
  await u.title('Three bones today')
}

tests['focus is never lost, and choices take arrow keys'] = async (n) => {
  const u = await open(n)
  const at = () => u.p.evaluate(() => document.activeElement.textContent || document.activeElement.id || document.activeElement.tagName)
  assert.equal(await at(), 'Three bones today', 'starts at the title, so the keys scroll')
  await u.p.locator('.task-open').first().press('Enter')
  await u.p.getByRole('button', { name: 'Start and fetch a bone' }).press('Enter')
  assert.equal(await at(), 'I’m done')
  await u.set({ session: null, timers: {}, route: { name: 'dump' }, dumps: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }] })
  await u.p.getByRole('button', { name: 'Tidy up' }).press('Enter')
  await u.p.getByRole('button', { name: 'Let it go: A' }).press('Enter')
  assert.equal(await u.p.evaluate(() => document.activeElement.getAttribute('aria-label')), 'Let it go: B')
  await u.set({ route: { name: 'settings' } })
  await u.p.getByRole('radio', { name: '25' }).press('ArrowRight')
  assert.equal((await u.state()).settings.focusLength, 45)
  assert.equal(await at(), '45')
}

tests['undo waits while you point at it'] = async (n) => {
  const u = await real(n)
  await u.nav('Safe')
  await u.tap('Let it go')
  await u.p.getByRole('button', { name: 'Undo' }).focus()
  await u.p.clock.runFor(30_000)
  await u.tap('Undo')
  assert.equal((await u.state()).note, 'mine')
  await u.tap('Let it go')
  await u.p.mouse.move(5, 5)
  await u.p.clock.runFor(11_000)
  assert.equal(await u.p.locator('.toast').count(), 0)
}

tests['the message never hides a button for good'] = async (n) => {
  for (const size of [[390, 844], [320, 568], [768, 1024], [844, 390]]) {
    const u = await real(n, { size })
    await u.nav('Safe')
    await u.tap('Let it go')
    await u.p.locator('.toast').waitFor()
    await u.p.clock.runFor(400)
    const covered = await u.p.evaluate(() => {
      const page = document.querySelector('.page')
      page.scrollTop = 1e6
      const t = document.querySelector('.toast').getBoundingClientRect()
      return [...page.querySelectorAll('button:not(.pet), a')].filter((b) => {
        const r = b.getBoundingClientRect()
        return r.left < t.right && t.left < r.right && r.top < t.bottom && t.top < r.bottom
      }).map((b) => b.textContent)
    })
    assert.deepEqual(covered, [], size.join('x'))
  }
}

tests['a browser that cannot save says so'] = async (n) => {
  const u = await real(n)
  await u.p.evaluate(() => (Storage.prototype.setItem = () => { throw new Error('full') }))
  await u.nav('Bones')
  await u.see(/This browser is not saving/)
}

tests['the sample day says what it is on a phone'] = async (n) => {
  const u = await open(n, { greet: true, size: [390, 844] })
  await u.see('This is a sample day.')
  await u.tap('Start my own')
  await u.title('Hi, I’m Biscuit')
  assert.equal(u.p.url(), APP)
}

tests['a new screen moves focus to its title'] = async (n) => {
  const u = await open(n)
  await u.nav('Tools')
  await u.p.locator('.tile', { hasText: 'Habits' }).press('Enter')
  await u.title('Tiny habits')
  assert.equal(await u.p.evaluate(() => document.activeElement.textContent), 'Tiny habits')
}

/* ---------- responsive: every screen at every size ---------- */
const SIZES = [
  [320, 568], [360, 640], [375, 553], [390, 664], [390, 844], [430, 932], // phones
  [667, 375], [844, 390], [932, 430], // phones on their side
  [600, 960], [768, 1024], [820, 1180], // tablets
  [900, 600], [1024, 768], [1180, 820], [1280, 640], [1440, 900], [1920, 1080], [2560, 1440], // wide
]
const SCREENS = ['energy', 'today', 'today-high', 'just2', 'just2-run', 'just2-end', 'form', 'bones', 'safe', 'tools', 'down', 'focus', 'dump', 'habits', 'buddy', 'pick', 'welcome']
const NEW_SCREENS = ['hello', 'hello-ask', 'hello-tiny', 'today-resting', 'today-empty', 'just2-steps', 'form-full', 'habits-change', 'habits-empty', 'dump-tidy', 'down-spotify', 'wardrobe', 'lookback', 'lookback-empty', 'breathe', 'settings', 'settings-sure', 'safe-note', 'long-words', 'long-pick', 'long-habits']
/** What to press after opening the screen. */
const PRESS = {
  'hello-ask': ['Nice to meet you'], 'today-resting': ['See resting'], 'form-full': ['Break it down for me', 'Repeat it, or let it rest first'],
  'habits-change': ['Change'], 'dump-tidy': ['Tidy up'], 'down-spotify': ['Connect Spotify'], 'settings-sure': ['Delete everything'],
}
const LONG = 'Write the introduction of my dissertation about photosynthesis'.slice(0, 60)
/** Everything that can be wrong with how a screen is laid out. Runs in the page. */
const lookOver = (mustShow) => {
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
  for (const b of mustShow ? page.querySelectorAll('.level, .btn-primary, .chip-go') : [])
    if (box(b).bottom > navTop) out.push(`needs a scroll: ${b.textContent}`)
  const words = []
  const w = document.createTreeWalker(page, NodeFilter.SHOW_TEXT)
  while (w.nextNode()) {
    if (!w.currentNode.data.trim() || w.currentNode.parentElement.closest('.sr-only')) continue
    const r = document.createRange()
    r.selectNodeContents(w.currentNode)
    for (const rect of r.getClientRects()) words.push([w.currentNode.data, rect])
  }
  for (const [t, r] of words) if (r.left < P.left + edge || r.right > P.right - edge) out.push(`cut off: ${t}`)
  const controls = [...page.querySelectorAll('button:not(.pet), input:not([hidden]), textarea, a.btn, a.chip')]
  for (const b of page.querySelectorAll('button, a.btn, a.chip')) {
    if (!box(b).width) continue // not shown at this size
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
}

for (const [part, screens] of [['', SCREENS], [' of the newer screens', NEW_SCREENS]]) for (const size of SIZES) {
  tests[`layout${part} at ${size.join('x')}`] = async (n) => {
    const u = await open(n, { size, reducedMotion: 'reduce' })
    const base = await u.state()
    const day = base.energy.day
    for (const name of screens) {
      const session = { taskId: 't1', tiny: false, day }
      const [route, extra] = {
        energy: [{ name: 'today' }, { energy: null }],
        'today-high': [{ name: 'today' }, { energy: { day, level: 'high' } }],
        just2: [{ name: 'just2', id: 't1' }, {}],
        'just2-run': [{ name: 'just2', id: 't1' }, { session, timers: { two: { endsAt: Date.parse('2026-03-10T10:01:58'), remaining: 0 } } }],
        'just2-end': [{ name: 'just2', id: 't1' }, { session, timers: { two: { endsAt: 1, remaining: 0 } } }],
        form: [{ name: 'taskform', id: 't1' }, {}],
        hello: [{ name: 'today' }, { met: false }],
        'hello-ask': [{ name: 'today' }, { met: false }],
        'hello-tiny': [{ name: 'today' }, { met: false }],
        'today-resting': [{ name: 'today' }, { tasks: base.tasks.map((t, i) => ({ ...t, title: i === 1 ? LONG : t.title, from: i > 6 ? '2026-03-13' : undefined })) }],
        'today-empty': [{ name: 'today' }, { tasks: [] }],
        'just2-steps': [{ name: 'just2', id: 't5' }, { session: { ...session, taskId: 't5' }, timers: { two: { endsAt: Date.parse('2026-03-10T10:01:58'), remaining: 0, total: 120000 } } }],
        'form-full': [{ name: 'taskform', id: 't1' }, {}],
        'habits-change': [{ name: 'habits' }, {}],
        'habits-empty': [{ name: 'habits' }, { habits: [] }],
        'dump-tidy': [{ name: 'dump' }, { dumps: [{ id: 'l', text: LONG }, ...base.dumps] }],
        'down-spotify': [{ name: 'down' }, {}],
        wardrobe: [{ name: 'wardrobe' }, { bones: 26, wearing: 'beanie' }],
        'lookback-empty': [{ name: 'lookback' }, { log: {} }],
        'settings-sure': [{ name: 'settings' }, {}],
        'long-words': [{ name: 'today' }, { energy: { day, level: 'high' }, tasks: base.tasks.map((t, i) => ({ ...t, title: i % 2 ? 'Hippopotomonstrosesquippedaliophobiaaaaaaaaaaaaaaaaaaaaaaaaaa' : t.title, note: 'https://docs.google.com/document/d/1x2y3z4x5y6z7x8y9z' })) }],
        'long-pick': [{ name: 'pick' }, { pickId: 't1', tasks: [{ ...base.tasks[0], note: 'https://docs.google.com/document/d/1x2y3z4x5y6z7x8y9z' }] }],
        'long-habits': [{ name: 'habits' }, { habits: [{ id: 'l', name: 'Hippopotomonstrosesquippedaliophobiaaaaa' }, ...base.habits] }],
        'safe-note': [{ name: 'safe' }, { note: 'A long day.' }],
      }[name] ?? [{ name }, {}]
      await u.set({ ...base, route, ...extra })
      await u.p.locator('h1').waitFor()
      for (const label of PRESS[name] ?? []) await u.tap(label)
      if (name === 'hello-tiny') {
        await u.tap('Nice to meet you')
        await u.fill('The thing you keep not starting', LONG)
        await u.tap('Make it tiny')
      }
      await u.p.evaluate(() => (document.querySelector('.page').scrollTop = 0))
      // The main action shows without scrolling, even with a phone browser's bars taking space.
      const problems = await u.p.evaluate(lookOver, (size[1] >= 640 || size[0] >= 840) && !['today-high', 'form', 'form-full', 'today-resting', 'hello-tiny', 'down-spotify', 'habits-change', 'long-words'].includes(name) && !(size[1] < 450 && name === 'today'))
      assert.deepEqual(problems, [], `${name} at ${size.join('x')}`)
    }
  }
}

/* ---------- landing page ---------- */
const landing = (n, opts) => open(n, { url: SITE, energy: null, ...opts })

tests['landing: opens the app, and is not itself a visit'] = async (n) => {
  const u = await open(n, { url: APP, energy: null, saved: REAL })
  await u.p.locator('.level', { hasText: 'Low' }).click()
  const before = await u.state()
  await u.p.clock.setFixedTime(new Date('2026-03-15T09:00:00'))
  await u.p.goto(SITE)
  await u.title('Nudgeling')
  assert.deepEqual(await u.state(), before)
  await u.tap('Call Biscuit')
  await u.p.locator('.landing.is-here').waitFor()
  await u.p.getByRole('link', { name: 'Start' }).click()
  await u.title('Good to see you')
  assert.equal(u.p.url(), APP)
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
      t: performance.now(),
      word: alpha('h1') && [...document.querySelectorAll('h1 span')].every((l) => l.getBoundingClientRect().height > word.height * 0.95),
      dog: alpha('.seat') > 0 && dog.left < innerWidth, gap: dog.left - word.right, running: seen('.seat .as-run'),
      tail: q('.as-run .biscuit-tail').getBoundingClientRect().right <= innerWidth,
      woof: alpha('.woof') > 0.9, mouth: alpha('.seat .as-run .biscuit-bark') > 0.9, sound: window.level(),
      sitting: seen('.seat .as-sit'), tongue: alpha('.seat .as-sit .biscuit-tongue') > 0.9, more: alpha('.start'),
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
    if (!aloud) {
      // Silent browser: he waits for a click, and only then runs in and says "Woof!".
      await u.p.waitForTimeout(2500)
      assert.equal(await u.p.locator('.landing.is-calling').count(), 1)
      await u.p.getByRole('button', { name: 'Call Biscuit' }).dblclick()
      await u.p.locator('.landing.is-arriving').waitFor()
    }
    const f = await watch(u.p)
    const first = (test) => f.findIndex(test)
    const order = [
      ...(aloud ? [['the whole name shows', first((x) => x.word)]] : []),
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
    assert.ok(f.filter((x) => x.woof && x.running).every((x) => x.tail), 'the whole dog is in view while barking')
    const end = f.at(-1)
    assert.ok(end.sitting && end.tongue && !end.running && !end.woof && end.more === 1, JSON.stringify(end))
    const noisy = f.filter((x) => x.sound > 0.02)
    const heard = first((x) => x.sound > 0.02), shown = first((x) => x.woof)
    assert.ok(noisy.length && noisy.every((x) => x.woof || x.running), 'heard while barking')
    assert.ok(Math.abs(f[heard].t - f[shown].t) < 200, `bark and Woof together: ${f[heard].t} / ${f[shown].t}`)
    await u.p.locator('.is-barking').waitFor({ state: 'detached' })
    await u.p.waitForFunction(() => window.level() < 0.0001, null, { polling: 20 })
    await u.p.mouse.click(20, 300)
    await u.p.waitForTimeout(400)
    assert.equal(await u.p.locator('.is-barking').count(), 0, 'barks by itself only once')
    await u.tap('Hear Biscuit bark')
    await u.p.waitForFunction(() => window.level() > 0.02, null, { polling: 20 })
    await u.p.locator('.is-barking').waitFor()
  }
}

tests['landing: a key skips the arrival, reduced motion never plays it'] = async (n) => {
  const u = await landing(n, { on: withSound })
  await u.p.locator('.is-arriving').waitFor()
  await u.p.waitForTimeout(500)
  await u.p.keyboard.press('Tab')
  await u.p.locator('.landing.is-here').waitFor({ timeout: 1000 })
  assert.equal(await u.p.locator('.start').evaluate((e) => getComputedStyle(e).opacity), '1')
  const v = await landing(n, { reducedMotion: 'reduce' })
  await v.p.locator('.landing.is-here').waitFor({ timeout: 1000 })
  assert.equal(await v.p.evaluate(() => document.getAnimations().length), 0)
  assert.ok(await v.p.locator('.as-sit').isVisible())
}

tests['landing: Start opens the app in place, without a bark or a new page'] = async (n) => {
  for (const how of ['click', 'Enter']) {
    const u = await landing(n, { on: noSound })
    await u.p.evaluate(() => (window.samePage = true))
    const call = u.p.getByRole('button', { name: 'Call Biscuit' })
    await (how === 'click' ? call.click() : call.press('Enter'))
    await u.p.locator('.landing.is-here').waitFor()
    await u.p.waitForFunction(() => window.level() < 0.0001, null, { polling: 20 })
    if (how === 'click') await u.p.locator('.start').click()
    else {
      assert.equal(await u.p.evaluate(() => document.activeElement.textContent), 'Start')
      await u.p.keyboard.press('Enter')
    }
    await u.title('Hi, I’m Biscuit')
    assert.deepEqual(await u.p.evaluate(() => [window.samePage, window.level() < 0.0001]), [true, true])
    assert.equal(u.p.url(), APP)
    await u.p.reload()
    await u.title('Hi, I’m Biscuit')
    await u.p.goBack()
    await u.title('Nudgeling')
    await u.p.goForward()
    await u.title('Hi, I’m Biscuit')
  }
}

for (const size of SIZES) {
  tests[`landing layout at ${size.join('x')}`] = async (n) => {
    const u = await landing(n, { size, reducedMotion: 'reduce' })
    await u.p.evaluate(() => document.fonts.ready)
    await u.p.locator('.landing.is-here').waitFor()
    for (const moment of ['at rest', 'barking']) {
      if (moment === 'barking') await u.tap('Hear Biscuit bark')
      await u.p.mouse.wheel(0, 500)
      const problems = await u.p.evaluate((barking) => {
        const out = []
        const box = (s) => document.querySelector(s).getBoundingClientRect()
        const hit = (a, b) => a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2
        const root = document.documentElement
        if (root.scrollHeight > innerHeight || root.scrollWidth > innerWidth || scrollY) out.push('page scrolls')
        const text = document.querySelector('#root').innerText.replace(/\s+/g, ' ')
        if (!/^N ?u ?d ?g ?e ?l ?i ?n ?g ?(Woof! )?Start$/.test(text.trim())) out.push(`unexpected words: ${text}`)
        const parts = { name: box('h1'), Biscuit: box('.as-sit'), Start: box('.start'), sun: box('.sun'), ...(barking && { woof: box('.woof') }) }
        const all = Object.entries(parts)
        for (const [a, r] of all) {
          if (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight) out.push(`${a} leaves the window`)
          for (const [b, q] of all) if (a < b && !(barking && [a, b].includes('woof') && [a, b].includes('Biscuit')) && hit(r, q)) out.push(`${a} / ${b} overlap`)
        }
        if (parts.Start.height < 43.5) out.push('small button')
        const middle = (parts.name.left + parts.Biscuit.right) / 2
        if (Math.abs(middle - innerWidth / 2) > 2) out.push('not centred')
        return out
      }, moment === 'barking')
      assert.deepEqual(problems, [], `${size.join('x')} ${moment}`)
    }
  }
}

/* ---------- the tour before the landing page ---------- */
const tour = (n, opts) => landing(n, { tour: true, url: `${SITE}?tour`, ...opts })
const TOUR = ['When starting is hard', 'Start with your energy', 'Too big? Make it tiny', 'Just 2 minutes', 'That’s really it']

tests['tour: the first Start opens it, it teaches by doing, then the app opens, and only once'] = async (n) => {
  const u = await tour(n, { saved: REAL, url: SITE, reducedMotion: 'reduce' })
  await u.title('Nudgeling')
  assert.equal(await u.p.locator('.page-tour').count(), 0)
  await u.p.locator('.start').click()
  await u.title(TOUR[0])
  await u.tap('Show me')
  await u.see('Only 3 tasks today. The rest can rest.')
  await u.p.getByRole('radio', { name: /Low/ }).press('ArrowDown')
  await u.see('Only 5 tasks today. The rest can rest.')
  await u.p.getByRole('radio', { name: /High/ }).click()
  await u.see('Up to 8 tasks today.')
  await u.tap('Next')
  assert.equal(await u.p.locator('.tiny-steps li').count(), 0)
  await u.tap('Make it tiny')
  assert.equal(await u.p.locator('.tiny-steps li').count(), 4)
  await u.tap('Next')
  await u.tap('Start and fetch a bone')
  await u.p.locator('.mouth-bone').waitFor()
  await u.p.clock.runFor(3000)
  assert.equal(await u.clock(), '1:57')
  await u.tap('Next')
  await u.title(TOUR[4])
  for (const place of ['Today', 'Tools', 'Bones', 'Safe']) await u.see(place)
  await u.tap('Let’s go')
  await u.title('How’s your energy today?')
  assert.equal(u.p.url(), APP)
  assert.deepEqual((await u.state()).tasks.map((t) => t.title), REAL.tasks.map((t) => t.title), 'nothing of the tour is saved')
  await u.p.goBack()
  await u.title('Nudgeling')
  await u.p.locator('.start').click()
  await u.title('How’s your energy today?')
}

tests['tour: can be skipped at every step, and seen again'] = async (n) => {
  const u = await tour(n, { size: [390, 844] })
  await u.tap('Skip')
  await u.title('Hi, I’m Biscuit')
  for (let steps = 1; steps < TOUR.length; steps++) {
    await u.p.goto(`${SITE}?tour`)
    for (let i = 0; i < steps; i++) {
      await u.title(TOUR[i])
      const go = u.p.locator('.tour-go button')
      if (/tiny$|bone$/.test(await go.textContent())) await go.click()
      await u.p.getByRole('button', { name: i ? 'Next' : 'Show me', exact: true }).click()
    }
    await u.title(TOUR[steps])
    await u.tap('Skip')
    await u.title('Hi, I’m Biscuit')
    assert.equal(u.p.url(), APP)
  }
  const v = await open(n)
  await v.nav('Tools')
  await v.tap('Settings')
  await v.p.getByRole('link', { name: 'How Nudgeling works' }).click()
  await v.title(TOUR[0])
}

tests['tour: Back and refresh keep your place, and once over it stays over'] = async (n) => {
  const u = await tour(n, { url: SITE, reducedMotion: 'reduce' })
  await u.p.locator('.start').click()
  await u.tap('Show me')
  await u.tap('Next')
  await u.title(TOUR[2])
  await u.p.reload()
  await u.title(TOUR[2])
  await u.p.goBack()
  await u.title(TOUR[1])
  await u.tap('Back')
  await u.title(TOUR[0])
  await u.tap('Show me')
  await u.tap('Next')
  await u.tap('Skip')
  await u.title('Hi, I’m Biscuit')
  assert.equal(u.p.url(), APP)
  await u.p.goBack()
  await u.title('Nudgeling')
}

tests['tour: keyboard, double taps and blocked storage'] = async (n) => {
  const u = await tour(n, { size: [390, 844] })
  const at = () => u.p.evaluate(() => document.activeElement.textContent)
  assert.equal(await at(), TOUR[0])
  await u.p.getByRole('button', { name: 'Show me' }).press('Enter')
  await u.title(TOUR[1])
  assert.equal(await at(), TOUR[1])
  await u.p.getByRole('button', { name: 'Next' }).press('Enter')
  await u.p.getByRole('button', { name: 'Make it tiny' }).press('Enter')
  assert.equal(await at(), 'Next', 'the keyboard stays on the button')
  await u.p.reload()
  const b = await u.p.getByRole('button', { name: 'Make it tiny' }).boundingBox()
  for (let i = 0; i < 2; i++) {
    await u.p.mouse.click(b.x + b.width / 2, b.y + b.height / 2)
    await u.p.waitForTimeout(120)
  }
  await u.title(TOUR[2])
  assert.equal(await u.p.locator('.tiny-steps li').count(), 4, 'the steps are not skipped past')
  const v = await tour(n)
  await v.p.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError') } }))
  await v.p.reload()
  await v.tap('Skip')
  await v.title('Hi, I’m Biscuit')
}

for (const size of SIZES) {
  tests[`tour layout at ${size.join('x')}`] = async (n) => {
    const u = await tour(n, { size, reducedMotion: 'reduce' })
    await u.p.evaluate(() => document.fonts.ready)
    for (const label of ['Show me', 'Next', 'Make it tiny', 'Next', 'Start and fetch a bone', 'Next', 'Let’s go']) {
      const button = u.p.getByRole('button', { name: label, exact: true })
      await button.waitFor()
      await u.p.evaluate(() => (document.querySelector('.page').scrollTop = 0))
      const seen = await button.evaluate((b) => b.getBoundingClientRect().bottom <= innerHeight)
      assert.ok(seen, `${label} needs a scroll at ${size.join('x')}`)
      const lesson = await button.evaluate((b) => {
        const go = b.getBoundingClientRect()
        return [...document.querySelectorAll('.fits-row, .fits p')].every((e) => {
          const r = e.getBoundingClientRect(), last = e.lastElementChild?.getBoundingClientRect()
          return (r.bottom <= go.top || r.right <= go.left) && (last?.right ?? 0) <= innerWidth && r.bottom <= innerHeight
        })
      })
      assert.ok(lesson, `the answer to the energy choice is hidden at ${size.join('x')}`)
      assert.deepEqual(await u.p.evaluate(lookOver, false), [], `before ${label} at ${size.join('x')}`)
      await button.click()
    }
    await u.title('Hi, I’m Biscuit')
  }
}

/* ---------- run, a few at a time ---------- */
const only = process.argv[2]
const [part, parts] = (process.env.PART ?? '1/1').split('/').map(Number)
const queue = Object.entries(tests).filter(([n]) => !only || new RegExp(only).test(n)).filter((_, i) => i % parts === part - 1)
const total = queue.length
let failed = 0
await Promise.all(
  Array.from({ length: Number(process.env.WORKERS ?? 5) }, async () => {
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
