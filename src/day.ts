import type { Energy, Task } from './store'

/** What a day looks like at each energy level, and the sample day of the demo. */
export const LIMIT: Record<Energy, number> = { low: 3, okay: 5, high: 8 }

export const LEVELS: { level: Energy; name: string; hint: string; tile: string }[] = [
  { level: 'low', name: 'Low', hint: '1–3 tiny steps', tile: 'lavender' },
  { level: 'okay', name: 'Okay', hint: 'A comfy day', tile: 'yellow' },
  { level: 'high', name: 'High', hint: 'Ready for more', tile: 'pink' },
]

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight']

/** Title and subtitle of Today, for `n` tasks on the list. A full list reads as in the PDF. */
export function todayCopy(level: Energy, n: number, allDone: boolean): { title: string; sub: string } {
  if (n === 0) return { title: 'A clear day', sub: 'Nothing is waiting for you.' }
  const title = `${WORDS[n]} ${n === 1 ? 'bone' : 'bones'} today`
  if (allDone) return { title, sub: 'That is everything. Rest counts too.' }
  const steps = n === 1 ? 'step' : 'steps'
  const sub = {
    low: `Low energy, so just ${n} ${steps}.`,
    okay: `Okay energy, so ${n} comfy ${steps}.`,
    high: n === 1 ? 'High energy, and just 1 step.' : `High energy, so up to ${n} steps.`,
  }
  return { title, sub: sub[level] }
}

const task = (id: string, title: string, note: string, ...steps: string[]): Task => ({ id, title, note, steps, stepAt: 0 })

/** Sample content from the PDF. The PDF names three tasks; the others are the ones resting. */
export const SAMPLE_TASKS: Task[] = [
  task('t1', 'Read 2 pages', 'Biology, chapter 4', 'Open your book to chapter 4'),
  task('t2', 'Reply to one message', 'About 2 minutes', 'Open the message and read it'),
  task('t3', 'Fill your water bottle', 'A small win counts', 'Pick up your water bottle'),
  task('t4', 'Tidy one corner', 'Just your desk', 'Move one thing to where it lives', 'Put any rubbish in the bin', 'Wipe the space you cleared'),
  task('t5', 'Write one sentence', 'For your essay', 'Open the document and scroll down', 'Type one messy sentence', 'Read it back once'),
  task('t6', 'Pack your bag', 'For tomorrow', 'Put one thing in your bag', 'Check what tomorrow needs', 'Leave the bag by the door'),
  task('t7', 'Check your timetable', 'A quick look', 'Open your timetable'),
  task('t8', 'Go outside', 'Five slow minutes', 'Put on your shoes', 'Step out of the door', 'Walk to the nearest tree'),
]

/** Offered when there are no habits yet. */
export const HABIT_IDEAS = ['Drink water', 'Stretch', 'Take meds', 'Sleep by 1 am', 'Open a window', 'Eat something']

/** Things Biscuit can wear, and how many bones bring them. The kennel at 12 lives on the Bones page. */
export const GIFTS: { id: string; name: string; at: number }[] = [
  { id: 'bandana', name: 'Bandana', at: 3 },
  { id: 'flower', name: 'Flower', at: 6 },
  { id: 'bowtie', name: 'Bow tie', at: 9 },
  { id: 'glasses', name: 'Glasses', at: 16 },
  { id: 'beanie', name: 'Beanie', at: 24 },
  { id: 'cape', name: 'Cape', at: 35 },
  { id: 'crown', name: 'Flower crown', at: 50 },
  { id: 'cap', name: 'Graduation cap', at: 75 },
  { id: 'gold', name: 'Gold crown', at: 100 },
]
