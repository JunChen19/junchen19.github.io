// Original 120 BPM disco loop. One transport drives both the band and the dancers.
(() => {
  'use strict';
  let context, band, master, echo, left, right, timer, step;
  let started = false, paused = false, offset = 0, epoch = 0;
  const mix = { count: 0, muted: false, club: false, turbo: false, winter: false };
  let winterStart = null;
  const bps = () => mix.turbo ? 4 : 2;
  const beat = () => !started || paused ? offset : offset + (performance.now() - epoch) * bps() / 1000;
  const audible = () => !mix.muted && !paused && mix.count > 0;

  // Roots, fifths and close voicings for the electric piano.
  const changes = [
    [33, 7, 55, 59, 60, 64], [33, 7, 55, 57, 60, 64],
    [38, 7, 53, 57, 60, 64], [38, 7, 53, 57, 60, 65],
    [29, 7, 52, 55, 57, 60], [31, 7, 53, 57, 59, 64],
    [33, 7, 55, 59, 60, 64], [28, 7, 56, 59, 62, 65]
  ];
  // [sixteenth, MIDI note, length in sixteenths]
  const hook = [
    [[2, 76, 2], [5, 72, 1], [6, 74, 2], [10, 76, 2], [13, 79, 1], [14, 81, 3]],
    [[3, 79, 1], [6, 76, 2], [10, 72, 2]],
    [[2, 77, 2], [5, 74, 1], [6, 76, 2], [10, 77, 2], [13, 81, 1], [14, 84, 3]],
    [[4, 81, 1], [6, 79, 2], [10, 77, 2], [12, 76, 1], [14, 74, 1]],
    [[0, 72, 3], [6, 76, 2], [10, 79, 1], [11, 81, 2], [14, 79, 2]],
    [[2, 76, 2], [5, 74, 1], [6, 71, 2], [10, 69, 2], [14, 67, 1]],
    [[0, 69, 3], [6, 72, 2], [10, 76, 2], [14, 79, 2]],
    [[2, 77, 2], [6, 76, 2], [9, 74, 1], [10, 71, 2], [14, 68, 1]]
  ];

  // Jingle Bells, chorus in C. Eighth-note grid, with a chord every two beats.
  const refrain = [76, 76, 76, 0, 76, 76, 76, 0];
  const answer = [76, 79, 72, 74, 76, 0, 0, 0];
  const bridge = [77, 77, 77, 77, 77, 76, 76, 76];
  const carol = [
    refrain, answer, bridge, [76, 74, 74, 76, 74, 0, 79, 0],
    refrain, answer, bridge, [79, 79, 77, 74, 72, 0, 0, 0]
  ];
  const C6 = [36, 7, 52, 55, 57, 62], Am7 = changes[1], Dm9 = changes[2];
  const F6 = [29, 7, 53, 57, 60, 62], G7 = [31, 7, 53, 55, 59, 62];
  const sleighChanges = [C6, C6, C6, Am7, F6, C6, Dm9, G7, C6, C6, C6, Am7, F6, C6, G7, C6];
  const thirdBelow = { 72: 69, 74: 71, 76: 72, 77: 74, 79: 76 };

  // Bake short, reusable samples on demand. No running synth graph per voice.
  const sounds = new Map();
  const rate = 24000;
  const sin = phase => Math.sin(2 * Math.PI * phase);
  const pitch = semitones => 2 ** (semitones / 12);
  const decay = (t, speed) => Math.exp(-t * speed);
  const noise = () => 2 * Math.random() - 1;
  function sample(name) {
    if (sounds.has(name)) return sounds.get(name);
    let length, wave, prev = 0, low = 0;
    switch (name) {
      case 'kick':
        length = 0.45;
        wave = t => Math.tanh(1.7 * sin(52 * t + 2.45 * (1 - decay(t, 53)))) *
                    decay(t, 8) + 0.22 * noise() * decay(t, 350);
        break;
      case 'clap':
        length = 0.25;
        wave = t => {
          const x = noise();
          low += (x - low) * 0.58;
          prev += (low - prev) * 0.19;
          const env = t < 0.03 ? decay(t % 0.01, 220) : decay(t - 0.03, 21);
          return 2.3 * (low - prev) * env + 0.2 * sin(185 * t) * decay(t, 37);
        };
        break;
      case 'hat':
        length = 0.26;
        wave = t => {
          const x = noise(), high = x - prev;
          prev = x;
          return (0.53 * high + 0.09 * sin(t * 6031)) * decay(t, 18);
        };
        break;
      case 'bass':
        length = 0.56;
        wave = t => {
          const x = t * 55;
          const pluck = sin(x + 0.16 * decay(t, 15) * sin(2 * x));
          return Math.tanh(1.1 * pluck + 0.44 * sin(2 * x) + 0.19 * sin(3 * x)) *
                 Math.min(1, t * 350) * decay(t, 4.5);
        };
        break;
      case 'keys':
        length = 0.94;
        wave = t => {
          const x = 220 * t;
          return Math.min(1, t * 210) * decay(t, 4.3) *
                 (0.63 * sin(x + 0.14 * sin(3 * x) * decay(t, 8)) + 0.37 * sin(1.005 * x));
        };
        break;
      case 'lead':
        length = 0.86;
        wave = t => {
          const x = 440 * t + 0.04 * sin(5.3 * t) - 0.15 * (1 - decay(t, 90));
          return Math.min(1, t * 110) * decay(t, 3.2) *
                 (0.72 * sin(x) + decay(t, 6) * (0.21 * sin(2 * x) + 0.17 * sin(3 * x)));
        };
        break;
      case 'bell':
        length = 1.05;
        wave = t => {
          const x = t * 659.255;
          return Math.min(1, t * 660) * (
            (0.63 * sin(x) + 0.16 * sin(x * 1.003)) * decay(t, 3.2) +
            0.26 * sin(x * 2.758) * decay(t, 8) +
            0.12 * sin(x * 5.41) * decay(t, 19) + 0.12 * noise() * decay(t, 180)
          );
        };
        break;
      case 'sleigh':
        length = 0.21;
        wave = t => {
          const x = noise(), high = x - prev;
          prev = x;
          const rattle = decay(t, 29) + (t > 0.031 ? 0.7 * decay(t - 0.031, 24) : 0);
          return rattle * (0.29 * high + 0.19 * sin(3937 * t) + 0.17 * sin(4511 * t) +
            0.14 * sin(5361 * t) + 0.18 * sin(6173 * t + 0.23 * sin(133 * t)));
        };
        break;
      case 'sweep':
        length = 0.64;
        wave = t => {
          low += (noise() - low) * (0.04 + t * 0.85);
          return low * sin(t / 1.28) ** 2 + sin(135 * t + 690 * t * t) * 0.12;
        };
        break;
      case 'ding':
        length = 0.58;
        wave = t => (sin(880 * t) + 0.3 * sin(2321 * t) * decay(t, 12)) * decay(t, 7);
        break;
      case 'pop':
        length = 0.1;
        wave = t => sin(810 * t - 3170 * t * t) * decay(t, 37);
        break;
    }
    const buffer = context.createBuffer(1, Math.ceil(length * rate), rate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; ++i) {
      samples[i] = wave(i / rate) * Math.min(1, i / 12, (samples.length - i) / 400);
    }
    sounds.set(name, buffer);
    return buffer;
  }

  function play(name, when, volume, semitones = 0, gate = 0, bus = band) {
    const voice = context.createBufferSource(), gain = context.createGain();
    voice.buffer = sample(name);
    voice.playbackRate.value = pitch(semitones);
    gain.gain.value = volume;
    voice.connect(gain);
    if (name === 'keys') gain.connect(semitones % 2 ? left : right);
    else gain.connect(bus);
    if (bus === band && (name === 'lead' || name === 'keys')) gain.connect(echo);
    voice.start(when);
    if (gate > 0) {
      gain.gain.setTargetAtTime(0, when + gate, 0.01);
      voice.stop(when + gate + 0.06);
    }
  }

  function winterMelody(bar, i, t, tick, level) {
    if (i % 2) return;
    const offbeat = i % 4 === 2;
    if (offbeat || (level >= 3 && !mix.turbo)) {
      play('sleigh', t, offbeat ? 0.136 : 0.077, i % 8 ? -2 : 1, 0, i < 8 ? left : right);
    }
    const note = carol[bar][i / 2];
    if (note) {
      const duration = tick * (carol[bar][i / 2 + 1] ? 1.88 : 3.85);
      play('bell', t, offbeat ? 0.186 : 0.226, note - 76, duration);
      if (level >= 3) play('lead', t, 0.095, note - 81, duration * 0.85);
      if (level >= 4 && !offbeat) play('bell', t + 0.009, 0.09, thirdBelow[note] - 76, duration, left);
      if (level >= 5 && i === 0) play('bell', t, 0.05, note - 64, tick * 1.7, right);
    } else if (level === 6 && i >= 10 && bar % 2) {
      // Answer the sustained melody with a short, rising celesta fill.
      play('bell', t, 0.087, [3, 5, 8][(i - 10) / 2], tick * 1.8, right);
    }
  }

  function sequence(n, when, tick) {
    if (mix.winter) {
      // Start on a downbeat even when the scene changes mid-song.
      if (winterStart === null) {
        winterStart = Math.ceil(n / 4) * 4;
        if (n < winterStart) play('sleigh', when, 0.12);
      }
      n -= winterStart;
      if (n < 0) return;
    }
    const bar = Math.floor(n / 16) % 8, i = n % 16;
    const level = mix.club ? 6 : mix.count;
    const [root, fifth, ...chord] = mix.winter ? sleighChanges[bar * 2 + (i >= 8 ? 1 : 0)] : changes[bar];
    const t = when + (i % 2 ? tick * 0.105 : 0);
    const cut = !mix.winter && level === 6 && n % 256 >= 248;
    if (!cut && i % 4 === 0) play('kick', t, 0.57, mix.turbo ? 1 : 0);
    if ((i === 4 || i === 12) && level > 1) play('clap', t + 0.009, 0.27);
    if (i % 4 === 2) play('hat', t, 0.145, -1, tick * (level > 2 ? 0.9 : 0.36));
    if (i % 2 && level >= 3 && !mix.turbo) play('hat', t, i % 4 === 3 ? 0.064 : 0.042, 3, 0.019);
    if (level >= 5 && bar % 2 && (i === 7 || i === 15)) play('clap', t, 0.1, 5);
    if (cut) {
      if (i === 8) play('sweep', t, 0.18, mix.turbo ? 4 : -7);
      if (i >= 12) play('clap', t, 0.09 + 0.025 * (i - 12), i - 11);
      return;
    }

    // Syncopated octave jumps, with a chromatic pickup into the next root.
    const bass = (interval, duration, level = 0.36) =>
      play('bass', t, level, root + interval - 33, tick * duration);
    if (i === 0 || i === 8) bass(0, 1.7, 0.275);
    if (i === 2 || i === 10) bass(12, 0.83);
    if (i === 6 || (i === 13 && bar % 2 === 0)) bass(fifth, 1.3);
    if (i === 5 && level >= 3) bass(0, 0.56, 0.25);
    if (i === 14 && bar % 2 === 1) bass(12, 0.8);
    if (i === 15 && level >= 4) {
      const next = (bar + 1) % 8;
      bass((mix.winter ? sleighChanges[next * 2] : changes[next])[0] - 1 - root, 0.7, 0.27);
    }

    if (i === 2 || i === 10 || (level >= 2 && i === 7) || (level >= 4 && i === 13)) {
      chord.forEach((note, j) => play('keys', t + j * 0.004, i % 2 ? 0.06 : 0.085,
        note - 57, tick * (i === 10 ? 2.3 : 0.85)));
    }
    if (mix.winter) winterMelody(bar, i, t, tick, level);
    else if (level >= 3 || (level === 2 && bar % 2 === 0)) {
      for (const [hit, note, duration] of hook[bar]) {
        if (hit !== i) continue;
        play('lead', t, level === 2 ? 0.105 : 0.15, note - 69, duration * tick * 0.85);
        if (level >= 5 && i % 2 === 0) play('lead', t + 0.012, 0.068, note - 81, duration * tick);
      }
    }
    if (!mix.winter && level === 6 && [3, 6, 11, 14].includes(i)) {
      play('keys', t, 0.096, chord[Math.floor(i / 4)] - 45, tick * 0.56);
    }
  }

  // Look ahead two to four frames. Skip missed events after backgrounding.
  function schedule() {
    if (!context || context.state !== 'running' || !audible()) return;
    const tick = 0.25 / bps(), now = context.currentTime, pos = beat() * 4;
    if (step < pos - 0.4) step = Math.ceil(pos - 0.15);
    while ((step - pos) * tick < 0.09) {
      sequence(step, now + Math.max(0, (step - pos) * tick), tick);
      step++;
    }
  }

  function sync() {
    if (!context) return;
    const now = context.currentTime;
    master.gain.setTargetAtTime(paused || mix.muted ? 0 : 0.78, now, 0.012);
    band.gain.setTargetAtTime(audible() ? 1 : 0, now, 0.012);
    if (audible() && timer == null) {
      step = Math.ceil(beat() * 4 - 0.15);
      schedule();
      timer = setInterval(schedule, 28);
    } else if (!audible() && timer != null) {
      clearInterval(timer);
      timer = null;
    }
  }

  function unlock() {
    if (!started || paused) {
      started = true;
      paused = false;
      epoch = performance.now();
    }
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      if (!context) {
        context = new Audio();
        band = context.createGain();
        master = context.createGain();
        const compressor = context.createDynamicsCompressor();
        compressor.threshold.value = -10;
        compressor.knee.value = 8;
        compressor.ratio.value = 4;
        compressor.attack.value = 0.004;
        compressor.release.value = 0.16;
        band.connect(master);
        master.connect(compressor);
        const output = context.createGain();
        output.gain.value = 0.66;
        compressor.connect(output);
        output.connect(context.destination);
        // Spread chords and echoes, keeping the kick and bass centered.
        const pan = value => {
          if (!context.createStereoPanner) return band;
          const node = context.createStereoPanner();
          node.pan.value = value;
          node.connect(band);
          return node;
        };
        left = pan(-0.43);
        right = pan(0.43);
        echo = context.createDelay(1);
        echo.delayTime.value = 0.375;
        const feedback = context.createGain();
        feedback.gain.value = 0.19;
        echo.connect(feedback);
        feedback.connect(echo);
        feedback.connect(right);
        context.onstatechange = schedule;
      }
      if (context.state !== 'running') context.resume().catch(() => {});
      sync();
    } catch {
      // Some embedded browsers disable Web Audio. Keep the visual transport alive.
      context = null;
    }
  }

  function set(options = {}) {
    if (paused) unlock();
    const next = { ...mix, ...options };
    if (Object.keys(mix).every(k => next[k] === mix[k])) return;
    if (!next.count || next.winter !== mix.winter) winterStart = null;
    if (next.turbo !== mix.turbo) {
      offset = beat();
      epoch = performance.now();
    }
    Object.assign(mix, next);
    sync();
  }

  function pause() {
    offset = beat();
    paused = true;
    sync();
    if (context && context.state === 'running') context.suspend().catch(() => {});
  }

  function fx(name) {
    if (!context || paused || mix.muted) return;
    const now = context.currentTime;
    const hit = (key, dt, vol, pitch = 0, len = 0) => play(key, now + dt, vol, pitch, len, master);
    switch (name) {
      case 'tap': hit('pop', 0, 0.13, mix.count - 5); break;
      case 'snap':
        hit('clap', 0, 0.22, 7, 0.037);
        hit('hat', 0.064, 0.28, -6, 0.046);
        hit('clap', 0.13, 0.12, 4, 0.036);
        break;
      case 'launch': hit('sweep', 0, 0.23); hit('ding', 0.62, 0.16, 3); break;
      case 'charge':
        [-12, -9, -5, 0, 3, 7, 12].forEach((n, i) => hit('ding', 0.087 * i, 0.102, n));
        break;
      case 'bill':
        hit('hat', 0, 0.2, -8, 0.072);
        hit('ding', 0.05, 0.18, -5);
        hit('ding', 0.155, 0.16, 2);
        break;
      case 'beep': hit('ding', 0, 0.16, 0, 0.076); break;
    }
  }
  window.PartyMusic = Object.freeze({ unlock, set, fx, pause, beat });
})();
