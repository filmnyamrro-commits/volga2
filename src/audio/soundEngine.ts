// Synthesized Web Audio API cosmic synthwave music & expressive game-show SFX
// Works 100% offline with zero external audio dependencies.

class SpaceSoundEngine {
  private ctx: AudioContext | null = null;
  private musicEnabled = true;
  private sfxEnabled = true;
  private musicTimer: number | null = null;
  private musicMasterGain: GainNode | null = null;
  private isMusicPlaying = false;
  private stepCounter = 0;
  private noiseBuffer: AudioBuffer | null = null;
  private championNodes: AudioScheduledSourceNode[] = [];
  private championGain: GainNode | null = null;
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
    if (!this.noiseBuffer && this.ctx) {
      const length = Math.floor(this.ctx.sampleRate * 0.6);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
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
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-16, ctx.currentTime);
    compressor.ratio.setValueAtTime(3.5, ctx.currentTime);

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.13, ctx.currentTime + 0.9);

    compressor.connect(master);
    master.connect(ctx.destination);
    this.musicMasterGain = master;

    // 4-bar cosmic synthwave progression: Am -> F -> C -> G (118 BPM, 16 steps/bar)
    const progression: Array<{
      bass: number;
      pad: number[];
      arp: number[];
      lead: number[];
    }> = [
      {
        bass: 110.0, // A2
        pad: [220.0, 261.63, 329.63, 392.0], // Am7
        arp: [440.0, 523.25, 659.25, 783.99, 880.0, 659.25, 523.25, 659.25],
        lead: [880.0, 0, 783.99, 659.25],
      },
      {
        bass: 87.31, // F2
        pad: [174.61, 220.0, 261.63, 329.63], // Fmaj7
        arp: [349.23, 440.0, 523.25, 659.25, 698.46, 523.25, 440.0, 523.25],
        lead: [698.46, 0, 659.25, 523.25],
      },
      {
        bass: 130.81, // C3
        pad: [261.63, 329.63, 392.0, 493.88], // Cmaj7
        arp: [523.25, 659.25, 783.99, 987.77, 1046.5, 783.99, 659.25, 783.99],
        lead: [1046.5, 0, 987.77, 783.99],
      },
      {
        bass: 98.0, // G2
        pad: [196.0, 246.94, 293.66, 392.0], // G6
        arp: [392.0, 493.88, 587.33, 783.99, 880.0, 783.99, 587.33, 493.88],
        lead: [783.99, 880.0, 783.99, 659.25],
      },
    ];

    const stepMs = 127; // ~118 BPM 16th-note pulse

    const triggerKick = (when: number) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(138, when);
      osc.frequency.exponentialRampToValueAtTime(44, when + 0.12);

      env.gain.setValueAtTime(0.0001, when);
      env.gain.linearRampToValueAtTime(0.46, when + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, when + 0.19);

      osc.connect(env);
      env.connect(compressor);
      osc.start(when);
      osc.stop(when + 0.21);
    };

    const triggerSnare = (when: number) => {
      if (!this.ctx || !this.noiseBuffer) return;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1950, when);
      filter.Q.setValueAtTime(0.9, when);

      const nEnv = this.ctx.createGain();
      nEnv.gain.setValueAtTime(0.0001, when);
      nEnv.gain.linearRampToValueAtTime(0.22, when + 0.006);
      nEnv.gain.exponentialRampToValueAtTime(0.0001, when + 0.14);

      noise.connect(filter);
      filter.connect(nEnv);
      nEnv.connect(compressor);
      noise.start(when);
      noise.stop(when + 0.16);

      const body = this.ctx.createOscillator();
      const bEnv = this.ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(190, when);
      body.frequency.exponentialRampToValueAtTime(95, when + 0.08);
      bEnv.gain.setValueAtTime(0.16, when);
      bEnv.gain.exponentialRampToValueAtTime(0.0001, when + 0.09);
      body.connect(bEnv);
      bEnv.connect(compressor);
      body.start(when);
      body.stop(when + 0.11);
    };

    const triggerHat = (when: number, accent: boolean) => {
      if (!this.ctx || !this.noiseBuffer) return;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(7600, when);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, when);
      env.gain.linearRampToValueAtTime(accent ? 0.11 : 0.045, when + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, when + (accent ? 0.065 : 0.032));

      noise.connect(filter);
      filter.connect(env);
      env.connect(compressor);
      noise.start(when);
      noise.stop(when + 0.08);
    };

    const triggerBass = (freq: number, when: number, dur: number) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, when);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(820, when);
      filter.frequency.exponentialRampToValueAtTime(210, when + dur);
      filter.Q.setValueAtTime(2.6, when);

      env.gain.setValueAtTime(0.0001, when);
      env.gain.linearRampToValueAtTime(0.24, when + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, when + dur);

      osc.connect(filter);
      filter.connect(env);
      env.connect(compressor);
      osc.start(when);
      osc.stop(when + dur + 0.02);
    };

    const triggerArpPluck = (freq: number, when: number, gainPeak = 0.11) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, when);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, when);
      filter.frequency.exponentialRampToValueAtTime(750, when + 0.22);

      env.gain.setValueAtTime(0.0001, when);
      env.gain.linearRampToValueAtTime(gainPeak, when + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, when + 0.24);

      osc.connect(filter);
      filter.connect(env);
      env.connect(compressor);
      osc.start(when);
      osc.stop(when + 0.26);
    };

    const triggerPadBar = (freqs: number[], when: number) => {
      if (!this.ctx) return;
      freqs.forEach((f, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const env = this.ctx.createGain();

        osc.type = idx % 2 === 0 ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(f, when);
        osc.detune.setValueAtTime(idx % 2 === 0 ? -5 : 5, when);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(520, when);
        filter.frequency.linearRampToValueAtTime(1150, when + 1.0);
        filter.frequency.linearRampToValueAtTime(480, when + 2.0);

        env.gain.setValueAtTime(0.0001, when);
        env.gain.linearRampToValueAtTime(0.055, when + 0.28);
        env.gain.exponentialRampToValueAtTime(0.0001, when + 2.0);

        osc.connect(filter);
        filter.connect(env);
        env.connect(compressor);
        osc.start(when);
        osc.stop(when + 2.05);
      });
    };

    const scheduleStep = () => {
      if (!this.isMusicPlaying || !this.ctx || !this.musicMasterGain) return;
      const now = this.ctx.currentTime + 0.02;
      const stepInBar = this.stepCounter % 16;
      const barIndex = Math.floor(this.stepCounter / 16) % progression.length;
      const chord = progression[barIndex];

      // Lush Synthwave Pad on beat 1 of each bar
      if (stepInBar === 0) {
        triggerPadBar(chord.pad, now);
      }

      // Four-on-the-floor kick + snappy snare on 2 & 4 + syncopated hats
      if (stepInBar % 4 === 0) {
        triggerKick(now);
      }
      if (stepInBar === 4 || stepInBar === 12) {
        triggerSnare(now);
      }
      triggerHat(now, stepInBar % 4 === 2);

      // Driving Octave-Jumping Synth Bassline
      const bassPattern = [1, 0, 2, 1, 0, 2, 1, 0, 1, 0, 2, 1, 0, 2, 1, 2];
      const bassMode = bassPattern[stepInBar];
      if (bassMode > 0) {
        const bassFreq = bassMode === 2 ? chord.bass * 2 : chord.bass;
        triggerBass(bassFreq, now, 0.14);
      }

      // Shimmering 8th-note Space Arpeggio + subtle echo
      if (stepInBar % 2 === 0) {
        const arpNote = chord.arp[(stepInBar / 2) % chord.arp.length];
        triggerArpPluck(arpNote, now, 0.11);
        triggerArpPluck(arpNote, now + 0.19, 0.042);
      }

      // Heroic Star Melody accents on quarter-note beats
      if (stepInBar % 4 === 0) {
        const leadFreq = chord.lead[(stepInBar / 4) % chord.lead.length];
        if (leadFreq > 0) {
          triggerArpPluck(leadFreq, now, 0.095);
        }
      }

      this.stepCounter += 1;
    };

    scheduleStep();
    this.musicTimer = window.setInterval(scheduleStep, stepMs);
  }

  public stopMusic(): void {
    this.isMusicPlaying = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.musicMasterGain && this.ctx) {
      try {
        this.musicMasterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12);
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

  private speakCheer(phrase: string, pitch: number, rate: number, delayMs = 130): void {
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
          const utter = new SpeechSynthesisUtterance(phrase);
          utter.lang = 'en-US';
          utter.rate = rate;
          utter.pitch = pitch;
          utter.volume = 1.0;
          if (this.cachedVoice) {
            utter.voice = this.cachedVoice;
          }
          synth.speak(utter);
        } catch {
          // Ignore speech synthesis errors cleanly
        }
      }, delayMs);
    } catch {
      // Ignore speech synthesis errors cleanly
    }
  }

  public playCorrect(streak = 1): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (streak === 1) {
      // 1 correct ("Wowwww!"): Rising sparkle chime + vocal-like "wah-ooh-wow!" synth sweep
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => this.playTone(f, now + i * 0.055, 0.28, 'sine', 0.2));
      const wowOsc = ctx.createOscillator();
      const wowFilter = ctx.createBiquadFilter();
      const wowGain = ctx.createGain();
      wowOsc.type = 'sawtooth';
      wowOsc.frequency.setValueAtTime(340, now + 0.04);
      wowOsc.frequency.exponentialRampToValueAtTime(640, now + 0.22);
      wowOsc.frequency.exponentialRampToValueAtTime(490, now + 0.48);
      wowFilter.type = 'bandpass';
      wowFilter.Q.setValueAtTime(3.2, now);
      wowFilter.frequency.setValueAtTime(520, now + 0.04);
      wowFilter.frequency.exponentialRampToValueAtTime(1450, now + 0.22);
      wowFilter.frequency.exponentialRampToValueAtTime(720, now + 0.48);
      wowGain.gain.setValueAtTime(0.0001, now + 0.04);
      wowGain.gain.linearRampToValueAtTime(0.16, now + 0.12);
      wowGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
      wowOsc.connect(wowFilter);
      wowFilter.connect(wowGain);
      wowGain.connect(ctx.destination);
      wowOsc.start(now + 0.04);
      wowOsc.stop(now + 0.52);
      this.speakCheer('Wow!', 1.24, 0.84, 140);
    } else if (streak === 2) {
      // 2 correct ("Great!"): Double-sparkle power-up arpeggio + "Great!"
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
      notes.forEach((f, i) => this.playTone(f, now + i * 0.05, 0.3, 'triangle', 0.2));
      this.playTone(1318.5, now + 0.24, 0.34, 'sine', 0.18);
      this.speakCheer('Great!', 1.2, 0.96, 150);
    } else if (streak === 3) {
      // 3 correct ("Good!"): Heroic brass fanfare + "Good!"
      const fanfare = [
        { f: 392.0, t: 0.0, d: 0.11 },
        { f: 523.25, t: 0.09, d: 0.11 },
        { f: 659.25, t: 0.18, d: 0.11 },
        { f: 783.99, t: 0.27, d: 0.14 },
        { f: 1046.5, t: 0.38, d: 0.42 },
      ];
      fanfare.forEach((n) => this.playTone(n.f, now + n.t, n.d, 'triangle', 0.22));
      this.playTone(523.25, now + 0.38, 0.42, 'sine', 0.16);
      this.speakCheer('Good!', 1.18, 0.95, 170);
    } else if (streak === 4) {
      // 4 correct ("Amazingggggg!!!"): Hyper-boost cascade + major-9th burst + "Amazing!"
      const cascade = [523.25, 659.25, 783.99, 1046.5, 1174.66, 1318.5];
      cascade.forEach((f, i) => this.playTone(f, now + i * 0.045, 0.32, 'triangle', 0.21));
      [523.25, 783.99, 1174.66, 1567.98].forEach((f) =>
        this.playTone(f, now + 0.27, 0.48, 'sine', 0.14)
      );
      this.speakCheer('Amazing!', 1.25, 0.88, 170);
    } else {
      // 5+ correct ("Wonderful!!!!!!!"): Full stadium shimmer & bell fireworks + "Wonderful!"
      const climb = [523.25, 587.33, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0];
      climb.forEach((f, i) => this.playTone(f, now + i * 0.042, 0.38, 'triangle', 0.2));
      [523.25, 659.25, 783.99, 1046.5].forEach((f) =>
        this.playTone(f, now + 0.32, 0.62, 'sine', 0.15)
      );
      this.speakCheer('Wonderful!', 1.28, 0.88, 180);
    }

    this.playTone(115, now, 0.34, 'triangle', 0.12, 310 + Math.min(streak, 5) * 28);
  }

  public playWrong(wrongStreak = 1): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (wrongStreak <= 1) {
      // 1 wrong ("Tetotttttt!"): Classic two-tone game-show buzzer ("te-totttttt!")
      const blasts = [
        { f1: 392.0, f2: 365.0, t: 0.0, dur: 0.13, peak: 0.27 },
        { f1: 248.0, f2: 175.0, t: 0.145, dur: 0.68, peak: 0.31 },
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
        oscB.frequency.setValueAtTime(b.f1 * 1.016, start);
        oscB.frequency.exponentialRampToValueAtTime(b.f2 * 1.016, start + b.dur);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1750, start);
        filter.Q.setValueAtTime(2.2, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(b.peak, start + 0.016);
        gain.gain.setValueAtTime(b.peak * 0.86, start + b.dur * 0.7);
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
    } else if (wrongStreak === 2) {
      // 2 wrong ("Try again!"): Gentle two-note descending trombone nudge + "Try again!"
      const notes = [
        { f1: 349.23, f2: 329.63, t: 0.0, dur: 0.16, peak: 0.21 },
        { f1: 293.66, f2: 246.94, t: 0.17, dur: 0.32, peak: 0.23 },
      ];
      notes.forEach((n) => {
        this.playTone(n.f1, now + n.t, n.dur, 'triangle', n.peak, n.f2);
      });
      this.speakCheer('Try again!', 1.05, 0.94, 150);
    } else if (wrongStreak === 3) {
      // 3 wrong ("Study more!"): Three-step descending horn cue + "Study more!"
      const notes = [
        { f1: 349.23, f2: 340.0, t: 0.0, dur: 0.14, peak: 0.21 },
        { f1: 311.13, f2: 302.0, t: 0.15, dur: 0.14, peak: 0.21 },
        { f1: 261.63, f2: 207.65, t: 0.3, dur: 0.38, peak: 0.24 },
      ];
      notes.forEach((n) => {
        this.playTone(n.f1, now + n.t, n.dur, 'sawtooth', n.peak * 0.72, n.f2);
        this.playTone(n.f1, now + n.t, n.dur, 'triangle', n.peak * 0.65, n.f2);
      });
      this.speakCheer('Study more!', 1.02, 0.92, 180);
    } else if (wrongStreak === 4) {
      // 4 wrong ("Study more!!!!!!!!!!"): Dramatic wah-wah-wah-waaaah brass warning + emphatic "Study more!"
      const sadNotes = [
        { f1: 369.99, f2: 358.0, t: 0.0, dur: 0.14, peak: 0.23 },
        { f1: 349.23, f2: 338.0, t: 0.15, dur: 0.14, peak: 0.23 },
        { f1: 329.63, f2: 318.0, t: 0.3, dur: 0.14, peak: 0.24 },
        { f1: 293.66, f2: 196.0, t: 0.45, dur: 0.52, peak: 0.27 },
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
        filter.frequency.setValueAtTime(1350, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(n.peak, start + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + n.dur);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + n.dur + 0.03);
      });
      this.speakCheer('Study more!', 1.18, 0.86, 180);
    } else {
      // 5+ wrong ("Oh whattt? Please study more!"): Quizzical springy slide-up + sad droop + spoken reaction
      this.playTone(260, now, 0.18, 'triangle', 0.22, 620);
      this.playTone(540, now + 0.2, 0.45, 'sawtooth', 0.16, 155);
      this.playTone(540, now + 0.2, 0.45, 'triangle', 0.18, 155);
      this.speakCheer('Oh what? Please study more!', 1.16, 0.88, 200);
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
    if (this.championGain && this.ctx) {
      try {
        this.championGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
      } catch {
        // Ignore fade cleanup error
      }
      this.championGain = null;
    }
    if (this.championNodes.length === 0) return;
    for (const node of this.championNodes) {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes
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

    const out = ctx.createGain();
    out.gain.setValueAtTime(0.85, now);
    out.connect(ctx.destination);
    this.championGain = out;

    // Rich stadium synth chorus ("We Are the Champions" style triumphant melody in F major)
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
      { freq: 698.46, t: 7.56, d: 1.25 },
    ];

    const chords: Array<{ bass: number; freqs: number[]; t: number; d: number }> = [
      { bass: 87.31, freqs: [174.61, 261.63, 349.23], t: 0.0, d: 2.0 },
      { bass: 65.41, freqs: [130.81, 196.0, 261.63], t: 2.1, d: 1.35 },
      { bass: 73.42, freqs: [146.83, 220.0, 293.66], t: 3.5, d: 1.0 },
      { bass: 116.54, freqs: [233.08, 293.66, 349.23], t: 4.55, d: 1.25 },
      { bass: 65.41, freqs: [130.81, 196.0, 261.63], t: 5.85, d: 1.65 },
      { bass: 87.31, freqs: [174.61, 261.63, 349.23], t: 7.55, d: 1.35 },
    ];

    // Layered detuned stadium synth lead
    melody.forEach((n) => {
      [-6, 6].forEach((detuneCents) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = detuneCents < 0 ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(n.freq, now + n.t);
        osc.detune.setValueAtTime(detuneCents, now + n.t);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2200, now + n.t);
        gain.gain.setValueAtTime(0.0001, now + n.t);
        gain.gain.linearRampToValueAtTime(detuneCents < 0 ? 0.16 : 0.075, now + n.t + 0.035);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(now + n.t);
        osc.stop(now + n.t + n.d + 0.04);
        this.championNodes.push(osc);
      });
    });

    // Warm brass chords + punchy bass + stadium drum hits
    chords.forEach((c) => {
      const bassOsc = ctx.createOscillator();
      const bassGain = ctx.createGain();
      bassOsc.type = 'triangle';
      bassOsc.frequency.setValueAtTime(c.bass, now + c.t);
      bassGain.gain.setValueAtTime(0.0001, now + c.t);
      bassGain.gain.linearRampToValueAtTime(0.18, now + c.t + 0.05);
      bassGain.gain.exponentialRampToValueAtTime(0.0001, now + c.t + c.d);
      bassOsc.connect(bassGain);
      bassGain.connect(out);
      bassOsc.start(now + c.t);
      bassOsc.stop(now + c.t + c.d + 0.04);
      this.championNodes.push(bassOsc);

      c.freqs.forEach((freq) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + c.t);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(980, now + c.t);
        gain.gain.setValueAtTime(0.0001, now + c.t);
        gain.gain.linearRampToValueAtTime(0.055, now + c.t + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + c.t + c.d);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(out);
        osc.start(now + c.t);
        osc.stop(now + c.t + c.d + 0.05);
        this.championNodes.push(osc);
      });
    });

    // Celebratory stadium kick & shimmer hits
    [0.0, 2.1, 3.5, 4.55, 5.85, 7.55].forEach((t) => {
      const kick = ctx.createOscillator();
      const kGain = ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(140, now + t);
      kick.frequency.exponentialRampToValueAtTime(42, now + t + 0.14);
      kGain.gain.setValueAtTime(0.0001, now + t);
      kGain.gain.linearRampToValueAtTime(0.28, now + t + 0.01);
      kGain.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.24);
      kick.connect(kGain);
      kGain.connect(out);
      kick.start(now + t);
      kick.stop(now + t + 0.26);
      this.championNodes.push(kick);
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
