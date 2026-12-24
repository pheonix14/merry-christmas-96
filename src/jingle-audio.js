import {
  JINGLE_MELODY,
  JINGLE_BASS,
  SYNTH_VOICES,
  clampBpm,
  noteToFreq,
} from './jingle-data.js';

export class JingleAudioEngine {
  constructor({ onStateChange, onBeat } = {}) {
    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.playing = false;
    this.voiceId = 'nes';
    this.bpm = 132;
    this.volume = 0.55;
    this.sfxEnabled = true;
    this.timerId = null;
    this.melodyIndex = 0;
    this.bassIndex = 0;
    this.nextMelodyTime = 0;
    this.nextBassTime = 0;
    this.nextBellTime = 0;
    this.beatCount = 0;
    this.onStateChange = typeof onStateChange === 'function' ? onStateChange : () => {};
    this.onBeat = typeof onBeat === 'function' ? onBeat : () => {};
  }

  ensureContext() {
    if (this.ctx) return this.ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.volume;
    this.masterGain.connect(this.ctx.destination);
    this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    return this.ctx;
  }

  createNoiseBuffer(ctx) {
    const length = Math.floor(ctx.sampleRate * 0.12);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  setVolume(value) {
    const num = Number(value);
    this.volume = Number.isFinite(num) ? Math.min(1, Math.max(0, num)) : 0.55;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
    this.emitState();
  }

  setBpm(value) {
    this.bpm = clampBpm(value);
    this.emitState();
  }

  setVoice(voiceId) {
    if (SYNTH_VOICES[voiceId]) {
      this.voiceId = voiceId;
      this.emitState();
    }
  }

  cycleVoice() {
    const keys = Object.keys(SYNTH_VOICES);
    const idx = keys.indexOf(this.voiceId);
    this.setVoice(keys[(idx + 1) % keys.length]);
  }

  setSfxEnabled(enabled) {
    this.sfxEnabled = Boolean(enabled);
    this.emitState();
  }

  emitState() {
    this.onStateChange({
      playing: this.playing,
      voiceId: this.voiceId,
      voiceLabel: SYNTH_VOICES[this.voiceId].label,
      bpm: this.bpm,
      volume: this.volume,
      sfxEnabled: this.sfxEnabled,
    });
  }

  async toggle() {
    if (this.playing) {
      this.pause();
      return false;
    }
    return this.play();
  }

  async play() {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
    } catch {
      return false;
    }
    if (this.playing) return true;

    const now = ctx.currentTime + 0.05;
    this.playing = true;
    this.nextMelodyTime = now;
    this.nextBassTime = now;
    this.nextBellTime = now;
    this.timerId = window.setInterval(() => this.scheduler(), 35);
    this.emitState();
    return true;
  }

  pause() {
    this.playing = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    this.emitState();
  }

  stop() {
    this.pause();
    this.melodyIndex = 0;
    this.bassIndex = 0;
    this.beatCount = 0;
    this.onBeat(0);
  }

  scheduler() {
    if (!this.playing || !this.ctx) return;
    const lookahead = 0.16;
    const secPerBeat = 60 / this.bpm;
    const voice = SYNTH_VOICES[this.voiceId];

    while (this.nextMelodyTime < this.ctx.currentTime + lookahead) {
      const [note, beats] = JINGLE_MELODY[this.melodyIndex];
      const dur = beats * secPerBeat;
      const freq = noteToFreq(note);
      if (freq > 0) {
        this.playTone(freq, this.nextMelodyTime, dur * 0.88, voice.leadType, voice.leadGain, voice.detune);
        if (this.voiceId === 'musicbox') {
          this.playTone(freq * 2, this.nextMelodyTime, dur * 0.45, 'sine', 0.05, 0);
        }
      }
      this.nextMelodyTime += dur;
      this.melodyIndex = (this.melodyIndex + 1) % JINGLE_MELODY.length;
    }

    while (this.nextBassTime < this.ctx.currentTime + lookahead) {
      const [note, beats] = JINGLE_BASS[this.bassIndex];
      const dur = beats * secPerBeat;
      const freq = noteToFreq(note);
      if (freq > 0) {
        this.playTone(freq, this.nextBassTime, dur * 0.72, voice.bassType, voice.bassGain, 0);
      }
      this.nextBassTime += dur;
      this.bassIndex = (this.bassIndex + 1) % JINGLE_BASS.length;
    }

    while (this.nextBellTime < this.ctx.currentTime + lookahead) {
      const accent = this.beatCount % 4 === 0 ? 1.25 : 0.75;
      this.playSleighBell(this.nextBellTime, voice.bellGain * accent);
      this.onBeat(this.beatCount);
      this.nextBellTime += secPerBeat * 0.5;
      this.beatCount += 1;
    }
  }

  playTone(freq, startTime, duration, type, peakGain, detune = 0) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (detune) osc.detune.setValueAtTime(detune, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(0.04, duration));

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + Math.max(0.05, duration + 0.02));
  }

  playSleighBell(startTime, peakGain) {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(5200, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(peakGain, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.075);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(startTime);
    src.stop(startTime + 0.085);
  }

  async playSfx(kind = 'chime') {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
    } catch {
      return;
    }
    const now = ctx.currentTime + 0.01;
    if (kind === 'gift') {
      this.playTone(523.25, now, 0.1, 'square', 0.12);
      this.playTone(659.25, now + 0.08, 0.1, 'square', 0.12);
      this.playTone(783.99, now + 0.16, 0.12, 'square', 0.12);
      this.playTone(1046.5, now + 0.24, 0.28, 'triangle', 0.16);
    } else if (kind === 'hit') {
      this.playTone(660, now, 0.06, 'square', 0.11);
      this.playTone(990, now + 0.04, 0.09, 'square', 0.12);
    } else if (kind === 'coal') {
      this.playTone(180, now, 0.14, 'sawtooth', 0.11);
      this.playTone(130, now + 0.08, 0.18, 'sawtooth', 0.11);
    } else if (kind === 'santa') {
      this.playTone(392, now, 0.09, 'square', 0.11);
      this.playTone(523.25, now + 0.09, 0.09, 'square', 0.11);
      this.playTone(659.25, now + 0.18, 0.09, 'square', 0.11);
      this.playTone(783.99, now + 0.27, 0.28, 'square', 0.12);
    } else if (kind === 'ornament') {
      this.playTone(880, now, 0.08, 'triangle', 0.12);
      this.playTone(1318.5, now + 0.05, 0.14, 'sine', 0.1);
    } else {
      this.playTone(783.99, now, 0.08, 'sine', 0.1);
      this.playTone(1046.5, now + 0.06, 0.16, 'sine', 0.1);
    }
  }
}
