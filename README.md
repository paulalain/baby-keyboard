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
- **Musique** — one keyboard row per instrument; every key always plays the same sound, and a bubble
  showing the instrument appears where the key sits on the keyboard:

  | Row | Instrument |
  | --- | --- |
  | `` ` 1 2 3 4 5 6 7 8 9 0 - = `` | Other sounds: boing, violin, trumpet, saxophone, flute, harp, xylophone, cello, whistle, maracas, triangle, bells, woodblock |
  | `Q W E R T Y U I O P [ ]` | Piano — C major scale from C4, a different note on every key |
  | `A S D F G H J K L ; ' \` | Guitar — C major scale from C3, a different note on every key |
  | `Z X C V B N M , . /` | Drums — kick, snare, hi-hat, open hi-hat, 3 toms, clap, crash, cowbell |
  | Space | Kick + crash |

  On a touch screen the screen is split into the same 4 bands. Other keys play one of the "other sounds".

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

- Fullscreen + keyboard lock (Chrome/Edge): keys and browser shortcuts (Cmd+W, Cmd+T…) go to the app.
- **Escape + Q pressed together** is the only way out: it returns to the start screen (also to switch mode).
  Escape alone does nothing.
- If the browser leaves fullscreen anyway (e.g. Escape held down in Chrome), the app goes back to
  fullscreen on the next key press or touch.
- The screen stays on (Wake Lock), and closing the tab asks for confirmation.

What a web page **cannot** block (handled by macOS before the browser): Cmd+Tab, Cmd+Q, Cmd+Space,
Mission Control / Launchpad / brightness / volume keys, the 🌐 key, trackpad gestures. To reduce that on a Mac:

1. Chrome menu › **Warn Before Quitting (⌘Q)**: Cmd+Q must then be held down.
2. System Settings › Keyboard › **Keyboard Shortcuts…**: uncheck Mission Control, Spotlight, Launchpad & Dock…
3. System Settings › Keyboard: turn on **Use F1, F2, etc. keys as standard function keys** (the top row keys then reach the app),
   and set **Press 🌐 key to** › Do Nothing.
4. System Settings › Trackpad › More Gestures: turn off the swipes.
5. Cmd+Tab can only be disabled with a third-party tool: see below.

### Full lock on a Mac, only for this app (Karabiner-Elements)

1. In Chrome, open the site and install it as an app (install icon in the address bar, or
   menu › Cast, save and share › **Install page as app**). It opens in its own window, named *Bébé Clavier*.
2. Install [Karabiner-Elements](https://karabiner-elements.pqrs.org/) (`brew install --cask karabiner-elements`)
   and grant the permissions it asks for.
3. Copy `mac/karabiner-bebe-clavier.json` to `~/.config/karabiner/assets/complex_modifications/`, then in
   Karabiner › Complex Modifications › **Add predefined rule**, enable *Bébé Clavier*.

While the *Bébé Clavier* app is in front, the whole top row (sound, brightness, Mission Control, Spotlight,
dictation, media) and every Cmd / Ctrl shortcut (Cmd+Tab, Cmd+Q, Cmd+Space, Ctrl+arrows…) do nothing.
Everywhere else the Mac behaves normally. The Touch ID / power button can't be blocked.

On an iPad, Guided Access locks everything.

## Files

- `index.html` — start screen and canvas
- `style.css` — styles
- `music.js` — Music mode (keyboard rows, sampled instruments, synthesized drums and effects)
- `audio/piano`, `audio/guitar`, `audio/other` — instrument samples
- `manifest.webmanifest`, `icons/` — lets Chrome install the site as an app
- `mac/karabiner-bebe-clavier.json` — Karabiner-Elements rule that blocks macOS keys in the app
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

## Credits

Instrument samples, licensed [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/):

- Piano: [Salamander Grand Piano](https://archive.org/details/SalamanderGrandPianoV3) by Alexander Holm (via Tone.js)
- Guitar, violin, trumpet, saxophone, flute, harp, xylophone, cello:
  [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments) by Nicholas Brosowsky
