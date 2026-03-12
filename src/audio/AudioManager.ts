import Phaser from 'phaser';

/**
 * AudioManager: Handles all sound effects and background music.
 * Uses synthesized audio via Web Audio API.
 */
export class AudioManager {
  private scene: Phaser.Scene;
  private audioContext: AudioContext;
  private sources: Map<string, AudioBufferSourceNode> = new Map();
  private backgroundMusicGain: GainNode | null = null;
  private backgroundMusicSource: AudioBufferSourceNode | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const audioContextClass = (window as any).AudioContext || (window as any).webkitAudioContext;
    this.audioContext = new audioContextClass();
  }

  /**
   * Play a synthesized sound effect.
   */
  playSFX(buffer: AudioBuffer, volume: number = 0.5): void {
    try {
      const source = this.audioContext.createBufferSource();
      source.buffer = buffer;

      const gainNode = this.audioContext.createGain();
      gainNode.gain.value = Phaser.Math.Clamp(volume, 0, 1);

      source.connect(gainNode);
      gainNode.connect(this.audioContext.destination);

      source.start(0);
    } catch (e) {
      console.error('Error playing SFX:', e);
    }
  }

  /**
   * Play background music with loop.
   */
  playMusic(buffer: AudioBuffer, volume: number = 0.3): void {
    // Stop existing music if any
    this.stopMusic(0);

    try {
      const source = this.audioContext.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const gainNode = this.audioContext.createGain();
      gainNode.gain.value = Phaser.Math.Clamp(volume, 0, 1);

      source.connect(gainNode);
      gainNode.connect(this.audioContext.destination);

      source.start(0);

      this.backgroundMusicSource = source;
      this.backgroundMusicGain = gainNode;
    } catch (e) {
      console.error('Error playing music:', e);
    }
  }

  /**
   * Stop background music with optional fade out.
   */
  stopMusic(fadeDuration: number = 0): void {
    if (this.backgroundMusicSource && this.backgroundMusicGain) {
      if (fadeDuration > 0) {
        this.backgroundMusicGain.gain.setTargetAtTime(0, this.audioContext.currentTime, 0.1);
        this.scene.time.delayedCall(fadeDuration, () => {
          try {
            this.backgroundMusicSource?.stop();
          } catch (e) {
            // Already stopped
          }
        });
      } else {
        try {
          this.backgroundMusicSource.stop();
        } catch (e) {
          // Already stopped
        }
      }
      this.backgroundMusicSource = null;
      this.backgroundMusicGain = null;
    }
  }

  /**
   * Set background music volume.
   */
  setMusicVolume(volume: number): void {
    if (this.backgroundMusicGain) {
      this.backgroundMusicGain.gain.value = Phaser.Math.Clamp(volume, 0, 1);
    }
  }
}
