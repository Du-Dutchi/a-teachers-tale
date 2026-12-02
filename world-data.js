// The world as data: maps, furniture, doors and people.
// A new pupil is a new entry in PEOPLE (plus their lesson in lessons.js): no code changes.
//
// Map tiles, one character each:
//   .  wooden floor        W  wall (solid)          D  doorway (an exit, see doors)
//   g  ground (grass, or sand in seaside and desert places)
//   ,  flowers             =  path                  p  pier planks (walkable over water)
//   t  trees (solid)       f  fence (solid)         w  water (solid)
//   b  bush (solid)        o  rock (solid)          u  tree stump (solid)
// A map's `theme` sets how those look: meadow (the default), blossom, seaside or desert.
//
// Furniture sits on top of the tiles. x, y are its top-left tile; w, h its size in tiles.
// Kinds: house, stall, sign, noticeboard, gate, torii, lantern, boat, well, pots, desk,
// bookshelf, chalkboard, starchart, window, lamp, bed, table, stool, plant, rug, mat.
// Houses take a `style` (cottage, pagoda, white, adobe) and a `roof` colour. Stalls take
// `colors` for their awning. Beds and rugs take a `color`.
// A map with `indoor: true` gets a wooden frame around it.
// `tall: true` furniture is drawn in front of anyone behind it but is walkable, except for
// the tiles listed in `blocks` ([dx, dy] from its corner): a torii's posts, say.
// Actions: 'shop' (with `shop: '<id>'`, see SHOPS), 'notices', 'stars', 'chalkboard'.
// A gate with `gate: '<id>'` opens once paid for (see GATES).
// Add `say: [...]` to make anything readable.
//
// Doors: stepping on (x, y) moves Daisy to (tx, ty) on map `to`, facing `face`.

const START = { map: 'home', x: 3, y: 6, dir: 'right' }

const INTRO = [
  'Daisy: Another day of lessons. Milo is visiting this morning, and Rosa Bramble wants a house call.',
  'Daisy: Eddie’s snoozing on his mat. If I talk to him, he can come along.',
  'Daisy: And Pauly’s home today. He’ll help with my lessons if I bring him chocolate from Hazel’s stall.',
  'Daisy: (Arrow keys to walk. Space to talk or read. Esc for the menu.)',
]

// Daisy's dog. He starts on his mat at `home`, and runs back there when told to go home.
// A treat makes him happy for his next `happyLessons` passed lessons with Daisy:
// each pays `bonusCoins` extra, and Daisy walks `speedBoost` times faster with him.
const EDDIE = {
  name: 'Eddie',
  home: { map: 'home', x: 1, y: 7 },
  happyLessons: 5,
  bonusCoins: 1,
  speedBoost: 1.2,
}

// Daisy's husband. Each time Daisy comes home he's busy with one of his `activities`, picked
// at random. Give him chocolate and he fills in `prefill` notes of each of Daisy's next
// `lessons` lessons for her.
const PAULY = {
  name: 'Pauly',
  look: 'pauly',
  map: 'home',
  prefill: 3,
  lessons: 4,
  activities: {
    pc: { x: 10, y: 6, dir: 'up', lines: ['Nearly fixed this bug… there! Hi, love.', 'Just answering emails. How are the lessons going?', 'I’m building a little game. It has a dog in it. Guess who he’s based on?'] },
    weights: { x: 9, y: 7, dir: 'down', lines: ['Eight… nine… TEN! Phew. Hi, Daisy!', 'Leg day tomorrow. Arm day today. Every day is arm day.', 'Want a go? No? Fair enough.'] },
    dance: { x: 9, y: 7, dir: 'down', lines: ['You caught me! This song is too good not to dance to.', 'Ba-dum, ba-dum… see? I’ve got rhythm too!', 'One more spin, then I’ll put the kettle on.'] },
  },
  ask: 'Give Pauly a chocolate',
  thanks: [
    'Chocolate! You’re the best.',
    'Pauly: Tell you what, I’ll help plan your next four lessons. I’ll fill in three notes in each one.',
    'Daisy: (In each of my next 4 lessons, 3 notes will already be done, marked with a pink ♥.)',
  ],
  already: ['Pauly: I’m still planning your lessons, love. Save that chocolate for when my plans run out.'],
}

// The golden tea set. A "perfect lesson" is every note right (Pauly's filled-in notes count). When
// every lesson in a part's `lessons` has had one, Daisy finds that part. She carries it home,
// gives it to Pauly, and he fits it onto the set (see it with "Look at the golden tea set").
const TEA_SET = {
  parts: [
    { id: 'body', name: 'teapot body', village: 'Applecross', lessons: ['count-threes', 'spell-rosa', 'days-of-week'] },
    { id: 'spout', name: 'spout', village: 'Fernhollow', lessons: ['twos-offbeat', 'flower-names', 'telling-time'] },
    { id: 'handle', name: 'handle', village: 'Sakurazaka', lessons: ['japanese-counting', 'japanese-colours', 'origami-shapes'] },
    { id: 'lid', name: 'lid', village: 'Costa Azul', lessons: ['italian-colours', 'italian-words', 'italian-days'] },
    { id: 'tray', name: 'tray and teacups', village: 'Oasis of Zahra', lessons: ['desert-stars', 'threes-dates', 'desert-flowers'] },
  ],
  legend: [
    'Pauly: You know the old story about the golden tea set? It was split up and hidden around the villages, one piece in each.',
    'Pauly: They say a piece turns up for a teacher who gives every pupil in a village a perfect lesson. Every note right, and my notes count too!',
    'Pauly: Bring me any pieces you find and I’ll put it back together.',
  ],
}

// ----- Chapter 2: across the sea -----
// The golden tea set is the key: once Pauly has fitted every piece, Captain Marina's boat at
// Costa Azul's pier sails Daisy (and Eddie, if he's following) to four new villages.
// Each voyage is a ~5 second scene at sea, then the chapter's title card.
const VOYAGES = {
  out: { to: 'jade', x: 11, y: 11, dir: 'up', title: 'Chapter 2', sub: 'Across the Sea', ask: 'All aboard for Jade Harbour, across the sea?' },
  home: { to: 'costa', x: 11, y: 11, dir: 'up', title: 'Chapter 1', sub: 'Home Waters', ask: 'Sail home to Costa Azul?' },
}
const CAPTAIN = {
  name: 'Captain Marina',
  locked: [
    'Captain Marina: Ahoy, teacher! The Golden Gull sails to lands across the sea.',
    'Captain Marina: But an old promise says she only sails for the keeper of the golden tea set. Bring it together and we’ll cast off!',
  ],
  ready: ['Captain Marina: Is that… the golden tea set, whole again? Then the old promise is kept. The Golden Gull is yours to sail!'],
  noEddie: 'Eddie isn’t with you. He’ll wait at home with Pauly. (Ask him to follow you first if you’d like him to come.)',
  back: ['Captain Marina: Ahoy, Daisy! The tide’s right for Costa Azul whenever you are.'],
}
// Chapter 2's villages and their lessons, for the notebook.
const CHAPTER_TWO = [
  { village: 'Jade Harbour', lessons: ['mandarin-counting', 'mandarin-colours', 'ni-hao-daisy'] },
  { village: 'Bloemendam', lessons: ['dutch-tulips', 'dutch-days', 'fiets-en-kaas'] },
  { village: 'Wattle Creek', lessons: ['aussie-animals', 'fours-table', 'southern-cross'] },
  { village: 'Mbuyu Village', lessons: ['swahili-counting', 'swahili-colours', 'kanga-shapes'] },
]

// Stars mark how far Daisy has come as a teacher. Each is earned once, when every lesson
// in `needs` has been passed. Repeat lessons still pay coins but never give more stars.
const STARS = [
  {
    id: 'first-house-call',
    title: 'First house call',
    needs: ['count-threes', 'spell-rosa'],
    lines: ['Daisy: A lesson at home and my first house call. Word will get around the village!'],
  },
  {
    id: 'two-villages',
    title: 'Teacher of two villages',
    needs: ['twos-offbeat'],
    lines: ['Daisy: Pupils in Applecross and Fernhollow. I hear there’s a blossom town south of Fernhollow…'],
  },
  {
    id: 'blossom',
    title: 'Under the cherry blossoms',
    needs: ['japanese-counting'],
    lines: ['Daisy: Ichi, ni, san! Next, the coast road to the sea.'],
  },
  {
    id: 'seaside',
    title: 'Teacher by the sea',
    needs: ['italian-colours'],
    lines: ['Daisy: Rosso, blu, giallo! They say there’s an oasis further east.'],
  },
  {
    id: 'desert',
    title: 'Stars over the oasis',
    needs: ['desert-stars'],
    lines: ['Daisy: Five villages, five stars! Pauly says an old boat waits at Costa Azul’s pier, for whoever makes the golden tea set whole…'],
  },
  // Chapter 2
  {
    id: 'jade',
    title: 'Across the sea',
    needs: ['mandarin-counting'],
    lines: ['Daisy: Yī, èr, sān! A new land and a new star. I hear Bloemendam is along the road east.'],
  },
  {
    id: 'tulips',
    title: 'Teacher among the tulips',
    needs: ['dutch-tulips'],
    lines: ['Daisy: Tulp, roos, lelie! Next, the long dusty track south to Wattle Creek.'],
  },
  {
    id: 'outback',
    title: 'Outback teacher',
    needs: ['aussie-animals'],
    lines: ['Daisy: G’day, Wattle Creek! They say Mbuyu Village lies east, under the baobab trees.'],
  },
  {
    id: 'savanna',
    title: 'Under the baobab tree',
    needs: ['swahili-counting'],
    lines: ['Daisy: Moja, mbili, tatu… nine stars! What a voyage. That’s every village for now. Thank you for playing!'],
  },
]

// Notes on the Applecross noticeboard. A note shows once Daisy has at least `stars` stars.
const NOTICES = [
  { stars: 0, text: 'LESSONS WITH MISS DAISY. Numbers, letters and more, all set to a beat. Ask at the cottage with the red roof.' },
  { stars: 0, text: 'HAZEL’S STALL now sells chocolate! 7 coins. (Mr Pauly’s favourite.)' },
  { stars: 1, text: 'Wren keeps mixing up her school days. Could Miss Daisy help? (She plays by the south fence.)' },
  { stars: 1, text: 'THE ROAD TO FERNHOLLOW is open to travellers. 25 coins at the south gate.' },
  { stars: 2, text: 'SAKURAZAKA, the blossom town south of Fernhollow, is asking for a teacher. Road toll: 30 coins.' },
  { stars: 3, text: 'COSTA AZUL by the sea: sunshine, boats and a pupil who loves to paint. Coast road toll: 40 coins.' },
  { stars: 4, text: 'THE OASIS OF ZAHRA, east of Costa Azul. Desert road toll: 50 coins. Bring a hat!' },
  { stars: 5, text: 'A SAILING BOAT waits at Costa Azul’s pier. Captain Marina says the Golden Gull sails only for the keeper of the golden tea set.' },
]

