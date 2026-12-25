# Fishing Master II

A playable version of a jewel-case cover that never had a game: three days of
marlin fishing off Kona, in the style of a 1998 console disc. The Master sits
through all of it.

Open `index.html` in a browser. There is no build step and there are no
libraries. The lettering comes from Google Fonts, and the game runs without it.

| File | What it holds |
| --- | --- |
| `js/engine.js` | Maths, the WebGL renderer, the mesh builder |
| `js/art.js` | Textures, painted on canvases at start-up |
| `js/models.js` | The Master, the fish, the boat, the turtle, the island |
| `js/people.js` | Everyone else, and the harbour they stand in |
| `js/world.js` | Sky, light, sea, spray and the camera shots |
| `js/fight.js` | The rules at sea, with no drawing in them |
| `js/cup.js` | The rules of the cup: days, rivals, shop, exercises |
| `js/memory.js` | Reads and writes the memory card, which is `localStorage` |
| `js/lines.js` | Every word the game says |
| `js/hud.js`, `js/cards.js` | Everything drawn over the 3D picture, and the flat screens |
| `js/sound.js` | Music and effects, all synthesised |
| `js/input.js` | Keys, touch pads and a gamepad, as one set of actions |
| `js/game.js` | Runs the day at sea, one mode at a time |
| `js/film.js` | The start-up screen, the opening film, the title, the bout cards |
| `js/shore.js` | Morning exercises, the harbour, the ending |
| `js/gyotaku.js` | The ink prints of the fish, and the album |
| `js/case.js` | The back of the jewel case |

The tests need only Node. Most of them run the real game code with a stand-in
browser; the last one opens the page in a real Chromium if it finds one.

    node tests/letters.js   # is every Japanese letter fetched (a second)
    node tests/cup.js       # the cup, the shop and the memory card (a minute)
    node tests/controls.js  # awkward presses, interruptions, reloads (seconds)
    node tests/balance.js   # who lands what, and how often (a minute)
    node tests/cups.js      # who wins the cup, and how long a day is (minutes)
    node tests/play.js      # plays three whole cups with every frame drawn (minutes)
    node tests/plug.js      # plays on while the page reloads and the graphics fail (minutes)
    node tests/browser.mjs  # draws, plays and fits the window in Chromium
