// Every lesson is one entry here. The mini-game in lesson.js plays any of them,
// so a new lesson is a new entry, not new code. Who teaches it where is in world-data.js.
//
// pattern: one slot per beat. Each is 'up', 'down', 'left', 'right' or 'rest'
//          (a rest passes when the player presses nothing).
// subject: which picture grows on screen: 'counting', 'spelling' or 'calendar'.
// word:    for spelling, one character per slot (a space sits on a rest).
// guided:  shows the next arrow faintly while the player answers.
// times:   (optional) when each note falls, in beats from the start of the phrase.
//          Leave it out for one note per beat. 2.5 is an offbeat: the "and" after beat 2.
// perRow:  for times tables, how many apples make one group.
// words:   for 'words', 'palette' and 'sky' subjects, a word per slot ('' on a rest).
// colors:  for 'palette', the paint colour per slot.

const LESSONS = [
  {
    id: 'count-threes',
    pupil: 'Milo',
    subject: 'counting',
    bpm: 90,
    pattern: ['up', 'up', 'right', 'up', 'up', 'right', 'up', 'up', 'right', 'down', 'down', 'left'],
    passAt: 9,
    perfectsForBonus: 6,
    guided: true,
    intro: 'Can you count in threes with me, Milo?',
  },
  {
    id: 'spell-rosa',
    pupil: 'Rosa',
    subject: 'spelling',
    word: 'ROSA BRAMBLE',
    bpm: 92,
    pattern: ['up', 'right', 'up', 'left', 'rest', 'down', 'down', 'right', 'up', 'up', 'left', 'down'],
    passAt: 9,
    perfectsForBonus: 6,
    guided: false,
    intro: 'Rosa Bramble: four letters, a little space, then seven more.',
  },
  {
    id: 'days-of-week',
    pupil: 'Wren',
    subject: 'calendar',
    bpm: 96,
    pattern: ['left', 'up', 'right', 'up', 'left', 'rest', 'down', 'up', 'down', 'right', 'left', 'rest'],
    passAt: 9,
    perfectsForBonus: 6,
    guided: false,
    intro: 'Five school days, then a rest for the weekend. Ready, Wren?',
  },
  {
    id: 'twos-offbeat',
    pupil: 'Pip',
    subject: 'times',
    perRow: 2,
    bpm: 84,
    // seven pairs, each a beat and its "and", with a breath after the third pair
    pattern: ['up', 'right', 'up', 'right', 'up', 'left', 'down', 'right', 'down', 'right', 'down', 'left', 'up', 'up'],
    times: [0, 0.5, 1, 1.5, 2, 2.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5],
    passAt: 11,
    perfectsForBonus: 7,
    guided: false,
    intro: 'Two apples a beat: one on the beat, one on the "and". Listen for the and!',
  },
  {
    id: 'japanese-counting',
    pupil: 'Hana',
    title: 'Counting in Japanese',
    subject: 'words',
    bpm: 96,
    // counting to ten, with quick pairs (san-shi, hachi-kyu) and a rest after five and after ten
    words: ['ICHI', 'NI', 'SAN', 'SHI', 'GO', '', 'ROKU', 'SHICHI', 'HACHI', 'KYU', 'JU', ''],
    pattern: ['up', 'up', 'right', 'right', 'down', 'rest', 'left', 'left', 'up', 'up', 'down', 'rest'],
    times: [0, 1, 2, 2.5, 3, 4, 5, 6, 7, 7.5, 8, 9],
    passAt: 9,
    perfectsForBonus: 6,
    guided: false,
    intro: 'Ichi, ni, san-shi, go! Listen for the quick pairs.',
  },
  {
    id: 'italian-colours',
    pupil: 'Marco',
    title: 'Colours in Italian',
    subject: 'palette',
    bpm: 100,
    words: ['ROSSO', 'BLU', 'GIALLO', 'VERDE', '', 'ROSA', 'VIOLA', 'ARANCIO', 'BIANCO', 'NERO', 'ROSSO', 'BLU', 'GIALLO', 'VERDE'],
    colors: ['#e03838', '#3a6ad8', '#f0c828', '#3aa848', '', '#f08ab0', '#8a4ac8', '#f08828', '#f8f8f4', '#2a2a30', '#e03838', '#3a6ad8', '#f0c828', '#3aa848'],
    pattern: ['up', 'right', 'down', 'left', 'rest', 'up', 'up', 'right', 'down', 'down', 'left', 'up', 'right', 'up'],
    times: [0, 0.5, 1, 2, 3, 4, 4.5, 5, 5.5, 6, 7, 7.5, 8, 9],
    passAt: 11,
    perfectsForBonus: 7,
    guided: false,
    intro: 'Rosso, blu, giallo, verde! Each colour you catch goes on the palette.',
  },
  {
    id: 'desert-stars',
    pupil: 'Amira',
    title: 'Stars over the desert',
    subject: 'sky',
    bpm: 92,
    // a long-short "camel walk" rhythm: notes three quarters of a beat apart, then a quarter
    pattern: ['left', 'up', 'right', 'up', 'left', 'up', 'right', 'rest', 'down', 'up', 'down', 'left', 'right', 'up', 'up', 'rest'],
    times: [0, 0.75, 1.5, 2, 3, 3.75, 4.5, 5, 6, 6.75, 7.5, 8, 9, 9.75, 10.5, 11],
    passAt: 12,
    perfectsForBonus: 8,
    guided: false,
    intro: 'Looong-short, looong-short, like a camel walking. Each note lights a star.',
  },
]