// Gates that open once Daisy pays. `cost` is in coins.
const GATES = {
  'fernhollow-road': {
    cost: 25,
    ask: 'The road to Fernhollow. The toll box says: 25 coins to open the gate.',
    opened: 'The gate creaks open. The road south to Fernhollow is clear!',
    tooPoor: 'Not enough coins yet. Teaching a few more lessons should do it.',
  },
  'sakura-road': {
    cost: 30,
    ask: 'The road to Sakurazaka, the blossom town. The toll box says: 30 coins.',
    opened: 'The gate swings open. Pink petals drift up the road from the south!',
    tooPoor: 'Not enough coins yet. A few more lessons should do it.',
  },
  'coast-road': {
    cost: 40,
    ask: 'The coast road to Costa Azul. The toll box says: 40 coins.',
    opened: 'The gate opens. Daisy can smell the sea already!',
    tooPoor: 'Not enough coins yet. Repeat lessons still pay.',
  },
  'desert-road': {
    cost: 50,
    ask: 'The desert road to the Oasis of Zahra. The toll box says: 50 coins.',
    opened: 'The gate opens onto warm sand and a long, sunny road east.',
    tooPoor: 'Not enough coins yet. Repeat lessons still pay.',
  },
  // Chapter 2
  'polder-road': {
    cost: 40,
    ask: 'The road east to Bloemendam. The toll box says: 40 coins.',
    opened: 'The gate swings open. Far off, windmills turn over fields of tulips!',
    tooPoor: 'Not enough coins yet. Repeat lessons still pay.',
  },
  'outback-road': {
    cost: 50,
    ask: 'The long track south to Wattle Creek. The toll box says: 50 coins.',
    opened: 'The gate opens onto red earth and gum trees. A kookaburra laughs somewhere!',
    tooPoor: 'Not enough coins yet. Repeat lessons still pay.',
  },
  'savanna-road': {
    cost: 60,
    ask: 'The road east to Mbuyu Village. The toll box says: 60 coins.',
    opened: 'The gate opens onto golden grass. Somewhere ahead, drums are playing.',
    tooPoor: 'Not enough coins yet. Repeat lessons still pay.',
  },
}

// The naughty magpie that swoops at Daisy outdoors. Times are in seconds.
//   between  a random wait between swoops     circle  time spent circling before it dives
//   dive     how long the dive takes          window  the part of the dive (0 to 1) where Space swats it
//   stunned  how long it stays away after being swatted
const MAGPIE = {
  steal: 2,
  firstWait: [24, 40],
  between: [50, 90], // half as often as it used to swoop
  circle: 2.4,
  dive: 0.95,
  window: [0.6, 1.0],
  stunned: 75,
  intro: [
    'Daisy: Oh no, that naughty magpie is circling again!',
    'Daisy: (When a spark ✦ flashes over my head, press Space to swat it away. Too early or too late, and it snatches 2 coins.)',
  ],
}

// The catch with taking Eddie along: outdoors, a white rabbit may turn up and he'll chase it.
// Each time Daisy arrives somewhere outdoors with Eddie following, there's a `chance` it appears
// after a wait of `appear` seconds. Daisy catches Eddie by standing next to him and pressing
// Enter (or Space). After `chase` seconds he chases it off the map, and comes home to his mat
// `wildFor` seconds later. Speeds are in tiles per second (Daisy walks at 5.5).
const RABBIT = {
  chance: 0.3,
  appear: [8, 25],
  hop: 6,
  eddieSpeed: 4.6,
  chase: 25,
  wildFor: 300,
  start: 'A white rabbit! Eddie’s after it! Catch up to him and press Enter.',
  caught: 'Good boy, Eddie!',
  wild: 'Eddie has gone wild, he’ll be home soon.',
  back: 'Eddie is back home on his mat, muddy and happy.',
}

// The good side of taking Eddie along: an angry cat may stalk Daisy outdoors (rarer than the
// rabbit). If it reaches her it scratches and takes `steal` coins, unless Eddie is following:
// he scares it off once it's within `guard` tiles. It gives up after `giveUp` seconds.
const ANGRY_CAT = {
  chance: 0.15,
  appear: [10, 30],
  speed: 3.4,
  steal: 10,
  guard: 3,
  giveUp: 22,
  start: 'An angry cat is stalking Daisy! Keep away from it, or keep Eddie close.',
  scared: 'Eddie chased the cat away!',
}

// Village life: who might be out and about. Each time Daisy arrives somewhere, every scene
// shows up with its `chance` (0 to 1), at one of its `spots`.
// Kinds:
//   fisher    sits facing `dir` (left or right) at the water with a rod
//   feeder    sits facing `dir` at a pond, tossing crumbs to the fish
//   picnic    a 2 x 2 spread for two; `style` blanket, towel (with a beach umbrella) or rug (with tea)
//   kite      flies a kite; `colors` for the kite
//   sweeper   sweeps up leaves or petals
//   musician  plays an `instrument` (guitar or drum); music notes float up
//   walker    roams the whole map with a dog (`coat`: patch, spot, shiba or sandy)
const AMBIENT = [
  // Applecross
  { kind: 'fisher', map: 'village', chance: 0.85, name: 'Old Ned', looks: ['ned'], spots: [{ x: 7, y: 11, dir: 'left' }],
    lines: ['Shh… they’re biting today.', 'Caught a trout this big yesterday. Well, nearly this big.', 'Fishing’s like your lessons, Miss Daisy. All about timing.'] },
  { kind: 'picnic', map: 'village', chance: 0.7, name: 'The Pennys', looks: ['mabel', 'tom'], spots: [{ x: 19, y: 10 }, { x: 8, y: 2 }],
    lines: ['Care for a jam sandwich, Miss Daisy?', 'Lovely day for a picnic!', 'Tom ate all the strawberries again.'] },
  { kind: 'kite', map: 'village', chance: 0.7, name: 'Ivy', looks: ['ivy'], spots: [{ x: 10, y: 5 }, { x: 22, y: 12 }, { x: 17, y: 16 }],
    lines: ['Wheee! It’s nearly touching the clouds!', 'Mind the string, Miss Daisy!', 'Can kites see the sea from up there?'] },
  { kind: 'walker', map: 'village', chance: 0.8, name: 'Bert', looks: ['bert'], coat: 'patch', spots: [{ x: 6, y: 9 }, { x: 19, y: 9 }, { x: 12, y: 12 }],
    lines: ['Morning! Biscuit says hello to Eddie.', 'Biscuit decides where we go. I just hold the lead.', 'Watch out for that magpie. It had my sandwich last week!'] },

  // Fernhollow
  { kind: 'fisher', map: 'fernhollow', chance: 0.85, name: 'Fern', looks: ['mabel'], spots: [{ x: 15, y: 11, dir: 'right' }],
    lines: ['The pond’s full of little silver ones.', 'Ooh, a nibble!'] },
  { kind: 'picnic', map: 'fernhollow', chance: 0.6, name: 'The Ashby twins', looks: ['tom', 'ivy'], spots: [{ x: 3, y: 10 }],
    lines: ['We’re having a picnic for two. And a half, if you count the ants.'] },
  { kind: 'kite', map: 'fernhollow', chance: 0.7, name: 'Moss', looks: ['tom'], spots: [{ x: 7, y: 11 }, { x: 14, y: 5 }],
    lines: ['Higher! Higher!', 'My kite’s called Captain Swoop.'] },
  { kind: 'walker', map: 'fernhollow', chance: 0.7, name: 'Agnes', looks: ['gran'], coat: 'spot', spots: [{ x: 4, y: 7 }, { x: 15, y: 7 }],
    lines: ['Pepper and I go wherever her nose takes us!'] },

  // Sakurazaka
  { kind: 'sweeper', map: 'sakura', chance: 0.85, name: 'Mrs Tanaka', looks: ['tanaka'], spots: [{ x: 8, y: 8 }, { x: 15, y: 8 }],
    lines: ['The petals fall faster than I can sweep them. I don’t mind at all.', 'Every spring the whole town turns pink.'] },
  { kind: 'feeder', map: 'sakura', chance: 0.85, name: 'Kenji', looks: ['kenji'], spots: [{ x: 7, y: 11, dir: 'left' }],
    lines: ['The big orange koi is called Captain. He’s very greedy.', 'Koi can live for a hundred years, you know.'] },
  { kind: 'kite', map: 'sakura', chance: 0.7, name: 'Yuki', looks: ['yuki'], colors: ['#e04848', '#f8f8f8', '#4a78d0'], spots: [{ x: 16, y: 12 }, { x: 7, y: 4 }],
    lines: ['My kite is shaped like a carp. It swims in the sky!', 'Higher than the blossoms!'] },
  { kind: 'walker', map: 'sakura', chance: 0.8, name: 'Mr Mori', looks: ['mori'], coat: 'shiba', spots: [{ x: 4, y: 8 }, { x: 17, y: 8 }],
    lines: ['This is Hachi. He knows every blossom tree in town.', 'Hachi wants to meet your dog!'] },

  // Costa Azul
  { kind: 'fisher', map: 'costa', chance: 0.85, name: 'Nonno Gino', looks: ['gino'], spots: [{ x: 11, y: 14, dir: 'right' }],
    lines: ['The sea always gives you something. Even if it’s just a boot.', 'Sardines tonight, I promise!'] },
  { kind: 'musician', map: 'costa', chance: 0.8, name: 'Luca', looks: ['luca'], instrument: 'guitar', spots: [{ x: 7, y: 8 }, { x: 8, y: 4 }],
    lines: ['♪ O sole mio… ♪ Oh, ciao, Daisy!', 'Music is just a lesson you can dance to.'] },
  { kind: 'picnic', map: 'costa', chance: 0.75, name: 'Sofia and Bea', looks: ['sofia', 'bea'], style: 'towel', spots: [{ x: 3, y: 9 }, { x: 16, y: 9 }],
    lines: ['The sun is perfect today!', 'Have you tried the lemon ice cream here?'] },
  { kind: 'walker', map: 'costa', chance: 0.7, name: 'Marta', looks: ['marta'], coat: 'spot', spots: [{ x: 4, y: 6 }, { x: 17, y: 6 }],
    lines: ['Pepe loves chasing the waves.', 'We walk the whole harbour every evening.'] },

  // The Oasis of Zahra
  { kind: 'musician', map: 'zahra', chance: 0.85, name: 'Karim', looks: ['karim'], instrument: 'drum', spots: [{ x: 6, y: 8 }, { x: 14, y: 4 }],
    lines: ['Doum, tak-tak, doum, tak! Can you feel it?', 'The drum is the heartbeat of the market.'] },
  { kind: 'picnic', map: 'zahra', chance: 0.75, name: 'Layla and Sami', looks: ['layla', 'sami'], style: 'rug', spots: [{ x: 19, y: 13 }, { x: 4, y: 12 }],
    lines: ['Mint tea? It’s very sweet!', 'We sit here every afternoon to watch the palms.'] },
  { kind: 'sweeper', map: 'zahra', chance: 0.7, name: 'Hassan', looks: ['hassan'], spots: [{ x: 9, y: 6 }, { x: 14, y: 6 }],
    lines: ['The wind brings the sand back every day. So I sweep every day!'] },
  { kind: 'walker', map: 'zahra', chance: 0.7, name: 'Nadia', looks: ['nadia'], coat: 'sandy', spots: [{ x: 3, y: 6 }, { x: 19, y: 7 }],
    lines: ['Zara is a desert dog. She never gets hot paws!'] },

  // ===== Chapter 2 =====
  // Jade Harbour
  { kind: 'kite', map: 'jade', chance: 0.8, name: 'Xiao Long', looks: ['xiao'], colors: ['#e03838', '#f0c828', '#e03838'], spots: [{ x: 9, y: 3 }, { x: 6, y: 10 }],
    lines: ['My kite is a dragon! Xiao Long means little dragon. That’s me!', 'Higher! Dragons belong in the clouds.'] },
  { kind: 'sweeper', map: 'jade', chance: 0.8, name: 'Grandma Zhou', looks: ['zhou'], spots: [{ x: 8, y: 7 }, { x: 14, y: 7 }],
    lines: ['A clean doorstep brings good luck. That’s what my grandma said.', 'The boats bring sand, the wind brings leaves. I sweep them both!'] },
  { kind: 'musician', map: 'jade', chance: 0.75, name: 'Auntie Fang', looks: ['fang'], instrument: 'guitar', spots: [{ x: 13, y: 4 }, { x: 3, y: 10 }],
    lines: ['♪ A song for the boats coming home… ♪', 'Music and lessons both need a steady beat, teacher.'] },
  { kind: 'walker', map: 'jade', chance: 0.75, name: 'Mr Li', looks: ['mrli'], coat: 'shiba', spots: [{ x: 5, y: 8 }, { x: 17, y: 8 }],
    lines: ['This is Mantou. He’s named after a steamed bun, because he loves them.', 'Mantou walks me to the harbour every morning.'] },

  // Bloemendam
  { kind: 'walker', map: 'bloemendam', chance: 0.8, name: 'Oma Joke', looks: ['joke'], coat: 'patch', spots: [{ x: 8, y: 7 }, { x: 4, y: 13 }],
    lines: ['Goedemorgen! Kees and I walk to the windmill and back every day.', 'Kees once ate a whole tulip bulb. Silly dog.'] },
  { kind: 'kite', map: 'bloemendam', chance: 0.75, name: 'Pim', looks: ['pim'], colors: ['#f08828', '#f8f8f4', '#3a6ad8'], spots: [{ x: 9, y: 4 }, { x: 8, y: 13 }],
    lines: ['It’s always windy here. That’s why we have windmills!', 'Orange is the best kite colour. Everyone in Bloemendam knows that.'] },
  { kind: 'picnic', map: 'bloemendam', chance: 0.7, name: 'Bas and Noor', looks: ['bas', 'noor'], spots: [{ x: 13, y: 12 }],
    lines: ['Would you like some stroopwafel? It’s a syrup waffle!', 'We cycled here. Everyone cycles in Bloemendam.'] },
  { kind: 'sweeper', map: 'bloemendam', chance: 0.7, name: 'Meneer Bakker', looks: ['bakker'], spots: [{ x: 13, y: 7 }, { x: 7, y: 11 }],
    lines: ['Tulip petals everywhere! It’s the price of living somewhere so pretty.'] },

  // Wattle Creek
  { kind: 'fisher', map: 'wattle', chance: 0.85, name: 'Uncle Ray', looks: ['ray'], spots: [{ x: 8, y: 11, dir: 'left' }],
    lines: ['The yabbies are biting today. Those are little freshwater crayfish.', 'This billabong never dries up. Not even in summer.'] },
  { kind: 'walker', map: 'wattle', chance: 0.8, name: 'Shaz', looks: ['shaz'], coat: 'kelpie', spots: [{ x: 5, y: 9 }, { x: 17, y: 10 }],
    lines: ['G’day! This is Bluey. She’s a kelpie, a sheepdog. No sheep here though!', 'Bluey could run all day. I can’t!'] },
  { kind: 'picnic', map: 'wattle', chance: 0.7, name: 'Mia and Josh', looks: ['mia', 'josh'], spots: [{ x: 15, y: 12 }],
    lines: ['Want a lamington? Sponge cake with chocolate and coconut!', 'Watch out for the magpies. They swoop here too!'] },
  { kind: 'kite', map: 'wattle', chance: 0.7, name: 'Josh', looks: ['josh'], colors: ['#f0c828', '#3aa848', '#f0c828'], spots: [{ x: 9, y: 4 }, { x: 13, y: 9 }],
    lines: ['Green and gold, like the wattle flowers!'] },

  // Mbuyu Village
  { kind: 'musician', map: 'mbuyu', chance: 0.85, name: 'Baraka', looks: ['baraka'], instrument: 'drum', spots: [{ x: 9, y: 4 }, { x: 10, y: 13 }],
    lines: ['Doom, ka-doom! The drum talks, if you listen.', 'Karibu, teacher! That means welcome.'] },
  { kind: 'sweeper', map: 'mbuyu', chance: 0.75, name: 'Bibi Rehema', looks: ['rehema'], spots: [{ x: 8, y: 6 }, { x: 14, y: 9 }],
    lines: ['Bibi means grandmother. Everyone calls me that, even the goats.', 'Pole pole, slowly slowly. That’s how a broom works best.'] },
  { kind: 'picnic', map: 'mbuyu', chance: 0.7, name: 'Imani and Tumaini', looks: ['imani', 'tumaini'], style: 'rug', spots: [{ x: 2, y: 12 }],
    lines: ['Have some mandazi! Little sweet doughnuts.', 'We sit here to watch the animals come and drink.'] },
  { kind: 'fisher', map: 'mbuyu', chance: 0.7, name: 'Daudi', looks: ['daudi'], spots: [{ x: 12, y: 12, dir: 'right' }],
    lines: ['Shh… a heron is fishing too. We’re having a contest.', 'Hakuna matata. No worries, the fish will come.'] },
]

