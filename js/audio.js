// Sample-Accurate 3-Song Christmas Rhythm Audio Engine for Jingle Drop
// Features:
// - 3 Distinct Playable Holiday Songs (JINGLE DASH 124 BPM / WISH ENCORE 136 BPM / JOY FINALE 146 BPM)
// - Drift-free Web Audio musical beat clock + beat-aligned projectile landing timing
// - Adaptive multi-stem symphony (lead celesta, pizzicato bass, crisp sleigh-bell groove, 4+ combo chords, 8+ harp arps)
// - Bulletproof iOS Safari & WeChat WebView audio unlock + background suspend/resume

const NOTE_FREQ = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
  C6: 1046.50, D6: 1174.66, E6: 1318.51, F6: 1396.91, G6: 1567.98
};

// 3 Playable Classic Holiday Songs (each with distinct melody, bassline, chords & tempo mastery!)
export const SONG_LIST = ['jingle', 'wish', 'joy'];

export const TEMPO_MODES = {
  jingle: {
    id: 'jingle',
    shortLabel: 'JINGLE',
    label: 'JINGLE DASH',
    bpm: 124,
    perfectWin: 0.135,
    greatWin: 0.23,
    scoreMult: 1.0,
    next: 'wish',
    melody: [
      'E5', null, 'E5', null, 'E5', null, 'G5', null,
      'E5', null, 'E5', null, 'E5', null, null, null,
      'E5', null, 'G5', null, 'C5', null, 'D5', null,
      'E5', null, 'G5', null, 'C6', null, null, null,
      'F5', null, 'F5', null, 'F5', null, 'F5', null,
      'F5', null, 'E5', null, 'E5', null, 'E5', 'G5',
      'G5', null, 'A5', null, 'G5', null, 'D5', null,
      'C5', null, 'E5', null, 'G5', null, 'C6', null
    ],
    bass: [
      'C3', null, null, null, 'G3', null, null, null,
      'C3', null, null, null, 'G3', null, null, null,
      'C3', null, null, null, 'E3', null, 'G3', null,
      'C3', null, 'G3', null, 'C4', null, null, null,
      'F3', null, null, null, 'A3', null, null, null,
      'C3', null, null, null, 'E3', null, 'G3', null,
      'G3', null, null, null, 'B3', null, 'D4', null,
      'C3', null, 'G3', null, 'C4', null, null, null
    ],
    chords: [
      ['C5', 'E5', 'G5', 'C6'],
      ['C5', 'E5', 'G5', 'D6'],
      ['C5', 'E5', 'G5', 'C6'],
      ['C5', 'G5', 'C6', 'E6'],
      ['F5', 'A5', 'C6', 'E6'],
      ['C5', 'E5', 'G5', 'C6'],
      ['G5', 'B5', 'D6', 'G6'],
      ['C5', 'E5', 'G5', 'C6']
    ]
  },
  wish: {
    id: 'wish',
    shortLabel: 'WISH',
    label: 'WISH ENCORE',
    bpm: 136,
    perfectWin: 0.115,
    greatWin: 0.205,
    scoreMult: 1.3,
    next: 'joy',
    // Joyful upbeat "We Wish You a Merry Christmas" festive chime arrangement!
    melody: [
      'G4', null, 'C5', null, 'C5', 'D5', 'C5', 'B4',
      'A4', null, 'A4', null, 'A4', null, 'D5', null,
      'D5', 'E5', 'D5', 'C5', 'B4', null, 'G4', null,
      'G4', null, 'E5', null, 'E5', 'F5', 'E5', 'D5',
      'C5', null, 'A4', null, 'G4', 'G4', 'A4', null,
      'D5', null, 'B4', null, 'C5', null, 'G5', null,
      'E5', null, 'F5', null, 'G5', null, 'E5', 'D5',
      'C5', null, 'G5', null, 'C6', null, null, null
    ],
    bass: [
      'C3', null, null, null, 'E3', null, 'G3', null,
      'F3', null, null, null, 'A3', null, 'F3', null,
      'G3', null, null, null, 'B3', null, 'D4', null,
      'E3', null, null, null, 'G3', null, 'C4', null,
      'F3', null, 'A3', null, 'C4', null, 'F3', null,
      'G3', null, 'B3', null, 'C3', null, 'G3', null,
      'F3', null, 'A3', null, 'G3', null, 'B3', null,
      'C3', null, 'G3', null, 'C4', null, null, null
    ],
    chords: [
      ['C5', 'E5', 'G5', 'C6'],
      ['F5', 'A5', 'C6', 'D6'],
      ['G5', 'B5', 'D6', 'G6'],
      ['C5', 'E5', 'G5', 'E6'],
      ['F5', 'A5', 'C6', 'F6'],
      ['G5', 'B5', 'D6', 'C6'],
      ['F5', 'A5', 'G5', 'D6'],
      ['C5', 'E5', 'G5', 'C6']
    ]
  },
  joy: {
    id: 'joy',
    shortLabel: 'JOY',
    label: 'JOY FINALE',
    bpm: 146,
    perfectWin: 0.098,
    greatWin: 0.18,
    scoreMult: 1.65,
    next: 'jingle',
    // Exhilarating fast "Joy to the World / Deck the Halls" holiday virtuoso finale!
    melody: [
      'C6', null, 'B5', 'A5', 'G5', null, 'F5', null,
      'E5', null, 'D5', null, 'C5', null, 'G5', null,
      'A5', null, 'A5', null, 'B5', null, 'B5', null,
      'C6', null, 'G5', null, 'E5', null, 'C6', null,
      'G5', null, 'F5', null, 'E5', null, 'D5', null,
      'C5', null, 'D5', null, 'E5', null, 'C5', null,
      'D5', 'E5', 'F5', 'D5', 'E5', null, 'D5', null,
      'C5', null, 'G5', null, 'C6', null, 'E6', null
    ],
    bass: [
      'C3', null, 'G3', null, 'E3', null, 'G3', null,
      'C3', null, 'G3', null, 'C4', null, 'G3', null,
      'F3', null, 'C4', null, 'G3', null, 'D4', null,
      'C3', null, 'E3', null, 'G3', null, 'C4', null,
      'C3', null, 'G3', null, 'E3', null, 'B3', null,
      'A3', null, 'E3', null, 'C3', null, 'G3', null,
      'F3', null, 'A3', null, 'G3', null, 'B3', null,
      'C3', null, 'G3', null, 'C4', null, 'G3', null
    ],
    chords: [
      ['C5', 'E5', 'G5', 'C6'],
      ['C5', 'G5', 'C6', 'E6'],
      ['F5', 'A5', 'G5', 'D6'],
      ['C5', 'E5', 'G5', 'C6'],
      ['C5', 'G5', 'B5', 'D6'],
      ['A5', 'C6', 'E6', 'G6'],
      ['F5', 'A5', 'G5', 'D6'],
      ['C5', 'E5', 'G5', 'C6']
    ]
  }
};

