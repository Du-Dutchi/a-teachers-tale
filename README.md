# A Teacher's Tale

![Daisy and Eddie running down a village path, with the title A Teacher's Tale](assets/cover.webp)

A retro top-down game about a travelling teacher whose lessons are call-and-response rhythm games.
Design doc: https://claude.ai/artifact/SXTUZKwdhtjqb3Tax1WVbz

All four build steps from the design doc are done, and the game has grown past the pilot. There are nine villages over two chapters, each in its own style, twenty-seven pupils (three per village, two of them inside houses), nine stars, a voyage across the sea, a golden tea set to collect, Eddie, Pauly, a magpie to swat, and villagers who change every visit.

## Play it

Double-click `index.html`, or run the local server and open http://localhost:5173:

```powershell
node serve.mjs
```

Progress saves to your browser by itself, every couple of seconds and after anything happens. Close the game whenever you like and it picks up where you left off. To start over, press Esc and choose **Start a new game**.

## Controls

| Key | Does |
| --- | --- |
| Arrow keys or WASD | Walk. A quick tap turns Daisy on the spot. |
| Space, Enter or Z | Talk, read signs, pick a choice. While the magpie dives: swat it. |
| Esc | Menu: notebook, calibrate timing, sound, start a new game. In a lesson: stop. |
| M | Mute or unmute. The beat orb (and Eddie's tail) still show the beat. |
| Arrow keys (in a lesson) | Play the pattern back |
| Up / Down, then Space (on results) | Continue or try again (R also tries again) |

**On phones and tablets** an on-screen controller appears: a D-pad (hold to walk, slide your thumb to turn), **A** (Talk, the same as Space), **B** (Menu, the same as Esc) and a small ♪ mute button. In portrait it sits under the game screen; in landscape the D-pad is on the left and the buttons on the right. It's in `touch.js`, and it presses the same keys as a keyboard.

## The pilot, in order

1. **Daisy's cottage:** teach Milo (counting in threes). Talk to Eddie on his mat and ask him to follow.
2. **Bramble House**, east in Applecross: Rosa's house call (spelling her name). This earns **Star 1**.
3. **Hazel's stall**, in the middle of the village: buy Eddie a treat (5 coins) and give it to him.
4. **The noticeboard** has new notes after each star. Star 1 brings **Wren** to the south fence: days of the week, with rests.
5. **The south gate**: pay 25 coins to open the road to **Fernhollow**.
6. **Pip**, in Fernhollow: the two-times table with offbeats. This earns **Star 2**, the end of the pilot.

With no timing bonuses at all, you reach the gate with exactly 1 coin to spare (10 + 10 − 5 + 10 + 1 from Eddie − 25).

## Beyond the pilot: around the world

Each road costs a toll, and each pupil turns up once Daisy has enough stars. Repeat lessons still pay coins if you need more.

| Village | Style | Road | Pupil and lesson |
| --- | --- | --- | --- |
| **Sakurazaka** | Cherry-blossom town: pagoda houses, a torii gate, stone lanterns, a koi pond | south of Fernhollow, 30 coins | **Hana**, counting to ten in Japanese, with quick pairs. Word cards. |
| **Costa Azul** | Seaside: whitewashed houses with blue domes, a pier, boats, beach umbrellas | south of Sakurazaka, 40 coins | **Marco**, colours in Italian, with offbeats. A paint palette. |
| **Oasis of Zahra** | Desert market: adobe houses, palms, a turquoise oasis, Yusuf's souk | east of Costa Azul, 50 coins | **Amira**, a long-short "camel walk" rhythm. Stars light up a night sky. |

### More pupils, inside the houses

Every village has three pupils, each with a different kind of lesson. Two of them are indoors: walk into the houses. Each room has its own floor (tatami in Sakurazaka, terracotta on the coast, mosaic in the desert).

| Village | Indoors |
| --- | --- |
| **Applecross** | Milo (cottage), Rosa (Bramble House), plus Wren at the south fence |
| **Fernhollow** | **Oona** in Thistle Cottage: flower names (flowers grow in a garden bed) · **Bram** in the Mill House: telling the time (a clock face) |
| **Sakurazaka** | **Sora** in Yuzu House: colours in Japanese · **Kaito** in Kaede House: origami shapes |
| **Costa Azul** | **Giulia** in Casa Limone: Italian words · **Nico** in Casa Mare: days of the week in Italian |
| **Oasis of Zahra** | **Omar** in Palm House: threes with dates · **Yasmin** in Jasmine House: desert flowers |

Indoor pupils need a star or more before they're home, just like the outdoor ones. A red **!** floats over every pupil on the map Daisy hasn't taught yet.

### Best scores and the golden tea set

- Every lesson remembers Daisy's **best score**. It shows when she talks to the pupil ("Best: 10/12", with ★ for a perfect one), on the results screen, and in the **Notebook** (one page per village).
- A **perfect lesson** means every note right. Notes Pauly fills in count as right.
- Give **all three pupils in a village** a perfect lesson and Daisy finds a piece of the **golden tea set**: the teapot body (Applecross), spout (Fernhollow), handle (Sakurazaka), lid (Costa Azul) and the tray and teacups (Oasis of Zahra). A ✦ in the top bar counts the pieces she's carrying.
- Take them home and give them to **Pauly**. He fits them together, and his desk shows the set growing.
- Talk to Pauly and choose **Look at the golden tea set** to open a **3D view** of what's been put together so far. Drag it (or hold the arrow keys) to turn it; Space or Esc closes it. The 3D view needs an internet connection the first time, to load Three.js. The pieces and their villages are in `TEA_SET` in `world-data.js`; the 3D model is in `tea.js`.

## Chapter 2: across the sea

The finished golden tea set is the key to Chapter 2. Once Pauly has fitted all five pieces, **Captain Marina's boat, the Golden Gull**, at the end of Costa Azul's pier will sail. Stand on the pier next to the boat and press Space.

- **The voyage:** a ~5 second scene at sea. The boat bobs over rolling waves, with Daisy aboard (and Eddie, if he's following), dolphins leaping, and clouds and gulls drifting from left to right. Space skips it. Then **Chapter 2: Across the Sea** appears over the harbour where Daisy lands.
- **Sailing home:** the same boat waits at Jade Harbour's pier. The way home shows **Chapter 1: Home Waters**. Eddie can be sent home from anywhere: across the sea he catches the next boat and is on his mat when Daisy gets back.
- **Four new villages**, each with three pupils (one outdoors, two indoors), its own houses, floors, borders, villagers and a toll road to the next:

| Village | Style | Road | Pupils and lessons |
| --- | --- | --- | --- |
| **Jade Harbour** (China) | Red-pillared houses with curved roofs, red lanterns, bamboo and willows, Auntie Wong's tea stall | where the boat lands | **Mei**: counting in Mandarin · **Lin** (Peach Blossom House): colours in Mandarin · **Wei** (Bamboo House): spelling NI HAO DAISY |
| **Bloemendam** (the Netherlands) | Brick houses with stepped gables, tulip fields, a canal and a windmill | east, 40 coins | **Sanne**: Dutch flowers · **Daan** (Huis Tulp): days in Dutch · **Fenna** (Huis Kaas): spelling FIETS EN KAAS |
| **Wattle Creek** (Australia) | Timber houses on stilts, red earth, gum trees, a windpump and a billabong | south, 50 coins | **Ruby**: Australian animals · **Jack** (Gum Tree House): the four-times table · **Kirra** (Wattle House): the Southern Cross |
| **Mbuyu Village** (East Africa) | Round thatched houses, golden grass, acacias, baobabs, a waterhole and Mama Neema's market | east, 60 coins | **Amani**: counting in Swahili · **Zawadi** (Nyumba ya Jua): colours in Swahili · **Juma** (Nyumba ya Mwezi): kanga patterns |

Each first pupil earns a star (nine in all). Best scores and perfect lessons are kept for every Chapter 2 lesson too, and the Notebook has a page for each new village. The boat, the captain's lines and the chapter titles are in `VOYAGES` and `CAPTAIN` in `world-data.js`. The scene itself is `Art.voyage` in `art.js`.

Each village has its own villagers: blossom sweepers, a koi feeder, a carp kite, a guitarist, sunbathers, a drummer, mint tea on a rug, and dog walkers everywhere.

## Around the world

- **Eddie** (stand next to him and press Space):
  - **Follow me:** he trails one step behind Daisy, through doors too.
  - **Go home:** he runs back to his mat. If he (or Daisy) leaves the area first, he's already on his mat when Daisy gets home.
  - **Give him a treat:** he's happy for his next 5 passed lessons with Daisy. Each pays +1 coin, Daisy walks 20% faster with him, his tail wags, and a heart shows over him and in the top bar.
  - In a lesson he wags on every beat and keeps still on rests.
- **Taking Eddie along has a pro and a con.** His treat perks only work while he's following, and only his following counts:
  - **Pro, the angry cat:** now and then, a cat stalks Daisy outdoors. If it reaches her, it scratches and takes **10 coins**. If Eddie is following, he barks and chases it off before it gets close. Without him, keep your distance: it gives up after a while.
  - **Con, the white rabbit:** now and then, outdoors, a white rabbit pops up and a following Eddie bolts after it. He stops every few seconds to sniff, so catch up and press **Enter** (or Space) near him to call him back. Take longer than 25 seconds, or leave the area, and he chases it off the map: "Eddie has gone wild, he'll be home soon." He turns up on his mat at home **5 minutes** later.
  - How often each appears, the speeds and the timings are in `RABBIT` and `ANGRY_CAT` in `world-data.js`.
- **The magpie:** outdoors, every 50–90 seconds, a naughty magpie circles over Daisy (watch its shadow), then dives. When the gold spark ✦ flashes over her head, press Space to swat it. It tumbles away dazed and stays away for 75 seconds. Swing too early, or not at all, and it snatches 2 coins. It never comes indoors, and it waits while you're talking or teaching. Its timings are in `MAGPIE` in `world-data.js`.
- **Pauly**, Daisy's husband, is at the cottage. Each time Daisy comes home he's doing something new: lifting weights, dancing to his boombox, or typing at his computer. Bring him **chocolate** (7 coins from Hazel or Yusuf) and he helps with Daisy's **next 4 lessons**, filling in **3 random notes** in each. They're shown in pink as "PAULY ♥" and play by themselves. A pencil with a number (like **✏ 4**) in the top bar counts the lessons left. His filled-in notes count as right, so they help towards a perfect lesson too. "Try again" keeps the same notes filled in and doesn't use up any help; one lesson of help is used only when Daisy chooses **Continue** on the results screen. Leaving part-way with Esc doesn't use one either. He won't take another chocolate until his help runs out. Change the numbers with `prefill` and `lessons` in `PAULY` in `world-data.js`.
- **Village life:** each time you arrive somewhere, the game rolls who's out today. That could be someone fishing, a picnic, a kite flyer, a sweeper, a musician, or a dog walker. Dog walkers roam the whole map, picking random spots, finding their own way there and stopping to sniff. Talk to any of them. Who, where and how likely is set in `AMBIENT` in `world-data.js`.
- **The chalkboard** at home: practise any lesson you've started at half speed, or calibrate your timing.
- **The star chart** on the wall at home, and **Notebook** in the Esc menu, show your stars and which pupils have learned their lesson.
- A red **!** marks the next pupil, and the top bar says where to go next.

## Music

Every region has its own looping tune, played live by `music.js` (no sound files). They're in the spirit of cosy farm and adventure games: warm synthesized instruments, rich chords, a little swing and a soft reverb.

| Tune | Where | Instruments and feel |
| --- | --- | --- |
| Fireside | Daisy's cottage | flute over a gentle harp and soft strings |
| Applecross morning | Applecross, Bramble House | whistle, bouncy marimba, pizzicato bass |
| Fernhollow brook | Fernhollow and its houses | flute over a flowing harp |
| Petal path | Sakurazaka | koto and kalimba in a Japanese scale, with taiko and woodblock |
| Sunny harbour | Costa Azul | mandolin and accordion, a 6/8 seaside dance |
| Oasis breeze | Zahra | oud in a desert scale, over a drone and a hand drum |
| Lantern harbour | Jade Harbour | erhu over a plucked guzheng |
| Windmill waltz | Bloemendam | accordion with a glockenspiel oom-pah-pah, in 3/4 |
| Billabong sunset | Wattle Creek | whistle and guitar over a didgeridoo drone and clapsticks |
| Mbuyu sun | Mbuyu Village | marimba with a highlife guitar ripple |
| Setting sail | the voyage | horns over a sweeping harp |
| Danger! | while the magpie circles, dives or flies off with coins, or the cat stalks Daisy | creeping pizzicato, a dark choir and toms |

Music fades between tunes, goes quiet during lessons so the rhythm is clear, and follows the mute button (M). The ♫ slider in the bottom-right corner of the screen sets the music volume (it hides while a text box is open, and remembers your setting). Tunes are written in `SONGS` at the top of `music.js` as a melody, a chord per bar (like `Cmaj7` or `Am7`), and short patterns for the arpeggio, bass and drums, so you can change or add one without touching any code; the instruments are in `INSTRUMENTS`; `MUSIC_FOR_MAP` and `MUSIC_FOR_THEME` say which plays where.

## Files

| File | What's in it |
| --- | --- |
| `lessons.js` | **Data.** Every lesson: its pattern, timing, speed, subject and pass mark. |
| `world-data.js` | **Data.** Maps (with their `theme`: meadow, blossom, seaside or desert), furniture, doors, people and their lines, Eddie, Pauly, the shops, stars, noticeboard notes, gates, the magpie and the villagers. |
| `lesson.js` | The mini-game: timing, judging, pictures, results, calibration. Tuning numbers at the top. |
| `music.js` | The background music: every tune (melody, chords and patterns), the synthesized instruments, and the player. |
| `tea.js` | The 3D golden tea set viewer (Three.js, loaded the first time it opens). |
| `world.js` | Walking, doors, the camera, dialogue, Eddie, the shop, stars, saving, and running lessons. |
| `art.js` | All the pixel art, drawn in code: tiles, furniture, the 16 x 24 characters and Eddie. Each person's colours are in `LOOKS`. |
| `style.css` | The blue text boxes, the lesson box, the HUD and the place banner. Sizes use `--u`, one pixel of the 256 x 224 screen. |
| `serve.mjs` | A tiny local web server. |
| `test-bot.js` | A testing helper, not part of the game. Load it from the browser console to walk Daisy around and play lessons with scripted key presses. |

## Adding a lesson (data only)

1. In `lessons.js`, add an entry with a new `id`, a `pattern` (`up`, `down`, `left`, `right`, `rest`) and a `subject`:
   - `counting` (a block tower)
   - `spelling` (also give a `word`, one character per slot, with a space on each rest)
   - `calendar` (a sticker chart)
   - `times` (an apple crate; give `perRow`, the apples per group)
   - `words` (word cards) and `colors` (a paint palette)
   - `garden` (flowers grow in a bed), `clock` (numbers round a clock face) and `shapes` (give `shapes`: circle, triangle, square, star)
   - `calendar` also takes your own `days` and `weekend` labels

   Give it a `title` to name the lesson in the box.

   For offbeats, add `times`: when each note falls, in beats (2.5 is the "and" after beat 2).
2. In `world-data.js`, add a person to `PEOPLE` with:
   - `lesson` set to that id
   - a `map`, and an `x`/`y` on a free floor tile
   - a `look`: `milo`, `rosa`, `wren`, `pip` or `gran`, or add your own colours to `LOOKS` in `art.js`
   - their `before`, `passed`, `failed` and `after` lines
   - optionally `stars`, to keep them away until Daisy has earned that many

Lines starting `Daisy: ` are spoken by Daisy; the rest by the pupil. To make the lesson count toward a star, add its id to a star's `needs` in `STARS`. To count it toward a tea set piece, add it to that piece's `lessons` in `TEA_SET`. To put a pupil indoors, make a room with the `room()` helper in `world-data.js` and add a door to it.

## Adding a place

Add a map to `MAPS` in `world-data.js` (rows of tile letters, explained at the top of that file), then a door on each side: one leading in, and one leading back out. To lock a road behind a toll, put a `gate` furniture on it and describe it in `GATES`.