// Shops: who keeps them and what they sell. A stall with `action: 'shop', shop: '<id>'` opens one.
const SHOPS = {
  hazel: {
    keeper: 'Hazel',
    greeting: ['Morning, Daisy! Fresh treats today, and chocolate too.'],
    items: [
      { id: 'treat', name: 'Dog treat', price: 5, bought: 'One treat for Eddie. Give it to him and watch that tail go!' },
      { id: 'chocolate', name: 'Chocolate', price: 7, bought: 'A bar of chocolate. Is that for Mr Pauly again?' },
    ],
    tooPoor: 'Oh dear, not quite enough coins. A lesson or two should do it.',
    bye: 'Come again! Say hello to Eddie for me.',
  },
  souk: {
    keeper: 'Yusuf',
    greeting: ['Welcome, welcome! The finest treats in the desert!'],
    items: [
      { id: 'treat', name: 'Dog treat', price: 5, bought: 'For your dog! He will love it.' },
      { id: 'chocolate', name: 'Date chocolate', price: 7, bought: 'Chocolate with dates. Very special!' },
    ],
    tooPoor: 'Ah, not enough coins, my friend. Come back soon!',
    bye: 'Go in peace, teacher!',
  },
  teahouse: {
    keeper: 'Auntie Wong',
    greeting: ['Welcome to my tea stall! Treats for your dog, and chocolate for the journey.'],
    items: [
      { id: 'treat', name: 'Dog treat', price: 5, bought: 'One treat! Your dog will be very lucky today.' },
      { id: 'chocolate', name: 'Red bean chocolate', price: 7, bought: 'Chocolate with sweet red bean. Very special!' },
    ],
    tooPoor: 'Not quite enough coins. Come back after a lesson or two!',
    bye: 'Zàijiàn! Goodbye, teacher!',
  },
  market: {
    keeper: 'Mama Neema',
    greeting: ['Karibu! Welcome! I have treats for your dog and chocolate for you.'],
    items: [
      { id: 'treat', name: 'Dog treat', price: 5, bought: 'Asante! Thank you! Your dog will love it.' },
      { id: 'chocolate', name: 'Chocolate', price: 7, bought: 'Sweet chocolate. Don’t let it melt in the sun!' },
    ],
    tooPoor: 'Pole, not enough coins yet. Come back soon!',
    bye: 'Kwaheri! Goodbye!',
  },
}

// Things Daisy can carry, as they're called in the top bar and in dialogue.
const ITEMS = { treat: 'dog treat', chocolate: 'chocolate' }

// A one-room house: 10 x 8, with the door in the middle of the front wall leading back outside
// to `outside` ({ to, tx, ty }). Its `theme` sets the floor: wood, tatami (blossom),
// terracotta (seaside), mosaic tiles (desert), red lacquer (jade), Delft tiles (dutch),
// wide gum boards (outback) or a woven mat on earth (savanna).
function room(name, theme, outside, furniture) {
  return {
    name,
    theme,
    indoor: true,
    tiles: ['WWWWWWWWWW', 'WWWWWWWWWW', '..........', '..........', '..........', '..........', '..........', 'WWWWDWWWWW'],
    furniture,
    doors: [{ x: 4, y: 7, face: 'down', ...outside }],
  }
}

