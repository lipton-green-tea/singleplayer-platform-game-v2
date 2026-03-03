import Phaser from 'phaser';

const ENEMY_SPEED = 80;

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  private patrolLeft:  number;
  private patrolRight: number;

  constructor(
    scene:       Phaser.Scene,
    x:           number,
    y:           number,
    patrolLeft:  number,
    patrolRight: number,
  ) {
    super(scene, x, y, 'enemy-sheet', 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.patrolLeft  = patrolLeft;
    this.patrolRight = patrolRight;

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCollideWorldBounds(true);
    body.setAllowGravity(true);
    // Start moving right
    body.setVelocityX(ENEMY_SPEED);
    this.setFlipX(false);

    this.play('enemy-walk');
  }

  update(): void {
    const body = this.body as Phaser.Physics.Arcade.Body;

    // Reverse at patrol bounds
    if (this.x <= this.patrolLeft) {
      body.setVelocityX(ENEMY_SPEED);
      this.setFlipX(false);
    } else if (this.x >= this.patrolRight) {
      body.setVelocityX(-ENEMY_SPEED);
      this.setFlipX(true);
    }

    // Also reverse if blocked by a wall mid-patrol
    if (body.blocked.left) {
      body.setVelocityX(ENEMY_SPEED);
      this.setFlipX(false);
    } else if (body.blocked.right) {
      body.setVelocityX(-ENEMY_SPEED);
      this.setFlipX(true);
    }
  }
}
