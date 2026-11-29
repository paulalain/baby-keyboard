'use strict';

/* =========================================================
   Baby Keyboard — random shapes on key press + reaction to sound
   ========================================================= */

// ---------- Utilities ----------
const $ = (s) => document.querySelector(s);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeOutBack = (t) => {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

// ---------- Data ----------
// [emoji, name, other words recognized by voice (synonyms, animal sounds…)]
const ANIMALS = [
  ['🐶', 'chien', ['toutou', 'chiot', 'ouaf', 'wouf']],
  ['🐱', 'chat', ['minou', 'chaton', 'miaou']],
  ['🐭', 'souris', []],
  ['🐰', 'lapin', ['lapinou']],
  ['🦊', 'renard', []],
  ['🐻', 'ours', ['nounours', 'ourson']],
  ['🐼', 'panda', []],
  ['🐨', 'koala', []],
  ['🐯', 'tigre', []],
  ['🦁', 'lion', ['roar']],
  ['🐮', 'vache', ['meuh', 'meu']],
  ['🐷', 'cochon', ['groin', 'cochonnet']],
  ['🐸', 'grenouille', ['croa']],
  ['🐵', 'singe', ['ouistiti']],
  ['🐔', 'poule', ['cot', 'poulette']],
  ['🐓', 'coq', ['cocorico']],
  ['🐧', 'pingouin', ['manchot']],
  ['🐤', 'poussin', ['piou']],
  ['🐦', 'oiseau', ['cui']],
  ['🦆', 'canard', ['coin']],
  ['🦉', 'hibou', ['chouette']],
  ['🐴', 'cheval', ['dada', 'poney']],
  ['🦄', 'licorne', []],
  ['🐝', 'abeille', ['bzz']],
  ['🦋', 'papillon', []],
  ['🐌', 'escargot', []],
  ['🐞', 'coccinelle', []],
  ['🐢', 'tortue', []],
  ['🐙', 'pieuvre', ['poulpe']],
  ['🐠', 'poisson', []],
  ['🐬', 'dauphin', []],
  ['🐳', 'baleine', []],
  ['🦈', 'requin', []],
  ['🐊', 'crocodile', ['croco']],
  ['🦖', 'dinosaure', ['dino']],
  ['🐺', 'loup', ['hou']],
  ['🦔', 'hérisson', []],
  ['🐿️', 'écureuil', []],
  ['🦒', 'girafe', []],
  ['🐘', 'éléphant', []],
  ['🦓', 'zèbre', []],
  ['🐑', 'mouton', ['bee', 'agneau']],
  ['🦀', 'crabe', []],
];

// Food, fruits & vegetables: same format as ANIMALS, also named and recognized by voice
const FOODS = [
  // The first 12 go on the main keyboard layer (no modifier key)
  ['🍕', 'pizza', []],
  ['🍔', 'hamburger', ['burger']],
  ['🍟', 'frites', ['frite']],
  ['🍣', 'sushi', []],
  ['🍎', 'pomme', []],
  ['🍌', 'banane', []],
  ['🍓', 'fraise', []],
  ['🍰', 'gâteau', ['gateaux']],
  ['🍦', 'glace', ['crème glacée']],
  ['🍫', 'chocolat', []],
  ['🥐', 'croissant', []],
  ['🥕', 'carotte', []],
  // Fruits
  ['🍏', 'pomme verte', []],
  ['🍐', 'poire', []],
  ['🍊', 'orange', ['clementine', 'mandarine']],
  ['🍋', 'citron', []],
  ['🍉', 'pastèque', []],
  ['🍈', 'melon', []],
  ['🍇', 'raisin', []],
  ['🫐', 'myrtille', []],
  ['🍒', 'cerise', []],
  ['🍑', 'pêche', []],
  ['🥭', 'mangue', []],
  ['🍍', 'ananas', []],
  ['🥥', 'noix de coco', ['coco']],
  ['🥝', 'kiwi', []],
  ['🫒', 'olive', []],
  // Vegetables, nuts
  ['🍅', 'tomate', []],
  ['🍆', 'aubergine', []],
  ['🥑', 'avocat', []],
  ['🥦', 'brocoli', []],
  ['🥬', 'salade', []],
  ['🥒', 'concombre', ['cornichon']],
  ['🫑', 'poivron', []],
  ['🌶️', 'piment', []],
  ['🌽', 'épi de maïs', []], // not just "maïs": it sounds like "mais" (but), a very common word
  ['🥔', 'pomme de terre', ['pommes de terre', 'patate']],
  ['🍠', 'patate douce', []],
  ['🧅', 'oignon', []],
  ['🧄', 'ail', []],
  ['🫚', 'gingembre', []],
  ['🍄', 'champignon', []],
  ['🫛', 'petits pois', ['petit pois']],
  ['🫘', 'haricots', ['haricot']],
  ['🥜', 'cacahuète', ['cacahouète']],
  ['🌰', 'châtaigne', ['marron']],
  // Bread, breakfast, dairy
  ['🍞', 'pain', []],
  ['🥖', 'baguette', []],
  ['🥨', 'bretzel', []],
  ['🥯', 'bagel', []],
  ['🥞', 'crêpes', ['crêpe', 'pancake']],
  ['🧇', 'gaufre', []],
  ['🧀', 'fromage', []],
  ['🧈', 'beurre', []],
  ['🥚', 'œuf', []],
  ['🍳', 'œuf au plat', []],
  ['🥓', 'bacon', ['lardons']],
  ['🥣', 'céréales', ['bol de céréales']],
  ['🥛', 'lait', ['verre de lait']],
  ['🍼', 'biberon', []],
  ['🧃', 'jus de fruit', ['jus']],
  ['🍯', 'miel', []],
  // Meals
  ['🌭', 'hot dog', []],
  ['🥪', 'sandwich', []],
  ['🌮', 'tacos', ['taco']],
  ['🌯', 'burrito', []],
  ['🥙', 'kebab', []],
  ['🧆', 'falafel', []],
  ['🥩', 'steak', ['viande']],
  ['🍗', 'poulet', ['cuisse de poulet']],
  ['🍖', 'gigot', []],
  ['🍝', 'spaghettis', ['spaghetti', 'pâtes']],
  ['🍜', 'nouilles', ['ramen']],
  ['🍲', 'soupe', []],
  ['🍛', 'curry', []],
  ['🍚', 'riz', []],
  ['🍙', 'boulette de riz', ['onigiri']],
  ['🥟', 'raviolis', ['ravioli']],
  ['🍤', 'crevette', []],
  ['🦪', 'huître', []],
  ['🥘', 'paella', []],
  ['🫕', 'fondue', []],
  ['🍢', 'brochette', []],
  ['🥗', 'salade composée', []],
  ['🍿', 'pop corn', ['popcorn']],
  // Sweets
  ['🎂', 'gâteau d’anniversaire', ['anniversaire']],
  ['🧁', 'cupcake', ['muffin']],
  ['🥧', 'tarte', []],
  ['🍩', 'donut', ['beignet']],
  ['🍪', 'cookie', ['biscuit']],
  ['🍮', 'flan', []],
  ['🍬', 'bonbon', []],
  ['🍭', 'sucette', []],
];

// Everything that has a name: shown, spoken and recognized by voice
const NAMED = [...ANIMALS, ...FOODS];

// Bubble colors (each bubble key always gives the same color)
const BUBBLE_HUES = [0, 28, 52, 125, 190, 215, 275, 330];

// Everything a key can produce: one animal, or a cloud of bubbles of one color.
// Bubbles are never named.
const CATALOG = [
  ...NAMED.map(([emoji, name]) => ({ type: 'animal', emoji, name })), // 'animal' = any named emoji
  ...BUBBLE_HUES.map((hue) => ({ type: 'bubble', hue })),
];

// The 48 character keys of the keyboard (physical positions, any layout)
const CHAR_KEYS = [
  'Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal',
  'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight',
  'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote', 'Backslash',
  'IntlBackslash', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash',
];

// Every named item gets its own key, so none is unreachable. There are more items than keys,
// so the character keys have several layers: none, Shift, Option/Alt, Shift+Option.
// The first animals and foods of the lists (the best-known ones) go on the main layer;
// bubbles fill the remaining slots. The layout is fixed: a key always gives the same item.
const LAYERS = ['', 'Shift+', 'Alt+', 'Shift+Alt+'];
const MAIN_ANIMALS = 28, MAIN_FOODS = 12, MIN_BUBBLES = 4; // per layer
const KEY_ITEMS = (() => {
  const named = CATALOG.filter((it) => it.type === 'animal');
  const animals = named.slice(0, ANIMALS.length);
  const foods = named.slice(ANIMALS.length);
  const bubbles = CATALOG.filter((it) => it.type === 'bubble');
  const n = CHAR_KEYS.length;
  const layers = [[...animals.slice(0, MAIN_ANIMALS), ...foods.slice(0, MAIN_FOODS)]];
  const rest = [...animals.slice(MAIN_ANIMALS), ...foods.slice(MAIN_FOODS)];
  const perLayer = n - MIN_BUBBLES;
  const count = Math.ceil(rest.length / perLayer);
  const size = Math.ceil(rest.length / count); // spread evenly over the extra layers
  for (let i = 0; i < rest.length; i += size) layers.push(rest.slice(i, i + size));
  if (layers.length > LAYERS.length) console.warn('Too many items for the keyboard');

  const map = new Map();
  layers.slice(0, LAYERS.length).forEach((layer, l) => {
    for (let i = 0; layer.length < n; i++) layer.push(bubbles[(i + l * 3) % bubbles.length]);
    // Deterministic shuffle (fixed seed) so bubbles and items are spread over the keyboard
    let seed = 12345 + l;
    for (let i = layer.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
      const j = seed % (i + 1);
      [layer[i], layer[j]] = [layer[j], layer[i]];
    }
    CHAR_KEYS.forEach((code, i) => map.set(LAYERS[l] + code, layer[i]));
  });
  return map;
})();

// Pentatonic scale (C major): always sounds nice, whatever the baby types
const NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

const MAX_PARTICLES = 220;
const KEY_THROTTLE_MS = 70;

// Token bucket: allows short bursts, then at most `perSecond` actions per second.
// Used so that mashing the keyboard doesn't turn into a wall of sound and shapes.
function makeLimiter(capacity, perSecond) {
  let tokens = capacity;
  let last = performance.now();
  return () => {
    const now = performance.now();
    tokens = Math.min(capacity, tokens + ((now - last) / 1000) * perSecond);
    last = now;
    if (tokens < 1) return false;
    tokens -= 1;
    return true;
  };
}
const canSpawn = makeLimiter(5, 2.5); // new animals / bubble clouds
const canPlayNote = makeLimiter(4, 3); // piano notes
const canPop = makeLimiter(2, 1.5);   // bubble pop sounds

// ---------- Settings ----------
const settings = { mode: 'normal', sound: true, mic: true, voice: true, listen: true, sensitivity: 1 };
const isMusicMode = () => settings.mode === 'music';
const isChristmasMode = () => settings.mode === 'christmas';
try {
  Object.assign(settings, JSON.parse(localStorage.getItem('baby-keyboard') || '{}'));
} catch (_) { /* storage unavailable */ }

function saveSettings() {
  try { localStorage.setItem('baby-keyboard', JSON.stringify(settings)); } catch (_) {}
}

// ---------- Canvas ----------
const canvas = $('#scene');
const ctx = canvas.getContext('2d');
let W = 0, H = 0;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

// ---------- Particles ----------
const particles = [];

function addParticle(p) {
  particles.push(p);
  if (particles.length > MAX_PARTICLES) {
    // remove the oldest shapes first (quick fade-out)
    const old = particles.find((q) => !q.dying && q.type !== 'confetti');
    if (old) { old.dying = true; old.life = Math.min(old.life, old.age + 0.3); }
    else particles.shift();
  }
}

function spawnShape(opts = {}) {
  const type = opts.type || (Math.random() < 0.7 ? 'animal' : 'bubble');
  const minDim = Math.min(W, H);
  const size = opts.size || rand(minDim * 0.06, minDim * 0.14);
  const margin = size * 1.2;
  const hue = opts.hue ?? rand(0, 360);

  const p = {
    type,
    x: opts.x ?? rand(margin, W - margin),
    y: opts.y ?? rand(margin, H - margin),
    vx: rand(-25, 25),
    vy: rand(-25, 25),
    size,
    rot: rand(-0.4, 0.4),
    vr: rand(-0.7, 0.7),
    hue,
    age: 0,
    life: rand(4, 7),
    phase: rand(0, Math.PI * 2),
    silent: !!opts.silent,
  };

  if (type === 'bubble') {
    p.vy = rand(-90, -40);
    p.vx = rand(-15, 15);
    p.vr = 0;
    p.life = rand(5, 9);
  }
  if (type === 'animal') {
    const [emoji, name] = opts.animal || pick(ANIMALS);
    p.emoji = emoji; p.name = name;
    p.vr = rand(-0.2, 0.2);
    p.size *= 1.25;
  }

  addParticle(p);
  burst(p.x, p.y, hue, 10);
  return p;
}

function burst(x, y, hue, n = 12, power = 1) {
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2);
    const sp = rand(120, 380) * power;
    particles.push({
      type: 'confetti',
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      size: rand(3, 8),
      hue: (hue + rand(-40, 40) + 360) % 360,
      rot: rand(0, 6), vr: rand(-8, 8),
      age: 0, life: rand(0.7, 1.3),
    });
  }
}

