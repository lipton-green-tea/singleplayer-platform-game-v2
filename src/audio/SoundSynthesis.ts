/**
 * SoundSynthesis: Generate simple sound effects using Web Audio API.
 * Creates AudioBuffer objects that can be used with Phaser's sound system.
 */

interface OscillatorConfig {
  frequency: number;
  duration: number;
  type?: OscillatorType;
  volume?: number;
  frequencyChange?: number; // frequency change per second (for sweep effects)
}

export class SoundSynthesis {
  private audioContext: AudioContext;
  private sampleRate: number;

  constructor() {
    // Create or get existing audio context
    const audioContextClass = (window as any).AudioContext || (window as any).webkitAudioContext;
    this.audioContext = new audioContextClass();
    this.sampleRate = this.audioContext.sampleRate;
  }

  /**
   * Generate a jump sound (ascending pitch).
   */
  generateJumpSound(): AudioBuffer {
    const config: OscillatorConfig = {
      frequency: 200,
      duration: 0.15,
      type: 'sine',
      volume: 0.3,
      frequencyChange: 300, // pitch goes up
    };
    return this.generateTone(config);
  }

  /**
   * Generate a pickup/collectible chime sound.
   */
  generatePickupSound(): AudioBuffer {
    const duration = 0.2;
    const buffer = this.audioContext.createBuffer(1, this.sampleRate * duration, this.sampleRate);
    const data = buffer.getChannelData(0);

    // Simple ascending notes with harmonic shimmer
    const notes = [523, 659, 784]; // C, E, G (major chord)
    const noteDuration = duration / notes.length;

    for (let note of notes) {
      const startSample = Math.floor(notes.indexOf(note) * noteDuration * this.sampleRate);
      const samples = Math.floor(noteDuration * this.sampleRate);

      for (let i = 0; i < samples; i++) {
        const t = i / this.sampleRate;
        const envelope = Math.max(0, 1 - (t / noteDuration));
        const phase = (2 * Math.PI * note * t) % (2 * Math.PI);
        data[startSample + i] = Math.sin(phase) * 0.2 * envelope;
      }
    }

    return buffer;
  }

  /**
   * Generate an enemy contact/hit sound.
   */
  generateHitSound(): AudioBuffer {
    const duration = 0.1;
    const buffer = this.audioContext.createBuffer(1, this.sampleRate * duration, this.sampleRate);
    const data = buffer.getChannelData(0);

    // Descending pitch (bass drop effect)
    const config: OscillatorConfig = {
      frequency: 400,
      duration,
      type: 'square',
      volume: 0.4,
      frequencyChange: -300, // pitch goes down
    };

    for (let i = 0; i < data.length; i++) {
      const t = i / this.sampleRate;
      const envelope = Math.max(0, 1 - (t / duration));
      const freq = config.frequency + (config.frequencyChange || 0) * t;
      const phase = (2 * Math.PI * freq * t) % (2 * Math.PI);

      // Square wave approximation
      data[i] = (Math.sin(phase) > 0 ? 1 : -1) * (config.volume || 0.5) * envelope;
    }

    return buffer;
  }

  /**
   * Generate a game over sound (descending sad melody).
   */
  generateGameOverSound(): AudioBuffer {
    const duration = 0.6;
    const buffer = this.audioContext.createBuffer(1, this.sampleRate * duration, this.sampleRate);
    const data = buffer.getChannelData(0);

    // Three descending notes
    const notes = [
      { freq: 440, start: 0.0, end: 0.2 },
      { freq: 392, start: 0.2, end: 0.4 },
      { freq: 330, start: 0.4, end: 0.6 },
    ];

    for (let note of notes) {
      const startSample = Math.floor(note.start * this.sampleRate);
      const endSample = Math.floor(note.end * this.sampleRate);
      const noteDuration = note.end - note.start;

      for (let i = startSample; i < endSample; i++) {
        const t = (i - startSample) / this.sampleRate;
        const envelope = Math.max(0, 1 - (t / noteDuration));
        const phase = (2 * Math.PI * note.freq * t) % (2 * Math.PI);
        data[i] = Math.sin(phase) * 0.3 * envelope;
      }
    }

    return buffer;
  }

  /**
   * Generate a simple background music loop (8-bar progression).
   * Returns a longer buffer suitable for looping.
   */
  generateBackgroundMusic(): AudioBuffer {
    const bpm = 90;
    const beatDuration = (60 / bpm) / 4; // sixteenth note
    const loopDuration = beatDuration * 32; // 2-bar loop
    const buffer = this.audioContext.createBuffer(1, Math.floor(this.sampleRate * loopDuration), this.sampleRate);
    const data = buffer.getChannelData(0);

    // Simple lo-fi progression: C-Am-F-G (chords)
    const progression = [
      { notes: [261.63, 328.63, 392.00], duration: beatDuration * 8 }, // C major
      { notes: [220.00, 293.33, 329.63], duration: beatDuration * 8 }, // A minor
      { notes: [349.23, 440.00, 523.25], duration: beatDuration * 8 }, // F major
      { notes: [392.00, 493.88, 587.33], duration: beatDuration * 8 }, // G major
    ];

    let sampleIndex = 0;

    for (let chord of progression) {
      const samples = Math.floor(chord.duration * this.sampleRate);

      for (let i = 0; i < samples; i++) {
        const t = (sampleIndex + i) / this.sampleRate;
        const envelope = 0.7; // steady volume for background
        let sample = 0;

        // Add all notes in the chord
        for (let freq of chord.notes) {
          const phase = (2 * Math.PI * freq * t) % (2 * Math.PI);
          sample += Math.sin(phase) * 0.1;
        }

        // Add low-frequency bass
        const bassFreq = chord.notes[0] / 2;
        const bassPhase = (2 * Math.PI * bassFreq * t) % (2 * Math.PI);
        sample += Math.sin(bassPhase) * 0.1;

        data[sampleIndex + i] = sample * envelope * 0.5;
      }

      sampleIndex += samples;
    }

    return buffer;
  }

  /**
   * Generic tone generator.
   */
  private generateTone(config: OscillatorConfig): AudioBuffer {
    const samples = Math.floor(this.sampleRate * config.duration);
    const buffer = this.audioContext.createBuffer(1, samples, this.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < samples; i++) {
      const t = i / this.sampleRate;

      // Envelope: fade in and out
      const envelope = Math.sin((t / config.duration) * Math.PI);

      // Frequency sweep if specified
      const freq = config.frequency + (config.frequencyChange || 0) * t;

      // Generate waveform
      const phase = (2 * Math.PI * freq * t) % (2 * Math.PI);
      let wave: number;

      switch (config.type || 'sine') {
        case 'sine':
          wave = Math.sin(phase);
          break;
        case 'square':
          wave = Math.sin(phase) > 0 ? 1 : -1;
          break;
        case 'sawtooth':
          wave = (2 * (phase / (2 * Math.PI))) - 1;
          break;
        default:
          wave = Math.sin(phase);
      }

      data[i] = wave * (config.volume || 1) * envelope;
    }

    return buffer;
  }
}
