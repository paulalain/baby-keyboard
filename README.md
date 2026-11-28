# 🎈 baby-keyboard (Bébé Clavier)

A web app for toddlers: every key press makes random shapes appear
(bubbles, circles, squares, triangles, stars, hearts, animals), each with a musical note.
The screen also reacts to sounds picked up by the microphone.

The app's interface and voice are in French.

## Run locally

The microphone requires a secure context (`localhost` or `https`), so use a small local server:

```bash
cd baby-keyboard
python3 -m http.server 8000
```

Then open <http://localhost:8000> (Chrome or Edge recommended), pick the options and click **C'est parti !**.

## What happens

| Action | Reaction |
| --- | --- |
| Any key | Always the same item for a given key (colored shape, animal or emoji) + its note, and its name is spoken in French by a female voice (« cœur rouge », « lion », « fusée ») |
| Saying an animal (« chien », « meuh », « les chevaux »…) | The animal appears big, with its name (Chrome, Edge, Safari) |
| Space / Enter | Shower of bubbles |
| Touch / click | Random item where you touched (also named), confetti trail when dragging |
| Voice, singing | Colored halo (color = pitch) + rising bubbles |
| Clap, shout | Confetti explosion + star |

The voice is a female French voice picked by name (Audrey, Google français, Denise, Flo…); on macOS,
installing *Audrey (Enhanced)* in System Settings › Accessibility › Spoken Content gives the nicest result.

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
- `app.js` — shapes, animation, audio (Web Audio), microphone, speech synthesis and recognition

## Deploy to Vercel

100% static site, no configuration needed: import the GitHub repository at
<https://vercel.com/new> (Framework preset: **Other**, no build command), or use the CLI:

```bash
npx vercel --prod
```

Vercel serves over HTTPS, so the microphone works.

> Speech recognition uses the browser's Web Speech API: in Chrome, audio is sent to
> Google's servers to be transcribed. Uncheck the option to disable it.
