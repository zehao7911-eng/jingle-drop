// Sample-Accurate Rhythm-Game Festive Web Audio Engine for Jingle Drop
// Features:
// - Drift-free Web Audio musical beat clock (supports COZY 112 / FESTIVE 124 / ENCORE 142 BPM)
// - Adaptive multi-stem Christmas symphony (melody, pizzicato bass, sleigh-bell groove, combo chords & harp arps)
// - Chord-aware musical hit chimes (PERFECT / GREAT / GOOD) so every tap plays harmony in key!

const NOTE_FREQ = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
  C6: 1046.50, D6: 1174.66, E6: 1318.51, G6: 1567.98
};

export const TEMPO_MODES = {
  cozy: {
    id: 'cozy',
    label: 'COZY',
    bpm: 112,
    perfectWin: 0.145,
    greatWin: 0.245,
    scoreMult: 1.0,
    next: 'festive'
  },
  festive: {
    id: 'festive',
    label: 'FESTIVE',
    bpm: 124,
    perfectWin: 0.12,
    greatWin: 0.215,
    scoreMult: 1.25,
    next: 'encore'
  },
  encore: {
    id: 'encore',
    label: 'ENCORE',
    bpm: 142,
    perfectWin: 0.098,
    greatWin: 0.18,
    scoreMult: 1.6,
    next: 'cozy'
  }
};

// 8-bar (64 eighth-note steps = 32 quarter-note beats) original joyful Christmas celesta melody
const MELODY_STEPS = [
  'E5', null, 'E5', null, 'E5', null, 'G5', null,
  'E5', null, 'E5', null, 'E5', null, null, null,
  'E5', null, 'G5', null, 'C5', null, 'D5', null,
  'E5', null, 'G5', null, 'C6', null, null, null,
  'F5', null, 'F5', null, 'F5', null, 'F5', null,
  'F5', null, 'E5', null, 'E5', null, 'E5', 'G5',
  'G5', null, 'A5', null, 'G5', null, 'D5', null,
  'C5', null, 'E5', null, 'G5', null, 'C6', null
];

const BASS_STEPS = [
  'C3', null, null, null, 'G3', null, null, null,
  'C3', null, null, null, 'G3', null, null, null,
  'C3', null, null, null, 'E3', null, 'G3', null,
  'C3', null, 'G3', null, 'C4', null, null, null,
  'F3', null, null, null, 'A3', null, null, null,
  'C3', null, null, null, 'E3', null, 'G3', null,
  'G3', null, null, null, 'B3', null, 'D4', null,
  'C3', null, 'G3', null, 'C4', null, null, null
];

