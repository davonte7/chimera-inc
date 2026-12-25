# Chimera Inc

Raise a lab rat into something the city regrets. Double-click `index.html` to play. No install, no internet needed.

**PS5 controller:** connect by USB or Bluetooth, open the game, press any button. Menu > Controls lists every button.

## Folder

- `js/data.js` items, recipes, regions, champions, awards and the balance numbers (`B` at the top)
- `js/engine.js` all the rules, no drawing
- `js/creature.js` draws the rats, `js/art.js` draws icons, portraits and places
- `js/ui.js` screens, `js/stage.js` lab scene, `js/map.js` world map, `js/battle.js` fights, `js/input.js` keyboard and controller, `js/audio.js` sounds
- `css/style.css` the look, `assets/` pictures and fonts (Saira Condensed and Barlow, SIL Open Font License), `assets/music.js` the music by Monume from Pixabay

## Checks

- `node tests/test.js` rules
- `node tests/bot.js 1 -v` plays the whole game and prints the pace
- `python3 tests/tour.py out` and `python3 tests/pad.py out` screenshots and a simulated controller (needs Playwright)

Saves live in the browser you play in. Use Menu > Settings > Export save to move one.
