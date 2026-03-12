import Phaser from 'phaser';
import { Enemy } from './Enemy';

const BANKER_SPEED = 70;  // Slightly slower than the cop

export class InvestmentBanker extends Enemy {
  private patrolLeft: number;
  private patrolRight: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    patrolLeft: number,
    patrolRight: number,
  ) {
    super(scene, x, y, 'banker-sheet', 0);

    this.patrolLeft = patrolLeft;
    this.patrolRight = patrolRight;

    const body = this.body as Phaser.Physics.Arcade.Body;
    // Start moving right
    body.setVelocityX(BANKER_SPEED);
    this.setFlipX(false);

    this.play('banker-walk');
  }

  update(): void {
    const body = this.body as Phaser.Physics.Arcade.Body;

    // Reverse at patrol bounds
    if (this.x <= this.patrolLeft) {
      body.setVelocityX(BANKER_SPEED);
      this.setFlipX(false);
    } else if (this.x >= this.patrolRight) {
      body.setVelocityX(-BANKER_SPEED);
      this.setFlipX(true);
    }

    // Also reverse if blocked by a wall mid-patrol
    if (body.blocked.left) {
      body.setVelocityX(BANKER_SPEED);
      this.setFlipX(false);
    } else if (body.blocked.right) {
      body.setVelocityX(-BANKER_SPEED);
      this.setFlipX(true);
    }
  }
}
