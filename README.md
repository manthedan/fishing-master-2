# Fishing Master II

[![A large man without a shirt sits in a chair on a white boat and holds a bent rod. In front of him a marlin hangs in the air. The title, Fishing Master II, stands in the blue sky.](web/brand/card.jpg)](https://fishing-master-2.pages.dev)

**Play it: [fishing-master-2.pages.dev](https://fishing-master-2.pages.dev)**

A playable version of a jewel-case cover that never had a game: three days of
marlin fishing off Kona, in the style of a 1998 console disc. The Master sits
through all of it. On Disc 2 a turtle he once helped takes him to the hotel at the
bottom of the sea, where the fish do the fishing.

To run your own copy, open `web/index.html` in a browser. There is no build step
and there are no libraries. The lettering comes from Google Fonts, and the game runs without it.

| File | What it holds |
| --- | --- |
| `web/js/engine.js` | Maths, the WebGL renderer, the mesh builder |
| `web/js/art.js` | Textures, painted on canvases when they are first wanted |
| `web/js/models.js` | The Master, the fish, the boat, the turtle, the island |
| `web/js/people.js` | Everyone else, and the harbour they stand in |
| `web/js/world.js` | Sky, light, sea, spray and the camera shots |
| `web/js/fight.js` | The rules at sea, with no drawing in them |
| `web/js/cup.js` | The rules of the cup: days, rivals, shop, exercises |
| `web/js/deep.js` | The rules of Disc 2: the ride, the cards, the song, the fishing, the bill |
| `web/js/memory.js` | Reads and writes the memory card, which is `localStorage`, also when the game is open twice |
| `web/js/lines.js`, `web/js/tales.js` | Every word the game says, on Disc 1 and on Disc 2 |
| `web/js/hud.js`, `web/js/cards.js` | Everything drawn over the 3D picture, and the flat screens |
| `web/js/sound.js` | Music and effects, all synthesised |
| `web/js/input.js` | Keys, touch pads and a gamepad, as one set of actions |
| `web/js/game.js` | Runs the day at sea, one mode at a time |
| `web/js/film.js` | The start-up screen, the opening film, the title, the bout cards |
| `web/js/shore.js` | Morning exercises, the harbour, the ending |
| `web/js/reef.js`, `web/js/hotel.js` | The sea bed and the hotel on it, and who lives there |
| `web/js/dive.js` | Disc 2 begins: the changing of the discs, the ride down on the turtle |
| `web/js/palace.js` | One night at the hotel: the guest book, the business cards, the karaoke |
| `web/js/caught.js` | The Master on the line, the count from underneath, the bill, the way home |
| `web/js/gyotaku.js` | The ink prints of the fish, and of the Master, and the album |
| `web/js/case.js` | The back of the jewel case |
| `web/brand/` | The icon, and the picture a shared link shows |
| `web/404.html` | What a wrong address shows |

`npm run deploy` puts `web/` on Cloudflare Pages, as it is. `npm test` runs the
quick half of the tests.

The tests need only Node. Most of them run the real game code with a stand-in
browser; the last one opens the page in a real Chromium if it finds one.

    node tests/letters.js   # is every Japanese letter fetched (a second)
    node tests/cup.js       # the cup, the shop and the memory card (a minute)
    node tests/palace.js    # Disc 2: its rules, all of it played, and its saves (minutes)
    node tests/card.js      # one memory card on two pages, an older page, a damaged card (seconds)
    node tests/controls.js  # awkward presses, interruptions, reloads (seconds)
    node tests/balance.js   # who lands what, and how often (a minute)
    node tests/cups.js      # who wins the cup, and how long a day is (minutes)
    node tests/play.js      # plays three whole cups with every frame drawn (minutes)
    node tests/plug.js      # plays on while the page reloads and the graphics fail (minutes)
    node tests/browser.mjs  # draws, plays and fits the window in Chromium
    node tests/same.mjs OLD # draws every part of an older version and of this one, and compares them (half a minute)
    node tests/bench.mjs OLD # how long a player waits, in an older version and in this one (minutes)

OLD is a commit, or a folder with a copy of the site in it.
