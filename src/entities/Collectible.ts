import Phaser from 'phaser';

/**
 * Collectible: Pickup item that awards points and triggers particle effects.
 */
export class Collectible extends Phaser.Physics.Arcade.Sprite {
  private bobOffset = 0;
  private bobSpeed = 3; // pixels per second amplitude
  private bobRate = 2; // cycles per second
  private originalY: number;
  private isCollected = false;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'collectible');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.originalY = y;

    // Physics setup
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);

    // Create a simple collectible texture (star or coin)
    this.createTexture(scene);
  }

  private createTexture(scene: Phaser.Scene): void {
    // Check if texture already exists
    if (scene.textures.exists('collectible')) {
      return;
    }

    const g = scene.make.graphics({ x: 0, y: 0 });
    const size = 12;

    // Draw a simple star/coin
    g.fillStyle(0xffdd00);
    g.fillCircle(size / 2, size / 2, size / 2);

    // Add inner highlight
    g.fillStyle(0xffff99);
    g.fillCircle(size / 2, size / 2, size / 3);

    g.generateTexture('collectible', size, size);
    g.destroy();
  }

  update(_time: number, delta: number): void {
    if (this.isCollected) return;

    // Bobbing animation
    this.bobOffset += (this.bobRate * Math.PI * 2 * delta) / 1000;
    const yOffset = Math.sin(this.bobOffset) * this.bobSpeed;
    this.setY(this.originalY + yOffset);

    // Slow rotation
    this.rotation += 0.02;
  }

  /**
   * Collect the item, trigger effects and callback.
   */
  collect(audioManager?: any, audioSounds?: any): void {
    if (this.isCollected) return;

    this.isCollected = true;

    // Play sound effect
    if (audioManager && audioSounds?.pickup) {
      audioManager.playSFX(audioSounds.pickup, 0.7);
    }

    // Create particle burst
    this.createParticleBurst();

    // Destroy after animation
    this.scene.time.delayedCall(200, () => {
      this.destroy();
    });
  }

  private createParticleBurst(): void {
    // Create particle burst effect with simple text objects
    const particleCount = 8;

    for (let i = 0; i < particleCount; i++) {
      const angle = (Math.PI * 2 * i) / particleCount;
      const distance = 80;
      const targetX = this.x + Math.cos(angle) * distance;
      const targetY = this.y + Math.sin(angle) * distance + 50; // gravity

      // Create a small text object as particle
      const particle = this.scene.add.text(this.x, this.y, '✦', {
        fontSize: '12px',
        color: '#ffdd00',
      });

      // Animate it outward and fade
      this.scene.tweens.add({
        targets: particle,
        x: targetX,
        y: targetY,
        alpha: 0,
        scale: 0.5,
        duration: 600,
        ease: 'Quad.Out',
        onComplete: () => {
          particle.destroy();
        },
      });
    }
  }
}
