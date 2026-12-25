# Fishing Master II

A playable version of a jewel-case cover that never had a game: one day of marlin
fishing off Kona, in the style of a 1998 console disc.

Open `index.html` in a browser. There is no build step and there are no libraries.

| File | What it holds |
| --- | --- |
| `js/engine.js` | Maths, the WebGL renderer, the mesh builder |
| `js/art.js` | Textures, painted on canvases at start-up |
| `js/models.js` | The Master, the fish, the boat, the turtle, the island |
| `js/world.js` | Sky, light, sea, spray and the camera shots |
| `js/fight.js` | The rules, with no drawing in them |
| `js/lines.js` | Every word the game says |
| `js/hud.js` | Everything drawn over the 3D picture |
| `js/sound.js` | Music and effects, all synthesised |
| `js/game.js` | Runs the day, one mode at a time |

The tests need only Node. They run the real game code with a stand-in browser:

    node tests/play.js      # plays whole days, start to finish
    node tests/balance.js   # who lands what, and how often
