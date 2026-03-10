import Phaser from 'phaser';

/**
 * MovingPlatform: A platform that oscillates between start and end positions.
 * Used to add dynamic elements to levels.
 */
export class MovingPlatform extends Phaser.Physics.Arcade.Image {
  private startX: number;
  private startY: number;
  private rangeX: number = 0; // max distance to move horizontally
  private rangeY: number = 0; // max distance to move vertically
  private speed: number; // pixels per second
  private time: number = 0; // elapsed time for oscillation

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    texture: string,
    width: number,
    height: number,
    rangeX?: number,
    rangeY?: number,
    speed?: number,
  ) {
    super(scene, x, y, texture);
    scene.add.existing(this);
    scene.physics.add.existing(this, true); // true = static body

    this.startX = x;
    this.startY = y;
    this.rangeX = rangeX || 0;
    this.rangeY = rangeY || 0;
    this.speed = speed || 100;

    // Set up physics
    const body = this.body as Phaser.Physics.Arcade.StaticBody;
    body.setSize(width, height);

    // Set display size to match the defined platform dimensions
    this.setDisplaySize(width, height);
    this.setOrigin(0.5, 0.5);
  }

  update(delta: number): void {
    this.time += (delta / 1000) * this.speed; // delta is in ms, convert to seconds

    // Oscillate using sine wave for smooth motion
    if (this.rangeX > 0) {
      const offsetX = Math.sin(this.time) * this.rangeX;
      this.x = this.startX + offsetX;
    }

    if (this.rangeY > 0) {
      const offsetY = Math.sin(this.time) * this.rangeY;
      this.y = this.startY + offsetY;
    }

    // Update the static body position
    const body = this.body as Phaser.Physics.Arcade.StaticBody;
    body.updateFromGameObject();
  }

  // Reset the platform to its starting state
  reset(): void {
    this.time = 0;
    this.x = this.startX;
    this.y = this.startY;
    const body = this.body as Phaser.Physics.Arcade.StaticBody;
    body.updateFromGameObject();
  }
}