const MAPS = {
  // ----- rooms inside the village houses (pupils live here) -----
  thistle: room('Thistle Cottage', 'meadow', { to: 'fernhollow', tx: 4, ty: 5 }, [
    { kind: 'rug', x: 1, y: 3, w: 4, h: 3, color: '#4a8a5a' },
    { kind: 'bookshelf', x: 7, y: 0, w: 2, h: 2, say: ['Daisy: Seed packets and a pressed-flower album.'] },
    { kind: 'window', x: 2, y: 0 },
    { kind: 'window', x: 4, y: 0 },
    { kind: 'lamp', x: 6, y: 1 },
    { kind: 'bed', x: 0, y: 2, w: 1, h: 2, color: '#e8a040' },
    { kind: 'table', x: 2, y: 4, w: 2, h: 1 },
    { kind: 'plant', x: 9, y: 2 },
    { kind: 'plant', x: 9, y: 4 },
    { kind: 'plant', x: 9, y: 6 },
  ]),
  mill: room('Miller’s House', 'meadow', { to: 'fernhollow', tx: 15, ty: 5 }, [
    { kind: 'rug', x: 5, y: 2, w: 4, h: 2, color: '#5a6ab0' },
    { kind: 'bookshelf', x: 1, y: 0, w: 2, h: 2, say: ['Daisy: Clock-making books, and a box of tiny gears.'] },
    { kind: 'window', x: 5, y: 0 },
    { kind: 'lamp', x: 8, y: 1 },
    { kind: 'bed', x: 9, y: 2, w: 1, h: 2, color: '#6a8ad8' },
    { kind: 'table', x: 1, y: 3, w: 2, h: 1 },
    { kind: 'stool', x: 1, y: 4 },
    { kind: 'plant', x: 0, y: 6 },
  ]),
  yuzu: room('Yuzu House', 'blossom', { to: 'sakura', tx: 4, ty: 6 }, [
    { kind: 'rug', x: 1, y: 3, w: 3, h: 2, color: '#c04868' },
    { kind: 'table', x: 1, y: 3, w: 2, h: 1 },
    { kind: 'lantern', x: 9, y: 2 },
    { kind: 'lantern', x: 0, y: 2 },
    { kind: 'window', x: 3, y: 0 },
    { kind: 'window', x: 6, y: 0 },
    { kind: 'bookshelf', x: 7, y: 0, w: 2, h: 2, say: ['Daisy: Little jars of paint, every colour of the rainbow.'] },
    { kind: 'plant', x: 9, y: 6 },
  ]),
  kaede: room('Kaede House', 'blossom', { to: 'sakura', tx: 17, ty: 6 }, [
    { kind: 'rug', x: 6, y: 2, w: 3, h: 3, color: '#3a5a8a' },
    { kind: 'table', x: 1, y: 3, w: 2, h: 1, say: ['Daisy: A stack of folded paper cranes!'] },
    { kind: 'lantern', x: 9, y: 6 },
    { kind: 'window', x: 2, y: 0 },
    { kind: 'bookshelf', x: 4, y: 0, w: 2, h: 2 },
    { kind: 'bed', x: 0, y: 5, w: 1, h: 2, color: '#e8e0d0' },
    { kind: 'plant', x: 9, y: 2 },
  ]),
  limone: room('Casa Limone', 'seaside', { to: 'costa', tx: 4, ty: 6 }, [
    { kind: 'rug', x: 1, y: 3, w: 4, h: 3, color: '#3a78c8' },
    { kind: 'table', x: 2, y: 4, w: 2, h: 1 },
    { kind: 'stool', x: 1, y: 4 },
    { kind: 'window', x: 2, y: 0 },
    { kind: 'window', x: 5, y: 0 },
    { kind: 'bookshelf', x: 7, y: 0, w: 2, h: 2, say: ['Daisy: An Italian phrase book, very well used.'] },
    { kind: 'bed', x: 0, y: 2, w: 1, h: 2, color: '#f0c828' },
    { kind: 'pots', x: 9, y: 2 },
    { kind: 'plant', x: 9, y: 6 },
  ]),
  mare: room('Casa Mare', 'seaside', { to: 'costa', tx: 17, ty: 6 }, [
    { kind: 'rug', x: 5, y: 2, w: 4, h: 2, color: '#e08a3a' },
    { kind: 'window', x: 3, y: 0 },
    { kind: 'window', x: 6, y: 0 },
    { kind: 'lamp', x: 8, y: 1 },
    { kind: 'bed', x: 9, y: 2, w: 1, h: 2, color: '#3a78c8' },
    { kind: 'table', x: 1, y: 3, w: 2, h: 1, say: ['Daisy: A calendar with every Sunday circled. Beach day!'] },
    { kind: 'pots', x: 0, y: 6 },
  ]),
  palms: room('House of Palms', 'desert', { to: 'zahra', tx: 5, ty: 5 }, [
    { kind: 'rug', x: 1, y: 3, w: 4, h: 3, color: '#a82838' },
    { kind: 'table', x: 2, y: 4, w: 2, h: 1, say: ['Daisy: A bowl of sweet dates, in bunches of three.'] },
    { kind: 'window', x: 3, y: 0 },
    { kind: 'lamp', x: 6, y: 1 },
    { kind: 'bookshelf', x: 7, y: 0, w: 2, h: 2 },
    { kind: 'pots', x: 9, y: 2 },
    { kind: 'pots', x: 0, y: 6 },
  ]),
  jasmine: room('Jasmine House', 'desert', { to: 'zahra', tx: 18, ty: 5 }, [
    { kind: 'rug', x: 5, y: 2, w: 4, h: 3, color: '#2a6a8a' },
    { kind: 'window', x: 2, y: 0 },
    { kind: 'window', x: 4, y: 0 },
    { kind: 'lamp', x: 8, y: 1 },
    { kind: 'bed', x: 0, y: 2, w: 1, h: 2, color: '#d870d8' },
    { kind: 'plant', x: 9, y: 2 },
    { kind: 'plant', x: 9, y: 6 },
    { kind: 'plant', x: 0, y: 6, say: ['Daisy: Jasmine! It smells wonderful.'] },
  ]),

  home: {
    name: "Daisy's cottage",
    indoor: true,
    tiles: [
      'WWWWWWWWWWWW',
      'WWWWWWWWWWWW',
      '............',
      '............',
      '............',
      '............',
      '............',
      '............',
      '............',
      'WWWWWDWWWWWW',
    ],
    furniture: [
      { kind: 'rug', x: 4, y: 3, w: 4, h: 3 },
      { kind: 'bookshelf', x: 2, y: 0, w: 2, h: 2, say: ['Daisy: Picture books, number books, and one very well-thumbed spelling book.'] },
      { kind: 'chalkboard', x: 7, y: 0, w: 2, h: 2, action: 'chalkboard' },
      { kind: 'window', x: 10, y: 0 },
      { kind: 'window', x: 5, y: 0 },
      { kind: 'lamp', x: 4, y: 1 },
      { kind: 'lamp', x: 9, y: 1 },
      { kind: 'bed', x: 0, y: 2, w: 1, h: 2, color: '#e87aa0' },
      { kind: 'table', x: 5, y: 4, w: 2, h: 1 },
      { kind: 'stool', x: 4, y: 4 },
      { kind: 'stool', x: 7, y: 4 },
      { kind: 'desk', x: 10, y: 5, w: 2, h: 1, say: ['Daisy: Pauly’s computer. Lots of windows full of code.'] },
      { kind: 'plant', x: 11, y: 2 },
      { kind: 'plant', x: 0, y: 8 },
      { kind: 'plant', x: 11, y: 8 },
      { kind: 'mat', x: 1, y: 7 },
      { kind: 'starchart', x: 0, y: 0, w: 2, h: 2, action: 'stars' },
    ],
    doors: [{ x: 5, y: 9, to: 'village', tx: 5, ty: 6, face: 'down' }],
  },

  village: {
    name: 'Applecross',
    tiles: [
      'tttttttttttttttttttttttttt',
      'tbgg,gggggoggggggggg,gggbt',
      'tbgggggggggg,gggggggggggbt',
      'tggggggggggoggbggggggggggt',
      'tgggggggggggbbgggggggggggt',
      't,gggggggggggggggggggggg,t',
      'tgggg=gggggggggggggg=gggot',
      'tg,gg=ggggbggg,ggggg=gg,gt',
      'tgggg=gggggggggggggg=ggbgt',
      'tgggg================ggggt',
      'tg,gggg,gg,g=ggggugggggggt',
      'tg,wwwwggggg=gggg,gggggggt',
      'tggwwwwgbggg=gggggggbbgggt',
      'tgoggggggugg=gggggg,ggoggt',
      'tfffffffffff=fffffffffffft',
      'tgggbbgggggg=ggg,ggggggggt',
      'tggggggg,ggg=gggggggbggggt',
      'tttttttttttt=ttttttttttttt',
    ],
    furniture: [
      { kind: 'house', x: 3, y: 2, w: 5, h: 4, door: 2, roof: '#c0504a' },
      { kind: 'house', x: 18, y: 2, w: 5, h: 4, door: 2, roof: '#5a7ac0' },
      { kind: 'sign', x: 7, y: 6, say: ["Daisy's Cottage. Lessons for all ages."] },
      { kind: 'sign', x: 17, y: 6, say: ['Bramble House.'] },
      { kind: 'stall', x: 13, y: 6, w: 3, h: 2, action: 'shop', shop: 'hazel' },
      { kind: 'noticeboard', x: 16, y: 8, action: 'notices' },
      { kind: 'gate', x: 12, y: 14, gate: 'fernhollow-road' },
    ],
    doors: [
      { x: 5, y: 5, to: 'home', tx: 5, ty: 8, face: 'up' },
      { x: 20, y: 5, to: 'rosa', tx: 4, ty: 6, face: 'up' },
      { x: 12, y: 17, to: 'fernhollow', tx: 9, ty: 1, face: 'down' },
    ],
  },

  fernhollow: {
    name: 'Fernhollow',
    tiles: [
      'ttttttttt=tttttttttt',
      'tbggggggg=ggggggggbt',
      't,ggggg,g=g,gggggggt',
      'tgggggggg=ggoggggggt',
      'tggggggbg=gggggggggt',
      'tggg=gggg=g,ggg=gggt',
      'tggg=gggg=ggggg=gggt',
      'tgg==============ggt',
      't,gggggg====gggggggt',
      'tgbggugg====gg,ggogt',
      'tgg,gggg====ggggbggt',
      'tggggg,gg=ggg,ggwwgt',
      'tbggggggg=ggogggwwbt',
      'ttttttttt=tttttttttt',
    ],
    furniture: [
      { kind: 'house', x: 2, y: 1, w: 5, h: 4, door: 2, roof: '#5a9a5a' },
      { kind: 'house', x: 13, y: 1, w: 5, h: 4, door: 2, roof: '#b87a3a' },
      { kind: 'sign', x: 10, y: 1, say: ['Fernhollow. Road north to Applecross, south to Sakurazaka.'] },
      { kind: 'gate', x: 9, y: 12, gate: 'sakura-road' },
    ],
    doors: [
      { x: 9, y: 0, to: 'village', tx: 12, ty: 16, face: 'up' },
      { x: 9, y: 13, to: 'sakura', tx: 11, ty: 1, face: 'down' },
      { x: 4, y: 4, to: 'thistle', tx: 4, ty: 6, face: 'up' },
      { x: 15, y: 4, to: 'mill', tx: 4, ty: 6, face: 'up' },
    ],
  },

  sakura: {
    name: 'Sakurazaka',
    theme: 'blossom',
    tiles: [
      'ttttttttttt=tttttttttt',
      'tbggggggggg=ggggggggbt',
      'tggggggg,gg=gggggggggt',
      'tgggggggggg=gg,ggggggt',
      'tgggggggggg=gggggggggt',
      'tgggggggggg=gggggggggt',
      't,gg=gggggg=ggggg=ggbt',
      'tggg=gggggg=ggggg=gggt',
      'tgg================ggt',
      'tgggggggggg=gggggggg,t',
      'tggwwwwgogg=ggggggbggt',
      'tggwwwwgggg=ggg,gggggt',
      'tggwwwwgg,g=ggggggg,gt',
      'tgbgggg,ggg=ggoggggggt',
      'tgggggggggg=ggggg,gggt',
      'ttttttttttt=tttttttttt',
    ],
    furniture: [
      { kind: 'house', style: 'pagoda', x: 2, y: 2, w: 5, h: 4, door: 2, roof: '#4a5468' },
      { kind: 'house', style: 'pagoda', x: 15, y: 2, w: 5, h: 4, door: 2, roof: '#7a3a3a' },
      { kind: 'torii', x: 10, y: 3, w: 3, h: 2, tall: true, blocks: [[0, 1], [2, 1]] },
      { kind: 'lantern', x: 9, y: 7 },
      { kind: 'lantern', x: 13, y: 7 },
      { kind: 'lantern', x: 9, y: 9 },
      { kind: 'lantern', x: 13, y: 9 },
      { kind: 'sign', x: 12, y: 1, say: ['Sakurazaka, the town of a thousand blossoms. Road north to Fernhollow.'] },
      { kind: 'gate', x: 11, y: 14, gate: 'coast-road' },
    ],
    doors: [
      { x: 11, y: 0, to: 'fernhollow', tx: 9, ty: 11, face: 'up' },
      { x: 11, y: 15, to: 'costa', tx: 11, ty: 1, face: 'down' },
      { x: 4, y: 5, to: 'yuzu', tx: 4, ty: 6, face: 'up' },
      { x: 17, y: 5, to: 'kaede', tx: 4, ty: 6, face: 'up' },
    ],
  },

  costa: {
    name: 'Costa Azul',
    theme: 'seaside',
    tiles: [
      'ttttttttttt=tttttttttt',
      'tbggggggggg=ggggggggbt',
      'tgggggggggg=gggggggggt',
      'tggggggg,gg=ggoggggggt',
      'tgggggggggg=gggggggggt',
      'tgggggggggg=gggggggggt',
      'tg====================',
      'tgggggggggg=gggggggggt',
      't,ggggggggg=ggg,gggggt',
      'tggggg,gggg=ggggggggbt',
      'tggggggggggpgggggggggt',
      'tgoggggggggpggggggg,gt',
      'wwwwwwwwwwwpwwwwwwwwww',
      'wwwwwwwwwwwpwwwwwwwwww',
      'wwwwwwwwwwwpwwwwwwwwww',
      'wwwwwwwwwwwwwwwwwwwwww',
    ],
    furniture: [
      { kind: 'house', style: 'white', x: 2, y: 2, w: 5, h: 4, door: 2, roof: '#3a78c8' },
      { kind: 'house', style: 'white', x: 15, y: 2, w: 5, h: 4, door: 2, roof: '#e08a3a' },
      { kind: 'boat', x: 5, y: 13, w: 2, h: 1, color: '#e04848' },
      { kind: 'boat', x: 16, y: 14, w: 2, h: 1, color: '#3a78c8' },
      // Captain Marina's sailing boat, moored at the end of the pier: Chapter 2's way across the sea
      { kind: 'ship', x: 12, y: 13, w: 3, h: 2, voyage: 'out' },
      { kind: 'sign', x: 12, y: 1, say: ['Costa Azul. Road north to Sakurazaka, east to the Oasis of Zahra.'] },
      { kind: 'gate', x: 20, y: 6, gate: 'desert-road' },
    ],
    doors: [
      { x: 11, y: 0, to: 'sakura', tx: 11, ty: 13, face: 'up' },
      { x: 21, y: 6, to: 'zahra', tx: 1, ty: 6, face: 'right' },
      { x: 4, y: 5, to: 'limone', tx: 4, ty: 6, face: 'up' },
      { x: 17, y: 5, to: 'mare', tx: 4, ty: 6, face: 'up' },
    ],
  },

  zahra: {
    name: 'Oasis of Zahra',
    theme: 'desert',
    tiles: [
      'tttttttttttttttttttttttt',
      'tggggggggggggggggggggggt',
      'tggggggggggggogggggggggt',
      'tg,gggggggbggggggggggggt',
      'tggggggggggggggggggggggt',
      'tgggg=gggggggggggg=ggggt',
      '=====================ggt',
      'tggggggggggg=ggggggggggt',
      'tggggggggggg=ggggggggbgt',
      'tgoggggggggg=ggwwwwggggt',
      'tggggggggggg=ggwwwwggggt',
      'tggggggggggg=ggwwwwggggt',
      'tgggggg,ggggggggggggbggt',
      'tggbgggggogggg,gggggg,gt',
      'tggggggggggggggggggggggt',
      'tttttttttttttttttttttttt',
    ],
    furniture: [
      { kind: 'house', style: 'adobe', x: 3, y: 1, w: 5, h: 4, door: 2, roof: '#c87a4a' },
      { kind: 'house', style: 'adobe', x: 16, y: 1, w: 5, h: 4, door: 2, roof: '#4a8ab8' },
      { kind: 'stall', x: 8, y: 8, w: 3, h: 2, action: 'shop', shop: 'souk', colors: ['#3a6ac0', '#f0c040'] },
      { kind: 'well', x: 4, y: 10, say: ['Daisy: A deep, cool well. I can hear water far below.'] },
      { kind: 'pots', x: 20, y: 10 },
      { kind: 'pots', x: 21, y: 11 },
      { kind: 'sign', x: 1, y: 7, say: ['The Oasis of Zahra. Road west to Costa Azul.'] },
    ],
    doors: [
      { x: 0, y: 6, to: 'costa', tx: 19, ty: 6, face: 'left' },
      { x: 5, y: 4, to: 'palms', tx: 4, ty: 6, face: 'up' },
      { x: 18, y: 4, to: 'jasmine', tx: 4, ty: 6, face: 'up' },
    ],
  },

  rosa: {
    name: 'Bramble House',
    indoor: true,
    tiles: [
      'WWWWWWWWWW',
      'WWWWWWWWWW',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      'WWWWDWWWWW',
    ],
    furniture: [
      { kind: 'rug', x: 1, y: 3, w: 4, h: 3 },
      { kind: 'bookshelf', x: 7, y: 0, w: 2, h: 2, say: ['Daisy: A school book with "ROSA" on the cover. The rest of the name is still blank.'] },
      { kind: 'window', x: 2, y: 0 },
      { kind: 'window', x: 4, y: 0 },
      { kind: 'lamp', x: 6, y: 1 },
      { kind: 'bed', x: 0, y: 2, w: 1, h: 2, color: '#9a6ad8' },
      { kind: 'table', x: 2, y: 4, w: 2, h: 1 },
      { kind: 'stool', x: 1, y: 4 },
      { kind: 'stool', x: 4, y: 4 },
      { kind: 'plant', x: 9, y: 2 },
      { kind: 'plant', x: 9, y: 6 },
    ],
    doors: [{ x: 4, y: 7, to: 'village', tx: 20, ty: 6, face: 'down' }],
  },

  // =============== Chapter 2: across the sea ===============

  // ----- Jade Harbour (China): where the Golden Gull lands -----
  jade: {
    name: 'Jade Harbour',
    theme: 'jade',
    tiles: [
      'tttttttttttttttttttttt',
      'tbggggggggggggggggggbt',
      'tggggggggggggggggggggt',
      'tggggggggg,gg,gggggggt',
      'tggggggggggggggggggggt',
      'tggggggggggggggggggggt',
      't=====================',
      'tgggggggggg=gggggggggt',
      'tg,gggggggg=ggggggg,gt',
      'tgggbgggggg=gggggggbgt',
      'tggggggggggpggggggg,gt',
      'tgoggggggggpgggggggggt',
      'wwwwwwwwwwwpwwwwwwwwww',
      'wwwwwwwwwwwpwwwwwwwwww',
      'wwwwwwwwwwwpwwwwwwwwww',
      'wwwwwwwwwwwwwwwwwwwwww',
    ],
    furniture: [
      { kind: 'house', style: 'chinese', x: 2, y: 2, w: 5, h: 4, door: 2, roof: '#2e7a5a' },
      { kind: 'house', style: 'chinese', x: 15, y: 2, w: 5, h: 4, door: 2, roof: '#3a5a9a' },
      { kind: 'stall', x: 8, y: 8, w: 3, h: 2, action: 'shop', shop: 'teahouse', colors: ['#d83a2a', '#f0c040'] },
      { kind: 'ship', x: 12, y: 13, w: 3, h: 2, voyage: 'home' },
      { kind: 'redlantern', x: 10, y: 11 },
      { kind: 'redlantern', x: 12, y: 11 },
      { kind: 'redlantern', x: 7, y: 5 },
      { kind: 'redlantern', x: 14, y: 5 },
      { kind: 'sign', x: 12, y: 7, say: ['Jade Harbour. Road east to Bloemendam.'] },
      { kind: 'gate', x: 20, y: 6, gate: 'polder-road' },
    ],
    doors: [
      { x: 21, y: 6, to: 'bloemendam', tx: 1, ty: 6, face: 'right' },
      { x: 4, y: 5, to: 'peach', tx: 4, ty: 6, face: 'up' },
      { x: 17, y: 5, to: 'bamboo', tx: 4, ty: 6, face: 'up' },
    ],
  },
  peach: room('Peach Blossom House', 'jade', { to: 'jade', tx: 4, ty: 6 }, [
    { kind: 'rug', x: 1, y: 3, w: 4, h: 3, color: '#c83a3a' },
    { kind: 'table', x: 2, y: 4, w: 2, h: 1, say: ['Daisy: A box of paints and a painted fan. Hóng, lán, huáng…'] },
    { kind: 'redlantern', x: 0, y: 2 },
    { kind: 'redlantern', x: 9, y: 2 },
    { kind: 'window', x: 3, y: 0 },
    { kind: 'window', x: 6, y: 0 },
    { kind: 'bed', x: 9, y: 4, w: 1, h: 2, color: '#e8b830' },
    { kind: 'plant', x: 0, y: 6 },
  ]),
  bamboo: room('Bamboo House', 'jade', { to: 'jade', tx: 17, ty: 6 }, [
    { kind: 'rug', x: 5, y: 2, w: 4, h: 3, color: '#2e7a5a' },
    { kind: 'bookshelf', x: 1, y: 0, w: 2, h: 2, say: ['Daisy: Brushes, an ink stone and pages of beautiful writing.'] },
    { kind: 'window', x: 5, y: 0 },
    { kind: 'redlantern', x: 9, y: 2 },
    { kind: 'table', x: 1, y: 3, w: 2, h: 1 },
    { kind: 'bed', x: 0, y: 5, w: 1, h: 2, color: '#c83a3a' },
    { kind: 'plant', x: 9, y: 6 },
  ]),

  // ----- Bloemendam (the Netherlands): windmills, canals and tulip fields -----
  bloemendam: {
    name: 'Bloemendam',
    theme: 'dutch',
    tiles: [
      'tttttttttttttttttttttt',
      'tggggggggggggggggggggt',
      'tggggggggggggggggggggt',
      'tggggggggggggggggggggt',
      'tggggggggggggggggggggt',
      'tggggggggggggggggggggt',
      '=====================t',
      'tgggggggggg=gggggggggt',
      'tg,,,,,,ggg=gg,,,,,,gt',
      'tg,,,,,,ggg=gg,,,,,,gt',
      'twwwwwwwwwwpwwwwwwwwwt',
      'tgggggggggg=gggggggggt',
      'tgggggggggg=gggggggggt',
      'tg,,,,,gggg=gggggggggt',
      'tgggggggggg=gggggggggt',
      'ttttttttttt=tttttttttt',
    ],
    furniture: [
      { kind: 'house', style: 'dutch', x: 2, y: 2, w: 5, h: 4, door: 2, roof: '#a83a2a' },
      { kind: 'house', style: 'dutch', x: 15, y: 2, w: 5, h: 4, door: 2, roof: '#3a5a7a' },
      { kind: 'windmill', x: 16, y: 11, w: 3, h: 3, say: ['Daisy: A real windmill! Its sails creak round and round in the breeze.'] },
      { kind: 'sign', x: 1, y: 7, say: ['Bloemendam. Road west to Jade Harbour, track south to Wattle Creek.'] },
      { kind: 'gate', x: 11, y: 14, gate: 'outback-road' },
    ],
    doors: [
      { x: 0, y: 6, to: 'jade', tx: 19, ty: 6, face: 'left' },
      { x: 11, y: 15, to: 'wattle', tx: 11, ty: 1, face: 'down' },
      { x: 4, y: 5, to: 'tulphuis', tx: 4, ty: 6, face: 'up' },
      { x: 17, y: 5, to: 'kaashuis', tx: 4, ty: 6, face: 'up' },
    ],
  },
  tulphuis: room('Huis Tulp', 'dutch', { to: 'bloemendam', tx: 4, ty: 6 }, [
    { kind: 'rug', x: 1, y: 3, w: 4, h: 3, color: '#3a6ab0' },
    { kind: 'table', x: 1, y: 3, w: 2, h: 1, say: ['Daisy: A calendar with a bike ride on every Saturday.'] },
    { kind: 'window', x: 2, y: 0 },
    { kind: 'window', x: 5, y: 0 },
    { kind: 'bookshelf', x: 7, y: 0, w: 2, h: 2 },
    { kind: 'bed', x: 9, y: 2, w: 1, h: 2, color: '#f08828' },
    { kind: 'plant', x: 9, y: 6, say: ['Daisy: Red tulips in a blue and white pot.'] },
  ]),
  kaashuis: room('Huis Kaas', 'dutch', { to: 'bloemendam', tx: 17, ty: 6 }, [
    { kind: 'rug', x: 5, y: 2, w: 4, h: 3, color: '#e8a030' },
    { kind: 'bookshelf', x: 1, y: 0, w: 2, h: 2, say: ['Daisy: Shelves of round cheeses, and an alphabet book.'] },
    { kind: 'window', x: 5, y: 0 },
    { kind: 'lamp', x: 8, y: 1 },
    { kind: 'table', x: 1, y: 3, w: 2, h: 1 },
    { kind: 'stool', x: 1, y: 4 },
    { kind: 'bed', x: 0, y: 5, w: 1, h: 2, color: '#3a6ab0' },
    { kind: 'plant', x: 9, y: 6 },
  ]),

  // ----- Wattle Creek (Australia): red earth, gum trees and a billabong -----
  wattle: {
    name: 'Wattle Creek',
    theme: 'outback',
    tiles: [
      'ttttttttttt=tttttttttt',
      'tgggggggggg=gggggggggt',
      'tgggggggggg=gggggggggt',
      'tgggggggggg=ggggggoggt',
      'tgggggggggg=gggggggggt',
      'tgggggggggg=gggggggggt',
      'tgggggggggg=gggggggggt',
      'tg====================',
      'tggggggggggggggggggggt',
      'tg,ggggggggggggggg,ggt',
      'tggggggggggggggggggggt',
      'tggwwwwwggggggggggoggt',
      'tggwwwwwgggg,ggggggggt',
      'tgggwwwggggggggggggggt',
      'tgoggggggggg,ggggggbgt',
      'tttttttttttttttttttttt',
    ],
    furniture: [
      { kind: 'house', style: 'queenslander', x: 2, y: 2, w: 5, h: 4, door: 2, roof: '#9aa4a8' },
      { kind: 'house', style: 'queenslander', x: 14, y: 2, w: 5, h: 4, door: 2, roof: '#3a7a6a' },
      { kind: 'windpump', x: 7, y: 9, say: ['Daisy: A windpump, pulling cool water up from deep underground.'] },
      { kind: 'sign', x: 12, y: 1, say: ['Wattle Creek. Track north to Bloemendam, road east to Mbuyu Village.'] },
      { kind: 'gate', x: 20, y: 7, gate: 'savanna-road' },
    ],
    doors: [
      { x: 11, y: 0, to: 'bloemendam', tx: 11, ty: 13, face: 'up' },
      { x: 21, y: 7, to: 'mbuyu', tx: 1, ty: 7, face: 'right' },
      { x: 4, y: 5, to: 'gumtree', tx: 4, ty: 6, face: 'up' },
      { x: 16, y: 5, to: 'wattlehouse', tx: 4, ty: 6, face: 'up' },
    ],
  },
  gumtree: room('Gum Tree House', 'outback', { to: 'wattle', tx: 4, ty: 6 }, [
    { kind: 'rug', x: 1, y: 3, w: 4, h: 3, color: '#c8642a' },
    { kind: 'table', x: 2, y: 4, w: 2, h: 1, say: ['Daisy: A jar of gum nuts, sorted into fours.'] },
    { kind: 'stool', x: 1, y: 4 },
    { kind: 'window', x: 2, y: 0 },
    { kind: 'window', x: 5, y: 0 },
    { kind: 'bookshelf', x: 7, y: 0, w: 2, h: 2 },
    { kind: 'bed', x: 9, y: 2, w: 1, h: 2, color: '#3a8a5a' },
    { kind: 'plant', x: 9, y: 6 },
  ]),
  wattlehouse: room('Wattle House', 'outback', { to: 'wattle', tx: 16, ty: 6 }, [
    { kind: 'rug', x: 5, y: 2, w: 4, h: 3, color: '#2a3a6a' },
    { kind: 'window', x: 2, y: 0 },
    { kind: 'window', x: 4, y: 0 },
    { kind: 'lamp', x: 8, y: 1 },
    { kind: 'bed', x: 0, y: 2, w: 1, h: 2, color: '#f0c828' },
    { kind: 'table', x: 1, y: 5, w: 2, h: 1, say: ['Daisy: A star map of the southern sky, with the Southern Cross circled.'] },
    { kind: 'plant', x: 9, y: 6 },
  ]),

  // ----- Mbuyu Village (East Africa): golden grass, round houses and a waterhole -----
  mbuyu: {
    name: 'Mbuyu Village',
    theme: 'savanna',
    tiles: [
      'tttttttttttttttttttttt',
      'tggggggggggggggggggggt',
      'tggggggggggggggggggggt',
      'tggggggggg,ggggggggggt',
      'tggggggggggggggggggggt',
      'tggggggggggggggggggggt',
      'tggggggggggggggggggggt',
      '============gggggggggt',
      'tgggggggggg=gggggggggt',
      'tg,gggggggg=gggggg,ggt',
      'tgggggggggg=gggggggggt',
      'tgoggggggggggggwwwwggt',
      'tggggggggggggwwwwwwggt',
      'tggggg,ggggggwwwwwgggt',
      'tggbggggggggggggggggbt',
      'tttttttttttttttttttttt',
    ],
    furniture: [
      { kind: 'house', style: 'rondavel', x: 2, y: 2, w: 5, h: 4, door: 2, roof: '#c8a050' },
      { kind: 'house', style: 'rondavel', x: 13, y: 2, w: 5, h: 4, door: 2, roof: '#b08848' },
      { kind: 'stall', x: 5, y: 8, w: 3, h: 2, action: 'shop', shop: 'market', colors: ['#e8803a', '#3aa848'] },
      { kind: 'pots', x: 18, y: 8 },
      { kind: 'pots', x: 19, y: 10 },
      { kind: 'sign', x: 1, y: 8, say: ['Mbuyu Village. Mbuyu means baobab tree. Road west to Wattle Creek.'] },
    ],
    doors: [
      { x: 0, y: 7, to: 'wattle', tx: 19, ty: 7, face: 'left' },
      { x: 4, y: 5, to: 'jua', tx: 4, ty: 6, face: 'up' },
      { x: 15, y: 5, to: 'mwezi', tx: 4, ty: 6, face: 'up' },
    ],
  },
  jua: room('Nyumba ya Jua', 'savanna', { to: 'mbuyu', tx: 4, ty: 6 }, [
    { kind: 'rug', x: 1, y: 3, w: 4, h: 3, color: '#e8803a' },
    { kind: 'table', x: 2, y: 4, w: 2, h: 1, say: ['Daisy: Little pots of dye: red, yellow, green and blue.'] },
    { kind: 'window', x: 3, y: 0 },
    { kind: 'lamp', x: 6, y: 1 },
    { kind: 'pots', x: 9, y: 2 },
    { kind: 'bed', x: 9, y: 4, w: 1, h: 2, color: '#3aa848' },
    { kind: 'pots', x: 0, y: 6 },
  ]),
  mwezi: room('Nyumba ya Mwezi', 'savanna', { to: 'mbuyu', tx: 15, ty: 6 }, [
    { kind: 'rug', x: 5, y: 2, w: 4, h: 3, color: '#3a5ab0' },
    { kind: 'window', x: 2, y: 0 },
    { kind: 'bookshelf', x: 7, y: 0, w: 2, h: 2, say: ['Daisy: Folded kanga cloths, printed with circles, stars and hearts.'] },
    { kind: 'table', x: 1, y: 3, w: 2, h: 1 },
    { kind: 'bed', x: 0, y: 5, w: 1, h: 2, color: '#e8b830' },
    { kind: 'pots', x: 9, y: 6 },
  ]),
}

