// The rules that need no browser: tiny steps, Spotify links, the calendar file, reading saved data.
// usage: node tools/unit.mjs
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

// The app is bundled, so its imports have no file ending. Node wants one.
registerHooks({
  resolve: (name, ctx, next) => next(/^\.{1,2}\/[^.]+$/.test(name) ? `${name}.ts` : name, ctx),
  load: (url, ctx, next) => {
    const r = next(url, ctx)
    return url.includes('/src/') ? { ...r, source: String(r.source).replaceAll('import.meta.env.BASE_URL', "'/'") } : r
  },
})
const memory = new Map()
const quiet = { addEventListener() {} }
const has = { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v) }
for (const [k, value] of Object.entries({ window: quiet, location: new URL('http://localhost/app/'), localStorage: has }))
  Object.defineProperty(globalThis, k, { value, configurable: true, writable: true })

const { suggestSteps } = await import('../src/steps.ts')
const { spotifyPlayer } = await import('../src/spotify.ts')
const { clean, addDays, daysBetween } = await import('../src/store.ts')
const { nudgeFile, readBackup } = await import('../src/files.ts')
const { todayCopy, GIFTS } = await import('../src/day.ts')

const tests = {
  'every suggestion is short enough for its box, and there are always four'() {
    for (const title of ['Write history essay', 'asdf', '', 'Pay rent', 'Call Dad', 'x'.repeat(60)])
      for (let again = 0; again < 8; again++) {
        const steps = suggestSteps(title, again)
        assert.equal(steps.length, 4)
        assert.equal(new Set(steps).size, 4)
        for (const s of steps) assert.ok(s.length > 0 && s.length <= 60, s)
      }
  },
  'the first step fits the task'() {
    const first = {
      'Write my history essay': /document/, 'Study for bio midterm': /notes/, 'Email the professor': /message/,
      'Physics problem set 4': /first question/, 'Do laundry': /clothing/, 'Call the dentist': /number/,
      'Lab report for chemistry': /results/, 'Read chapter 4': /page/, 'Group project slides': /deck/,
      'Apply for internship': /deadline/, 'Clean my room': /thing near you/, 'Fix the login bug': /project/,
      'Get out of bed': /Sit up/, 'Do problem sheets': /first question/, 'Read a research paper': /right page/,
      'Go to my 9am lecture': /time and the room/, 'Buy running shoes': /one thing you need/, 'Pay phone bill': /letter/,
      'Finish the rest of my homework': /instructions/, 'Write a speech': /document/, 'Update my résumé': /deadline/,
      'Text Sarah': /message/, 'Meeting with my advisor': /the time/, 'Report broken heater': /letter/,
      'Pay rent': /page or find the letter/, 'Go to the gym': /shoes/, 'Feed the lizard': /in front of you/,
    }
    for (const [title, want] of Object.entries(first)) assert.match(suggestSteps(title)[0], want, title)
  },
  'asking again gives something else'() {
    for (const t of ['Write essay', 'Feed the lizard']) assert.notDeepEqual(suggestSteps(t, 0), suggestSteps(t, 1))
  },
  'spotify links become players, and nothing else does'() {
    const id = '37i9dQZF1DWZeKCadgRdKQ'
    const want = `https://open.spotify.com/embed/playlist/${id}`
    for (const l of [`https://open.spotify.com/playlist/${id}?si=abc`, `open.spotify.com/playlist/${id}`, ` https://open.spotify.com/intl-de/playlist/${id} `, `spotify:playlist:${id}`, want])
      assert.equal(spotifyPlayer(l), want, l)
    for (const l of ['', 'hello', `https://evil.com/open.spotify.com/playlist/${id}`, `https://open.spotify.com.evil.com/playlist/${id}`, `javascript:alert(1)//open.spotify.com/playlist/${id}`, 'https://open.spotify.com/playlist/short', `https://open.spotify.com/user/${id}`])
      assert.equal(spotifyPlayer(l), null, l)
  },
  'the calendar file repeats daily, starts in the future, and has short lines'() {
    const now = new Date(2026, 2, 10, 10, 0)
    const link = `https://example.com/${'long/'.repeat(30)}app/`
    const early = nudgeFile('09:00', link, now)
    assert.match(early, /DTSTART:20260311T090000\r\n/)
    assert.match(nudgeFile('18:30', link, now), /DTSTART:20260310T183000\r\n/)
    assert.match(early, /RRULE:FREQ=DAILY\r\n/)
    assert.match(early, /BEGIN:VALARM[\s\S]*TRIGGER:PT0M/)
    const lines = early.split('\r\n')
    assert.ok(lines.every((l) => Buffer.byteLength(l) <= 75), 'line too long')
    assert.ok(early.replace(/\r\n /g, '').includes(`URL:${link}`))
  },
  'data from the first version is kept, with its one step'() {
    const old = { tasks: [{ id: 'a', title: 'Read', note: '', step: 'Open it' }, { id: 'b', title: 'Walk', note: '', doneOn: '2026-03-01' }], dumps: [{ id: 'd', text: 'x' }], habits: [{ id: 'h', name: 'Water' }], bones: 9, note: 'hi', energy: { day: '2026-03-10', level: 'low' }, lastVisit: '2026-03-10', route: { name: 'bones' }, boneGiven: { a: '2026-03-10' } }
    const s = clean(old)
    assert.deepEqual(s.tasks[0].steps, ['Open it'])
    assert.deepEqual(s.tasks[1].steps, [])
    assert.equal(s.tasks[1].doneOn, '2026-03-01')
    assert.deepEqual([s.bones, s.note, s.met, s.boneGiven.a, s.energy.level], [9, 'hi', true, '2026-03-10', 'low'])
    assert.deepEqual(clean(structuredClone(s)), s, 'cleaning twice changes nothing')
  },
  'broken or hostile data never gets through'() {
    for (const bad of [null, 1, 'x', [], {}, { tasks: 1, dumps: [], habits: [] }]) assert.equal(clean(bad), null)
    const s = clean({
      tasks: [null, 5, {}, { title: '  ' }, { title: 'ok', id: 1, steps: [1, null, 'go'], stepAt: 99, repeat: 'hourly', from: 'soon', doneOn: '2026-02-31' }, { title: 'a', id: 'same' }, { title: 'b', id: 'same' }],
      dumps: [{ text: 'fine' }, { text: 7 }], habits: [{ name: 'h', doneOn: 5 }],
      bones: -4, energy: { day: 'x', level: 'huge' }, timers: { focus: { endsAt: 'soon', remaining: NaN }, two: 4 },
      log: { nope: {}, '2026-03-01': { started: 'x', focus: -1 } }, settings: { focusLength: 9999, nudgeAt: '99:99' }, session: { taskId: 5 },
      wearing: { a: 1 }, lastVisit: 'never',
    })
    assert.deepEqual(s.tasks.map((t) => t.title), ['ok', 'a', 'b'])
    assert.equal(new Set(s.tasks.map((t) => t.id)).size, 3, 'ids are unique')
    assert.deepEqual([s.tasks[0].steps, s.tasks[0].stepAt === 0, s.tasks[0].repeat, s.tasks[0].from, s.tasks[0].doneOn], [['go'], true, undefined, undefined, undefined])
    assert.deepEqual([s.bones, s.energy, s.session, s.wearing, s.settings.focusLength, s.settings.nudgeAt], [0, null, null, null, 25, '09:00'])
    assert.deepEqual(s.log, { '2026-03-01': { started: [], done: [], focus: 0 } })
    assert.equal(s.dumps.length, 1)
  },
  'a backup is recognised, other files are not'() {
    const data = { tasks: [{ id: 'a', title: 'Read', steps: [] }], dumps: [], habits: [] }
    assert.equal(readBackup(JSON.stringify({ app: 'nudgeling', data })).tasks[0].title, 'Read')
    for (const t of ['', '{', '[]', 'null', JSON.stringify(data), JSON.stringify({ app: 'nudgeling' })]) assert.equal(readBackup(t), null, t)
  },
  'days are counted right across clock changes and years'() {
    assert.equal(addDays('2026-03-28', 2), '2026-03-30')
    assert.equal(addDays('2026-10-24', 2), '2026-10-26')
    assert.equal(addDays('2026-12-31', 1), '2027-01-01')
    assert.equal(daysBetween('2026-03-07', '2026-03-09'), 2)
  },
  'today reads well for any number of tasks'() {
    assert.deepEqual(todayCopy('low', 3, false), { title: 'Three bones today', sub: 'Low energy, so just 3 steps.' })
    assert.deepEqual(todayCopy('okay', 5, false), { title: 'Five bones today', sub: 'Okay energy, so 5 comfy steps.' })
    assert.deepEqual(todayCopy('high', 8, false), { title: 'Eight bones today', sub: 'High energy, so up to 8 steps.' })
    assert.deepEqual(todayCopy('low', 1, false), { title: 'One bone today', sub: 'Low energy, so just 1 step.' })
    assert.equal(todayCopy('low', 0, false).title, 'A clear day')
  },
  'gifts come one at a time, and never on the kennel’s bone'() {
    const at = GIFTS.map((g) => g.at)
    assert.deepEqual(at, [...new Set(at)].sort((a, b) => a - b))
    assert.ok(!at.includes(12))
  },
}

let failed = 0
for (const [name, run] of Object.entries(tests)) {
  try {
    run()
    console.log(`ok    ${name}`)
  } catch (e) {
    failed++
    console.log(`FAIL  ${name}\n      ${String(e.message).split('\n').slice(0, 12).join('\n      ')}`)
  }
}
console.log(`\n${Object.keys(tests).length - failed}/${Object.keys(tests).length} passed`)
process.exit(failed ? 1 : 0)
