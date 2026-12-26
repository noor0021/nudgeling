import type { Energy, Task } from './store'

/**
 * What a day looks like: used by the app and the landing page. Only types come from the
 * store, because loading the store counts as a visit.
 */
export const LIMIT: Record<Energy, number> = { low: 3, okay: 5, high: 8 }

export const LEVELS: { level: Energy; name: string; hint: string; tile: string }[] = [
  { level: 'low', name: 'Low', hint: '1–3 tiny steps', tile: 'lavender' },
  { level: 'okay', name: 'Okay', hint: 'A comfy day', tile: 'yellow' },
  { level: 'high', name: 'High', hint: 'Ready for more', tile: 'pink' },
]

export const COPY: Record<Energy, { title: string; sub: string }> = {
  low: { title: 'Three bones today', sub: 'Low energy, so just 3 steps.' },
  okay: { title: 'Five bones today', sub: 'Okay energy, so 5 comfy steps.' },
  high: { title: 'Eight bones today', sub: 'High energy, so up to 8 steps.' },
}

/** Sample content from the PDF. The PDF names three tasks; the others are the ones resting. */
export const SAMPLE_TASKS: Task[] = [
  { id: 't1', title: 'Read 2 pages', note: 'Biology, chapter 4', step: 'Open your book to chapter 4' },
  { id: 't2', title: 'Reply to one message', note: 'About 2 minutes', step: 'Open the message and read it' },
  { id: 't3', title: 'Fill your water bottle', note: 'A small win counts', step: 'Pick up your water bottle' },
  { id: 't4', title: 'Tidy one corner', note: 'Just your desk', step: 'Move one thing to where it lives' },
  { id: 't5', title: 'Write one sentence', note: 'For your essay', step: 'Open the document and scroll down' },
  { id: 't6', title: 'Pack your bag', note: 'For tomorrow', step: 'Put one thing in your bag' },
  { id: 't7', title: 'Check your timetable', note: 'A quick look', step: 'Open your timetable' },
  { id: 't8', title: 'Go outside', note: 'Five slow minutes', step: 'Put on your shoes' },
]
