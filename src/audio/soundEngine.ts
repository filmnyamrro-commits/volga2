// Synthesized Web Audio API space music and expressive game-show SFX
// Works 100% offline with zero external audio dependencies.

class SpaceSoundEngine {
  private ctx: AudioContext | null = null;
  private musicEnabled = true;
  private sfxEnabled = true;
  private musicTimer: number | null = null;
  private musicMasterGain: GainNode | null = null;
  private isMusicPlaying = false;
  private stepCounter = 0;
  private championNodes: OscillatorNode[] = [];
  private speechTimer: number | null = null;
  private cachedVoice: SpeechSynthesisVoice | null = null;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const pickVoice = () => {
        try {
          const voices = window.speechSynthesis.getVoices();
          this.cachedVoice =
            voices.find(
              (v) =>
                v.lang.startsWith('en') &&
                /samantha|aria|jenny|zira|google us english|natural/i.test(v.name)
            ) ||
            voices.find((v) => v.lang.startsWith('en')) ||
            null;
        } catch {
          // Ignore voice list errors
        }
      };
      pickVoice();
      window.speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignore resume failure prior to user gesture
      });
    }
    return this.ctx;
  }

  public configure(musicEnabled: boolean, sfxEnabled: boolean): void {
    this.musicEnabled = musicEnabled;
    this.sfxEnabled = sfxEnabled;
    if (!sfxEnabled) {
      this.stopChampionsSong();
      if (this.speechTimer !== null) {
        window.clearTimeout(this.speechTimer);
        this.speechTimer = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore TTS cancel errors
        }
      }
    }
    if (musicEnabled) {
      this.startMusic();
    } else {
      this.stopMusic();
    }
  }

  public startMusic(): void {
    if (!this.musicEnabled || this.isMusicPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.isMusicPlaying = true;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.075, ctx.currentTime + 1.5);
    master.connect(ctx.destination);
    this.musicMasterGain = master;

    // Gentle ambient space pentatonic chord cycle (C major9 / F maj9 / Am7 / G6)
    const chords: number[][] = [
      [130.81, 196.0, 246.94, 293.66],
      [174.61, 220.0, 261.63, 329.63],
      [110.0, 196.0, 261.63, 329.63],
      [146.83, 196.0, 246.94, 329.63],
    ];

    const shimmerNotes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

    const scheduleBar = () => {
      if (!this.isMusicPlaying || !this.ctx || !this.musicMasterGain) return;
      const now = this.ctx.currentTime;
      const chord = chords[this.stepCounter % chords.length];

      chord.forEach((freq) => {
        if (!this.ctx || !this.musicMasterGain) return;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const env = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(620, now);

        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.14, now + 0.9);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 3.8);

        osc.connect(filter);
        filter.connect(env);
        env.connect(this.musicMasterGain);

        osc.start(now);
        osc.stop(now + 4.0);
      });

      for (let i = 0; i < 3; i++) {
        const noteFreq = shimmerNotes[(this.stepCounter * 2 + i * 2) % shimmerNotes.length];
        const delay = 0.4 + i * 1.1;
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(noteFreq, now + delay);

        env.gain.setValueAtTime(0.0001, now + delay);
        env.gain.linearRampToValueAtTime(0.07, now + delay + 0.08);
        env.gain.exponentialRampToValueAtTime(0.0001, now + delay + 1.4);

        osc.connect(env);
        env.connect(this.musicMasterGain);
        osc.start(now + delay);
        osc.stop(now + delay + 1.5);
      }

      this.stepCounter += 1;
    };

    scheduleBar();
    this.musicTimer = window.setInterval(scheduleBar, 3800);
  }

  public stopMusic(): void {
    this.isMusicPlaying = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.musicMasterGain && this.ctx) {
      try {
        this.musicMasterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.15);
      } catch {
        // Ignore cleanup errors
      }
      this.musicMasterGain = null;
    }
  }

  private playTone(
    freq: number,
    start: number,
    dur: number,
    type: OscillatorType,
    peakGain: number,
    endFreq?: number
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peakGain, start + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  public playCorrect(streak = 1): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (streak === 1) {
      // Streak 1 ("Wowww!"): Bright rising cosmic ding + upward shimmer glide
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => this.playTone(f, now + i * 0.055, 0.28, 'sine', 0.2));
      this.playTone(320, now, 0.32, 'triangle', 0.14, 960);
    } else if (streak === 2) {
      // Streak 2 ("Nicee!"): Double-sparkle power-up arpeggio
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
      notes.forEach((f, i) => this.playTone(f, now + i * 0.05, 0.3, 'triangle', 0.2));
      this.playTone(1318.5, now + 0.24, 0.34, 'sine', 0.18);
    } else if (streak === 3) {
      // Streak 3 ("Great!"): Punchy heroic brass-like synth fanfare
      const fanfare = [
        { f: 392.0, t: 0.0, d: 0.11 },
        { f: 523.25, t: 0.09, d: 0.11 },
        { f: 659.25, t: 0.18, d: 0.11 },
        { f: 783.99, t: 0.27, d: 0.14 },
        { f: 1046.5, t: 0.38, d: 0.42 },
      ];
      fanfare.forEach((n) => this.playTone(n.f, now + n.t, n.d, 'triangle', 0.22));
      this.playTone(523.25, now + 0.38, 0.42, 'sine', 0.16);
    } else if (streak === 4) {
      // Streak 4 ("Amazing!"): Hyper-boost cascade + glowing major-9th burst
      const cascade = [523.25, 659.25, 783.99, 1046.5, 1174.66, 1318.5];
      cascade.forEach((f, i) => this.playTone(f, now + i * 0.045, 0.32, 'triangle', 0.21));
      [523.25, 783.99, 1174.66, 1567.98].forEach((f) =>
        this.playTone(f, now + 0.27, 0.48, 'sine', 0.14)
      );
    } else {
      // Streak 5+ ("Wonderfullllll!"): Full stadium victory shimmer & high bell fireworks
      const climb = [523.25, 587.33, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0];
      climb.forEach((f, i) => this.playTone(f, now + i * 0.042, 0.38, 'triangle', 0.2));
      [523.25, 659.25, 783.99, 1046.5].forEach((f) =>
        this.playTone(f, now + 0.32, 0.62, 'sine', 0.15)
      );
    }

    // Subtle rocket thruster plasma boost whoosh underneath
    this.playTone(115, now, 0.34, 'triangle', 0.12, 310 + Math.min(streak, 5) * 28);
  }

  public playWrong(wrongStreak = 1): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (wrongStreak <= 1) {
      // Classic TV quiz-show "TET-OOOTTTT!" double buzzer horn SFX
      const blasts = [
        { f1: 392.0, f2: 370.0, t: 0.0, dur: 0.13, peak: 0.26 },
        { f1: 255.0, f2: 185.0, t: 0.145, dur: 0.56, peak: 0.3 },
      ];
      blasts.forEach((b) => {
        const oscA = ctx.createOscillator();
        const oscB = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        const start = now + b.t;

        oscA.type = 'sawtooth';
        oscB.type = 'square';
        oscA.frequency.setValueAtTime(b.f1, start);
        oscA.frequency.exponentialRampToValueAtTime(b.f2, start + b.dur);
        oscB.frequency.setValueAtTime(b.f1 * 1.014, start);
        oscB.frequency.exponentialRampToValueAtTime(b.f2 * 1.014, start + b.dur);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1650, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(b.peak, start + 0.018);
        gain.gain.setValueAtTime(b.peak * 0.85, start + b.dur * 0.68);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + b.dur);

        oscA.connect(filter);
        oscB.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        oscA.start(start);
        oscB.start(start);
        oscA.stop(start + b.dur + 0.03);
        oscB.stop(start + b.dur + 0.03);
      });
    } else {
      // 2+ wrong ("Try again or study more!"): Playful descending wah-wah-waaaah horn SFX
      const sadNotes = [
        { f1: 349.23, f2: 342.0, t: 0.0, dur: 0.16, peak: 0.22 },
        { f1: 329.63, f2: 322.0, t: 0.17, dur: 0.16, peak: 0.22 },
        { f1: 311.13, f2: 304.0, t: 0.34, dur: 0.16, peak: 0.22 },
        { f1: 293.66, f2: 220.0, t: 0.51, dur: 0.52, peak: 0.25 },
      ];
      sadNotes.forEach((n) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        const start = now + n.t;

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(n.f1, start);
        osc.frequency.exponentialRampToValueAtTime(n.f2, start + n.dur);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1150, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(n.peak, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + n.dur);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + n.dur + 0.03);
      });
    }
  }

  public speakText(text: string): void {
    if (!this.sfxEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      if (this.speechTimer !== null) {
        window.clearTimeout(this.speechTimer);
        this.speechTimer = null;
      }
      synth.cancel();
      this.speechTimer = window.setTimeout(() => {
        try {
          const utter = new SpeechSynthesisUtterance(text);
          utter.lang = 'en-US';
          utter.rate = 0.96;
          utter.pitch = 1.05;
          utter.volume = 1.0;
          if (this.cachedVoice) {
            utter.voice = this.cachedVoice;
          }
          synth.speak(utter);
        } catch {
          // Ignore speech synthesis errors cleanly
        }
      }, 45);
    } catch {
      // Ignore speech synthesis errors cleanly
    }
  }

  public playWheelLand(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    this.playTone(587.33, now, 0.2, 'triangle', 0.18);
    this.playTone(880.0, now + 0.07, 0.26, 'sine', 0.2);
  }

  public playLaunch(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(90, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.55);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(880, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.62);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.64);
  }

  public stopChampionsSong(): void {
    if (this.championNodes.length === 0) return;
    for (const osc of this.championNodes) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore already-stopped oscillators
      }
    }
    this.championNodes = [];
  }

  public playArrival(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.stopChampionsSong();
    const now = ctx.currentTime;

    // "We Are the Champions" triumphant chorus melody (F major)
    const melody: Array<{ freq: number; t: number; d: number }> = [
      { freq: 698.46, t: 0.0, d: 0.72 },
      { freq: 659.25, t: 0.74, d: 0.34 },
      { freq: 698.46, t: 1.1, d: 0.34 },
      { freq: 659.25, t: 1.46, d: 0.62 },
      { freq: 523.25, t: 2.12, d: 0.56 },
      { freq: 440.0, t: 2.72, d: 0.36 },
      { freq: 587.33, t: 3.12, d: 0.36 },
      { freq: 440.0, t: 3.52, d: 0.9 },
      { freq: 523.25, t: 4.55, d: 0.34 },
      { freq: 587.33, t: 4.91, d: 0.34 },
      { freq: 698.46, t: 5.28, d: 0.54 },
      { freq: 880.0, t: 5.86, d: 0.44 },
      { freq: 783.99, t: 6.34, d: 0.44 },
      { freq: 698.46, t: 6.82, d: 0.34 },
      { freq: 783.99, t: 7.18, d: 0.34 },
      { freq: 698.46, t: 7.56, d: 1.15 },
    ];

    const chords: Array<{ freqs: number[]; t: number; d: number }> = [
      { freqs: [174.61, 261.63, 349.23], t: 0.0, d: 2.0 },
      { freqs: [130.81, 196.0, 261.63], t: 2.1, d: 1.35 },
      { freqs: [146.83, 220.0, 293.66], t: 3.5, d: 1.0 },
      { freqs: [233.08, 293.66, 349.23], t: 4.55, d: 1.25 },
      { freqs: [130.81, 196.0, 261.63], t: 5.85, d: 1.65 },
      { freqs: [174.61, 261.63, 349.23], t: 7.55, d: 1.25 },
    ];

    melody.forEach((n) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.freq, now + n.t);
      gain.gain.setValueAtTime(0.0001, now + n.t);
      gain.gain.linearRampToValueAtTime(0.22, now + n.t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.04);
      this.championNodes.push(osc);
    });

    chords.forEach((c) => {
      c.freqs.forEach((freq) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + c.t);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(820, now + c.t);
        gain.gain.setValueAtTime(0.0001, now + c.t);
        gain.gain.linearRampToValueAtTime(0.06, now + c.t + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + c.t + c.d);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + c.t);
        osc.stop(now + c.t + c.d + 0.05);
        this.championNodes.push(osc);
      });
    });
  }

  public playSpin(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const ticks = 14;
    for (let i = 0; i < ticks; i++) {
      const t = now + i * i * 0.01;
      this.playTone(500 + i * 32, t, 0.045, 'triangle', 0.11);
    }
  }

  public playClick(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.playTone(660, ctx.currentTime, 0.055, 'sine', 0.09);
  }
}

export const soundEngine = new SpaceSoundEngine();
