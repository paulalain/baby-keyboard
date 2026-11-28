# 🎈 baby-keyboard (Bébé Clavier)

A web app for toddlers: every key press makes an animal, a fruit, a vegetable or a cloud of bubbles appear,
with a piano-like note.
The screen also reacts to sounds picked up by the microphone.

The app's interface and voice are in French.

## Run locally

The microphone requires a secure context (`localhost` or `https`), so use a small local server:

```bash
cd baby-keyboard
python3 -m http.server 8000
```

Then open <http://localhost:8000> (Chrome or Edge recommended), pick the options and click **C'est parti !**.

## Modes

The start screen offers two modes:

- **Normal** — animals, fruits, vegetables and bubbles, named out loud, reacting to the microphone and to spoken names (details below).
- **Musique** — every key plays a note on a different instrument (piano, guitare, violon, trompette,
  saxophone, flûte, accordéon, banjo, clochettes, xylophone, tambour). Notes rise from left to right and
  from the bottom row to the top row (C major pentatonic, so it always sounds nice), and a bubble showing
  the instrument pops up where the key sits on the keyboard. Space = bass drum, Enter = cymbal.
  On a touch screen: horizontal position = pitch, vertical position = instrument.
  Instruments are synthesized with the Web Audio API (no samples).

## What happens (Normal mode)

| Action | Reaction |
| --- | --- |
| Any key | Always the same thing for a given key: an animal, fruit or vegetable (named out loud) or a cloud of bubbles of one color (not named), plus the key's note |
| Saying an animal, fruit or vegetable (« chien », « meuh », « pomme de terre »…) | The animal appears big, with its name (Chrome, Edge, Safari) |
| Space / Enter | Shower of bubbles |
| Touch / click | Random item where you touched (also named), confetti trail when dragging |
| Voice, singing | Colored halo (color = pitch) + rising bubbles |
| Clap, shout | Confetti explosion + big bubble |
| Mashing the keyboard | Limited: about 2–3 new items and 3 notes per second, and a name is never cut off or queued (extra ones are skipped) |

## Voice

Names are pre-recorded MP3s in `audio/`, made with a natural female neural voice
(Microsoft *Denise*, a native French voice, via [edge-tts](https://github.com/rany2/edge-tts)), so they don't sound robotic.
The browser's speech synthesis is only used as a fallback if a file is missing.

After adding an entry to `ANIMALS` or `FOODS` in `app.js`, generate its recording:

```bash
python3 -m venv .venv && .venv/bin/pip install edge-tts
.venv/bin/python scripts/generate_voices.py            # only missing files
.venv/bin/python scripts/generate_voices.py --force --voice fr-FR-EloiseNeural   # change the voice
```

Other female French voices: `fr-FR-EloiseNeural`, `fr-BE-CharlineNeural`, `fr-CA-SylvieNeural`.

A small 👂 indicator in the bottom-left corner shows whether the app is listening, what it heard,
and any speech recognition error.

## Baby safety

- Fullscreen + keyboard lock (Chrome/Edge): **hold Escape** to exit.
- The screen stays on (Wake Lock).
- Confirmation before closing the tab.
- System shortcuts (Cmd+Q, Cmd+Tab…) cannot be blocked by a web page:
  for a full lock, use Guided Access (iPad) or a kiosk mode.

## Files

- `index.html` — start screen and canvas
- `style.css` — styles
- `music.js` — Music mode (synthesized instruments, keyboard layout)
- `app.js` — animals and bubbles, animation, audio (Web Audio), microphone, voice playback and speech recognition
- `audio/` — recorded names
- `scripts/generate_voices.py` — regenerates the recordings

## Deploy to Vercel

100% static site, no configuration needed: import the GitHub repository at
<https://vercel.com/new> (Framework preset: **Other**, no build command), or use the CLI:

```bash
npx vercel --prod
```

Vercel serves over HTTPS, so the microphone works.

> Speech recognition uses the browser's Web Speech API: in Chrome, audio is sent to
> Google's servers to be transcribed. Uncheck the option to disable it.
