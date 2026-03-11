import Phaser from 'phaser';

// ─── Floating Text UI element ─────────────────────────────────────────────────

export class FloatingText extends Phaser.GameObjects.Text {
  private lifetime = 0;
  private maxLifetime = 800; // milliseconds

  constructor(scene: Phaser.Scene, x: number, y: number, text: string) {
    super(scene, x, y, text, {
      fontSize: '18px',
      color: '#ffff00',
      fontStyle: 'bold',
      shadow: {
        offsetX: 1,
        offsetY: 1,
        color: '#000000',
        blur: 0,
        fill: true,
      },
    });

    scene.add.existing(this);
    this.setDepth(50);
    this.setOrigin(0.5);
  }

  update(delta: number): void {
    this.lifetime += delta;
    const progress = this.lifetime / this.maxLifetime;

    // Fade out
    this.setAlpha(Math.max(0, 1 - progress));

    // Float upward
    this.y -= 0.5;

    // Remove when done
    if (this.lifetime >= this.maxLifetime) {
      this.destroy();
    }
  }

  isAlive(): boolean {
    return this.lifetime < this.maxLifetime;
  }
}
