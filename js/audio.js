// Procedural Festive Web Audio Sound Engine for Jingle Drop
// Zero external audio assets required — instant playback & clean mute support.

const NOTE_FREQ = {
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
  C6: 1046.50, D6: 1174.66, E6: 1318.51, G6: 1567.98
};

// Joyful holiday music-box melody (16th/8th step pattern in C major)
const MELODY_STEPS = [
  'E5', null, 'E5', null, 'E5', null, null, null,
  'E5', null, 'E5', null, 'E5', null, null, null,
  'E5', null, 'G5', null, 'C5', null, 'D5', null,
  'E5', null, null, null, 'G5', null, null, null,
  'F5', null, 'F5', null, 'F5', null, 'F5', null,
  'F5', null, 'E5', null, 'E5', null, 'E5', 'E5',
  'G5', null, 'G5', null, 'F5', null, 'D5', null,
  'C5', null, 'G5', null, 'C6', null, null, null
];

const BASS_STEPS = [
  'C4', null, null, null, 'G4', null, null, null,
  'C4', null, null, null, 'G4', null, null, null,
  'C4', null, null, null, 'E4', null, 'G4', null,
  'C4', null, 'G4', null, 'E4', null, null, null,
  'F4', null, null, null, 'A4', null, null, null,
  'C4', null, null, null, 'E4', null, null, null,
  'G4', null, null, null, 'B4', null, 'D4', null,
  'C4', null, 'G4', null, 'C4', null, null, null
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
    this.stepIndex = 0;
    this.nextStepTime = 0;
    this.schedulerId = null;
    this.noiseBuffer = null;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.72;
      this.master.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.28;
      this.musicGain.connect(this.master);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.75;
      this.sfxGain.connect(this.master);

      this.noiseBuffer = this._createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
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
      this.master.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.03);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setModes({ fever = false, finale = false }) {
    this.feverMode = fever;
    this.finaleMode = finale;
  }

  startMusic() {
    this.unlock();
    if (!this.ctx || this.playingMusic) return;
    this.playingMusic = true;
    this.stepIndex = 0;
    this.nextStepTime = this.ctx.currentTime + 0.06;
    this.schedulerId = window.setInterval(() => this._scheduleMusic(), 45);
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
    // Guard against tab-pause catch-up bursts
    if (this.nextStepTime < now - 0.25) {
      this.nextStepTime = now + 0.04;
    }
    const lookAhead = 0.14;
    const bpm = this.feverMode ? 142 : this.finaleMode ? 136 : 126;
    const stepDur = 60 / bpm / 2; // 8th-note steps

    let guard = 0;
    while (this.nextStepTime < now + lookAhead && guard < 6) {
      guard++;
      const idx = this.stepIndex % MELODY_STEPS.length;
      const t = this.nextStepTime;

      const melNote = MELODY_STEPS[idx];
      if (melNote) {
        this._playBellNote(NOTE_FREQ[melNote], t, stepDur * 1.45, 0.28, this.musicGain);
        if (this.feverMode) {
          this._playBellNote(NOTE_FREQ[melNote] * 2, t + 0.015, stepDur * 0.9, 0.09, this.musicGain);
        }
      }

      const bassNote = BASS_STEPS[idx];
      if (bassNote) {
        this._playWarmBass(NOTE_FREQ[bassNote] * 0.5, t, stepDur * 1.8, 0.24, this.musicGain);
      }

      // Crisp sleigh bell shimmer on every beat / off-beat
      if (idx % 2 === 0 || this.feverMode) {
        this._playSleighShaker(t, idx % 4 === 0 ? 0.13 : 0.075);
      }

      this.nextStepTime += stepDur;
      this.stepIndex++;
    }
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
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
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
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.02);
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
    filter.frequency.setValueAtTime(6800, startTime);
    filter.Q.setValueAtTime(4.5, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.07);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);
    src.start(startTime);
    src.stop(startTime + 0.085);
  }

  playToss(isFever = false) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isFever ? 420 : 320, t);
    osc.frequency.exponentialRampToValueAtTime(isFever ? 980 : 680, t + 0.12);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.14, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  playHit(combo = 1, isVip = false) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;

    // Warm hollow chimney pop
    const pop = this.ctx.createOscillator();
    const popGain = this.ctx.createGain();
    pop.type = 'sine';
    pop.frequency.setValueAtTime(190, t);
    pop.frequency.exponentialRampToValueAtTime(88, t + 0.11);
    popGain.gain.setValueAtTime(0.28, t);
    popGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    pop.connect(popGain);
    popGain.connect(this.sfxGain);
    pop.start(t);
    pop.stop(t + 0.13);

    // Rising holiday glockenspiel chime based on combo
    const note = COMBO_SCALE[Math.min(Math.max(combo - 1, 0), COMBO_SCALE.length - 1)];
    this._playBellNote(note, t + 0.01, 0.34, 0.32, this.sfxGain);
    this._playBellNote(note * 1.25, t + 0.055, 0.36, 0.22, this.sfxGain);

    if (isVip) {
      this._playBellNote(note * 1.5, t + 0.1, 0.45, 0.26, this.sfxGain);
      this._playBellNote(note * 2.0, t + 0.15, 0.52, 0.22, this.sfxGain);
    }
  }

  playGrandTreeHit(tier = 1) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const chord = [NOTE_FREQ.C5, NOTE_FREQ.E5, NOTE_FREQ.G5, NOTE_FREQ.C6, NOTE_FREQ.E6];
    const baseShift = 1 + Math.min(tier, 5) * 0.05;
    chord.forEach((f, i) => {
      this._playBellNote(f * baseShift, t + i * 0.045, 0.55, 0.22, this.sfxGain);
    });
  }

  playBellShockwave() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const notes = [NOTE_FREQ.G5, NOTE_FREQ.B5, NOTE_FREQ.D6, NOTE_FREQ.G6];
    notes.forEach((f, i) => {
      this._playBellNote(f, t + i * 0.05, 0.65, 0.28, this.sfxGain);
    });
  }

  playBounce() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.08);
    osc.frequency.exponentialRampToValueAtTime(160, t + 0.22);

    gain.gain.setValueAtTime(0.24, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  playSnowPoof() {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, t);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 0.16);
  }

  playFeverStart() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const fanfare = [NOTE_FREQ.C5, NOTE_FREQ.E5, NOTE_FREQ.G5, NOTE_FREQ.C6, NOTE_FREQ.E6];
    fanfare.forEach((f, i) => {
      this._playBellNote(f, t + i * 0.055, 0.5, 0.3, this.sfxGain);
    });
  }

  playFirework() {
    if (!this.ctx || this.muted || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800 + Math.random() * 1600, t);
    filter.Q.setValueAtTime(1.5, t);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.18, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 0.3);

    this._playBellNote(NOTE_FREQ.G5 * (1 + Math.random() * 0.5), t + 0.02, 0.3, 0.12, this.sfxGain);
  }

  playVictory() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const notes = [
      { f: NOTE_FREQ.C5, dt: 0.0, d: 0.25 },
      { f: NOTE_FREQ.E5, dt: 0.12, d: 0.25 },
      { f: NOTE_FREQ.G5, dt: 0.24, d: 0.25 },
      { f: NOTE_FREQ.C6, dt: 0.38, d: 0.75 },
      { f: NOTE_FREQ.E6, dt: 0.42, d: 0.75 },
      { f: NOTE_FREQ.G6, dt: 0.48, d: 0.85 }
    ];
    notes.forEach((n) => {
      this._playBellNote(n.f, t + n.dt, n.d, 0.26, this.sfxGain);
    });
  }
}