// People. `look` picks their colours in art.js. `stars` (optional) keeps them away until
// Daisy has that many stars. `hint` is the top-bar goal while they're next; if their road has a
// `gate`, `hintOpen` replaces it once that gate is paid for. A person with a `lesson` is a pupil:
//   before  lines before the first lesson      passed  lines after passing it
//   failed  lines after a failed try           after   lines on later visits
// A line starting "Daisy: " is Daisy speaking; anything else is the pupil.
const PEOPLE = [
  {
    id: 'milo', name: 'Milo', look: 'milo', map: 'home', x: 8, y: 5, dir: 'left',
    lesson: 'count-threes',
    hint: 'Teach Milo in your cottage',
    before: [
      'Morning, Miss Daisy! Mum says I have to learn my threes.',
      'Daisy: Then let’s make it a song. Listen first, then copy me on the same beat.',
    ],
    passed: [
      'Three, six, nine, twelve! I did it!',
      'Daisy: You did. Off you go and show your mum.',
      'Daisy: Now, Rosa Bramble is expecting me. Her house is on the east side of the village.',
    ],
    failed: ['I got muddled…', 'Daisy: That’s how learning starts. Talk to me when you want another go.'],
    after: ['Three, six, nine, twelve! I’m telling everyone.'],
  },
  {
    id: 'rosa', name: 'Rosa', look: 'rosa', map: 'rosa', x: 6, y: 4, dir: 'down',
    lesson: 'spell-rosa',
    hint: 'Visit Rosa at Bramble House, east of the village',
    before: [
      'Hello, Miss Daisy! I want to write my whole name on my school book.',
      'Daisy: Rosa Bramble. Let’s spell it to a beat, with a little rest between the two names.',
    ],
    passed: ['R-O-S-A… B-R-A-M-B-L-E! That’s me!', 'Daisy: Perfect. You won’t forget it now.'],
    failed: ['The second name is so long!', 'Daisy: It is. We’ll take it one beat at a time. Ready when you are.'],
    after: ['I wrote my whole name on my book. Look!'],
  },
  {
    id: 'wren', name: 'Wren', look: 'wren', map: 'village', x: 14, y: 11, dir: 'down',
    lesson: 'days-of-week',
    stars: 1, // only shows up once Daisy has this many stars
    hint: 'Buy Eddie a treat at Hazel’s stall, then find Wren',
    before: [
      'Miss Daisy! I always forget which days are school days.',
      'Daisy: Five school days, then the weekend. We’ll keep quiet for the weekend beats.',
    ],
    passed: ['Monday to Friday, then rest! Easy!', 'Daisy: Lovely. Enjoy your weekend, Wren.'],
    failed: ['I played on Saturday by mistake…', 'Daisy: The weekend beats are rests. Just let them pass.'],
    after: ['Monday, Tuesday, Wednesday, Thursday, Friday… rest!'],
  },
  {
    id: 'pip', name: 'Pip', look: 'pip', map: 'fernhollow', x: 12, y: 9, dir: 'left',
    lesson: 'twos-offbeat',
    stars: 1,
    hint: 'Pay 25 coins at the south gate and teach Pip in Fernhollow',
    gate: 'fernhollow-road', hintOpen: 'Teach Pip in Fernhollow, south of Applecross',
    before: [
      'You’re the teacher from Applecross! Can you help with my two-times table? It goes so fast.',
      'Daisy: This one has a new trick: an "and" between the beats. Two apples, one on the beat and one on the and.',
      'Daisy: Watch the dashed boxes marked "&". Those notes land halfway between beats.',
    ],
    passed: ['Two, four, six… fourteen! The "and" makes it bounce!', 'Daisy: It does. You’ve got rhythm, Pip.'],
    failed: ['The "ands" keep tripping me up.', 'Daisy: Tap your foot on the beat and say "and" in between. Again when you’re ready.'],
    after: ['Two, four, six, eight… I hum it all day now.'],
  },
  {
    id: 'hana', name: 'Hana', look: 'hana', map: 'sakura', x: 12, y: 10, dir: 'left',
    lesson: 'japanese-counting',
    stars: 2,
    hint: 'Pay 30 coins at Fernhollow’s south gate and teach Hana in Sakurazaka',
    gate: 'sakura-road', hintOpen: 'Teach Hana in Sakurazaka, south of Fernhollow',
    before: [
      'Konnichiwa, Daisy-sensei! Grandma says counting is easier with music.',
      'Daisy: She’s right! Ichi, ni, san… We’ll count to ten, with a quick pair or two along the way.',
    ],
    passed: ['Ichi, ni, san, shi, go… ju! I can count to ten!', 'Daisy: Subarashii! That means wonderful, doesn’t it?'],
    failed: ['Shi and go came too fast!', 'Daisy: Those two are a quick pair. Listen for them, and try again.'],
    after: ['Roku, shichi, hachi… I count the koi every morning now.'],
  },
  {
    id: 'marco', name: 'Marco', look: 'marco', map: 'costa', x: 13, y: 8, dir: 'left',
    lesson: 'italian-colours',
    stars: 3,
    hint: 'Pay 40 coins at Sakurazaka’s south gate and teach Marco in Costa Azul',
    gate: 'coast-road', hintOpen: 'Teach Marco in Costa Azul, south of Sakurazaka',
    before: [
      'Ciao, maestra! I want to paint the sea, but I only know the colours in English.',
      'Daisy: Then let’s paint with rhythm! Rosso, blu, giallo… Each colour you get right goes on the palette.',
    ],
    passed: ['Rosso, blu, giallo, verde! My palette is full!', 'Daisy: Bellissimo, Marco. Now go and paint that sea.'],
    failed: ['Arancio is too long a word!', 'Daisy: Say it with the beat: a-RAN-cio. Again!'],
    after: ['I painted the boats in every colour. Look!'],
  },
  {
    id: 'amira', name: 'Amira', look: 'amira', map: 'zahra', x: 12, y: 12, dir: 'up',
    lesson: 'desert-stars',
    stars: 4,
    hint: 'Pay 50 coins at Costa Azul’s east gate and teach Amira at the Oasis of Zahra',
    gate: 'desert-road', hintOpen: 'Teach Amira at the Oasis of Zahra, east of Costa Azul',
    before: [
      'Marhaba, teacher! At night, the desert sky is full of stars. I want to name them all.',
      'Daisy: Let’s light them up one by one. This rhythm goes long-short, long-short, like a camel walking.',
    ],
    passed: ['Long-short, long-short… the whole sky is shining!', 'Daisy: Just like you, Amira.'],
    failed: ['The camel rhythm keeps tripping me.', 'Daisy: Sway with it: looong-short, looong-short. Once more.'],
    after: ['I count the stars every night now. Grandpa helps with the big ones.'],
  },
  // ----- pupils inside the village houses -----
  {
    id: 'oona', name: 'Oona', look: 'oona', map: 'thistle', x: 6, y: 4, dir: 'down',
    lesson: 'flower-names', stars: 1,
    hint: 'Visit Oona at Thistle Cottage in Fernhollow',
    before: ['Miss Daisy! I planted a whole garden but I keep forgetting what everything’s called.', 'Daisy: Let’s sing them. Every flower you get right will bloom.'],
    passed: ['Rose, lily, daisy… iris, poppy, tulip! It’s all blooming!', 'Daisy: A garden full of words. Lovely, Oona.'],
    failed: ['Some of my flowers are still asleep…', 'Daisy: Remember the rests, they’re where we stop to smell them. Again?'],
    after: ['I’ve named every flower in Fernhollow now. Even the weeds.'],
  },
  {
    id: 'bram', name: 'Bram', look: 'bram', map: 'mill', x: 6, y: 4, dir: 'down',
    lesson: 'telling-time', stars: 1,
    hint: 'Visit Bram at the Miller’s House in Fernhollow',
    before: ['Dad fixes clocks, but I can’t even tell the time yet!', 'Daisy: Then let’s go round the clock together, one hour on every beat.'],
    passed: ['One o’clock, two o’clock… twelve! I can tell the time!', 'Daisy: Right on time, Bram.'],
    failed: ['The quick hours caught me out.', 'Daisy: Some hours tick by faster. Listen for the "and". Once more?'],
    after: ['It’s nearly time for tea. I can tell!'],
  },
  {
    id: 'sora', name: 'Sora', look: 'sora', map: 'yuzu', x: 6, y: 4, dir: 'down',
    lesson: 'japanese-colours', stars: 2,
    hint: 'Visit Sora at Yuzu House in Sakurazaka',
    before: ['Daisy-sensei! I got new paints, and I want to name every colour in Japanese.', 'Daisy: Aka, ao, kiiro… Let’s fill your palette.'],
    passed: ['Aka, ao, kiiro, midori! My palette is full!', 'Daisy: Now paint something wonderful.'],
    failed: ['Murasaki is such a long word…', 'Daisy: Mu-ra-sa-ki. It fits the beat once you know it. Again?'],
    after: ['I painted the cherry trees. Momo, every one!'],
  },
  {
    id: 'kaito', name: 'Kaito', look: 'kaito', map: 'kaede', x: 6, y: 4, dir: 'down',
    lesson: 'origami-shapes', stars: 2,
    hint: 'Visit Kaito at Kaede House in Sakurazaka',
    before: ['I’m learning origami! Can you help me learn the shapes?', 'Daisy: Maru, sankaku, shikaku, hoshi. Let’s fold them to a beat.'],
    passed: ['Circle, triangle, square, star! Maru, sankaku, shikaku, hoshi!', 'Daisy: Perfectly folded, Kaito.'],
    failed: ['My sankaku came out crumpled.', 'Daisy: Even paper cranes take practice. One more fold?'],
    after: ['I folded a hundred cranes this week!'],
  },
  {
    id: 'giulia', name: 'Giulia', look: 'giulia', map: 'limone', x: 6, y: 4, dir: 'down',
    lesson: 'italian-words', stars: 3,
    hint: 'Visit Giulia at Casa Limone in Costa Azul',
    before: ['Ciao, maestra! My cousins visit soon and I want to greet them properly.', 'Daisy: Ciao, grazie, prego! Let’s make it sing.'],
    passed: ['Ciao! Grazie! Prego! I sound like a real Italian!', 'Daisy: Brava, Giulia!'],
    failed: ['I said grazie when I meant prego.', 'Daisy: An easy mix-up. Listen once more, then copy me.'],
    after: ['My cousins said my Italian is bellissimo!'],
  },
  {
    id: 'nico', name: 'Nico', look: 'nico', map: 'mare', x: 6, y: 4, dir: 'down',
    lesson: 'italian-days', stars: 3,
    hint: 'Visit Nico at Casa Mare in Costa Azul',
    before: ['I only know which day is Sunday, because it’s beach day!', 'Daisy: Lunedì, martedì… Five school days, then the weekend rests.'],
    passed: ['Lun, mar, mer, gio, ven… and the weekend! Beach day!', 'Daisy: You’ll never miss a beach day now.'],
    failed: ['I went to the beach too early!', 'Daisy: The weekend beats are rests. Let them pass, then go!'],
    after: ['Oggi è venerdì! Today’s Friday!'],
  },
  {
    id: 'omar', name: 'Omar', look: 'omar', map: 'palms', x: 6, y: 4, dir: 'down',
    lesson: 'threes-dates', stars: 4,
    hint: 'Visit Omar at the House of Palms in Zahra',
    before: ['Grandma gives me dates in bunches of three. Can you teach me the three-times table?', 'Daisy: One-and-two, three! Each bunch is a beat and two "ands".'],
    passed: ['Three, six, nine, twelve dates! My favourite table.', 'Daisy: And the sweetest one, Omar.'],
    failed: ['I lost count of my dates!', 'Daisy: Three to a bunch: one-and-two. Again?'],
    after: ['Three, six, nine… I share my dates in threes now.'],
  },
  {
    id: 'yasmin', name: 'Yasmin', look: 'yasmin', map: 'jasmine', x: 6, y: 4, dir: 'down',
    lesson: 'desert-flowers', stars: 4,
    hint: 'Visit Yasmin at Jasmine House in Zahra',
    before: ['Flowers grow by the oasis even in the desert! I want to know all their names.', 'Daisy: Jasmine, rose, lotus… in a long-short rhythm, like the breeze.'],
    passed: ['Jasmine, rose, lotus… the whole garden bloomed!', 'Daisy: Just like your name, Yasmin.'],
    failed: ['The breeze rhythm keeps tripping me.', 'Daisy: Looong-short, looong-short. Sway with it. Once more?'],
    after: ['I pressed a jasmine flower for you, teacher.'],
  },
  {
    id: 'hazel', name: 'Hazel', look: 'gran', map: 'village', x: 14, y: 6, dir: 'down',
    lines: ['Come round the front of the stall, dear.'],
  },
  {
    id: 'yusuf', name: 'Yusuf', look: 'yusuf', map: 'zahra', x: 9, y: 8, dir: 'down',
    lines: ['Come to the front of the stall, my friend!'],
  },

  // =============== Chapter 2 ===============
  // `chapter: 2` keeps them away until Daisy has sailed across the sea.
  // ----- Jade Harbour -----
  {
    id: 'mei', name: 'Mei', look: 'mei', map: 'jade', x: 16, y: 9, dir: 'left', chapter: 2,
    lesson: 'mandarin-counting', stars: 5,
    hint: 'Teach Mei in Jade Harbour',
    before: [
      'Nǐ hǎo! Are you the teacher from across the sea? I saw your boat come in!',
      'Daisy: I am! I hear you’d like to count in Mandarin. Yī, èr, sān… we’ll go all the way to ten.',
    ],
    passed: ['Yī, èr, sān, sì, wǔ… shí! I can count to ten!', 'Daisy: Hěn hǎo, Mei! That means very good, doesn’t it?'],
    failed: ['Sì and wǔ came so quickly!', 'Daisy: They’re a quick pair. Listen for them, then try again.'],
    after: ['I count the boats in the harbour every morning now. Yī, èr, sān!'],
  },
  {
    id: 'lin', name: 'Lin', look: 'lin', map: 'peach', x: 6, y: 4, dir: 'down', chapter: 2,
    lesson: 'mandarin-colours', stars: 6,
    hint: 'Visit Lin at Peach Blossom House in Jade Harbour',
    before: ['I’m painting a fan for the lantern festival. Can you teach me the colours?', 'Daisy: Hóng, lán, huáng… Every colour you catch goes on your palette.'],
    passed: ['Hóng, lán, huáng, lǜ! And jīn, gold, like the lanterns!', 'Daisy: Your fan will be the brightest at the festival.'],
    failed: ['I mixed up hóng and huáng…', 'Daisy: Red and yellow. Easy to mix up! Once more?'],
    after: ['I painted the fan red and gold. Hóng and jīn!'],
  },
  {
    id: 'wei', name: 'Wei', look: 'wei', map: 'bamboo', x: 6, y: 4, dir: 'down', chapter: 2,
    lesson: 'ni-hao-daisy', stars: 6,
    hint: 'Visit Wei at Bamboo House in Jade Harbour',
    before: ['Grandpa is teaching me to write with a brush. I want to write a hello for you!', 'Daisy: Nǐ hǎo Daisy! Let’s spell it to the beat, with a rest between each word.'],
    passed: ['N-I, H-A-O, D-A-I-S-Y! Nǐ hǎo, Daisy!', 'Daisy: Nǐ hǎo, Wei! What a lovely greeting.'],
    failed: ['I ran the words together.', 'Daisy: The rests are the spaces between the words. Let them pass, then carry on!'],
    after: ['I hung my greeting by the door. Nǐ hǎo to everyone who visits!'],
  },
  {
    id: 'wong', name: 'Auntie Wong', look: 'wong', map: 'jade', x: 9, y: 8, dir: 'down', chapter: 2,
    lines: ['Come round to the front of the stall, teacher!'],
  },

  // ----- Bloemendam -----
  {
    id: 'sanne', name: 'Sanne', look: 'sanne', map: 'bloemendam', x: 5, y: 12, dir: 'down', chapter: 2,
    lesson: 'dutch-tulips', stars: 6,
    hint: 'Pay 40 coins at Jade Harbour’s east gate and teach Sanne in Bloemendam',
    gate: 'polder-road', hintOpen: 'Teach Sanne in Bloemendam, east of Jade Harbour',
    before: [
      'Hallo, juf Daisy! Juf means teacher. Can you help me name all the flowers in our fields?',
      'Daisy: Tulp, roos, lelie! Every flower you get right will pop up in the bulb field.',
    ],
    passed: ['Tulp, roos, lelie… narcis, iris, krokus! The whole field is blooming!', 'Daisy: Heel goed, Sanne! Very good!'],
    failed: ['Some bulbs didn’t come up…', 'Daisy: Remember to rest between the rows. Shall we plant them again?'],
    after: ['Tulips everywhere! I named every single one.'],
  },
  {
    id: 'daan', name: 'Daan', look: 'daan', map: 'tulphuis', x: 6, y: 4, dir: 'down', chapter: 2,
    lesson: 'dutch-days', stars: 7,
    hint: 'Visit Daan at Huis Tulp in Bloemendam',
    before: ['I always forget which day is bike day! Can you teach me the days in Dutch?', 'Daisy: Maandag, dinsdag, woensdag… five school days, then rest for the weekend.'],
    passed: ['Ma, di, wo, do, vr… and the weekend! Saturday is bike day!', 'Daisy: You’ll never miss a bike ride now.'],
    failed: ['I cycled off on the weekend beats…', 'Daisy: The weekend beats are rests. Stay quiet, then go!'],
    after: ['Vandaag is vrijdag! Today is Friday!'],
  },
  {
    id: 'fenna', name: 'Fenna', look: 'fenna', map: 'kaashuis', x: 6, y: 4, dir: 'down', chapter: 2,
    lesson: 'fiets-en-kaas', stars: 7,
    hint: 'Visit Fenna at Huis Kaas in Bloemendam',
    before: ['I’m making a sign for our cheese shop. Can you help me spell it?', 'Daisy: Fiets en kaas, bike and cheese! Three words with a rest between each.'],
    passed: ['F-I-E-T-S, E-N, K-A-A-S! Fiets en kaas!', 'Daisy: Perfectly spelled, Fenna. Your sign will look wonderful.'],
    failed: ['The double A tripped me up!', 'Daisy: K-A-A-S has two As in a row. Once more?'],
    after: ['Everyone stops to read my sign now. Then they buy cheese!'],
  },

  // ----- Wattle Creek -----
  {
    id: 'ruby', name: 'Ruby', look: 'ruby', map: 'wattle', x: 13, y: 11, dir: 'left', chapter: 2,
    lesson: 'aussie-animals', stars: 7,
    hint: 'Pay 50 coins at Bloemendam’s south gate and teach Ruby in Wattle Creek',
    gate: 'outback-road', hintOpen: 'Teach Ruby in Wattle Creek, south of Bloemendam',
    before: [
      'G’day, teacher! I want to name every animal in the bush. There are heaps!',
      'Daisy: Roo, koala, emu, wombat! Let’s hop through them to the beat.',
    ],
    passed: ['Roo, koala, emu, wombat… echidna! I know them all!', 'Daisy: You’re a real bush expert now, Ruby.'],
    failed: ['The quokka got away from me!', 'Daisy: The quick ones are tricky. Listen once more, then copy me.'],
    after: ['I saw a wombat last night. It was very round!'],
  },
  {
    id: 'jack', name: 'Jack', look: 'jack', map: 'gumtree', x: 6, y: 4, dir: 'down', chapter: 2,
    lesson: 'fours-table', stars: 8,
    hint: 'Visit Jack at Gum Tree House in Wattle Creek',
    before: ['I collect gum nuts in fours. Can you teach me the four-times table?', 'Daisy: Four gum nuts at a time: one-and-two-and! Then a breath before the next four.'],
    passed: ['Four, eight, twelve! I’ve got heaps of gum nuts now.', 'Daisy: Ripper, Jack! That means great here, doesn’t it?'],
    failed: ['I dropped my gum nuts…', 'Daisy: Four quick notes, then a breath. Again?'],
    after: ['Four, eight, twelve, sixteen… I’m still counting!'],
  },
  {
    id: 'kirra', name: 'Kirra', look: 'kirra', map: 'wattlehouse', x: 6, y: 4, dir: 'down', chapter: 2,
    lesson: 'southern-cross', stars: 8,
    hint: 'Visit Kirra at Wattle House in Wattle Creek',
    before: ['Out here the night sky is huge. Grandma knows stories for all the stars.', 'Daisy: Let’s light them up one by one, and find the Southern Cross.'],
    passed: ['There it is, the Southern Cross! The whole sky is shining!', 'Daisy: Just like Grandma’s stories, Kirra.'],
    failed: ['Some stars stayed dark…', 'Daisy: Listen for the quick pair, then the rest. Once more?'],
    after: ['Grandma told me a new star story last night. I’ll tell you one day!'],
  },

  // ----- Mbuyu Village -----
  {
    id: 'amani', name: 'Amani', look: 'amani', map: 'mbuyu', x: 8, y: 10, dir: 'down', chapter: 2,
    lesson: 'swahili-counting', stars: 8,
    hint: 'Pay 60 coins at Wattle Creek’s east gate and teach Amani in Mbuyu Village',
    gate: 'savanna-road', hintOpen: 'Teach Amani in Mbuyu Village, east of Wattle Creek',
    before: [
      'Jambo, mwalimu! That means hello, teacher! Can we count together, like the drums?',
      'Daisy: Moja, mbili, tatu! One, two, three. We’ll count all the way to kumi, ten.',
    ],
    passed: ['Moja, mbili, tatu, nne, tano… kumi! I did it!', 'Daisy: Hongera, Amani! Congratulations!'],
    failed: ['Mbili and tatu came too fast!', 'Daisy: That’s a quick pair. Listen like you listen to the drums, and try again.'],
    after: ['I count the goats every evening now. Moja, mbili, tatu…'],
  },
  {
    id: 'zawadi', name: 'Zawadi', look: 'zawadi', map: 'jua', x: 6, y: 4, dir: 'down', chapter: 2,
    lesson: 'swahili-colours', stars: 9,
    hint: 'Visit Zawadi at Nyumba ya Jua in Mbuyu Village',
    before: ['My mama dyes kanga cloth. I want to name every colour she uses!', 'Daisy: Nyekundu, bluu, njano, kijani! Every colour goes on your palette.'],
    passed: ['Nyekundu, bluu, njano, kijani! The palette is full!', 'Daisy: Your mama will be so proud, Zawadi.'],
    failed: ['Nyekundu is such a long word!', 'Daisy: Nye-KUN-du. It fits the beat once you know it. Again?'],
    after: ['Mama let me choose the colours for a new kanga. Njano and kijani!'],
  },
  {
    id: 'juma', name: 'Juma', look: 'juma', map: 'mwezi', x: 6, y: 4, dir: 'down', chapter: 2,
    lesson: 'kanga-shapes', stars: 9,
    hint: 'Visit Juma at Nyumba ya Mwezi in Mbuyu Village',
    before: ['The kangas have shapes printed on them. Can you teach me their names?', 'Daisy: Duara, nyota, mraba, moyo: circle, star, square, heart. To a bouncy drum beat!'],
    passed: ['Duara, nyota, mraba, moyo, almasi! I know every shape!', 'Daisy: Safi sana, Juma! Very well done!'],
    failed: ['The bouncy beat bounced me off!', 'Daisy: Feel the drum: ta-ta, taa. Once more?'],
    after: ['I drew all the shapes in the sand. Duara, nyota, moyo!'],
  },
  {
    id: 'neema', name: 'Mama Neema', look: 'neema', map: 'mbuyu', x: 6, y: 8, dir: 'down', chapter: 2,
    lines: ['Come to the front of the stall, mwalimu!'],
  },
]
