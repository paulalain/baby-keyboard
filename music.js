'use strict';

/* =========================================================
   Music mode — every key is a note played by an instrument.
   Notes go from low (left / bottom row) to high (right / top row),
   neighbouring keys use different instruments, and a bubble showing
   the instrument appears where the key sits on the keyboard.

   Instruments are synthesized with the Web Audio API (no samples).
   Relies on globals from app.js: actx, master, settings, spawnShape,
   burst, makeLimiter, markSelfSound, rand, W, H.
   ========================================================= */

const Music = (() => {
  // ---------- Notes: C major pentatonic, always sounds nice ----------
  const PENTA = [0, 2, 4, 7, 9];
  const C3 = 130.81;
  const degreeToFreq = (d) => {
    const oct = Math.floor(d / PENTA.length);
    const st = PENTA[((d % PENTA.length) + PENTA.length) % PENTA.length];
    return C3 * Math.pow(2, oct + st / 12);
  };
  // Move a note by octaves into the instrument's comfortable range
  const fitRange = (f, [lo, hi]) => {
    while (f < lo) f *= 2;
    while (f > hi) f /= 2;
    return f;
  };

  // ---------- Small synthesis helpers ----------
  let bus = null; // all music goes through here
  function out() {
    if (!bus) {
      bus = actx.createGain();
      bus.gain.value = 0.8;
      bus.connect(master);
    }
    return bus;
  }

  function osc(type, freq, t, stop, dest) {
    const o = actx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.connect(dest);
    o.start(t);
    o.stop(stop);
    return o;
  }

  // gain node with attack -> peak, then exponential decay to silence at `end`
  function envGain(t, attack, peak, end, dest) {
    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    g.connect(dest);
    return g;
  }

  // gain node with attack, sustain, release (wind / bowed instruments)
  function asrGain(t, attack, level, hold, release, dest) {
    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + attack);
    g.gain.setValueAtTime(level, t + attack + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
    g.connect(dest);
    return g;
  }

  function vibrato(target, freq, t, rate, depth, delay = 0) {
    const lfo = actx.createOscillator();
    const amt = actx.createGain();
    lfo.frequency.value = rate;
    amt.gain.setValueAtTime(0, t);
    amt.gain.linearRampToValueAtTime(freq * depth, t + delay + 0.2);
    lfo.connect(amt).connect(target.frequency);
    lfo.start(t);
    lfo.stop(t + 3);
  }

  function lowpass(freq, dest, q = 0.7) {
    const f = actx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = freq;
    f.Q.value = q;
    f.connect(dest);
    return f;
  }

  let noiseBuf = null;
  function noise(t, stop, dest) {
    if (!noiseBuf) {
      noiseBuf = actx.createBuffer(1, actx.sampleRate, actx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const src = actx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    src.connect(dest);
    src.start(t);
    src.stop(stop);
    return src;
  }

  // Karplus-Strong plucked string, rendered once per pitch and cached
  const plucked = new Map();
  function pluck(freq, decay, brightness, seconds) {
    const key = `${freq.toFixed(1)}:${decay}:${brightness}`;
    if (plucked.has(key)) return plucked.get(key);
    const sr = actx.sampleRate;
    const n = Math.round(sr / freq);
    const len = Math.round(sr * seconds);
    const buf = actx.createBuffer(1, len, sr);
    const y = buf.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < n; i++) {
      // filtered noise burst: lower brightness = softer pluck
      prev = prev + brightness * ((Math.random() * 2 - 1) - prev);
      y[i] = prev;
    }
    for (let i = n; i < len; i++) y[i] = decay * 0.5 * (y[i - n] + y[i - n - 1 < 0 ? 0 : i - n - 1]);
    plucked.set(key, buf);
    return buf;
  }
  function playBuffer(buf, t, vol, dest) {
    const src = actx.createBufferSource();
    const g = actx.createGain();
    g.gain.value = vol;
    src.buffer = buf;
    src.connect(g).connect(dest);
    src.start(t);
  }

  // ---------- Instruments ----------
  // name, emoji, hue (bubble color), range (Hz), play(freq, t, dest)
  const INSTRUMENTS = [
    {
      name: 'piano', emoji: '🎹', hue: 210, range: [130, 1050],
      play(f, t, d) {
        const dur = 2.2 * Math.pow(261 / f, 0.35);
        [1, 2, 3, 4, 5, 6].forEach((h, i) => {
          const amp = [0.3, 0.15, 0.085, 0.05, 0.03, 0.02][i];
          osc('sine', f * h * (1 + 0.0004 * h * h), t, t + dur, envGain(t, 0.004, amp, t + dur / (1 + i * 0.6), d));
        });
      },
    },
    {
      name: 'guitare', emoji: '🎸', hue: 25, range: [110, 660],
      play(f, t, d) { playBuffer(pluck(f, 0.996, 0.6, 2), t, 0.65, d); },
    },
    {
      name: 'violon', emoji: '🎻', hue: 0, range: [196, 1320],
      play(f, t, d) {
        const g = asrGain(t, 0.12, 0.32, 0.45, 0.35, d);
        const o = osc('sawtooth', f, t, t + 1.2, lowpass(2800, g, 1.2));
        vibrato(o, f, t, 5.5, 0.006, 0.15);
      },
    },
    {
      name: 'trompette', emoji: '🎺', hue: 48, range: [165, 940],
      play(f, t, d) {
        const g = asrGain(t, 0.04, 0.3, 0.3, 0.25, d);
        const filt = lowpass(700, g, 2);
        filt.frequency.setValueAtTime(700, t);
        filt.frequency.exponentialRampToValueAtTime(3500, t + 0.06);
        filt.frequency.exponentialRampToValueAtTime(2000, t + 0.4);
        const o = osc('sawtooth', f, t, t + 0.8, filt);
        vibrato(o, f, t, 5, 0.004, 0.2);
      },
    },
    {
      name: 'saxophone', emoji: '🎷', hue: 38, range: [140, 700],
      play(f, t, d) {
        const g = asrGain(t, 0.05, 0.3, 0.35, 0.3, d);
        const o = osc('square', f, t, t + 0.9, lowpass(1600, g, 1.5));
        vibrato(o, f, t, 4.5, 0.005, 0.2);
      },
    },
    {
      name: 'flûte', emoji: '🪈', hue: 160, range: [262, 1600],
      play(f, t, d) {
        const g = asrGain(t, 0.08, 0.3, 0.4, 0.3, d);
        const o = osc('sine', f, t, t + 1, g);
        osc('sine', f * 2, t, t + 1, asrGain(t, 0.08, 0.04, 0.4, 0.3, d));
        vibrato(o, f, t, 5, 0.005, 0.1);
        // breath
        const bp = actx.createBiquadFilter();
        bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 3;
        bp.connect(asrGain(t, 0.03, 0.05, 0.1, 0.2, d));
        noise(t, t + 0.5, bp);
      },
    },
    {
      name: 'accordéon', emoji: '🪗', hue: 300, range: [130, 880],
      play(f, t, d) {
        const g = asrGain(t, 0.06, 0.18, 0.45, 0.25, d);
        const filt = lowpass(2200, g);
        osc('sawtooth', f, t, t + 1, filt);
        osc('sawtooth', f * 1.004, t, t + 1, filt); // two slightly detuned reeds
        osc('square', f / 2, t, t + 1, lowpass(900, asrGain(t, 0.06, 0.08, 0.45, 0.25, d)));
      },
    },
    {
      name: 'banjo', emoji: '🪕', hue: 90, range: [196, 990],
      play(f, t, d) { playBuffer(pluck(f, 0.99, 0.95, 1.2), t, 0.55, d); },
    },
    {
      name: 'clochettes', emoji: '🔔', hue: 55, range: [520, 2100],
      play(f, t, d) {
        // inharmonic partials, like a glockenspiel
        [[1, 0.3, 2.5], [2.76, 0.12, 1.4], [5.4, 0.06, 0.8], [8.93, 0.03, 0.4]].forEach(([r, a, dur]) => {
          osc('sine', f * r, t, t + dur, envGain(t, 0.002, a, t + dur, d));
        });
      },
    },
    {
      name: 'xylophone', emoji: '🎶', hue: 260, range: [262, 1400],
      play(f, t, d) {
        osc('sine', f, t, t + 0.7, envGain(t, 0.002, 0.45, t + 0.6, d));
        osc('sine', f * 4, t, t + 0.2, envGain(t, 0.001, 0.12, t + 0.12, d));
        osc('sine', f * 10, t, t + 0.05, envGain(t, 0.001, 0.05, t + 0.04, d));
      },
    },
    {
      name: 'tambour', emoji: '🥁', hue: 15, range: [70, 260],
      play(f, t, d) {
        const o = osc('sine', f * 1.6, t, t + 0.6, envGain(t, 0.002, 0.55, t + 0.55, d));
        o.frequency.exponentialRampToValueAtTime(f, t + 0.08);
        const hp = actx.createBiquadFilter();
        hp.type = 'highpass'; hp.frequency.value = 1500;
        hp.connect(envGain(t, 0.001, 0.15, t + 0.08, d));
        noise(t, t + 0.1, hp);
      },
    },
  ];

  // Extra percussion for Space / Enter
  function kick(t, d) {
    const o = osc('sine', 150, t, t + 0.5, envGain(t, 0.002, 1, t + 0.45, d));
    o.frequency.exponentialRampToValueAtTime(42, t + 0.15);
  }
  function cymbal(t, d) {
    const hp = actx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 6000;
    hp.connect(envGain(t, 0.002, 0.25, t + 1.3, d));
    noise(t, t + 1.4, hp);
  }

  // ---------- Keyboard layout: physical key -> (row, column) ----------
  const ROWS = [
    ['Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'],
    ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight'],
    ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote', 'Backslash'],
    ['IntlBackslash', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash'],
  ];
  const POS = new Map();
  ROWS.forEach((row, r) => row.forEach((code, c) => POS.set(code, { r, c })));

  function hash(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return h >>> 0;
  }

  // Returns { degree, instrument, x, y } for a physical key
  function keyInfo(code) {
    let pos = POS.get(code);
    if (!pos) { const h = hash(code); pos = { r: h % 4, c: (h >>> 3) % 12 }; }
    const rowFromBottom = 3 - pos.r;
    return {
      degree: pos.c + rowFromBottom * 2,                           // left -> right, bottom -> top = low -> high
      instrument: INSTRUMENTS[(pos.c + pos.r * 4) % INSTRUMENTS.length], // neighbours differ
      x: ((pos.c + 0.5 + pos.r * 0.3) / 13.2) * W,                 // where the key is on the keyboard
      y: H * (0.22 + pos.r * 0.19),
    };
  }

  const canPlay = makeLimiter(8, 7); // generous, but mashing can't saturate

  function playAndShow(instrument, degree, x, y) {
    if (!actx) return;
    const f = fitRange(degreeToFreq(degree), instrument.range);
    if (settings.sound) instrument.play(f, actx.currentTime + 0.005, out());
    markSelfSound(600);

    // lower notes -> bigger bubbles
    const minDim = Math.min(W, H);
    const pitch = Math.log2(f / 65) / 5; // ~0 (low) .. ~1 (high)
    const p = spawnShape({
      type: 'bubble',
      x, y,
      hue: instrument.hue,
      size: minDim * (0.11 - 0.06 * Math.min(1, Math.max(0, pitch))),
      silent: true,
    });
    p.emoji = instrument.emoji;
    p.life = rand(3, 5);
  }

  function onKey(e) {
    if (e.repeat || !canPlay()) return;
    const t = actx ? actx.currentTime + 0.005 : 0;
    if (e.code === 'Space') {
      if (actx && settings.sound) kick(t, out());
      const p = spawnShape({ type: 'bubble', x: W / 2, y: H * 0.8, hue: 15, size: Math.min(W, H) * 0.14, silent: true });
      p.emoji = '🥁';
      return;
    }
    if (e.code === 'Enter' || e.code === 'NumpadEnter') {
      if (actx && settings.sound) cymbal(t, out());
      burst(W * 0.85, H * 0.4, 50, 30, 1.4);
      const p = spawnShape({ type: 'bubble', x: W * 0.85, y: H * 0.4, hue: 50, size: Math.min(W, H) * 0.1, silent: true });
      p.emoji = '✨';
      return;
    }
    const k = keyInfo(e.code || e.key || '');
    playAndShow(k.instrument, k.degree, k.x + rand(-15, 15), k.y + rand(-10, 10));
  }

  // Touch / click: horizontal position = pitch, vertical band = instrument
  function onPointer(e) {
    if (!canPlay()) return;
    const degree = Math.floor((e.clientX / W) * 15);
    const instrument = INSTRUMENTS[Math.min(INSTRUMENTS.length - 1, Math.floor((e.clientY / H) * INSTRUMENTS.length))];
    playAndShow(instrument, degree, e.clientX, e.clientY);
  }

  function welcome() {
    [0, 2, 4, 7].forEach((d, i) => setTimeout(() => {
      const inst = INSTRUMENTS[i * 3 % INSTRUMENTS.length];
      playAndShow(inst, d + 5, W * (0.3 + i * 0.13), H * 0.55);
    }, i * 160));
  }

  return { onKey, onPointer, welcome, INSTRUMENTS };
})();
