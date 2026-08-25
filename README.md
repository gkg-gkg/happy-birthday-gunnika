# Happy 16th Birthday, Gunnika 🎂🎉

A little interactive birthday website — a gift for my sister's 16th.

**Live site:** https://gkg-gkg.github.io/happy-birthday-gunnika/

## What's inside
- 🎁 A gift you tap to open the surprise
- 🎈 Floating balloons you can pop
- 🎂 A cake with candles you blow out to make a wish
- 💌 A letter that reveals a birthday message
- 🎵 "Happy Birthday" playing — synthesised live with the Web Audio API (no sound files)
- ✨ A custom canvas confetti engine

All hand-written HTML / CSS / vanilla JavaScript. No frameworks, no build step.

## Run it locally
Just open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Structure
```
index.html
assets/
  css/style.css
  js/confetti.js   # canvas confetti engine
  js/audio.js      # Web Audio "Happy Birthday" + balloon pop
  js/main.js       # gate, balloons, cake, letter, music wiring
```

Made with 💜
