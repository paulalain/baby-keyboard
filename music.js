'use strict';

/* =========================================================
   Music mode — one keyboard row per instrument:

     number row   ` 1 2 3 4 5 6 7 8 9 0 - =   other sounds (violin, trumpet, boing…)
     top row      Q W E R T Y U I O P [ ]     piano   — C major scale from C4
     middle row   A S D F G H J K L ; ' \     guitar  — C major scale from C3
     bottom row   < Z X C V B N M , . /       drums   — kick, snare, hi-hat, toms…
     Space = kick + cymbal; any other key = one of the "other sounds".

   Every key always plays the same sound, and a bubble showing the instrument
   appears where the key sits on the keyboard.

   Samples (CC-BY 3.0):
     audio/piano  — Salamander Grand Piano (Alexander Holm)
     audio/guitar, audio/other — tonejs-instruments (Nicholas Brosowsky)
   Drums and sound effects are synthesized with the Web Audio API.

   Relies on globals from app.js: actx, master, settings, spawnShape, burst,
   makeLimiter, markSelfSound, rand, W, H.
   ========================================================= */

const Music = (() => {
  // ---------- Audio plumbing ----------
  let bus = null;
  function out() {
    if (!bus) {
      bus = actx.createGain();
      bus.gain.value = 0.9;
      bus.connect(master);
    }
    return bus;
  }

  // Few voices at a time: the oldest ones fade out (keeps mashing clean)
  const MAX_VOICES = 12;
  const voices = [];
  function track(gain) {
    voices.push(gain);
    while (voices.length > MAX_VOICES) {
      const g = voices.shift();
      g.gain.cancelScheduledValues(actx.currentTime);
      g.gain.setTargetAtTime(0, actx.currentTime, 0.08);
    }
  }

  // Loads a sample and computes a gain that brings its peak to a common level,
  // so all samples (recorded at different volumes) sound equally loud
  function loadBuffer(url) {
    return fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then((data) => actx.decodeAudioData(data))
      .then((buf) => {
        const d = buf.getChannelData(0);
        let peak = 0;
        for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
        buf.norm = peak > 0 ? 0.5 / peak : 1;
        return buf;
      });
  }

  // Plays a buffer with a fade-out after `ring` seconds
  function playBuffer(buf, rate, vol, ring) {
    const t = actx.currentTime + 0.005;
    const src = actx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = actx.createGain();
    vol *= buf.norm || 1;
    g.gain.setValueAtTime(vol, t);
    g.gain.setValueAtTime(vol, t + ring - 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ring);
    src.connect(g).connect(out());
    src.start(t);
    src.stop(t + ring + 0.05);
    track(g);
  }

  // ---------- Pitched sampled instruments (piano, guitar) ----------
  const NOTE_PC = { C: 0, Ds: 3, Fs: 6, A: 9 };
  const midiOf = (name) => 12 * (Number(name.slice(-1)) + 1) + NOTE_PC[name.slice(0, -1)];

  function sampler(dir, names, vol, ring) {
    const buffers = new Map(); // midi -> AudioBuffer
    return {
      load() {
        for (const n of names) loadBuffer(`audio/${dir}/${n}.mp3`).then((b) => buffers.set(midiOf(n), b)).catch(() => {});
      },
      // returns false if no sample is loaded yet
      play(midi) {
        let ref = null, dist = Infinity;
        for (const m of buffers.keys()) if (Math.abs(m - midi) < dist) { dist = Math.abs(m - midi); ref = m; }
        if (ref === null) return false;
        playBuffer(buffers.get(ref), Math.pow(2, (midi - ref) / 12), vol, ring);
        return true;
      },
    };
  }

  const piano = sampler('piano',
    ['C2', 'Ds2', 'Fs2', 'A2', 'C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4', 'C5', 'Ds5', 'Fs5', 'A5', 'C6', 'Ds6', 'Fs6', 'A6', 'C7'],
    0.9, 2.8);
  const guitar = sampler('guitar', ['A2', 'C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4', 'C5'], 0.75, 2.5);

  // ---------- Synthesis helpers (drums, effects, fallbacks) ----------
  function osc(type, freq, t, stop, dest) {
    const o = actx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.connect(dest);
    o.start(t);
    o.stop(stop);
    return o;
  }

  function envGain(t, attack, peak, end) {
    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    g.connect(out());
    track(g);
    return g;
  }

  function filter(type, freq, dest, q = 0.7) {
    const f = actx.createBiquadFilter();
    f.type = type;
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
  }

  // Simple synthesized piano, used until the samples are loaded
  function synthPiano(midi) {
    const t = actx.currentTime + 0.005;
    const f = 440 * Math.pow(2, (midi - 69) / 12);
    const dur = 2.2 * Math.pow(261 / f, 0.35);
    [0.3, 0.15, 0.085, 0.05, 0.03, 0.02].forEach((amp, i) => {
      osc('sine', f * (i + 1), t, t + dur, envGain(t, 0.004, amp, t + dur / (1 + i * 0.6)));
    });
  }

  // ---------- Drums ----------
  const DRUMS = {
    kick(t) {
      const o = osc('sine', 150, t, t + 0.5, envGain(t, 0.002, 1, t + 0.45));
      o.frequency.exponentialRampToValueAtTime(42, t + 0.15);
    },
    snare(t) {
      noise(t, t + 0.25, filter('highpass', 1200, envGain(t, 0.001, 0.5, t + 0.2)));
      osc('triangle', 190, t, t + 0.15, envGain(t, 0.001, 0.4, t + 0.12));
    },
    hihat(t) { noise(t, t + 0.08, filter('highpass', 7000, envGain(t, 0.001, 0.55, t + 0.06))); },
    hihatOpen(t) { noise(t, t + 0.45, filter('highpass', 6500, envGain(t, 0.002, 0.45, t + 0.4))); },
    tom(t, f) {
      const o = osc('sine', f * 1.5, t, t + 0.55, envGain(t, 0.002, 0.8, t + 0.5));
      o.frequency.exponentialRampToValueAtTime(f, t + 0.1);
    },
    clap(t) {
      [0, 0.012, 0.024].forEach((dt) => noise(t + dt, t + dt + 0.05, filter('bandpass', 1500, envGain(t + dt, 0.001, 1.2, t + dt + 0.04), 1.5)));
      noise(t + 0.03, t + 0.25, filter('bandpass', 1500, envGain(t + 0.03, 0.001, 0.9, t + 0.22), 1.5));
    },
    crash(t) { noise(t, t + 1.6, filter('highpass', 5000, envGain(t, 0.002, 0.3, t + 1.5))); },
    cowbell(t) {
      const g = envGain(t, 0.001, 0.25, t + 0.35);
      const bp = filter('bandpass', 800, g, 2);
      osc('square', 540, t, t + 0.4, bp);
      osc('square', 800, t, t + 0.4, bp);
    },
    rim(t) { osc('sine', 1700, t, t + 0.06, envGain(t, 0.001, 0.4, t + 0.05)); },
  };

  // ---------- Other sounds: sampled instruments + fun effects ----------
  const otherBuffers = new Map();
  const OTHER_SAMPLES = ['violin', 'trumpet', 'saxophone', 'flute', 'harp', 'xylophone', 'cello'];

  const FX = {
    boing(t) {
      const g = envGain(t, 0.005, 0.4, t + 0.6);
      const o = osc('sine', 400, t, t + 0.65, g);
      o.frequency.exponentialRampToValueAtTime(120, t + 0.5);
      const lfo = actx.createOscillator(), amt = actx.createGain();
      lfo.frequency.value = 18; amt.gain.value = 40;
      lfo.connect(amt).connect(o.frequency); lfo.start(t); lfo.stop(t + 0.6);
    },
    whistle(t) {
      const o = osc('sine', 600, t, t + 0.7, envGain(t, 0.05, 0.3, t + 0.65));
      o.frequency.exponentialRampToValueAtTime(1800, t + 0.55);
    },
    maracas(t) {
      [0, 0.12].forEach((dt) => noise(t + dt, t + dt + 0.1, filter('highpass', 4000, envGain(t + dt, 0.01, 0.3, t + dt + 0.09))));
    },
    triangle(t) {
      [[1, 0.2, 2], [2.76, 0.08, 1.2], [5.4, 0.05, 0.7]].forEach(([r, a, d]) => osc('sine', 1600 * r, t, t + d, envGain(t, 0.001, a, t + d)));
    },
    bells(t) {
      [1046.5, 1318.5, 1568].forEach((f, i) => {
        const s = t + i * 0.08;
        osc('sine', f, s, s + 1.2, envGain(s, 0.002, 0.2, s + 1.1));
        osc('sine', f * 2.76, s, s + 0.5, envGain(s, 0.002, 0.05, s + 0.4));
      });
    },
    woodblock(t) {
      osc('sine', 950, t, t + 0.12, filter('bandpass', 950, envGain(t, 0.001, 0.6, t + 0.1), 4));
    },
  };

  // ---------- Keyboard layout ----------
  const MAJOR = [0, 2, 4, 5, 7, 9, 11];
  const majorNote = (base, i) => base + 12 * Math.floor(i / 7) + MAJOR[i % 7];

  const ROW_OTHER = ['Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'];
  const ROW_PIANO = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight'];
  const ROW_GUITAR = ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote', 'Backslash'];
  const ROW_DRUMS = ['IntlBackslash', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash'];

  // [emoji, hue, play]
  const OTHERS = [
    ['🌀', 280, (t) => FX.boing(t)],
    ['🎻', 0, () => sample('violin')],
    ['🎺', 48, () => sample('trumpet')],
    ['🎷', 38, () => sample('saxophone')],
    ['🪈', 160, () => sample('flute')],
    ['🎼', 310, () => sample('harp')],
    ['🎶', 260, () => sample('xylophone')],
    ['🎻', 20, () => sample('cello')],
    ['😙', 190, (t) => FX.whistle(t)],
    ['🪇', 30, (t) => FX.maracas(t)],
    ['🔺', 200, (t) => FX.triangle(t)],
    ['🔔', 55, (t) => FX.bells(t)],
    ['🪵', 25, (t) => FX.woodblock(t)],
  ];

  const DRUM_SOUNDS = [
    ['🪵', (t) => DRUMS.rim(t)],
    ['🥁', (t) => DRUMS.kick(t)],
    ['🥁', (t) => DRUMS.snare(t)],
    ['🥁', (t) => DRUMS.hihat(t)],
    ['🥁', (t) => DRUMS.hihatOpen(t)],
    ['🥁', (t) => DRUMS.tom(t, 90)],
    ['🥁', (t) => DRUMS.tom(t, 130)],
    ['🥁', (t) => DRUMS.tom(t, 180)],
    ['👏', (t) => DRUMS.clap(t)],
    ['🥁', (t) => DRUMS.crash(t)],
    ['🐮', (t) => DRUMS.cowbell(t)],
  ];

  function sample(name) {
    const buf = otherBuffers.get(name);
    if (buf) playBuffer(buf, 1, 0.75, 2.2);
    else FX.bells(actx.currentTime + 0.005); // not loaded yet
  }

  // physical key -> { row (0 = top), col, emoji, hue, play() }
  const KEYS = new Map();
  ROW_OTHER.forEach((code, c) => {
    const [emoji, hue, fn] = OTHERS[c];
    KEYS.set(code, { row: 0, col: c, emoji, hue, play: () => fn(actx.currentTime + 0.005) });
  });
  ROW_PIANO.forEach((code, c) => {
    const midi = majorNote(60, c); // C4 ->
    KEYS.set(code, { row: 1, col: c + 0.5, emoji: '🎹', hue: 215, play: () => { if (!piano.play(midi)) synthPiano(midi); } });
  });
  ROW_GUITAR.forEach((code, c) => {
    const midi = majorNote(48, c); // C3 ->
    KEYS.set(code, { row: 2, col: c + 0.8, emoji: '🎸', hue: 25, play: () => { if (!guitar.play(midi)) synthPiano(midi); } });
  });
  ROW_DRUMS.forEach((code, c) => {
    const [emoji, fn] = DRUM_SOUNDS[c];
    KEYS.set(code, { row: 3, col: c + 0.3, emoji, hue: 350, play: () => fn(actx.currentTime + 0.005) });
  });

  function hash(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return h >>> 0;
  }

  // ---------- Bubbles ----------
  function showBubble(info, x, y) {
    const minDim = Math.min(W, H);
    const p = spawnShape({
      type: 'bubble',
      x: x ?? ((info.col + 0.6) / 13.5) * W + rand(-10, 10),
      y: y ?? H * (0.2 + info.row * 0.2) + rand(-10, 10),
      hue: info.hue,
      size: minDim * rand(0.06, 0.08),
      silent: true,
    });
    p.emoji = info.emoji;
    p.life = rand(3, 4.5);
    burst(p.x, p.y, info.hue, 6, 0.5);
  }

  const canPlay = makeLimiter(8, 7); // generous, but mashing can't saturate

  function trigger(info, x, y) {
    if (actx && settings.sound) info.play();
    markSelfSound(800);
    showBubble(info, x, y);
  }

  function onKey(e) {
    if (e.repeat || !canPlay()) return;
    const code = e.code || e.key || '';
    if (code === 'Space') {
      const t = actx.currentTime + 0.005;
      if (settings.sound) { DRUMS.kick(t); DRUMS.crash(t); }
      showBubble({ row: 3, col: 6, emoji: '💥', hue: 15 }, W / 2, H * 0.85);
      return;
    }
    // any other key: one of the "other sounds", always the same for that key
    const info = KEYS.get(code) || KEYS.get(ROW_OTHER[hash(code) % ROW_OTHER.length]);
    trigger(info);
  }

  // Touch / click: the screen is split in 4 bands like the keyboard rows
  const ROWS = [ROW_OTHER, ROW_PIANO, ROW_GUITAR, ROW_DRUMS];
  function onPointer(e) {
    if (!canPlay()) return;
    const row = ROWS[Math.min(3, Math.floor((e.clientY / H) * 4))];
    const code = row[Math.min(row.length - 1, Math.floor((e.clientX / W) * row.length))];
    trigger(KEYS.get(code), e.clientX, e.clientY);
  }

  let loaded = false;
  function load() {
    if (loaded) return;
    loaded = true;
    piano.load();
    guitar.load();
    for (const name of OTHER_SAMPLES) loadBuffer(`audio/other/${name}.mp3`).then((b) => otherBuffers.set(name, b)).catch(() => {});
  }

  function welcome() {
    load();
    ['KeyQ', 'KeyE', 'KeyT', 'KeyI'].forEach((code, i) => setTimeout(() => trigger(KEYS.get(code)), 400 + i * 150));
  }

  // Used by the Christmas mode
  function playPiano(midi) { if (!piano.play(midi)) synthPiano(midi); }

  return { onKey, onPointer, welcome, load, playPiano, KEYS };
})();