// ---------- Shape drawing ----------
const color = (h, l = 60, a = 1) => `hsla(${h}, 90%, ${l}%, ${a})`;

function drawParticle(p, scale, alpha) {
  const r = p.size * scale;
  if (r <= 0.5) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);

  switch (p.type) {
    case 'bubble': {
      const g = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.05, 0, 0, r);
      g.addColorStop(0, 'rgba(255,255,255,0.85)');
      g.addColorStop(0.35, color(p.hue, 75, 0.25));
      g.addColorStop(1, color(p.hue, 65, 0.6));
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = Math.max(1.5, r * 0.05);
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-r * 0.4, -r * 0.45, r * 0.18, r * 0.1, -0.7, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill();
      if (p.emoji) { // music mode: the instrument inside the bubble
        ctx.font = `${r * 1.0}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(p.emoji, 0, r * 0.06);
      }
      break;
    }
    case 'animal':
      ctx.font = `${r * 2}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(p.emoji, 0, r * 0.08);
      if (p.label) {
        ctx.font = `900 ${r * 0.5}px "Arial Rounded MT Bold","Nunito",system-ui,sans-serif`;
        ctx.lineJoin = 'round';
        ctx.lineWidth = r * 0.1;
        ctx.strokeStyle = '#fff';
        ctx.strokeText(p.label, 0, r * 1.35);
        ctx.fillStyle = color(p.hue, 50);
        ctx.fillText(p.label, 0, r * 1.35);
      }
      break;
    case 'flake': // Christmas mode
      ctx.font = `${r * 2}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(p.emoji, 0, 0);
      break;
    case 'snow':
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
      break;
    case 'confetti':
      ctx.fillStyle = color(p.hue, 65);
      ctx.fillRect(-r, -r * 0.5, r * 2, r);
      break;
  }
  ctx.restore();
}

// ---------- Audio ----------
let actx = null, master = null;
let selfSoundUntil = 0; // to ignore our own sounds picked up by the mic

function initAudio() {
  if (actx) return;
  actx = new (window.AudioContext || window.webkitAudioContext)();
  master = actx.createGain();
  master.gain.value = 0.6;
  // compressor: many notes at once never clip or get painfully loud
  const comp = actx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 6;
  master.connect(comp).connect(actx.destination);
}

function markSelfSound(ms) {
  selfSoundUntil = Math.max(selfSoundUntil, performance.now() + ms);
}

function playNote(freq, type = 'sine', dur = 0.9, vol = 0.22, force = false) {
  if (!settings.sound || !actx) return;
  if (!force && !canPlayNote()) return;
  const t = actx.currentTime;
  const o = actx.createOscillator();
  const g = actx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
  // small harmonic for a "chime" sound
  const o2 = actx.createOscillator();
  const g2 = actx.createGain();
  o2.frequency.value = freq * 2;
  g2.gain.setValueAtTime(0, t);
  g2.gain.linearRampToValueAtTime(vol * 0.25, t + 0.01);
  g2.gain.exponentialRampToValueAtTime(0.0008, t + dur * 0.5);
  o2.connect(g2).connect(master);
  o2.start(t);
  o2.stop(t + dur);
  markSelfSound(dur * 1000 * 0.6);
}

function playPop() {
  if (!settings.sound || !actx || !canPop()) return;
  const t = actx.currentTime;
  const o = actx.createOscillator();
  const g = actx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(400, t);
  o.frequency.exponentialRampToValueAtTime(1400, t + 0.08);
  g.gain.setValueAtTime(0.18, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + 0.12);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + 0.15);
  markSelfSound(200);
}

// ---------- Voice ----------
// Animal names are pre-recorded with a natural neural voice (audio/*.mp3, generated by
// scripts/generate_voices.py). The browser's speech synthesis is only a fallback.
const voiceClips = new Map(); // name -> AudioBuffer
let voiceOut = null;          // gain node for the voice (louder than the notes)
let voiceBusyUntil = 0;       // a name is never cut off nor queued: extra ones are skipped

// Must match slug() in scripts/generate_voices.py
function voiceSlug(name) {
  return normalizeWord(name).replace(/[^a-z]+/g, '-').replace(/^-+|-+$/g, '');
}

function loadVoiceClips() {
  if (!actx || voiceClips.size) return;
  voiceOut = actx.createGain();
  voiceOut.gain.value = 1;
  voiceOut.connect(actx.destination);
  for (const [, name] of NAMED) {
    fetch(`audio/${voiceSlug(name)}.mp3`)
      .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(res.status)))
      .then((data) => actx.decodeAudioData(data))
      .then((buf) => voiceClips.set(name, buf))
      .catch(() => { /* missing clip: speech synthesis fallback */ });
  }
}

function playClip(buf) {
  const src = actx.createBufferSource();
  src.buffer = buf;
  src.connect(voiceOut);
  src.start();
  voiceBusyUntil = performance.now() + buf.duration * 1000 + 350;
  markSelfSound(buf.duration * 1000 + 300);
}

// The Web Speech API doesn't expose a voice's gender, so we rank voices by name.
// Female French voices, best first (macOS, Chrome, Windows/Edge).
const FEMALE_VOICES = [
  'audrey', 'marie', 'aurelie', 'google francais', 'denise', 'julie', 'hortense', 'eloise',
  'vivienne', 'brigitte', 'celine', 'virginie', 'amelie', 'flo', 'shelley', 'sandy', 'grandma',
];
const MALE_VOICES = [
  'thomas', 'jacques', 'eddy', 'reed', 'rocko', 'grandpa', 'paul', 'henri', 'claude',
  'nicolas', 'daniel', 'remy', 'antoine', 'guillaume', 'gerard',
];

let frVoice = null;
let frVoiceIsFemale = false;

function scoreVoice(v) {
  const lang = (v.lang || '').toLowerCase().replace('_', '-');
  if (!lang.startsWith('fr')) return -Infinity;
  const name = normalizeWord(v.name);
  let score = 0;
  const fi = FEMALE_VOICES.findIndex((f) => name.includes(f));
  if (fi >= 0) score += 100 - fi;
  else if (MALE_VOICES.some((m) => name.includes(m))) score -= 100;
  if (lang === 'fr-fr') score += 20;
  if (/enhanced|premium|natural|neural|amélior/i.test(v.name)) score += 30;
  return score;
}

function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const ranked = speechSynthesis.getVoices()
    .map((v) => ({ v, s: scoreVoice(v) }))
    .filter((x) => x.s > -Infinity)
    .sort((a, b) => b.s - a.s);
  frVoice = ranked[0]?.v || null;
  frVoiceIsFemale = !!ranked[0] && ranked[0].s > 0;
}
if ('speechSynthesis' in window) {
  pickVoice();
  speechSynthesis.onvoiceschanged = pickVoice;
}

let lastSpoken = { animals: [], t: 0 }; // so the app doesn't "hear" itself

function speak(text) {
  if (!settings.voice) return;
  if (performance.now() < voiceBusyUntil) return; // still talking: skip this name
  if (window.speechSynthesis?.speaking) return;
  lastSpoken = { animals: findAnimals(text).map((a) => a[1]), t: performance.now() };
  const clip = voiceClips.get(text);
  if (clip && actx) { playClip(clip); return; }

  // Fallback: browser speech synthesis
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.onend = () => { lastSpoken.t = performance.now(); };
  u.lang = 'fr-FR';
  if (frVoice) u.voice = frVoice;
  u.rate = 0.9;
  // no female voice available: raise the pitch so it sounds softer
  u.pitch = frVoiceIsFemale ? 1.15 : 1.6;
  u.volume = 0.9;
  speechSynthesis.speak(u);
  markSelfSound(1200);
}

// ---------- Microphone ----------
const mic = {
  analyser: null,
  timeBuf: null,
  freqBuf: null,
  floor: 0.01,  // estimated background noise (adaptive)
  level: 0,     // smoothed level 0..1
  prevRaw: 0,
  hue: 200,     // hue following the sound's pitch
  lastSpawn: 0,
  lastClap: 0,
};

async function initMic() {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Micro non supporté par ce navigateur.');
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false },
  });
  const src = actx.createMediaStreamSource(stream);
  mic.analyser = actx.createAnalyser();
  mic.analyser.fftSize = 2048;
  mic.analyser.smoothingTimeConstant = 0.6;
  src.connect(mic.analyser);
  mic.timeBuf = new Float32Array(mic.analyser.fftSize);
  mic.freqBuf = new Uint8Array(mic.analyser.frequencyBinCount);
}

function updateMic(now) {
  if (!mic.analyser || !settings.mic) { mic.level *= 0.9; return; }

  mic.analyser.getFloatTimeDomainData(mic.timeBuf);
  let sum = 0;
  for (let i = 0; i < mic.timeBuf.length; i++) sum += mic.timeBuf[i] * mic.timeBuf[i];
  const rms = Math.sqrt(sum / mic.timeBuf.length);

  // noise floor: drops fast, rises very slowly
  mic.floor = rms < mic.floor ? rms : mic.floor + (rms - mic.floor) * 0.0015;

  const raw = clamp(((rms - mic.floor * 1.5) / 0.12) * settings.sensitivity, 0, 1);
  mic.level = Math.max(raw, mic.level * 0.92);

  // dominant pitch -> color
  if (raw > 0.05) {
    mic.analyser.getByteFrequencyData(mic.freqBuf);
    let maxV = 0, maxI = 0;
    const hzPerBin = actx.sampleRate / mic.analyser.fftSize;
    const lo = Math.floor(80 / hzPerBin), hi = Math.floor(2000 / hzPerBin);
    for (let i = lo; i < hi; i++) if (mic.freqBuf[i] > maxV) { maxV = mic.freqBuf[i]; maxI = i; }
    const hz = maxI * hzPerBin;
    if (hz > 0) {
      const target = clamp((Math.log2(hz / 80) / Math.log2(2000 / 80)) * 300, 0, 300);
      mic.hue += (target - mic.hue) * 0.15;
    }
  }

  const ignoring = now < selfSoundUntil;

  // sustained sound (voice, singing) -> rising bubbles
  if (!ignoring && raw > 0.2 && now - mic.lastSpawn > 260 - raw * 180) {
    mic.lastSpawn = now;
    const n = 1 + Math.floor(raw * 2.5);
    for (let i = 0; i < n; i++) {
      spawnShape({
        type: 'bubble',
        x: rand(W * 0.1, W * 0.9),
        y: H + 40,
        size: rand(20, 50) * (0.7 + raw),
        hue: (mic.hue + rand(-30, 30) + 360) % 360,
        silent: true,
      });
    }
  }

  // loud, sudden sound (clap, happy shout) -> confetti explosion
  if (!ignoring && raw > 0.75 && raw - mic.prevRaw > 0.35 && now - mic.lastClap > 500) {
    mic.lastClap = now;
    const x = rand(W * 0.25, W * 0.75), y = rand(H * 0.25, H * 0.75);
    burst(x, y, mic.hue, 40, 1.6);
    spawnShape({ type: 'bubble', x, y, hue: mic.hue, size: Math.min(W, H) * 0.12, silent: true });
  }
  mic.prevRaw = raw;
}

// ---------- Speech recognition: saying an animal's name makes it appear ----------
const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

function normalizeWord(s) {
  return s.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z]+/g, ' ').trim(); // "hot-dog" == "hot dog"
}

// spoken word(s) -> animal / fruit / vegetable (with plurals: chiens, chevaux, oiseaux…)
const ANIMAL_BY_WORD = new Map();
const MAX_PHRASE_WORDS = 3; // "pomme de terre", "noix de coco"
for (const a of NAMED) {
  for (const w of [a[1], ...a[2]]) {
    const n = normalizeWord(w);
    ANIMAL_BY_WORD.set(n, a);
    ANIMAL_BY_WORD.set(n + 's', a);
    ANIMAL_BY_WORD.set(n + 'x', a);
    if (n.endsWith('al')) ANIMAL_BY_WORD.set(n.slice(0, -2) + 'aux', a);
  }
}

// Greedy longest match, so "pomme de terre" gives a potato, not an apple
function findAnimals(transcript) {
  const words = normalizeWord(transcript).split(/[^a-z]+/).filter(Boolean);
  const found = [];
  for (let i = 0; i < words.length;) {
    let hit = null, len = 0;
    for (let n = Math.min(MAX_PHRASE_WORDS, words.length - i); n >= 1 && !hit; n--) {
      hit = ANIMAL_BY_WORD.get(words.slice(i, i + n).join(' '));
      len = n;
    }
    if (hit) { found.push(hit); i += len; } else i++;
  }
  return found;
}

const listener = {
  rec: null,
  running: false,
  fired: new Map(), // result index -> number of animals already shown (avoids duplicates from interim results)
};

function showAnimalFromVoice(animal) {
  const [emoji, name] = animal;
  const minDim = Math.min(W, H);
  const hue = rand(0, 360);
  const p = spawnShape({
    type: 'animal',
    animal,
    x: rand(W * 0.25, W * 0.75),
    y: rand(H * 0.25, H * 0.6),
    size: minDim * 0.17,
    hue,
  });
  p.label = name.charAt(0).toUpperCase() + name.slice(1);
  p.life = 7;
  p.vx *= 0.3; p.vy *= 0.3;
  burst(p.x, p.y, hue, 45, 1.6);
  // a few little buddies around it
  for (let i = 0; i < 4; i++) {
    setTimeout(() => spawnShape({ type: 'animal', animal: [emoji, name], size: minDim * rand(0.04, 0.07) }), 150 + i * 120);
  }
  // short happy arpeggio
  [0, 2, 4, 7].forEach((n, i) => setTimeout(() => playNote(NOTES[n], 'triangle', 0.6, 0.18, true), i * 90));
}

// Small, discreet bottom-left indicator: listening state + what was heard
const ear = $('#ear');
let earTimer = 0;
function setEar(state, text = '') {
  if (!ear) return;
  ear.hidden = false;
  ear.dataset.state = state; // listening | heard | error
  ear.querySelector('.ear-text').textContent = text;
  clearTimeout(earTimer);
  if (state === 'heard') earTimer = setTimeout(() => setEar('listening'), 2500);
}

const SPEECH_ERRORS = {
  'not-allowed': 'micro refusé — autoriser le micro pour ce site',
  'service-not-allowed': 'reconnaissance vocale bloquée par le navigateur',
  'network': 'service de reconnaissance injoignable (navigateur non compatible ? essayer Chrome)',
  'audio-capture': 'aucun micro détecté',
  'language-not-supported': 'français non disponible',
};

listener.errors = 0;      // consecutive errors, used to back off restarts
listener.needsGesture = false;

function startListening() {
  if (!SpeechRec || listener.running || !settings.listen) return;
  const rec = new SpeechRec();
  rec.lang = 'fr-FR';
  rec.continuous = true;
  rec.interimResults = true; // react fast, as soon as the word is recognized
  rec.maxAlternatives = 1;

  rec.onstart = () => setEar('listening');

  rec.onresult = (e) => {
    listener.errors = 0;
    const now = performance.now();
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const transcript = e.results[i][0].transcript;
      setEar('heard', transcript.trim());
      const found = findAnimals(transcript);
      const already = listener.fired.get(i) || 0;
      for (let k = already; k < found.length; k++) {
        const a = found[k];
        // only ignore the echo of the name the app itself just said
        const echo = lastSpoken.animals.includes(a[1]) && now - lastSpoken.t < 2500;
        if (!echo) showAnimalFromVoice(a);
      }
      listener.fired.set(i, Math.max(already, found.length));
    }
  };

  rec.onerror = (e) => {
    if (e.error === 'no-speech' || e.error === 'aborted') return; // normal
    listener.errors++;
    console.warn('Speech recognition:', e.error, e.message);
    setEar('error', SPEECH_ERRORS[e.error] || e.error);
    // Safari refuses to restart without a user gesture: retry on the next key press
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') listener.needsGesture = true;
  };

  // The browser stops recognition regularly: restart it
  rec.onend = () => {
    listener.running = false;
    listener.fired.clear();
    if (!started || !settings.listen || listener.needsGesture) return;
    if (document.visibilityState !== 'visible') return;
    const delay = Math.min(300 * 2 ** listener.errors, 15000);
    setTimeout(startListening, delay);
  };

  try {
    rec.start();
    listener.rec = rec;
    listener.running = true;
    listener.fired.clear();
  } catch (err) {
    console.warn('Unable to start speech recognition', err);
    setEar('error', 'impossible de démarrer l’écoute');
  }
}

// Called on every key press / touch: restarts listening if it was waiting for a gesture (Safari)
function ensureListening() {
  if (!started || !settings.listen || listener.running) return;
  listener.needsGesture = false;
  startListening();
}

document.addEventListener('visibilitychange', () => {
  if (started && settings.listen && document.visibilityState === 'visible') startListening();
});

// ---------- Key press reactions ----------
// FNV-1a hash: spreads key codes evenly over the catalog
function hashKey(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

// Uses the physical key (e.code), so Caps Lock / keyboard layout don't change the result.
// Character keys use the fixed layout above (Shift / Option = other layers); other keys
// (Space, Enter, arrows, numpad…) are hashed over the whole catalog.
function itemForKey(e) {
  const code = e.code || e.key || '';
  const layer = (e.shiftKey ? 'Shift+' : '') + (e.altKey ? 'Alt+' : '');
  return KEY_ITEMS.get(layer + code)
    || KEY_ITEMS.get(code)
    || CATALOG[hashKey(code) % CATALOG.length];
}

// Spawns a catalog item (same look every time): an animal, named out loud,
// or a cloud of bubbles of the item's color (not named)
function spawnItem(item, opts = {}) {
  if (item.type === 'animal') {
    const p = spawnShape({ ...opts, type: 'animal', animal: [item.emoji, item.name] });
    speak(item.name);
    return p;
  }
  const minDim = Math.min(W, H);
  const p = spawnShape({ ...opts, type: 'bubble', hue: item.hue, size: minDim * rand(0.08, 0.12) });
  for (let i = 0; i < 5; i++) {
    spawnShape({
      type: 'bubble',
      hue: (item.hue + rand(-12, 12) + 360) % 360,
      x: p.x + rand(-1.5, 1.5) * p.size,
      y: p.y + rand(-1, 2) * p.size,
      size: minDim * rand(0.025, 0.06),
      silent: true,
    });
  }
  return p;
}

function onKeyInput(e) {
  const key = e.key || '';
  const note = NOTES[hashKey((e.code || key) + '♪') % NOTES.length];

  if (!canSpawn()) return; // mashing: ignore extra presses (no shape, no sound)
  const p = spawnItem(itemForKey(e));

  // Space / Enter: an extra shower of bubbles
  if (key === ' ' || key === 'Enter') {
    for (let i = 0; i < 5; i++) {
      spawnShape({ type: 'bubble', x: rand(0, W), y: H + 40, size: rand(25, 55), silent: true });
    }
  }

  playNote(note, p.type === 'bubble' ? 'sine' : 'triangle');
}

// ---------- Lock: only Escape + Q (pressed together) leaves the app ----------
let escapeDown = false;
let qDown = false;
let exiting = false;        // true while leaving on purpose (Escape + Q)
let fullscreenLost = false; // fullscreen was left by accident: restored on the next key / touch

function quitToMenu() {
  exiting = true;
  started = false;
  escapeDown = qDown = false;
  try { navigator.keyboard?.unlock(); } catch (_) {}
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  document.body.classList.remove('playing');
  $('#start').hidden = false;
  fsBtn.hidden = true;
  if (ear) ear.hidden = true;
  try { listener.rec?.abort(); } catch (_) {} // onend won't restart: started is false
  window.speechSynthesis?.cancel();
}

// A key press / touch is a user gesture, so the browser lets us go back to fullscreen
function restoreFullscreen() {
  if (fullscreenLost && started) {
    fullscreenLost = false;
    enterFullscreen();
  }
}

window.addEventListener('blur', () => { escapeDown = qDown = false; });

let lastKeyTime = 0;
window.addEventListener('keydown', (e) => {
  if (!started) return;
  e.preventDefault();
  e.stopPropagation();
  if (e.code === 'Escape') escapeDown = true;
  if (e.code === 'KeyQ') qDown = true;
  if (escapeDown && qDown) { quitToMenu(); return; }
  if (e.code === 'Escape') return; // Escape alone does nothing
  restoreFullscreen();
  if (isMusicMode()) { Music.onKey(e); return; }
  if (isChristmasMode()) { Christmas.onKey(e); return; }
  const now = performance.now();
  if (now - lastKeyTime < KEY_THROTTLE_MS) return;
  if (e.repeat && now - lastKeyTime < 200) return; // key held down: slow down
  lastKeyTime = now;
  onKeyInput(e);
  ensureListening();
}, { capture: true });

window.addEventListener('keyup', (e) => {
  if (e.code === 'Escape') escapeDown = false;
  if (e.code === 'KeyQ') qDown = false;
  // macOS doesn't send keyup for keys released while Cmd is held: reset on Cmd release
  if (e.key === 'Meta') qDown = false;
  if (started) e.preventDefault();
}, { capture: true });

// ---------- Touch / mouse ----------
let lastTrail = 0, lastTrailShape = 0;
canvas.addEventListener('pointerdown', (e) => {
  if (!started) return;
  restoreFullscreen();
  if (isMusicMode()) { Music.onPointer(e); return; }
  if (isChristmasMode()) { Christmas.onPointer(e); return; }
  ensureListening();
  if (!canSpawn()) return;
  spawnItem(pick(CATALOG), { x: e.clientX, y: e.clientY });
  playNote(pick(NOTES), 'triangle');
});
canvas.addEventListener('pointermove', (e) => {
  if (!started || !e.buttons) return;
  const now = performance.now();
  if (now - lastTrail > 30) {
    lastTrail = now;
    burst(e.clientX, e.clientY, (now / 10) % 360, 3, 0.4);
  }
  if (now - lastTrailShape > 300) {
    lastTrailShape = now;
    if (isMusicMode()) { Music.onPointer(e); return; }
    if (isChristmasMode()) { Christmas.onPointer(e); return; }
    spawnShape({ x: e.clientX, y: e.clientY, type: 'bubble', size: rand(20, 40) });
    playNote(pick(NOTES), 'sine', 0.5, 0.12);
  }
});
window.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- Animation loop ----------
let bgHue = 230;

function update(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;

    if (p.type === 'confetti') {
      p.vy += 500 * dt;
      p.vx *= 1 - 1.5 * dt;
    } else if (p.type === 'bubble') {
      p.vx = Math.sin(p.age * 2 + p.phase) * 30;
    } else if (p.type === 'flake' || p.type === 'snow') {
      p.vx = Math.sin(p.age * 1.5 + p.phase) * 25; // swaying while falling
      if (p.y > H + p.size * 2) p.age = p.life;
    } else {
      // soft bounce on the edges
      if (p.x < p.size || p.x > W - p.size) p.vx = -p.vx;
      if (p.y < p.size || p.y > H - p.size) p.vy = -p.vy;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;

    const offTop = p.type === 'bubble' && p.y < -p.size * 2;
    if (p.age >= p.life || offTop) {
      if (p.type === 'bubble' && !offTop) {
        burst(p.x, p.y, p.hue, 8, 0.6);
        if (!p.silent) playPop();
      }
      particles.splice(i, 1);
    }
  }
}

function render(now, dt) {
  // background slowly changing color
  bgHue = isChristmasMode() && started ? 225 : (bgHue + dt * 4) % 360; // Christmas: a night sky
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, `hsl(${bgHue}, 55%, 12%)`);
  g.addColorStop(1, `hsl(${(bgHue + 60) % 360}, 55%, 8%)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // halo following the sound
  if (mic.level > 0.02) {
    const R = Math.min(W, H) * (0.25 + mic.level * 0.6);
    const halo = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, R);
    halo.addColorStop(0, `hsla(${mic.hue}, 90%, 60%, ${mic.level * 0.55})`);
    halo.addColorStop(1, `hsla(${mic.hue}, 90%, 60%, 0)`);
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, H);

    // pulsing concentric rings
    ctx.save();
    ctx.strokeStyle = `hsla(${(mic.hue + 40) % 360}, 90%, 70%, ${mic.level * 0.5})`;
    ctx.lineWidth = 4 + mic.level * 10;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, R * (0.35 + k * 0.25) * (1 + Math.sin(now / 200 + k) * 0.05), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  const pulse = 1 + mic.level * 0.35;
  for (const p of particles) {
    if (p.type === 'confetti') {
      drawParticle(p, 1, clamp(1 - p.age / p.life, 0, 1));
      continue;
    }
    if (p.type === 'snow' || p.type === 'flake') {
      drawParticle(p, 1, clamp(p.age / 0.5, 0, 1));
      continue;
    }
    const tIn = clamp(p.age / 0.45, 0, 1);
    const pop = easeOutBack(tIn);
    const fade = clamp((p.life - p.age) / 0.7, 0, 1);
    const wobble = p.type === 'animal' ? 1 + Math.sin(p.age * 5 + p.phase) * 0.05 : 1;
    drawParticle(p, pop * wobble * pulse, fade);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  updateMic(now);
  if (started && isChristmasMode()) Christmas.tick(dt);
  update(dt);
  render(now, dt);
  requestAnimationFrame(frame);
}

// ---------- Startup / fullscreen ----------
let started = false;
const fsBtn = $('#fullscreen-btn');

async function enterFullscreen() {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    // Chrome/Edge: in fullscreen, send (almost) every key to the page, including
    // Escape and browser shortcuts like Cmd+W / Cmd+T, instead of the browser
    if (navigator.keyboard?.lock) await navigator.keyboard.lock();
  } catch (_) { /* not a big deal */ }
}