const COMBO_SCALE = [
  NOTE_FREQ.C5, NOTE_FREQ.D5, NOTE_FREQ.E5, NOTE_FREQ.G5,
  NOTE_FREQ.A5, NOTE_FREQ.C6, NOTE_FREQ.D6, NOTE_FREQ.E6, NOTE_FREQ.G6
];

export class FestiveAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.muted = false;
    this.unlocked = false;
    this.playingMusic = false;
    this.feverMode = false;
    this.finaleMode = false;
    this.comboTier = 0;
    this.tempoKey = 'jingle';
    this.baseBpm = TEMPO_MODES.jingle.bpm;
    this.currentBpm = TEMPO_MODES.jingle.bpm;

    this.stepIndex = 0;
    this.nextStepTime = 0;
    this.schedulerId = null;
    this.noiseBuffer = null;

    this.beatAccum = 0;
    this.lastClockTime = performance.now() / 1000;
  }

  setTempoMode(key) {
    const cfg = TEMPO_MODES[key] || TEMPO_MODES.jingle;
    this.tempoKey = cfg.id;
    this.baseBpm = cfg.bpm;
    this._syncTargetBpm();
  }

  getTempoConfig() {
    return TEMPO_MODES[this.tempoKey] || TEMPO_MODES.jingle;
  }

  _syncTargetBpm() {
    const boost = this.finaleMode ? 6 : this.feverMode ? 3 : 0;
    this.currentBpm = this.baseBpm + boost;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      // Studio dynamics limiter + warm holiday chime echo bus -> crisp punch, lush shimmer, zero clipping!
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.78;
      this.master.connect(this.ctx.destination);

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.14;
      this.compressor.connect(this.master);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.30;
      this.musicGain.connect(this.compressor);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.84;
      this.sfxGain.connect(this.compressor);

      // Subtle warm bell-room echo send for SFX sparkles (softens raw synth tails into concert-hall chime!)
      this.echoDelay = this.ctx.createDelay(0.4);
      this.echoDelay.delayTime.value = 0.135;
      this.echoFilter = this.ctx.createBiquadFilter();
      this.echoFilter.type = 'lowpass';
      this.echoFilter.frequency.value = 3200;
      this.echoFeedback = this.ctx.createGain();
      this.echoFeedback.gain.value = 0.16;
      this.echoWet = this.ctx.createGain();
      this.echoWet.gain.value = 0.22;

      this.sfxGain.connect(this.echoDelay);
      this.echoDelay.connect(this.echoFilter);
      this.echoFilter.connect(this.echoFeedback);
      this.echoFeedback.connect(this.echoDelay);
      this.echoFilter.connect(this.echoWet);
      this.echoWet.connect(this.compressor);

      this.noiseBuffer = this._createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this._iosPrimed && this.ctx) {
      this._iosPrimed = true;
      try {
        const silentBuf = this.ctx.createBuffer(1, 1, 22050);
        const src = this.ctx.createBufferSource();
        src.buffer = silentBuf;
        src.connect(this.ctx.destination);
        src.start(0);
      } catch (_) {}
    }
    this.unlocked = true;
  }

  suspendForBackground() {
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  resumeFromBackground() {
    if (this.ctx && this.ctx.state === 'suspended' && this.unlocked) {
      this.ctx.resume().catch(() => {});
      if (this.playingMusic) {
        this.nextStepTime = this.ctx.currentTime + 0.06;
      }
    }
  }

  _createNoiseBuffer() {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * 0.4);
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.76, this.ctx.currentTime, 0.03);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setModes({ fever = false, finale = false, combo = 0 } = {}) {
    this.feverMode = fever;
    this.finaleMode = finale;
    this.comboTier = fever || combo >= 8 ? 2 : combo >= 4 ? 1 : 0;
    this._syncTargetBpm();
  }

  // Play a bright 3-note preview motif when cycling songs in READY state!
  playSongPreview(songKey) {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const cfg = TEMPO_MODES[songKey] || TEMPO_MODES.jingle;
    const t = this.ctx.currentTime;
    const notes = cfg.melody.filter(Boolean).slice(0, 4);
    notes.forEach((n, i) => {
      this._playBellNote(NOTE_FREQ[n], t + i * 0.095, 0.28, 0.24, this.sfxGain);
    });
  }

  getBeatState() {
    const nowSec = this.ctx && this.ctx.state === 'running'
      ? this.ctx.currentTime
      : performance.now() / 1000;

    let beatFloat;
    if (this.playingMusic && this.ctx && this.ctx.state === 'running' && this.nextStepTime > 0) {
      const stepDur = 60 / this.currentBpm / 2;
      const stepsAhead = (this.nextStepTime - nowSec) / stepDur;
      const exactStep = this.stepIndex - stepsAhead;
      beatFloat = Math.max(0, exactStep * 0.5);
    } else {
      const dt = Math.max(0, Math.min(nowSec - this.lastClockTime, 0.1));
      this.beatAccum += dt * (this.currentBpm / 60);
      beatFloat = this.beatAccum;
    }
    this.lastClockTime = nowSec;

    const beatIndex = Math.floor(beatFloat);
    const beatPhase = beatFloat - beatIndex;
    const secPerBeat = 60 / this.currentBpm;
    const nearestOffsetBeats = beatPhase > 0.5 ? beatPhase - 1.0 : beatPhase;
    const offsetSec = nearestOffsetBeats * secPerBeat;
    const absOffsetSec = Math.abs(offsetSec);
    const beatPulse = Math.pow(Math.max(0, 1.0 - beatPhase * 2.2), 2.0);
    const cfg = this.getTempoConfig();

    return {
      beatFloat,
      beatIndex,
      beatPhase,
      secPerBeat,
      offsetSec,
      absOffsetSec,
      beatPulse,
      inPerfectWindow: absOffsetSec <= cfg.perfectWin,
      inGreatWindow: absOffsetSec <= cfg.greatWin,
      bpm: this.currentBpm,
      barIndex: Math.floor(beatIndex / 4) % cfg.chords.length
    };
  }

  // Beat-Aligned Flight Duration: snaps gift arrival cleanly to the next musical beat/half-beat!
  getBeatSyncedFlightTime(desiredSec = 0.42) {
    const b = this.getBeatState();
    const spb = b.secPerBeat;
    const timeToNextBeat = (1.0 - b.beatPhase) * spb;
    // Pick next half-beat or full-beat landing closest to desired parabolic flight arc (0.28s..0.54s)
    const candidates = [
      timeToNextBeat,
      timeToNextBeat + spb * 0.5,
      timeToNextBeat + spb
    ];
    let best = desiredSec;
    let bestDiff = 999;
    for (const c of candidates) {
      if (c >= 0.27 && c <= 0.54) {
        const diff = Math.abs(c - desiredSec);
        if (diff < bestDiff) {
          bestDiff = diff;
          best = c;
        }
      }
    }
    return best;
  }

  evaluateTapTiming() {
    const b = this.getBeatState();
    const cfg = this.getTempoConfig();
    if (b.absOffsetSec <= cfg.perfectWin) {
      return { grade: 'PERFECT', mult: 2.0, feverGain: 2, offsetSec: b.offsetSec, barIndex: b.barIndex };
    }
    if (b.absOffsetSec <= cfg.greatWin) {
      return { grade: 'GREAT', mult: 1.4, feverGain: 1, offsetSec: b.offsetSec, barIndex: b.barIndex };
    }
    return { grade: 'GOOD', mult: 1.0, feverGain: 1, offsetSec: b.offsetSec, barIndex: b.barIndex };
  }

  startMusic() {
    this.unlock();
    if (!this.ctx || this.playingMusic) return;
    this.playingMusic = true;
    this.stepIndex = 0;
    this._syncTargetBpm();
    this.nextStepTime = this.ctx.currentTime + 0.05;
    this.schedulerId = window.setInterval(() => this._scheduleMusic(), 32);
  }

  stopMusic() {
    this.playingMusic = false;
    if (this.schedulerId !== null) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  _scheduleMusic() {
    if (!this.ctx || !this.playingMusic || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (this.nextStepTime < now - 0.25) {
      this.nextStepTime = now + 0.04;
    }
    const cfg = this.getTempoConfig();
    const lookAhead = 0.14;
    const stepDur = 60 / this.currentBpm / 2;

    let guard = 0;
    while (this.nextStepTime < now + lookAhead && guard < 6) {
      guard++;
      const idx = this.stepIndex % cfg.melody.length;
      const barIdx = Math.floor(idx / 8) % cfg.chords.length;
      const isQuarterBeat = idx % 2 === 0;
      const isDownbeat = idx % 8 === 0;
      const t = this.nextStepTime;

      const melNote = cfg.melody[idx];
      if (melNote) {
        this._playBellNote(NOTE_FREQ[melNote], t, stepDur * 1.5, 0.28, this.musicGain);
        if (this.comboTier >= 2) {
          this._playBellNote(NOTE_FREQ[melNote] * 2, t + 0.012, stepDur * 0.9, 0.085, this.musicGain);
        }
      }

      const bassNote = cfg.bass[idx];
      if (bassNote) {
        this._playWarmBass(NOTE_FREQ[bassNote], t, stepDur * 1.6, 0.28, this.musicGain);
      }

      if (isQuarterBeat) {
        const beatInBar = (idx / 2) % 4;
        this._playBeatKick(t, isDownbeat ? 0.30 : 0.20);
        this._playSleighShaker(t, isDownbeat ? 0.18 : 0.12);
        // Snappy festive snare/clap on beats 2 & 4 so players immediately feel the groove!
        if (beatInBar === 1 || beatInBar === 3) {
          this._playBackbeatClap(t, this.comboTier >= 1 ? 0.17 : 0.12);
        }
      } else {
        this._playSleighShaker(t, this.comboTier >= 1 ? 0.088 : 0.052);
      }

      if (this.comboTier >= 1 && idx % 4 === 0) {
        const chord = cfg.chords[barIdx];
        const chordNote = chord[(idx / 4) % chord.length];
        this._playWarmPadNote(NOTE_FREQ[chordNote] * 0.5, t, stepDur * 3.4, 0.085, this.musicGain);
      }

      if (this.comboTier >= 2) {
        const chord = cfg.chords[barIdx];
        const arpNote = chord[idx % chord.length];
        this._playBellNote(NOTE_FREQ[arpNote], t, stepDur * 0.85, 0.08, this.musicGain);
      }

      this.nextStepTime += stepDur;
      this.stepIndex++;
    }
  }

  _playBeatKick(startTime, volume) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, startTime);
    osc.frequency.exponentialRampToValueAtTime(44, startTime + 0.085);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.11);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(startTime);
    osc.stop(startTime + 0.12);
  }

  _playBackbeatClap(startTime, volume) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1850, startTime);
    filter.Q.setValueAtTime(1.5, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.085);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(startTime);
    src.stop(startTime + 0.095);
  }

  _playWarmPadNote(freq, startTime, duration, volume, dest) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  _playBellNote(freq, startTime, duration, volume, dest) {
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, startTime);
    osc2.frequency.setValueAtTime(freq * 2.0, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.25;

    osc1.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    gain.connect(dest);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration + 0.03);
    osc2.stop(startTime + duration + 0.03);
  }

  _playWarmBass(freq, startTime, duration, volume, dest) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  _playSleighShaker(startTime, volume) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(7200, startTime);
    filter.Q.setValueAtTime(4.8, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.068);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(startTime);
    src.stop(startTime + 0.085);
  }

  _playWoodPop(freq, startTime, volume) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 1.45, startTime);
    osc.frequency.exponentialRampToValueAtTime(freq, startTime + 0.045);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.072);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(startTime);
    osc.stop(startTime + 0.08);
  }

  _playAirWhoosh(startFreq, endFreq, dur, volume, startTime) {
    if (!this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(startFreq, startTime);
    filter.frequency.exponentialRampToValueAtTime(endFreq, startTime + dur);
    filter.Q.value = 1.9;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + dur * 0.22);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(startTime);
    src.stop(startTime + dur + 0.02);
  }

  playUiClick() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._playWoodPop(620, t, 0.16);
    this._playBellNote(NOTE_FREQ.G5, t + 0.008, 0.12, 0.10, this.sfxGain);
  }

  playToss(isFever = false, timingGrade = 'GOOD', barIndex = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    // Crisp wooden-pop launch + silky gift ribbon flutter!
    this._playWoodPop(isFever ? 420 : 320, t, 0.16);
    this._playAirWhoosh(isFever ? 950 : 720, isFever ? 2900 : 2100, 0.11, 0.10, t);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isFever ? 480 : 360, t);
    osc.frequency.exponentialRampToValueAtTime(isFever ? 1040 : 720, t + 0.095);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.12);

    const cfg = this.getTempoConfig();
    const chord = cfg.chords[barIndex % cfg.chords.length];
    if (timingGrade === 'PERFECT') {
      this._playBellNote(NOTE_FREQ[chord[2]], t, 0.24, 0.23, this.sfxGain);
      this._playBellNote(NOTE_FREQ[chord[3]], t + 0.028, 0.30, 0.19, this.sfxGain);
      this._playSleighShaker(t, 0.15);
    } else if (timingGrade === 'GREAT') {
      this._playBellNote(NOTE_FREQ[chord[1]], t, 0.19, 0.16, this.sfxGain);
    }
  }

  playHit(combo = 1, isVip = false, timingGrade = 'GOOD') {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const note = COMBO_SCALE[Math.min(Math.max(combo - 1, 0), COMBO_SCALE.length - 1)];

    // Tactile chimney-landing warm thump + festive gift-pop transient!
    this._playWoodPop(185, t, 0.22);

    if (timingGrade === 'PERFECT') {
      this._playBellNote(note, t, 0.38, 0.29, this.sfxGain);
      this._playBellNote(note * 1.25, t + 0.028, 0.38, 0.23, this.sfxGain);
      this._playBellNote(note * 1.5, t + 0.056, 0.46, 0.23, this.sfxGain);
      this._playBellNote(note * 2.0, t + 0.088, 0.52, 0.17, this.sfxGain);
      this._playAirWhoosh(2400, 5600, 0.12, 0.07, t + 0.02);
    } else {
      this._playBellNote(note, t, 0.28, 0.25, this.sfxGain);
      if (timingGrade === 'GREAT') {
        this._playBellNote(note * 1.5, t + 0.04, 0.30, 0.19, this.sfxGain);
      }
    }

    if (isVip) {
      this._playBellNote(note * 2.0, t + 0.08, 0.52, 0.26, this.sfxGain);
      this._playBellNote(note * 2.5, t + 0.13, 0.48, 0.16, this.sfxGain);
    }
  }

  playComboMilestone(combo = 5) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const notes = combo >= 15
      ? [NOTE_FREQ.C5, NOTE_FREQ.E5, NOTE_FREQ.G5, NOTE_FREQ.B5, NOTE_FREQ.D6, NOTE_FREQ.G6]
      : combo >= 10
        ? [NOTE_FREQ.C5, NOTE_FREQ.E5, NOTE_FREQ.G5, NOTE_FREQ.C6, NOTE_FREQ.E6]
        : [NOTE_FREQ.G4, NOTE_FREQ.B4, NOTE_FREQ.D5, NOTE_FREQ.G5];
    notes.forEach((f, i) => {
      this._playBellNote(f, t + i * 0.038, 0.44, 0.22, this.sfxGain);
    });
    this._playSleighShaker(t + 0.04, 0.16);
  }

  playActFanfare(actNumber = 2) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const notes = actNumber >= 3
      ? [NOTE_FREQ.C5, NOTE_FREQ.E5, NOTE_FREQ.G5, NOTE_FREQ.B5, NOTE_FREQ.C6, NOTE_FREQ.E6]
      : [NOTE_FREQ.G4, NOTE_FREQ.C5, NOTE_FREQ.E5, NOTE_FREQ.G5, NOTE_FREQ.C6];
    this._playAirWhoosh(600, 3200, 0.28, 0.12, t);
    notes.forEach((f, i) => {
      this._playBellNote(f, t + i * 0.05, 0.54, 0.21, this.sfxGain);
    });
    this._playSleighShaker(t + 0.04, 0.17);
  }

  playBellShockwave() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._playWoodPop(220, t, 0.22);
    [NOTE_FREQ.C5, NOTE_FREQ.E5, NOTE_FREQ.G5, NOTE_FREQ.C6, NOTE_FREQ.E6].forEach((f, i) => {
      this._playBellNote(f, t + i * 0.036, 0.52, 0.25, this.sfxGain);
    });
  }

  playGrandTreeHit(tier = 1) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const base = COMBO_SCALE[Math.min(tier, COMBO_SCALE.length - 1)];
    this._playWoodPop(140, t, 0.26);
    this._playBellNote(base, t, 0.48, 0.30, this.sfxGain);
    this._playBellNote(base * 1.25, t + 0.04, 0.50, 0.25, this.sfxGain);
    this._playBellNote(base * 1.5, t + 0.08, 0.58, 0.25, this.sfxGain);
  }

  playFeverStart() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._playAirWhoosh(500, 3800, 0.26, 0.16, t);
    [NOTE_FREQ.C5, NOTE_FREQ.D5, NOTE_FREQ.E5, NOTE_FREQ.G5, NOTE_FREQ.C6, NOTE_FREQ.E6].forEach((f, i) => {
      this._playBellNote(f, t + i * 0.038, 0.50, 0.25, this.sfxGain);
    });
    this._playSleighShaker(t + 0.05, 0.19);
  }

  playBounce() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, t);
    osc.frequency.exponentialRampToValueAtTime(105, t + 0.15);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.18, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.19);
  }

  playSnowPoof() {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(860, t);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.12, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 0.16);
  }

  playFirework() {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1750, t);
    filter.Q.setValueAtTime(1.1, t);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.13, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 0.27);

    this._playBellNote(NOTE_FREQ.G5 + Math.random() * 240, t + 0.02, 0.34, 0.11, this.sfxGain);
  }

  playVictory() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._playWarmPadNote(NOTE_FREQ.C4, t, 1.35, 0.16, this.sfxGain);
    this._playWarmPadNote(NOTE_FREQ.G4, t + 0.32, 1.15, 0.14, this.sfxGain);
    const fanfare = [
      ['C5', 0.0], ['E5', 0.09], ['G5', 0.18], ['C6', 0.30],
      ['G5', 0.44], ['C6', 0.56], ['E6', 0.68], ['G6', 0.80]
    ];
    fanfare.forEach(([n, off]) => {
      this._playBellNote(NOTE_FREQ[n], t + off, 0.58, 0.26, this.sfxGain);
    });
    this._playSleighShaker(t + 0.30, 0.16);
    this._playSleighShaker(t + 0.80, 0.18);
  }

  // Exhilarating aerodynamic whoosh + harp cascade when steering Santa's sleigh through a Sky-Boost Hoop!
  playBoostRing(combo = 1) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const base = COMBO_SCALE[Math.min(Math.max(combo, 0), COMBO_SCALE.length - 1)];
    this._playWoodPop(240, t, 0.18);
    this._playAirWhoosh(420, 3800, 0.25, 0.20, t);
    [base, base * 1.25, base * 1.5, base * 2.0].forEach((f, i) => {
      this._playBellNote(f, t + i * 0.025, 0.42, 0.23, this.sfxGain);
    });
  }

  // Playful unmistakable two-tone goblin snowball warning whistle!
  playSnowballWarning() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(680, t);
    osc.frequency.exponentialRampToValueAtTime(1180, t + 0.07);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.21);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.17, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.23);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  // Crunchy crystalline ice shatter + glittering shards + heroic golden ricochet chime!
  playIceShatter() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._playWoodPop(140, t, 0.28);
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(3400, t);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.28, t + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(t);
      src.stop(t + 0.20);
    }
    // 3 rapid crystal shard tinkles + victorious harmonic chord
    [2200, 2950, 3600].forEach((f, i) => {
      this._playBellNote(f, t + i * 0.016, 0.14, 0.12, this.sfxGain);
    });
    [NOTE_FREQ.G5, NOTE_FREQ.B5, NOTE_FREQ.D6, NOTE_FREQ.G6].forEach((f, i) => {
      this._playBellNote(f, t + 0.02 + i * 0.024, 0.40, 0.24, this.sfxGain);
    });
  }

  // Punchy snow-splat thump if Santa takes a direct snowball hit!
  playSnowballHit() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this._playAirWhoosh(1200, 280, 0.18, 0.18, t);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.22);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.22, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  // Silky ascending marimba + glockenspiel pip for HOLD-to-Stream rapid-fire gift fountains!
  playStreamTick(step = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const f = COMBO_SCALE[step % COMBO_SCALE.length] * (step >= 8 ? 1.5 : 1.0);
    this._playWoodPop(f * 0.5, t, 0.11);
    this._playBellNote(f, t, 0.17, 0.18, this.sfxGain);
  }

  // Euphoric kettle-drum + firework chord burst during the 6-second Supernova Rapid-Tap Finale!
  playSupernovaBurst(step = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const f = COMBO_SCALE[step % COMBO_SCALE.length];
    this._playWoodPop(135, t, 0.22);
    this._playBellNote(f, t, 0.34, 0.24, this.sfxGain);
    this._playBellNote(f * 1.5, t + 0.018, 0.38, 0.21, this.sfxGain);
    this._playBellNote(f * 2.0, t + 0.036, 0.34, 0.14, this.sfxGain);
    this._playSleighShaker(t, 0.14);
  }
}
