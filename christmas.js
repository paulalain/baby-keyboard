'use strict';

/* =========================================================
   Christmas mode: every key press plays the next note of a Christmas carol,
   with falling snowflakes, Santas and Christmas trees, and a "Ho ho ho" now and then.
   Uses globals from app.js (actx, settings, spawnShape, burst, particles…) and the piano from music.js.
   ========================================================= */

const Christmas = (() => {
  // ---------- Carols (public domain), as MIDI notes; the baby sets the tempo ----------
  const SONGS = [
    // Vive le vent (Jingle Bells, chorus)
    [76, 76, 76, 76, 76, 76, 76, 79, 72, 74, 76,
      77, 77, 77, 77, 77, 76, 76, 76, 76, 76, 74, 74, 76, 74, 79,
      76, 76, 76, 76, 76, 76, 76, 79, 72, 74, 76,
      77, 77, 77, 77, 77, 76, 76, 76, 76, 79, 79, 77, 74, 72],
    // Douce nuit (Silent Night)
    [67, 69, 67, 64, 67, 69, 67, 64, 74, 74, 71, 72, 72, 67,
      69, 69, 72, 71, 69, 67, 69, 67, 64, 69, 69, 72, 71, 69, 67, 69, 67, 64,
      74, 74, 77, 74, 71, 72, 76, 72, 67, 64, 67, 65, 62, 60],
    // Mon beau sapin (O Tannenbaum)
    [60, 65, 65, 65, 67, 69, 69, 69, 69, 67, 69, 70, 64, 67, 65,
      72, 72, 69, 74, 72, 72, 70, 70, 70, 70, 67, 72, 70, 70, 69, 69,
      60, 65, 65, 65, 67, 69, 69, 69, 69, 67, 69, 70, 64, 67, 65],
    // We wish you a merry Christmas
    [67, 72, 72, 74, 72, 71, 69, 69, 69, 74, 74, 76, 74, 72, 71, 67,
      67, 76, 76, 77, 76, 74, 72, 69, 67, 67, 69, 74, 71, 72],
  ];
  let song = 0, note = 0;

  // ---------- Things that appear ----------
  const ITEMS = ['🎅', '🎄', '🎅', '🎄', '🎁', '⛄', '🦌', '⭐', '🔔', '🤶', '🍪', '🕯️'];
  const HUES = [0, 130, 50, 210];

  function snowflake(x, y, big) {
    const minDim = Math.min(W, H);
    const p = {
      type: 'flake',
      emoji: '❄️',
      x, y,
      vx: 0,
      vy: rand(70, 120),
      size: big ? minDim * rand(0.03, 0.045) : minDim * rand(0.015, 0.025),
      rot: rand(0, 6), vr: rand(-1, 1),
      hue: 200, age: 0, life: 30, phase: rand(0, 6.3),
    };
    addParticle(p);
    return p;
  }

  // Gentle snow in the background, always falling while the mode is on
  let snowAcc = 0;
  function tick(dt) {
    snowAcc += dt;
    const count = particles.reduce((n, p) => n + (p.type === 'snow'), 0);
    while (snowAcc > 0.12) {
      snowAcc -= 0.12;
      if (count > 90) continue;
      // pushed directly (not addParticle) so background snow never evicts Santas and trees
      particles.push({
        type: 'snow', x: rand(0, W), y: -10, vx: 0, vy: rand(25, 60),
        size: rand(1.5, 4), rot: 0, vr: 0, hue: 0, age: 0, life: 60, phase: rand(0, 6.3),
      });
    }
  }

  // ---------- Sound ----------
  function playNextNote() {
    const midi = SONGS[song][note];
    Music.playPiano(midi);
    // a soft bell one octave up: a little "music box" sparkle
    const t = actx.currentTime + 0.005;
    const f = 440 * Math.pow(2, (midi + 12 - 69) / 12);
    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.06, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    g.connect(master);
    const o = actx.createOscillator();
    o.frequency.value = f;
    o.connect(g); o.start(t); o.stop(t + 1.3);
    markSelfSound(800);

    note++;
    if (note >= SONGS[song].length) { // end of the carol: celebrate, then the next one
      note = 0;
      song = (song + 1) % SONGS.length;
      return true;
    }
    return false;
  }

  // "Ho ho ho": now and then, never too often
  const clips = {};
  let nextHoHo = 0;
  let notesSinceHoHo = 0;
  function loadClips() {
    for (const name of ['hohoho', 'joyeux-noel']) {
      if (clips[name]) continue;
      fetch(`audio/noel/${name}.m4a`)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
        .then((b) => actx.decodeAudioData(b))
        .then((buf) => { clips[name] = buf; })
        .catch(() => {});
    }
  }

  function hoHoHo(force) {
    const now = performance.now();
    if (!force && (now < nextHoHo || notesSinceHoHo < 12 || Math.random() > 0.12)) return;
    const buf = force ? clips['joyeux-noel'] : clips.hohoho;
    if (!buf) return;
    nextHoHo = now + rand(15000, 25000);
    notesSinceHoHo = 0;
    if (settings.sound) {
      const src = actx.createBufferSource();
      src.buffer = buf;
      src.connect(actx.destination); // like the names: not lowered by the master volume
      src.start();
    }
    markSelfSound(buf.duration * 1000 + 500);
    // a big Santa in the middle of the screen
    const minDim = Math.min(W, H);
    const p = spawnShape({ type: 'animal', animal: ['🎅', 'Père Noël'], x: W / 2, y: H / 2, size: minDim * 0.16, hue: 0 });
    p.life = Math.max(4, buf.duration + 2);
    burst(W / 2, H / 2, 0, 24, 1.3);
  }

  // ---------- Carillons (church-like bells, synthesized) ----------
  // Bell partials (ratio to the note, loudness, duration factor): the "hum" below, the
  // slightly sharp minor third that makes a bell sound like a bell, and bright overtones.
  const BELL = [[0.5, 0.35, 1.4], [1, 0.5, 1], [1.19, 0.25, 0.8], [1.5, 0.18, 0.7], [2, 0.3, 0.6], [2.51, 0.12, 0.4], [3.01, 0.08, 0.3]];
  function bell(midi, t, vol = 0.18) {
    const f = 440 * Math.pow(2, (midi - 69) / 12);
    const dur = 3.2;
    for (const [ratio, amp, d] of BELL) {
      const g = actx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol * amp, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur * d);
      g.connect(master);
      const o = actx.createOscillator();
      o.frequency.value = f * ratio;
      o.connect(g); o.start(t); o.stop(t + dur * d + 0.05);
    }
  }

  // Patterns in C major (MIDI notes); the Westminster ones are the classic clock-tower chimes
  const CHIMES = [
    [76, 72, 74, 67, 67, 74, 76, 72],     // Westminster
    [72, 76, 74, 67, 72, 74, 76, 72],     // Westminster (another quarter)
    [84, 83, 81, 79, 77, 76, 74, 72],     // falling scale, like a bell tower ringing down
    [72, 79, 76, 84, 79, 88],             // rising arpeggio
  ];
  let chime = 0;
  let nextChime = 0;
  let lastChime = 0;
  function carillon(short) {
    if (!actx || !settings.sound) return;
    const t0 = actx.currentTime + 0.02;
    const notes = short ? [84, 79, 76] : CHIMES[chime++ % CHIMES.length];
    const step = short ? 0.14 : 0.42;
    notes.forEach((m, i) => bell(m, t0 + i * step, short ? 0.12 : 0.16));
    markSelfSound((notes.length * step + 2) * 1000);
    if (!short) { // golden bells flying up
      for (let i = 0; i < 3; i++) {
        setTimeout(() => {
          const p = spawnShape({ type: 'animal', animal: ['🔔', ''], x: W * (0.25 + i * 0.25), y: H * 0.3, hue: 50 });
          p.vy = -40;
        }, i * 300);
      }
    }
    lastChime = performance.now();
    nextChime = lastChime + rand(25000, 40000);
  }

  // ---------- Input ----------
  const canPlay = makeLimiter(6, 5); // mashing can't turn the carol into noise
  let lastItem = 0;

  function react(x, y) {
    if (!canPlay()) return;
    let ended = false;
    if (actx && settings.sound) ended = playNextNote();
    notesSinceHoHo++;

    // snowflakes falling from the top, above the spot
    snowflake(clamp(x + rand(-W * 0.08, W * 0.08), 20, W - 20), rand(-40, -10), Math.random() < 0.4);
    // a Santa, a tree… (at most ~2 per second)
    const now = performance.now();
    if (now - lastItem > 450) {
      lastItem = now;
      const emoji = pick(ITEMS);
      spawnShape({ type: 'animal', animal: [emoji, ''], x, y, hue: pick(HUES) });
      if (emoji === '🔔') carillon(true); // a little ding-ding-ding with the bell
    } else {
      burst(x, y, pick(HUES), 6, 0.6);
    }

    if (ended) { // end of the carol: carillon, then "Ho ho ho, joyeux Noël"
      carillon(false);
      setTimeout(() => hoHoHo(true), 1800);
      return;
    }
    // now and then, a carillon rings by itself
    if (now > nextChime && Math.random() < 0.05) { carillon(false); return; }
    hoHoHo(false);
  }

  function onKey(e) {
    if (e.repeat && Math.random() < 0.7) return; // key held down: slow down
    const code = e.code || e.key || '';
    // Space / Enter: the carillon rings (not too often)
    if ((code === 'Space' || code === 'Enter') && performance.now() - lastChime > 4000) {
      carillon(false);
      return;
    }
    // the item appears roughly where the key sits on the keyboard
    const i = CHAR_KEYS.indexOf(code);
    const ROW_STARTS = [0, 13, 25, 37]; // CHAR_KEYS rows: digits, top, middle, bottom
    const row = i < 0 ? Math.floor(rand(0, 4)) : i < 13 ? 0 : i < 25 ? 1 : i < 37 ? 2 : 3;
    const col = i < 0 ? rand(0, 12) : i - ROW_STARTS[row];
    const x = ((col + 0.8) / 13.5) * W + rand(-20, 20);
    const y = H * (0.2 + row * 0.2) + rand(-20, 20);
    react(clamp(x, 60, W - 60), clamp(y, 60, H - 60));
  }

  function onPointer(e) { react(e.clientX, e.clientY); }

  function welcome() {
    Music.load();
    loadClips();
    song = 0; note = 0;
    nextHoHo = performance.now() + 8000;
    nextChime = performance.now() + 20000;
    setTimeout(() => carillon(false), 600);
    for (let i = 0; i < 12; i++) setTimeout(() => snowflake(rand(20, W - 20), rand(-60, -10), Math.random() < 0.5), i * 150);
    ['🎄', '🎅', '🎁'].forEach((emoji, i) => setTimeout(() => {
      spawnShape({ type: 'animal', animal: [emoji, ''], x: W * (0.3 + i * 0.2), y: H * 0.5, hue: HUES[i] });
    }, 300 + i * 250));
  }

  return { onKey, onPointer, welcome, tick };
})();