// Harmony chord per bar (8 bars) so player hit chimes ALWAYS sound musically gorgeous!
const BAR_CHORDS = [
  ['C5', 'E5', 'G5', 'C6'], // Bar 0: C major
  ['C5', 'E5', 'G5', 'D6'], // Bar 1: Cadd9
  ['C5', 'E5', 'G5', 'C6'], // Bar 2: C major
  ['C5', 'G5', 'C6', 'E6'], // Bar 3: C bright
  ['F5', 'A5', 'C6', 'E6'], // Bar 4: Fmaj7
  ['C5', 'E5', 'G5', 'C6'], // Bar 5: C major
  ['G5', 'B5', 'D6', 'G6'], // Bar 6: G major
  ['C5', 'E5', 'G5', 'C6']  // Bar 7: C triumphant
];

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
    this.comboTier = 0; // 0=base, 1=4+ chain harmony, 2=8+ chain / Overdrive full orchestra!
    this.tempoKey = 'festive';
    this.baseBpm = TEMPO_MODES.festive.bpm;
    this.currentBpm = TEMPO_MODES.festive.bpm;

    this.stepIndex = 0;
    this.nextStepTime = 0;
    this.schedulerId = null;
    this.noiseBuffer = null;

    // Sample-accurate continuous beat tracker (falls back cleanly to performance.now() before unlock!)
    this.beatOriginAudioTime = 0;
    this.beatAccum = 0;
    this.lastClockTime = performance.now() / 1000;
  }

  setTempoMode(key) {
    const cfg = TEMPO_MODES[key] || TEMPO_MODES.festive;
    this.tempoKey = cfg.id;
    this.baseBpm = cfg.bpm;
    this._syncTargetBpm();
  }

  getTempoConfig() {
    return TEMPO_MODES[this.tempoKey] || TEMPO_MODES.festive;
  }

  _syncTargetBpm() {
    // Subtle musical momentum lift in Finale/Overdrive while staying locked to exact beat phase!
    const boost = this.finaleMode ? 8 : this.feverMode ? 4 : 0;
    this.currentBpm = this.baseBpm + boost;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.76;
      this.master.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.30;
      this.musicGain.connect(this.master);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.78;
      this.sfxGain.connect(this.master);

      this.noiseBuffer = this._createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    // Bulletproof iOS Safari & WeChat WebView audio unlock: play a silent 1-sample buffer inside user gesture!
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

  // Advance and read the live musical beat clock (exact alignment between audio & visuals!)
  getBeatState() {
    const nowSec = this.ctx && this.ctx.state === 'running'
      ? this.ctx.currentTime
      : performance.now() / 1000;

    let beatFloat;
    if (this.playingMusic && this.ctx && this.ctx.state === 'running' && this.nextStepTime > 0) {
      // Exact phase locked to the Web Audio scheduler's nextStepTime!
      const stepDur = 60 / this.currentBpm / 2; // eighth-note duration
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
    const beatPhase = beatFloat - beatIndex; // 0..1 within quarter-note beat
    const secPerBeat = 60 / this.currentBpm;
    // Signed distance in seconds to the nearest beat (-0.5*spb .. +0.5*spb; 0 = exact ON BEAT!)
    const nearestOffsetBeats = beatPhase > 0.5 ? beatPhase - 1.0 : beatPhase;
    const offsetSec = nearestOffsetBeats * secPerBeat;
    const absOffsetSec = Math.abs(offsetSec);
    // Sharp smooth visual pulse peaking right at beat start (1.0 -> 0.0 decay)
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
      barIndex: Math.floor(beatIndex / 4) % BAR_CHORDS.length
    };
  }

  // Judge a player tap right now against the live rhythm grid!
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
    const lookAhead = 0.14;
    const stepDur = 60 / this.currentBpm / 2; // 8th-note steps (2 steps = 1 beat!)

    let guard = 0;
    while (this.nextStepTime < now + lookAhead && guard < 6) {
      guard++;
      const idx = this.stepIndex % MELODY_STEPS.length;
      const barIdx = Math.floor(idx / 8) % BAR_CHORDS.length;
      const isQuarterBeat = idx % 2 === 0;
      const isDownbeat = idx % 8 === 0;
      const t = this.nextStepTime;

      // 1. Lead Christmas Celesta / Music-Box Melody
      const melNote = MELODY_STEPS[idx];
      if (melNote) {
        this._playBellNote(NOTE_FREQ[melNote], t, stepDur * 1.5, 0.28, this.musicGain);
        if (this.comboTier >= 2) {
          this._playBellNote(NOTE_FREQ[melNote] * 2, t + 0.012, stepDur * 0.9, 0.085, this.musicGain);
        }
      }

      // 2. Bouncy Plucked Pizzicato Upright Bass
      const bassNote = BASS_STEPS[idx];
      if (bassNote) {
        this._playWarmBass(NOTE_FREQ[bassNote], t, stepDur * 1.6, 0.28, this.musicGain);
      }

      // 3. Crisp Quarter-Beat Kick / Woodblock Pulse (Anchors Rhythm Timing Clearly!)
      if (isQuarterBeat) {
        this._playBeatKick(t, isDownbeat ? 0.24 : 0.15);
        this._playSleighShaker(t, isDownbeat ? 0.15 : 0.10);
      } else if (this.comboTier >= 1) {
        // Off-beat lively sleigh-bell swing unlocks at 4+ combo!
        this._playSleighShaker(t, 0.065);
      }

      // 4. Adaptive Combo Harmony Chords (Unlocks at 4+ Chain!)
      if (this.comboTier >= 1 && (idx % 4 === 0)) {
        const chord = BAR_CHORDS[barIdx];
        const chordNote = chord[(idx / 4) % chord.length];
        this._playWarmPadNote(NOTE_FREQ[chordNote] * 0.5, t, stepDur * 3.4, 0.08, this.musicGain);
      }

      // 5. Shimmering Festive Harp Arpeggios (Unlocks at 8+ Chain / Santa Overdrive!)
      if (this.comboTier >= 2) {
        const chord = BAR_CHORDS[barIdx];
        const arpNote = chord[idx % chord.length];
        this._playBellNote(NOTE_FREQ[arpNote], t, stepDur * 0.85, 0.075, this.musicGain);
      }

      this.nextStepTime += stepDur;
      this.stepIndex++;
    }
  }

  _playBeatKick(startTime, volume) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, startTime);
    osc.frequency.exponentialRampToValueAtTime(48, startTime + 0.075);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.095);

    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(startTime);
    osc.stop(startTime + 0.11);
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

  // Rhythmic Toss Feedback: PERFECT throws sparkle with an instant harmonic celesta ping!
  playToss(isFever = false, timingGrade = 'GOOD', barIndex = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isFever ? 440 : 340, t);
    osc.frequency.exponentialRampToValueAtTime(isFever ? 980 : 680, t + 0.11);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.12, t + 0.016);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.14);

    // Musical on-beat tap confirmation chime in the current bar's chord!
    const chord = BAR_CHORDS[barIndex % BAR_CHORDS.length];
    if (timingGrade === 'PERFECT') {
      this._playBellNote(NOTE_FREQ[chord[2]], t, 0.24, 0.22, this.sfxGain);
      this._playBellNote(NOTE_FREQ[chord[3]], t + 0.032, 0.28, 0.18, this.sfxGain);
      this._playSleighShaker(t, 0.14);
    } else if (timingGrade === 'GREAT') {
      this._playBellNote(NOTE_FREQ[chord[1]], t, 0.18, 0.15, this.sfxGain);
    }
  }

  playHit(combo = 1, isVip = false, timingGrade = 'GOOD') {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const note = COMBO_SCALE[Math.min(Math.max(combo - 1, 0), COMBO_SCALE.length - 1)];

    if (timingGrade === 'PERFECT') {
      // Radiant shimmering 3-note celesta chord on PERFECT landing!
      this._playBellNote(note, t, 0.34, 0.28, this.sfxGain);
      this._playBellNote(note * 1.25, t + 0.035, 0.34, 0.22, this.sfxGain);
      this._playBellNote(note * 1.5, t + 0.07, 0.42, 0.22, this.sfxGain);
    } else {
      this._playBellNote(note, t, 0.26, 0.24, this.sfxGain);
      if (timingGrade === 'GREAT') {
        this._playBellNote(note * 1.5, t + 0.045, 0.28, 0.18, this.sfxGain);
      }
    }

    if (isVip) {
      this._playBellNote(note * 2.0, t + 0.09, 0.46, 0.24, this.sfxGain);
    }
  }

  playBellShockwave() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [NOTE_FREQ.C5, NOTE_FREQ.E5, NOTE_FREQ.G5, NOTE_FREQ.C6, NOTE_FREQ.E6].forEach((f, i) => {
      this._playBellNote(f, t + i * 0.04, 0.48, 0.24, this.sfxGain);
    });
  }

  playGrandTreeHit(tier = 1) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const base = COMBO_SCALE[Math.min(tier, COMBO_SCALE.length - 1)];
    this._playBellNote(base, t, 0.45, 0.30, this.sfxGain);
    this._playBellNote(base * 1.25, t + 0.045, 0.48, 0.24, this.sfxGain);
    this._playBellNote(base * 1.5, t + 0.09, 0.56, 0.24, this.sfxGain);
  }

  playFeverStart() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    [NOTE_FREQ.C5, NOTE_FREQ.D5, NOTE_FREQ.E5, NOTE_FREQ.G5, NOTE_FREQ.C6].forEach((f, i) => {
      this._playBellNote(f, t + i * 0.048, 0.42, 0.26, this.sfxGain);
    });
  }

  playBounce() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.16);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.14, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  playSnowPoof() {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, t);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.012);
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
    filter.frequency.setValueAtTime(1600, t);
    filter.Q.setValueAtTime(1.1, t);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.14, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 0.28);

    this._playBellNote(NOTE_FREQ.G5 + Math.random() * 240, t + 0.02, 0.34, 0.10, this.sfxGain);
  }

  playVictory() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const fanfare = [
      ['C5', 0.0], ['E5', 0.1], ['G5', 0.2], ['C6', 0.32],
      ['G5', 0.46], ['C6', 0.58], ['E6', 0.72]
    ];
    fanfare.forEach(([n, off]) => {
      this._playBellNote(NOTE_FREQ[n], t + off, 0.55, 0.28, this.sfxGain);
    });
  }
}
