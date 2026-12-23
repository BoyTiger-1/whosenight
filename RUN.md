# Run Whosenight

You need Node 20 or newer.

## Command line

Nothing to install.

```
node bin/whosenight.js --help
node bin/whosenight.js check examples/start-here.night
```

`npm link` in this folder makes the command available as `whosenight`.

## Playground

```
cd app
npm install
npm run build
npm run preview
```

Open http://localhost:5117/

After `npm install` everything works offline. The build in `app/dist` uses relative paths, so any static host will do, in a sub-folder too. Opening `index.html` straight from disk does not work, because browsers block module scripts on `file://`.

## Tests

```
npm test                       # in this folder, about 3 seconds
npm run fuzz                   # random plans and damaged text
node tests/fuzz.js 9 31        # nine seconds with seed 31
node study/court-forms.js      # counts for the Court forms page
node study/manual.js           # rewrites docs/LANGUAGE.md
```

Browser tests use the built site and a Chromium binary, about 15 seconds:

```
cd app
npm run build
CHROME=/path/to/chrome-headless-shell npm run e2e
CHROME=/path/to/chrome-headless-shell npm run screens    # rewrites docs/*.png
```
