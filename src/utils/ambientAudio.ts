import type { AmbientSoundId } from '../types';

/**
 * Pure Web Audio API procedural soundscapes — zero external audio files.
 * Ramps gain smoothly to prevent clicks on start/stop/volume change.
 */
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sourceNode: AudioBufferSourceNode | null = null;
  private lfoNode: OscillatorNode | null = null;
  private activeId: AmbientSoundId = 'off';

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      return this.ctx;
    } catch {
      return null;
    }
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'pink' | 'brown'): AudioBuffer {
    const duration = 4; // seamless 4s loop
    const length = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch += 1) {
      const data = buffer.getChannelData(ch);
      if (type === 'brown') {
        let last = 0;
        for (let i = 0; i < length; i += 1) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.02 * white) / 1.02;
          data[i] = last * 3.0;
        }
      } else {
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < length; i += 1) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.969 * b2 + white * 0.153852;
          b3 = 0.8665 * b3 + white * 0.3104856;
          b4 = 0.55 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.016898;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
          b6 = white * 0.115926;
        }
      }
      // Subtle crossfade at boundaries to keep loop click-free
      const fade = Math.min(2048, Math.floor(length / 10));
      for (let i = 0; i < fade; i += 1) {
        const w = i / fade;
        data[length - fade + i] = data[length - fade + i] * (1 - w) + data[i] * w;
      }
    }
    return buffer;
  }

  public sync(sound: AmbientSoundId, volume: number, shouldPlay: boolean): void {
    const safeVol = Math.min(1, Math.max(0, volume));
    if (!shouldPlay || sound === 'off') {
      this.stop();
      return;
    }

    if (this.activeId === sound && this.masterGain && this.ctx) {
      try {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(safeVol * 0.32, now, 0.08);
      } catch {
        // ignore
      }
      return;
    }

    this.stop(true);
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const source = ctx.createBufferSource();
      source.buffer = this.createNoiseBuffer(ctx, sound === 'rain' ? 'pink' : 'brown');
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      const master = ctx.createGain();
      const now = ctx.currentTime;

      master.gain.setValueAtTime(0.0001, now);
      master.gain.exponentialRampToValueAtTime(Math.max(0.001, safeVol * 0.32), now + 0.35);

      if (sound === 'rain') {
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(920, now);
        filter.Q.setValueAtTime(0.55, now);

        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(0.14, now);
        lfoGain.gain.setValueAtTime(180, now);
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();
        this.lfoNode = lfo;
      } else if (sound === 'white') {
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(750, now);
        filter.Q.setValueAtTime(0.7, now);
      } else {
        // cafe: warm low-mid ambient murmur
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(420, now);
        filter.Q.setValueAtTime(0.8, now);

        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(0.28, now);
        lfoGain.gain.setValueAtTime(110, now);
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();
        this.lfoNode = lfo;
      }

      source.connect(filter);
      filter.connect(master);
      master.connect(ctx.destination);
      source.start();

      this.sourceNode = source;
      this.masterGain = master;
      this.activeId = sound;
    } catch {
      this.stop(true);
    }
  }

  public stop(immediate = false): void {
    const src = this.sourceNode;
    const gain = this.masterGain;
    const lfo = this.lfoNode;
    this.sourceNode = null;
    this.masterGain = null;
    this.lfoNode = null;
    this.activeId = 'off';

    if (!src) return;
    try {
      if (immediate || !this.ctx || !gain) {
        src.stop();
        lfo?.stop();
        return;
      }
      const now = this.ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      window.setTimeout(() => {
        try {
          src.stop();
          lfo?.stop();
        } catch {
          // ignore
        }
      }, 280);
    } catch {
      // ignore
    }
  }
}

export const ambientAudio = new AmbientAudioEngine();
