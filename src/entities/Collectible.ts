import Phaser from 'phaser';

// ─── Types ────────────────────────────────────────────────────────────────────

export type CollectibleType = 'bagel' | 'chopped-cheese';

// ─── Base Collectible class ───────────────────────────────────────────────────

export abstract class Collectible extends Phaser.Physics.Arcade.Sprite {
  abstract type: CollectibleType;
  abstract points: number;

  // Callback when collected (scene will wire this up)
  onCollected?: (points: number) => void;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'placeholder');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);
  }

  // Called when player overlaps with this collectible
  collect(): void {
    this.onCollected?.(this.points);
    this.destroy();
  }

  abstract setupAppearance(): void;
  abstract update(): void;
}

// ─── Bagel (common, 10 points) ────────────────────────────────────────────────

export class Bagel extends Collectible {
  type: CollectibleType = 'bagel';
  points = 10;

  private rotation_speed = 2;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y);
    this.setupAppearance();
  }

  setupAppearance(): void {
    // Brown/tan circle for bagel
    const graphics = this.scene.make.graphics({ x: 0, y: 0, add: false });
    graphics.fillStyle(0xc17638, 1);
    graphics.fillCircle(6, 6, 6);
    graphics.generateTexture('bagel-texture', 12, 12);
    graphics.destroy();

    this.setTexture('bagel-texture');
    this.setScale(1);
    this.setDisplaySize(12, 12);
    this.setTint(0xc17638);
  }

  update(): void {
    // Spinning animation
    this.rotation += this.rotation_speed * 0.005;
  }
}

// ─── Chopped Cheese (rare, 25 points) ─────────────────────────────────────────

export class ChoppedCheese extends Collectible {
  type: CollectibleType = 'chopped-cheese';
  points = 25;

  private bob_offset = 0;
  private bob_speed = 2;
  private originalY: number;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y);
    this.originalY = y;
    this.setupAppearance();
  }

  setupAppearance(): void {
    // Orange/yellow square for cheese
    const graphics = this.scene.make.graphics({ x: 0, y: 0, add: false });
    graphics.fillStyle(0xffb84d, 1);
    graphics.fillRect(0, 0, 14, 14);
    graphics.generateTexture('cheese-texture', 14, 14);
    graphics.destroy();

    this.setTexture('cheese-texture');
    this.setScale(1.2);
    this.setDisplaySize(16, 16);
  }

  update(): void {
    // Gentle bobbing animation (oscillate around original Y)
    this.bob_offset += this.bob_speed * 0.01;
    const bob_y = Math.sin(this.bob_offset) * 3;
    this.y = this.originalY + bob_y;
  }
}
