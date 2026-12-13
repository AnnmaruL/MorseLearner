import { encodeCharToMorse, getMorseTimings } from './morse';

class MorseAudioEngine {
  private ctx: AudioContext | null = null;
  private activeOsc: OscillatorNode | null = null;
  private activeGain: GainNode | null = null;
  private sequenceToken = 0;
  private scheduledNodes: Array<{ osc: OscillatorNode; gain: GainNode }> = [];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public startContinuousTone(freqHz = 650, volume = 0.35, muted = false): void {
    if (muted || volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.stopContinuousTone();

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqHz, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.min(0.8, volume), now + 0.006);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);

    this.activeOsc = osc;
    this.activeGain = gain;
  }

  public stopContinuousTone(): void {
    if (!this.ctx || !this.activeOsc || !this.activeGain) return;
    const now = this.ctx.currentTime;
    const osc = this.activeOsc;
    const gain = this.activeGain;
    this.activeOsc = null;
    this.activeGain = null;

    try {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
      gain.gain.linearRampToValueAtTime(0.0001, now + 0.008);
      osc.stop(now + 0.012);
    } catch {
      // Oscillator already stopped
    }
  }

  public playElement(
    symbol: '.' | '-',
    wpm: number,
    freqHz = 650,
    volume = 0.35,
    muted = false
  ): void {
    if (muted || volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const { ditMs, dahMs } = getMorseTimings(wpm, wpm);
    const durationSec = (symbol === '-' ? dahMs : ditMs) / 1000;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqHz, now);

    const peak = Math.min(0.8, volume);
    const ramp = Math.min(0.006, durationSec * 0.15);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + ramp);
    gain.gain.setValueAtTime(peak, now + Math.max(ramp, durationSec - ramp));
    gain.gain.linearRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.01);
  }

  public playErrorTone(volume = 0.25, muted = false): void {
    if (muted || volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.linearRampToValueAtTime(145, now + 0.08);

    const peak = Math.min(0.35, volume * 0.6);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.005);
    gain.gain.linearRampToValueAtTime(0.0001, now + 0.09);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public stopAllSequences(): void {
    this.sequenceToken += 1;
    this.stopContinuousTone();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const node of this.scheduledNodes) {
      try {
        node.gain.gain.cancelScheduledValues(now);
        node.gain.gain.setValueAtTime(0.0001, now);
        node.osc.stop(now + 0.005);
      } catch {
        // Ignore already finished nodes
      }
    }
    this.scheduledNodes = [];
  }

  public async playChar(
    char: string,
    options: { wpm: number; farnsworthWpm: number; freqHz: number; volume: number; muted: boolean }
  ): Promise<void> {
    await this.playText(char, options);
  }

  public async playText(
    text: string,
    options: { wpm: number; farnsworthWpm: number; freqHz: number; volume: number; muted: boolean },
    onCharStart?: (charIndex: number) => void
  ): Promise<void> {
    this.stopAllSequences();
    if (options.muted || options.volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const token = ++this.sequenceToken;
    const { ditMs, dahMs, intraCharGapMs, charGapMs, wordGapMs } = getMorseTimings(
      options.wpm,
      options.farnsworthWpm
    );

    const clean = text.toUpperCase().trim();
    if (!clean) return;

    const peak = Math.min(0.8, options.volume);
    let cursorMs = 30;
    const timers: number[] = [];

    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      if (ch === ' ') {
        cursorMs += wordGapMs - charGapMs;
        continue;
      }

      const code = encodeCharToMorse(ch);
      if (!code) continue;

      if (onCharStart) {
        const idx = i;
        const t = window.setTimeout(() => {
          if (this.sequenceToken === token) onCharStart(idx);
        }, cursorMs);
        timers.push(t);
      }

      for (let j = 0; j < code.length; j++) {
        const sym = code[j];
        const durMs = sym === '-' ? dahMs : ditMs;
        const startSec = ctx.currentTime + cursorMs / 1000;
        const durSec = durMs / 1000;
        const ramp = Math.min(0.005, durSec * 0.15);

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(options.freqHz, startSec);
        gain.gain.setValueAtTime(0.0001, startSec);
        gain.gain.linearRampToValueAtTime(peak, startSec + ramp);
        gain.gain.setValueAtTime(peak, startSec + Math.max(ramp, durSec - ramp));
        gain.gain.linearRampToValueAtTime(0.0001, startSec + durSec);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startSec);
        osc.stop(startSec + durSec + 0.01);

        this.scheduledNodes.push({ osc, gain });

        cursorMs += durMs;
        if (j < code.length - 1) {
          cursorMs += intraCharGapMs;
        }
      }

      cursorMs += charGapMs;
    }

    await new Promise<void>((resolve) => {
      const doneTimer = window.setTimeout(() => {
        timers.forEach((id) => window.clearTimeout(id));
        if (this.sequenceToken === token) {
          this.scheduledNodes = [];
        }
        resolve();
      }, cursorMs + 40);
      timers.push(doneTimer);
    });
  }
}

export const morseAudio = new MorseAudioEngine();
