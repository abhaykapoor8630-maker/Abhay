import { GrooveStyle, LeadInstrument, ScaleType, SynthProfile, Track } from '../types/music';
import { isPreviewAudioUrl, MIN_FULL_LENGTH_SEC } from '../services/fullLengthAudio';

const SCALE_INTERVALS: Record<ScaleType, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  pentatonic: [0, 2, 4, 7, 9, 12, 14],
  harmonicMinor: [0, 2, 3, 5, 7, 8, 11],
  ragaYaman: [0, 2, 4, 6, 7, 9, 11],
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function getScaleNote(rootMidi: number, scale: ScaleType, degree: number, octaveShift = 0): number {
  const intervals = SCALE_INTERVALS[scale];
  const len = intervals.length;
  const norm = ((degree % len) + len) % len;
  const oct = Math.floor(degree / len) + octaveShift;
  return rootMidi + intervals[norm] + oct * 12;
}

// Deterministic pseudo-random per track & step so melodies feel genuinely composed
function hashStep(seed: number, step: number): number {
  let x = (seed * 1664525 + step * 1013904223) >>> 0;
  x ^= x >>> 13;
  x = (x * 1274126177) >>> 0;
  return (x >>> 0) / 4294967295;
}

function trackSeed(id: string): number {
  let s = 2166136261;
  for (let i = 0; i < id.length; i++) {
    s ^= id.charCodeAt(i);
    s = Math.imul(s, 16777619);
  }
  return s >>> 0;
}

export interface EngineCallbacks {
  onTimeUpdate: (currentSec: number, durationSec: number) => void;
  onEnded: () => void;
  onError: (msg: string) => void;
}

class SonoraAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private audioEl: HTMLAudioElement | null = null;
  private localAudioEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;

  private currentTrack: Track | null = null;
  private isPlaying = false;
  private hasEnded = false;
  private realAudioDuration = 0;
  private volume = 0.8;
  private muted = false;

  // Synth transport state
  private synthTimeSec = 0;
  private lastTickPerf = 0;
  private lastScheduledStep = -1;
  private schedulerId: number | null = null;
  private seed = 1;

  private callbacks: EngineCallbacks = {
    onTimeUpdate: () => {},
    onEnded: () => {},
    onError: () => {},
  };

  setCallbacks(cb: EngineCallbacks) {
    this.callbacks = cb;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.82;

      // Subtle stereo-feel delay bus for lush studio atmosphere
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.32;
      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.value = 0.24;
      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 2100;

      this.delayNode.connect(delayFilter);
      delayFilter.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delayNode);
      delayFilter.connect(this.masterGain);

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      // Pre-bake white noise buffer for snares/hats/vinyl crackle
      const sr = this.ctx.sampleRate;
      const buffer = this.ctx.createBuffer(1, sr * 1.5, sr);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getActiveAudioEl(): HTMLAudioElement | null {
    if (!this.currentTrack || this.currentTrack.audioType === 'synth') return null;
    return this.currentTrack.audioType === 'local' ? this.localAudioEl : this.audioEl;
  }

  private getActiveDuration(): number {
    if (!this.currentTrack) return 0;
    if (this.currentTrack.audioType === 'synth') return this.currentTrack.durationSec;
    const el = this.getActiveAudioEl();
    if (el && Number.isFinite(el.duration) && el.duration > 0) {
      return el.duration;
    }
    return this.realAudioDuration > 0 ? this.realAudioDuration : this.currentTrack.durationSec;
  }

  private wireAudioListeners(el: HTMLAudioElement, kind: 'local' | 'remote') {
    const isActiveElement = () => {
      if (!this.currentTrack || this.currentTrack.audioType === 'synth') return false;
      return kind === 'local'
        ? this.currentTrack.audioType === 'local'
        : this.currentTrack.audioType !== 'local';
    };

    const emitDurationAndTime = () => {
      if (!isActiveElement()) return;
      if (Number.isFinite(el.duration) && el.duration > 0) {
        // Reject remote streams that actually deliver short preview clips (e.g. 30s)
        if (
          kind === 'remote' &&
          this.currentTrack?.audioType === 'stream' &&
          el.duration < MIN_FULL_LENGTH_SEC
        ) {
          el.pause();
          this.isPlaying = false;
          this.callbacks.onError(
            `Playback stopped: source only provided a ${Math.round(el.duration)}s clip instead of a full-length song.`,
          );
          return;
        }
        this.realAudioDuration = el.duration;
      }
      this.callbacks.onTimeUpdate(el.currentTime, this.getActiveDuration());
    };

    el.addEventListener('loadedmetadata', emitDurationAndTime);
    el.addEventListener('durationchange', emitDurationAndTime);
    el.addEventListener('timeupdate', emitDurationAndTime);

    el.addEventListener('ended', () => {
      if (!isActiveElement() || this.hasEnded) return;
      this.hasEnded = true;
      this.isPlaying = false;
      const dur = this.getActiveDuration();
      this.callbacks.onTimeUpdate(dur, dur);
      this.callbacks.onEnded();
    });

    el.addEventListener('error', () => {
      if (!isActiveElement()) return;
      this.isPlaying = false;
      this.callbacks.onError('Full-length audio stream is unavailable for this track right now.');
    });
  }

  private ensureAudioEl(isLocal = false): HTMLAudioElement {
    if (isLocal) {
      if (!this.localAudioEl) {
        this.localAudioEl = new Audio();
        this.localAudioEl.preload = 'auto';
        this.localAudioEl.volume = this.muted ? 0 : this.volume;
        this.wireAudioListeners(this.localAudioEl, 'local');
      }
      return this.localAudioEl;
    }

    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.preload = 'auto';
      this.audioEl.volume = this.muted ? 0 : this.volume;
      this.wireAudioListeners(this.audioEl, 'remote');
    }
    return this.audioEl;
  }

  hasTrackEnded(): boolean {
    return this.hasEnded;
  }

  getAnalyserData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser || !this.isPlaying) return false;
    this.analyser.getByteFrequencyData(target);
    return true;
  }

  loadAndPlay(track: Track, startSec = 0) {
    this.stopScheduler();
    if (this.audioEl) this.audioEl.pause();
    if (this.localAudioEl) this.localAudioEl.pause();

    this.currentTrack = track;
    this.seed = trackSeed(track.id);
    this.hasEnded = false;
    this.realAudioDuration = 0;

    if (track.audioType === 'unavailable') {
      this.isPlaying = false;
      this.callbacks.onError(
        `Full-length playback is unavailable for “${track.title}”. Attach a licensed audio file to play it.`,
      );
      return;
    }

    if (track.audioType === 'synth' && track.synth) {
      this.isPlaying = true;
      this.ensureContext();
      this.synthTimeSec = Math.max(0, Math.min(startSec, track.durationSec));
      this.lastScheduledStep = -1;
      this.lastTickPerf = performance.now();
      this.startScheduler();
      this.callbacks.onTimeUpdate(this.synthTimeSec, track.durationSec);
      return;
    }

    if (track.streamUrl) {
      if (isPreviewAudioUrl(track.streamUrl)) {
        this.isPlaying = false;
        this.callbacks.onError('Preview-only audio URLs are blocked. Only full-length sources can play.');
        return;
      }

      this.isPlaying = true;
      const isLocal = track.audioType === 'local';
      const el = this.ensureAudioEl(isLocal);
      if (isLocal) {
        const ctx = this.ensureContext();
        if (ctx && !this.mediaSource && this.masterGain) {
          try {
            this.mediaSource = ctx.createMediaElementSource(el);
            this.mediaSource.connect(this.masterGain);
          } catch {
            // Element already connected
          }
        }
      }

      el.src = track.streamUrl;
      if (startSec > 0) {
        const applyStartOffset = () => {
          const maxDur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : startSec;
          el.currentTime = Math.max(0, Math.min(startSec, maxDur));
        };
        el.addEventListener('loadedmetadata', applyStartOffset, { once: true });
      }
      el.volume = this.muted ? 0 : this.volume;
      el.play().catch(() => {
        this.isPlaying = false;
        this.callbacks.onError('Audio unavailable or blocked by browser autoplay. Click Play again.');
      });
      return;
    }

    // No playable full-length streamUrl attached
    this.isPlaying = false;
    this.callbacks.onError('No authorized full-length audio stream is available for this song.');
  }

  pause() {
    this.isPlaying = false;
    this.stopScheduler();
    if (this.audioEl) this.audioEl.pause();
    if (this.localAudioEl) this.localAudioEl.pause();
  }

  resume() {
    if (!this.currentTrack) return;
    this.isPlaying = true;

    if (this.currentTrack.audioType === 'synth' && this.currentTrack.synth) {
      this.ensureContext();
      if (this.hasEnded) {
        this.synthTimeSec = 0;
        this.lastScheduledStep = -1;
        this.hasEnded = false;
      }
      this.lastTickPerf = performance.now();
      this.startScheduler();
      return;
    }

    const el = this.getActiveAudioEl();
    if (el) {
      if (this.hasEnded) {
        el.currentTime = 0;
        this.hasEnded = false;
      }
      el.play().catch(() => {
        this.isPlaying = false;
        this.callbacks.onError('Click play again to unlock audio.');
      });
    }
  }

  seek(sec: number) {
    if (!this.currentTrack) return;
    const maxDur = this.getActiveDuration();
    const clamped = Math.max(0, Math.min(sec, maxDur));
    this.hasEnded = false;
    if (this.currentTrack.audioType === 'synth') {
      this.synthTimeSec = clamped;
      this.lastScheduledStep = -1;
      this.lastTickPerf = performance.now();
      this.callbacks.onTimeUpdate(this.synthTimeSec, maxDur);
    } else {
      const el = this.getActiveAudioEl();
      if (el) {
        el.currentTime = clamped;
        this.callbacks.onTimeUpdate(clamped, maxDur);
      }
    }
  }

  setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    const effective = this.muted ? 0 : this.volume;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(effective, this.ctx.currentTime, 0.03);
    }
    if (this.audioEl) {
      this.audioEl.volume = effective;
    }
    if (this.localAudioEl) {
      this.localAudioEl.volume = effective;
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    this.setVolume(this.volume);
  }

  private startScheduler() {
    this.stopScheduler();
    this.schedulerId = window.setInterval(() => this.tickSynth(), 40);
  }

  private stopScheduler() {
    if (this.schedulerId !== null) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  private tickSynth() {
    if (!this.isPlaying || !this.currentTrack || !this.currentTrack.synth) return;
    const nowPerf = performance.now();
    // Use real elapsed wall time so background tab throttling never slows or shortens playback
    const dt = Math.max(0, (nowPerf - this.lastTickPerf) / 1000);
    this.lastTickPerf = nowPerf;
    this.synthTimeSec += dt;

    const track = this.currentTrack;
    const profile = track.synth;
    if (!profile) return;

    if (this.synthTimeSec >= track.durationSec) {
      if (this.hasEnded) return;
      this.hasEnded = true;
      this.synthTimeSec = track.durationSec;
      this.callbacks.onTimeUpdate(track.durationSec, track.durationSec);
      this.isPlaying = false;
      this.stopScheduler();
      this.callbacks.onEnded();
      return;
    }

    const ctx = this.ctx;
    if (ctx && ctx.state === 'running' && this.masterGain) {
      const stepDur = 60 / profile.bpm / 4; // 16th-note resolution
      const currentStep = Math.floor(this.synthTimeSec / stepDur);
      if (currentStep > this.lastScheduledStep) {
        this.lastScheduledStep = currentStep;
        this.scheduleStep(ctx, profile, currentStep, stepDur, this.synthTimeSec);
      }
    }

    this.callbacks.onTimeUpdate(this.synthTimeSec, track.durationSec);
  }

  private getEnergyAt(profile: SynthProfile, timeSec: number): number {
    for (const s of profile.sections) {
      if (timeSec >= s.startSec && timeSec < s.endSec) return s.energy;
    }
    return 0.6;
  }

  private scheduleStep(
    ctx: AudioContext,
    p: SynthProfile,
    step: number,
    stepDur: number,
    timeSec: number,
  ) {
    const now = ctx.currentTime + 0.015;
    const stepInBar = step % 16;
    const barIndex = Math.floor(step / 16);
    const energy = this.getEnergyAt(p, timeSec);
    const chordDeg = p.chordProgression[barIndex % p.chordProgression.length];

    // 1. Lush Pad chord on bar downbeat
    if (stepInBar === 0) {
      const barDur = stepDur * 16;
      const chordNotes = [
        getScaleNote(p.rootMidi, p.scale, chordDeg, 0),
        getScaleNote(p.rootMidi, p.scale, chordDeg + 2, 0),
        getScaleNote(p.rootMidi, p.scale, chordDeg + 4, 0),
      ];
      // Add tasteful 7th on lush genres
      if (p.groove === 'lofi' || p.groove === 'rnb' || p.groove === 'bollywood' || p.groove === 'ballad') {
        chordNotes.push(getScaleNote(p.rootMidi, p.scale, chordDeg + 6, 0));
      }
      this.playPadChord(ctx, chordNotes, now, barDur * 0.98, p.padWarmth, 0.055 * (0.65 + energy * 0.55));
    }

    // 2. Bassline
    if (p.hasBass && energy > 0.32) {
      const bassPattern =
        p.groove === 'trap' || p.groove === 'edm'
          ? [0, 6, 8, 14]
          : p.groove === 'rock'
            ? [0, 2, 4, 6, 8, 10, 12, 14]
            : [0, 8, 12];
      if (bassPattern.includes(stepInBar)) {
        const midi = getScaleNote(p.rootMidi, p.scale, chordDeg, -1);
        const dur = p.groove === 'rock' ? stepDur * 1.6 : stepDur * 3.5;
        this.playBass(ctx, midi, now, dur, p.groove === 'trap' || p.groove === 'edm' ? 0.2 : 0.14, p.groove);
      }
    }

    // 3. Arpeggiator sparkle
    if (p.hasArp && energy > 0.45 && stepInBar % 2 === 0) {
      const arpOffsets = [0, 2, 4, 7, 4, 2, 5, 4];
      const deg = chordDeg + arpOffsets[(stepInBar / 2) % arpOffsets.length];
      const midi = getScaleNote(p.rootMidi, p.scale, deg, 1);
      this.playArp(ctx, midi, now, stepDur * 1.7, 0.026 * energy);
    }

    // 4. Expressive Melody Lead
    if (energy > 0.42) {
      const r = hashStep(this.seed + barIndex * 31, stepInBar);
      const shouldPlay =
        stepInBar === 0 ||
        (stepInBar % 2 === 0 && r > 0.38) ||
        (energy > 0.85 && r > 0.68);
      if (shouldPlay) {
        const melodyDegChoice = [0, 2, 4, 5, 4, 2, 1, 6, 7];
        const idx = Math.floor(hashStep(this.seed + 7, step) * melodyDegChoice.length);
        // Anchor chorus & downbeats on chord tones
        const deg =
          stepInBar === 0 || stepInBar === 8
            ? chordDeg + (idx % 2 === 0 ? 4 : 2)
            : chordDeg + melodyDegChoice[idx];
        const octave = p.lead === 'flute' || p.lead === 'bells' ? 1 : p.lead === 'guitar' ? 0 : 1;
        const midi = getScaleNote(p.rootMidi, p.scale, deg, octave);
        const noteDur = stepDur * (1.8 + Math.floor(r * 3));
        this.playLead(ctx, midi, now, noteDur, p.lead, 0.075 * energy);
      }
    }

    // 5. Vinyl warm crackle for lo-fi / moody tracks
    if (p.hasVinyl && hashStep(this.seed, step) > 0.72) {
      this.playVinylTick(ctx, now);
    }

    // 6. Drums / Percussion Groove
    if (energy > 0.3) {
      this.schedulePercussion(ctx, p.groove, stepInBar, now, energy);
    }
  }

  private schedulePercussion(
    ctx: AudioContext,
    groove: GrooveStyle,
    stepInBar: number,
    time: number,
    energy: number,
  ) {
    const volScale = 0.55 + energy * 0.45;
    switch (groove) {
      case 'edm':
      case 'pop':
        if (stepInBar % 4 === 0) this.playKick(ctx, time, 0.28 * volScale, 130);
        if (stepInBar === 4 || stepInBar === 12) this.playSnare(ctx, time, 0.14 * volScale, true);
        if (stepInBar % 2 === 1) this.playHat(ctx, time, 0.055 * volScale, stepInBar === 14 ? 0.14 : 0.045);
        break;

      case 'bhangra':
      case 'haryanvi':
        // Authentic syncopated dhol / chāl swing feel
        if ([0, 3, 6, 8, 11].includes(stepInBar)) {
          this.playDhol(ctx, time, stepInBar % 8 === 0 ? 0.24 * volScale : 0.16 * volScale, stepInBar % 2 === 0 ? 112 : 168);
        }
        if (stepInBar === 4 || stepInBar === 12) this.playSnare(ctx, time, 0.12 * volScale, true);
        if ([2, 6, 10, 14].includes(stepInBar)) this.playHat(ctx, time, 0.06 * volScale, 0.06);
        break;

      case 'bollywood':
        if (stepInBar === 0 || stepInBar === 10) this.playDhol(ctx, time, 0.18 * volScale, 92);
        if (stepInBar === 6 || stepInBar === 14) this.playDhol(ctx, time, 0.11 * volScale, 210);
        if (stepInBar === 4 || stepInBar === 12) this.playSnare(ctx, time, 0.07 * volScale, false);
        if (stepInBar % 4 === 2) this.playHat(ctx, time, 0.03 * volScale, 0.05);
        break;

      case 'trap':
        if ([0, 7, 10].includes(stepInBar)) this.playKick(ctx, time, 0.3 * volScale, 98);
        if (stepInBar === 4 || stepInBar === 12) this.playSnare(ctx, time, 0.15 * volScale, true);
        if (stepInBar % 2 === 0 || [11, 13, 15].includes(stepInBar)) {
          this.playHat(ctx, time, 0.05 * volScale, 0.035);
        }
        break;

      case 'rock':
        if ([0, 6, 8, 10].includes(stepInBar)) this.playKick(ctx, time, 0.26 * volScale, 118);
        if (stepInBar === 4 || stepInBar === 12) this.playSnare(ctx, time, 0.18 * volScale, false);
        if (stepInBar % 2 === 0) this.playHat(ctx, time, 0.065 * volScale, 0.08);
        break;

      case 'lofi':
      case 'rnb':
        if (stepInBar === 0 || stepInBar === 10) this.playKick(ctx, time, 0.2 * volScale, 102);
        if (stepInBar === 4 || stepInBar === 12) this.playSnare(ctx, time, 0.09 * volScale, false);
        if (stepInBar % 2 === 0) this.playHat(ctx, time, 0.025 * volScale, 0.04);
        break;

      case 'classical':
      case 'devotional':
        if (stepInBar === 0 || stepInBar === 8) this.playDhol(ctx, time, 0.11 * volScale, 88);
        if (stepInBar === 12) this.playDhol(ctx, time, 0.08 * volScale, 220);
        if (stepInBar === 4) this.playHat(ctx, time, 0.025 * volScale, 0.12);
        break;

      case 'ballad':
        if (stepInBar === 0 || stepInBar === 8) this.playKick(ctx, time, 0.16 * volScale, 105);
        if (stepInBar === 12) this.playSnare(ctx, time, 0.07 * volScale, false);
        break;
    }
  }

  private playPadChord(
    ctx: AudioContext,
    midis: number[],
    time: number,
    dur: number,
    cutoff: number,
    gainAmt: number,
  ) {
    if (!this.masterGain) return;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff * 0.7, time);
    filter.frequency.linearRampToValueAtTime(cutoff, time + dur * 0.35);
    filter.frequency.linearRampToValueAtTime(cutoff * 0.6, time + dur);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gainAmt, time + Math.min(0.6, dur * 0.25));
    env.gain.setValueAtTime(gainAmt * 0.85, time + dur * 0.75);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    filter.connect(env);
    env.connect(this.masterGain);

    for (const midi of midis) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(midi), time);
      osc.detune.setValueAtTime((Math.random() - 0.5) * 9, time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.05);
    }
  }

  private playBass(ctx: AudioContext, midi: number, time: number, dur: number, gainAmt: number, groove: GrooveStyle) {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    osc.type = groove === 'rock' || groove === 'edm' ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(groove === 'rock' ? 420 : 210, time);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gainAmt, time + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  private playArp(ctx: AudioContext, midi: number, time: number, dur: number, gainAmt: number) {
    if (!this.masterGain || !this.delayNode) return;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gainAmt, time + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(env);
    env.connect(this.masterGain);
    env.connect(this.delayNode);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  private playLead(
    ctx: AudioContext,
    midi: number,
    time: number,
    dur: number,
    instrument: LeadInstrument,
    gainAmt: number,
  ) {
    if (!this.masterGain || !this.delayNode) return;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';

    switch (instrument) {
      case 'flute':
        osc.type = 'sine';
        filter.frequency.value = 1800;
        break;
      case 'sitar':
      case 'guitar':
        osc.type = 'sawtooth';
        filter.frequency.setValueAtTime(2200, time);
        filter.frequency.exponentialRampToValueAtTime(620, time + dur);
        break;
      case 'brass':
        osc.type = 'sawtooth';
        filter.frequency.setValueAtTime(1400, time);
        filter.frequency.linearRampToValueAtTime(2200, time + 0.06);
        filter.frequency.exponentialRampToValueAtTime(750, time + dur);
        break;
      case 'bells':
        osc.type = 'sine';
        filter.frequency.value = 3200;
        break;
      case 'piano':
        osc.type = 'triangle';
        filter.frequency.value = 1600;
        break;
      case 'strings':
        osc.type = 'sawtooth';
        filter.frequency.value = 1100;
        break;
      case 'pluck':
      case 'synth':
      default:
        osc.type = 'triangle';
        filter.frequency.setValueAtTime(2400, time);
        filter.frequency.exponentialRampToValueAtTime(650, time + dur);
        break;
    }

    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    // Gentle vibrato on expressive wind/string leads
    if (instrument === 'flute' || instrument === 'strings' || instrument === 'sitar') {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 5.2;
      lfoGain.gain.value = 3.5;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start(time);
      lfo.stop(time + dur + 0.05);
    }

    const attack = instrument === 'strings' ? 0.14 : instrument === 'flute' ? 0.07 : 0.015;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gainAmt, time + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    env.connect(this.delayNode);
    osc.start(time);
    osc.stop(time + dur + 0.05);
  }

  private playKick(ctx: AudioContext, time: number, gainAmt: number, startFreq: number) {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);

    const env = ctx.createGain();
    env.gain.setValueAtTime(gainAmt, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.26);
  }

  private playDhol(ctx: AudioContext, time: number, gainAmt: number, freq: number) {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 1.45, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.07);

    const env = ctx.createGain();
    env.gain.setValueAtTime(gainAmt, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.25);
  }

  private playSnare(ctx: AudioContext, time: number, gainAmt: number, isClap: boolean) {
    if (!this.masterGain || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = isClap ? 1900 : 1400;
    filter.Q.value = isClap ? 1.4 : 0.8;

    const env = ctx.createGain();
    env.gain.setValueAtTime(gainAmt, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + (isClap ? 0.16 : 0.12));

    src.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    src.start(time);
    src.stop(time + 0.18);
  }

  private playHat(ctx: AudioContext, time: number, gainAmt: number, dur: number) {
    if (!this.masterGain || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6800;

    const env = ctx.createGain();
    env.gain.setValueAtTime(gainAmt, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    src.start(time);
    src.stop(time + dur + 0.02);
  }

  private playVinylTick(ctx: AudioContext, time: number) {
    if (!this.masterGain || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 4800;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.009, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.015);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    src.start(time);
    src.stop(time + 0.02);
  }
}

export const audioEngine = new SonoraAudioEngine();
