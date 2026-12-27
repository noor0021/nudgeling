/**
 * Turns "Write history essay" into tiny steps, on the device. No server and no AI service:
 * a list of the things students put off, and a small way into each one.
 *
 * Each first step is something your hands can do in under two minutes. Rules are tried in
 * order, so the exact ones (lab report, cover letter) come before the broad ones (report, letter).
 */
type Rule = { when: RegExp; steps: string[] }

const RULES: Rule[] = [
  {
    when: /\b(out of bed|get up|wake up)\b/,
    steps: ['Sit up', 'Put both feet on the floor', 'Open the curtains', 'Drink some water'],
  },
  {
    when: /\bmake (my |the |your )?bed\b/,
    steps: ['Stand next to the bed', 'Pull the cover straight', 'Put the pillow on top', 'Stop there. It counts'],
  },
  {
    when: /\b(go|get|going|walk|head) (back )?to (my |the |a )?([\w:]+ ){0,2}(class|classes|lectures?|seminar|tutorial|lab|school|uni|university|campus|college|library)\b|\battend\b|\boffice hours\b/,
    steps: ['Check the time and the room', 'Put one thing in your bag', 'Put on your shoes', 'Step out of the door'],
  },
  {
    when: /\b(e-?mails?|reply|respond|messages?|dms?|text (back|my|mum|mom|dad)|whatsapp|inbox)\b|^text /,
    steps: ['Open the message and read it', 'Type “Hi” and their name', 'Write one plain sentence', 'Press send without rereading twice'],
  },
  {
    when: /^(buy|order|sell|return(?!.*call))\b|\b(shopping|groceries)\b/,
    steps: ['Write down the one thing you need', 'Check where you can get it', 'Put your bag by the door', 'Go, or order just that'],
  },
  {
    when: /^cancel\b|^report (a |an |the |my )?(broken|problem|issue|fault|lost|leak)/,
    steps: ['Open the page or find the letter', 'Read only what it asks for', 'Get out the one thing you need', 'Fill in the first box'],
  },
  {
    when: /^(practi[sc]e|rehearse)\b(?!.*\b(problems?|questions?|exams?|papers?|tests?)\b)/,
    steps: ['Get it out and in front of you', 'Do the easiest bit once', 'Pick one tricky bit', 'Go through it slowly, twice'],
  },
  {
    when: /\b(cover letter|cv|resume|internships?|job|jobs|scholarships?|apply|applications?|linkedin|portfolio|personal statement)\b/,
    steps: ['Open the page and find the deadline', 'List what it asks for', 'Fill in your name and the easy boxes', 'Answer one question, roughly'],
  },
  {
    when: /\b(call|appointment|dentist|doctor|gp|therapist|haircut|optician)\b|^(phone|ring) (?!bill|case|screen|charger)/,
    steps: ['Find the number and put it on screen', 'Write down your first sentence', 'Press call, or book it online', 'Note what they said'],
  },
  {
    when: /\b(lab report|lab write-?up|experiment|practical(?! exam))\b/,
    steps: ['Open your results', 'Type the title and the aim', 'Put the numbers in one table', 'Write one sentence about what happened'],
  },
  {
    when: /\b(slides?|presentation|powerpoint|pitch|deck|poster)\b/,
    steps: ['Open a blank deck', 'Type only the title slide', 'Write one heading on each of 3 slides', 'Add one point to the first one'],
  },
  {
    when: /^(book|reserve)\b(?!.*\b(report|review|club)\b)/,
    steps: ['Open the booking page', 'Pick a day', 'Fill in the first box', 'Press book'],
  },
  {
    when: /\b(group project|group work|group meeting|teammates?|group chat)\b/,
    steps: ['Open the group chat', 'Read what was said last', 'Ask one question or pick one part', 'Do five minutes of your part'],
  },
  {
    when: /\b(code|coding|a program|programming|debug|bugs?|(my|our|an|build|fix) (\w+ )?(app|website)|python|java|javascript|sql|leetcode|github|algorithms?|hackathon)\b/,
    steps: ['Open the project, nothing else', 'Run it and see what happens', 'Write the next change as a comment', 'Change one small thing and run it'],
  },
  {
    when: /\bmeetings?\b/,
    steps: ['Check the time, and the place or link', 'Write down one thing you want to say', 'Open the link, or put on your shoes', 'Be there. That is enough'],
  },
  {
    when: /^((re-?|finish|start|do|my|the) ?)*read(ings?)?\b/,
    steps: ['Open it to the right page', 'Read just the first paragraph', 'Read to the end of the page', 'Write one line about it'],
  },
  {
    when: /\b(equations?|problem sets?|psets?|problems|exercises|exercise (sheets?|\d+)|(problem|tutorial|example|question) sheets?|worksheets?|past papers?)\b/,
    steps: ['Open the first question', 'Write down what you are given', 'Try one line, even a wrong one', 'Circle where you got stuck'],
  },
  {
    when: /\b(essays?|papers?|dissertation|thesis|report|paragraphs?|introduction|conclusion|coursework|article|blog|write|writing|draft|sentences?|journal|speech|case study)\b/,
    steps: ['Open the document and type a title', 'Write one messy sentence', 'Jot down 3 points you could make', 'Turn one point into a paragraph'],
  },
  {
    when: /\b(exams?|tests?|quiz|quizzes|midterms?|finals|final$|revise|revision|study(?! (room|abroad))|studying|memori[sz]e|notes)\b/,
    steps: ['Put your notes in front of you', 'Pick one topic, not all of them', 'Read one page of it', 'Close it and say what you remember'],
  },
  {
    when: /\b(flash ?cards?|vocab|vocabulary|language|spanish|french|german|hindi|japanese|duolingo|piano|guitar|violin|drums|practi[sc]e|rehearse)\b/,
    steps: ['Get it out and in front of you', 'Do the easiest bit once', 'Pick one tricky bit', 'Go through it slowly, twice'],
  },
  {
    when: /\b(read|reading|chapters?|textbook|novel|pages)\b/,
    steps: ['Open it to the right page', 'Read just the first paragraph', 'Read to the end of the page', 'Write one line about it'],
  },
  {
    when: /^(?!edit\b).*\b(lectures?|recording|video|webinar)\b/,
    steps: ['Open it and put on headphones', 'Write today’s date at the top', 'Go through the first five minutes', 'Write down one thing you noticed'],
  },
  {
    when: /\b(maths?|calculus|algebra|geometry|statistics|physics|chemistry)\b/,
    steps: ['Open the first question', 'Write down what you are given', 'Try one line, even a wrong one', 'Circle where you got stuck'],
  },
  {
    when: /\b(laundry|washing|clothes|bedding|bed ?sheets|(wash|change) (my |the )?sheets|ironing)\b/,
    steps: ['Pick up one piece of clothing', 'Put an armful in the machine', 'Press start and set a timer', 'Hang up or fold five things'],
  },
  {
    when: /\b(dishes|washing up|dishwasher|kitchen|sink)\b/,
    steps: ['Run the warm water', 'Wash one cup', 'Wash things for one song', 'Leave the rest to soak'],
  },
  {
    when: /\b(cook|cooking|meal|dinner|lunch|breakfast|eat|food|bake)\b/,
    steps: ['Look at what you have', 'Pick the easiest thing', 'Get out one pan or plate', 'Make it. Simple counts'],
  },
  {
    when: /\b(clean|cleaning|tidy|unpack|(my|the|this) room|bedroom|desk|declutter|vacuum|hoover|bathroom|wardrobe|closet|bins?|trash|rubbish)\b/,
    steps: ['Pick up one thing near you', 'Put any rubbish in one bag', 'Clear one surface', 'Stop when a song ends'],
  },
  {
    when: /\b(shower|bath|teeth|wash (my|your) (hair|face)|skincare|get dressed|get ready)\b/,
    steps: ['Stand up', 'Walk to the bathroom', 'Turn on the tap', 'Do the quick version'],
  },
  {
    when: /\b(gym|run|running|jog|walk|workout|exercise|yoga|stretch|swim|cycling|bike ride|football|outside|fresh air)\b/,
    steps: ['Put on your shoes', 'Fill your water bottle', 'Move for two minutes', 'Carry on, or call it done'],
  },
  {
    when: /\b(pay|bills?|bank|fees?|rent|tax|taxes|budget|forms?|paperwork|register|registration|enrol|enroll|visa|passport|renew|insurance|documents?)\b/,
    steps: ['Open the page or find the letter', 'Read only what it asks for', 'Get out the one thing you need', 'Fill in the first box'],
  },
  {
    when: /\b(buy|shop|shopping|groceries|order|supermarket|return|parcel|post office|pick up|collect)\b/,
    steps: ['Write down the one thing you need', 'Check where you can get it', 'Put your bag by the door', 'Go, or order just that'],
  },
  {
    when: /\b(pack|packing|suitcase|luggage|bag|travel|move out|moving)\b/,
    steps: ['Put the empty bag on the bed', 'Put in one thing', 'Add your charger and keys', 'Write down what is missing'],
  },
  {
    when: /\b(plan|planning|organi[sz]e|schedule|timetable|calendar|to-?do|sort out|decide|choose|research|look up)\b/,
    steps: ['Open one blank page', 'Write whatever comes to mind', 'Circle the one that matters most', 'Give it a day, not a perfect plan'],
  },
  {
    when: /\b(sleep|to bed|bedtime|nap|wind down)\b|\b(and|to|a|some) rest$|^rest\b/,
    steps: ['Put your phone on to charge', 'Turn down one light', 'Get into something comfy', 'Lie down. That is all'],
  },
  {
    when: /\b(assignment|homework|project|module|course|class|lab)\b/,
    steps: ['Open the instructions', 'Read them once, slowly', 'Write the smallest first part', 'Do just that part'],
  },
]

/** For everything else. Asking again gives the next one. */
const ANYTHING: string[][] = [
  ['Get it in front of you', 'Look at it for one minute', 'Do the easiest part first', 'Decide if you want to do more'],
  ['Clear a small space for it', 'Say out loud what comes first', 'Do only that', 'Write down what comes next'],
  ['Find the one thing you need for it', 'Set it down where you can see it', 'Work on it for one song', 'Leave it ready for next time'],
]

/** Four tiny steps for a task. `again` counts how often you asked: each time gives another set. */
export function suggestSteps(title: string, again = 0): string[] {
  const text = title.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[’']/g, '’').trim()
  const found = RULES.filter((r) => r.when.test(text))
  const sets = [...found.map((r) => r.steps), ...ANYTHING]
  return [...sets[again % sets.length]]
}