document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && started && !exiting) fullscreenLost = true;
  fsBtn.hidden = !started || !!document.fullscreenElement;
});
fsBtn.addEventListener('click', enterFullscreen);

let wakeLock = null;
async function keepAwake() {
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch (_) {}
}
document.addEventListener('visibilitychange', () => {
  if (started && document.visibilityState === 'visible') keepAwake();
});

// Prevent closing the tab by accident (Cmd+W)
window.addEventListener('beforeunload', (e) => {
  if (started) { e.preventDefault(); e.returnValue = ''; }
});

// Start form
// Mode choice (normal / music / christmas): the normal-only options are hidden in the other modes
function showMode(mode) {
  settings.mode = mode;
  document.querySelectorAll('.mode').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
  document.querySelectorAll('.normal-only').forEach((el) => { el.hidden = mode !== 'normal'; });
  document.querySelectorAll('#mode-help .help').forEach((el) => { el.hidden = el.dataset.help !== mode; });
}
document.querySelectorAll('.mode').forEach((b) => b.addEventListener('click', () => showMode(b.dataset.mode)));
showMode(['music', 'christmas'].includes(settings.mode) ? settings.mode : 'normal');

$('#opt-sound').checked = settings.sound;
$('#opt-mic').checked = settings.mic;
$('#opt-voice').checked = settings.voice;
$('#opt-sensitivity').value = settings.sensitivity;
$('#opt-listen').checked = settings.listen;
if (!SpeechRec) {
  $('#opt-listen').checked = false;
  $('#opt-listen').disabled = true;
  $('#listen-label').title = 'Non disponible dans ce navigateur (utiliser Chrome, Edge ou Safari)';
  $('#listen-label').style.opacity = 0.5;
}

