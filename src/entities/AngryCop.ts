import Phaser from 'phaser';
import { Enemy } from './Enemy';
import { Player } from './Player';

const COP_PATROL_SPEED = 90;
const COP_CHASE_SPEED = 150;
const CHASE_RANGE = 200;  // Distance at which cop starts chasing

export class AngryCop extends Enemy {
  private patrolLeft: number;
  private patrolRight: number;
  private player: Player;
  private isChasing = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    patrolLeft: number,
    patrolRight: number,
    player: Player,
  ) {
    super(scene, x, y, 'cop-sheet', 0);

    this.patrolLeft = patrolLeft;
    this.patrolRight = patrolRight;
    this.player = player;

    const body = this.body as Phaser.Physics.Arcade.Body;
    // Start moving right
    body.setVelocityX(COP_PATROL_SPEED);
    this.setFlipX(false);

    this.play('cop-walk');
  }

  update(): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    const distToPlayer = Phaser.Math.Distance.Between(
      this.x, this.y,
      this.player.x, this.player.y,
    );

    // Determine if should chase
    this.isChasing = distToPlayer < CHASE_RANGE;

    if (this.isChasing) {
      // Chase mode: move toward player
      const direction = this.player.x > this.x ? 1 : -1;
      body.setVelocityX(direction * COP_CHASE_SPEED);
      this.setFlipX(direction < 0);
    } else {
      // Patrol mode
      const speed = COP_PATROL_SPEED;

      // Reverse at patrol bounds
      if (this.x <= this.patrolLeft) {
        body.setVelocityX(speed);
        this.setFlipX(false);
      } else if (this.x >= this.patrolRight) {
        body.setVelocityX(-speed);
        this.setFlipX(true);
      }

      // Also reverse if blocked by a wall mid-patrol
      if (body.blocked.left) {
        body.setVelocityX(speed);
        this.setFlipX(false);
      } else if (body.blocked.right) {
        body.setVelocityX(-speed);
        this.setFlipX(true);
      }
    }
  }
}