$('#go').addEventListener('click', async () => {
  settings.sound = $('#opt-sound').checked;
  settings.mic = $('#opt-mic').checked;
  settings.voice = $('#opt-voice').checked;
  settings.listen = $('#opt-listen').checked && !!SpeechRec;
  settings.sensitivity = parseFloat($('#opt-sensitivity').value) || 1;
  saveSettings();

  // Start right away, without waiting for permissions (mic, fullscreen)
  started = true;
  exiting = false;
  fullscreenLost = false;
  document.body.classList.add('playing');
  $('#start').hidden = true;
  $('#go').blur();

  try {
    initAudio();
    if (settings.mode === 'normal') loadVoiceClips();
    if (actx.state === 'suspended') actx.resume();
  } catch (err) {
    console.warn('Audio unavailable', err);
  }

  enterFullscreen();
  keepAwake();

  if (settings.mic && actx && !mic.analyser) {
    initMic().catch((err) => {
      console.warn('Microphone unavailable', err);
      settings.mic = false;
    });
  }

  if (isMusicMode()) { Music.welcome(); return; }
  if (isChristmasMode()) { Christmas.welcome(); return; }

  if (settings.listen) startListening();
  else if (!SpeechRec && $('#opt-listen').checked === false) {
    setEar('error', 'reconnaissance vocale non disponible dans ce navigateur — utiliser Chrome, Edge ou Safari');
    setTimeout(() => { ear.hidden = true; }, 10000);
  }

  // little welcome
  for (let i = 0; i < 6; i++) setTimeout(() => spawnShape(), i * 120);
  [0, 2, 4].forEach((n, i) => setTimeout(() => playNote(NOTES[n], 'triangle', 0.9, 0.22, true), i * 120));
});

requestAnimationFrame(frame);
