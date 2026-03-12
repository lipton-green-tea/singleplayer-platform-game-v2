import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';

// ─── Tuning constants ─────────────────────────────────────────────────────────

const PLAYER_W = 22;
const PLAYER_H = 30;

// Horizontal
const MAX_SPEED        = 200;
const ACCEL_GROUND     = 1500;
const ACCEL_AIR        = 800;
const DRAG_GROUND      = 1400;
const DRAG_AIR         = 80;

// Vertical / jump
const JUMP_VEL         = -470;   // first jump
const DBL_JUMP_VEL     = -420;   // second jump
const WALL_JUMP_VX     = 260;
const WALL_JUMP_VY     = -420;
const WALL_SLIDE_SPEED = 80;     // max downward speed while sliding

// Gravity multipliers (additional body gravity on top of world gravity)
// World gravity is set to 600 in game config.
const FALL_EXTRA_G     = 500;    // extra gravity while falling  → total ≈1100
const CUT_JUMP_EXTRA_G = 1300;   // extra gravity on early jump release → total ≈1900

// Timing (milliseconds)
const COYOTE_MS        = 120;
const JUMP_BUFFER_MS   = 150;
const WALL_JUMP_LOCK_MS = 160;   // lock horizontal input after wall jump
const INV_DURATION_MS  = 1500;   // invincibility after taking damage
const INV_FLASH_MS     = 75;     // flash toggle interval

// Damage
const KNOCKBACK_VX     = 280;
const KNOCKBACK_VY     = -220;

const MAX_JUMPS        = 2;
export const MAX_LIVES = 3;

// ─── Types ────────────────────────────────────────────────────────────────────

type AnimKey = 'idle' | 'run' | 'jump' | 'fall' | 'wallslide';

// ─── Player class ─────────────────────────────────────────────────────────────

export class Player extends Phaser.Physics.Arcade.Sprite {
  // Jump / air state
  private jumpsLeft    = MAX_JUMPS;
  private jumpHeld     = false;
  private coyoteTimer  = 0;
  private bufferTimer  = 0;
  private lastJumpTime = 0;  // prevent jump sound spam

  // Previous-frame ground flag (for edge detection)
  private wasGrounded  = false;
  private isGrounded   = false;

  // Wall state
  private wallDir      = 0;   // -1 left, +1 right, 0 none
  private isWallSliding = false;
  private wallLockTimer = 0;  // locks horizontal input briefly after wall jump

  // Damage / lives
  private _lives       = MAX_LIVES;
  private invincible   = false;
  private invTimer     = 0;
  private flashTimer   = 0;
  private currentAnim: AnimKey = 'idle';

  // Audio
  private audioManager: AudioManager | null = null;
  private audioSounds: any = null;

  // Input
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  private keyW!: Phaser.Input.Keyboard.Key;
  private keySpace!: Phaser.Input.Keyboard.Key;

  // Callbacks wired up by the scene
  onLivesChanged?: (lives: number) => void;
  onDeath?: () => void;

  constructor(scene: Phaser.Scene, x: number, y: number, audioManager?: AudioManager, audioSounds?: any) {
    super(scene, x, y, 'player-sheet', 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.audioManager = audioManager || null;
    this.audioSounds = audioSounds || null;

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCollideWorldBounds(true);
    body.setSize(PLAYER_W, PLAYER_H);
    body.setOffset((24 - PLAYER_W) / 2, (32 - PLAYER_H));
    body.setMaxVelocityY(700);

    const kb = scene.input.keyboard!;
    this.cursors   = kb.createCursorKeys();
    this.keyA      = kb.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyD      = kb.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.keyW      = kb.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.keySpace  = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    this.play('idle');
  }

  get lives(): number { return this._lives; }

  // ─── Main update ────────────────────────────────────────────────────────────

  update(delta: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;

    this.updateGroundState(body, delta);
    this.updateWallState(body);
    this.updateJumpBuffer(delta);
    this.tryJump(body);
    this.handleHorizontal(body, delta);
    this.applyVariableGravity(body);
    this.capWallSlideSpeed(body);
    this.tickInvincibility(delta);
    this.updateAnimation(body);
  }

  // ─── Ground / coyote ────────────────────────────────────────────────────────

  private updateGroundState(body: Phaser.Physics.Arcade.Body, delta: number): void {
    this.wasGrounded = this.isGrounded;
    this.isGrounded  = body.blocked.down;

    if (this.isGrounded) {
      this.jumpsLeft   = MAX_JUMPS;
      this.coyoteTimer = COYOTE_MS;   // refreshed every grounded frame
    } else {
      if (this.coyoteTimer > 0) {
        this.coyoteTimer = Math.max(0, this.coyoteTimer - delta);
      }
    }
  }

  // ─── Wall detection ──────────────────────────────────────────────────────────

  private updateWallState(body: Phaser.Physics.Arcade.Body): void {
    if      (body.blocked.left)  this.wallDir = -1;
    else if (body.blocked.right) this.wallDir =  1;
    else                          this.wallDir =  0;

    // Wall slide: pressing into a wall while airborne and moving downward
    const movingIntoWall = (
      (this.wallDir === -1 && (this.cursors.left.isDown  || this.keyA.isDown)) ||
      (this.wallDir ===  1 && (this.cursors.right.isDown || this.keyD.isDown))
    );

    this.isWallSliding =
      this.wallDir !== 0 &&
      !this.isGrounded &&
      body.velocity.y > 0 &&
      movingIntoWall;
  }

  // ─── Jump buffer ─────────────────────────────────────────────────────────────

  private updateJumpBuffer(delta: number): void {
    const justPressed =
      Phaser.Input.Keyboard.JustDown(this.cursors.up)   ||
      Phaser.Input.Keyboard.JustDown(this.keyW)          ||
      Phaser.Input.Keyboard.JustDown(this.keySpace);

    if (justPressed) {
      this.bufferTimer = JUMP_BUFFER_MS;
    } else {
      this.bufferTimer = Math.max(0, this.bufferTimer - delta);
    }

    this.jumpHeld =
      this.cursors.up.isDown ||
      this.keyW.isDown       ||
      this.keySpace.isDown;
  }

  // ─── Jump execution ──────────────────────────────────────────────────────────

  private tryJump(body: Phaser.Physics.Arcade.Body): void {
    if (this.bufferTimer <= 0) return;

    // Priority 1: wall jump (when airborne against a wall)
    if (this.wallDir !== 0 && !this.isGrounded) {
      this.doWallJump(body);
      return;
    }

    // Priority 2: grounded jump OR coyote jump (first jump)
    if (this.isGrounded || this.coyoteTimer > 0) {
      this.executeJump(body, JUMP_VEL);
      this.coyoteTimer = 0;
      return;
    }

    // Priority 3: double jump
    if (this.jumpsLeft > 0) {
      this.executeJump(body, DBL_JUMP_VEL);
    }
  }

  private executeJump(body: Phaser.Physics.Arcade.Body, vel: number): void {
    body.setVelocityY(vel);
    this.jumpsLeft   = Math.max(0, this.jumpsLeft - 1);
    this.bufferTimer = 0;

    // Play jump sound (prevent spam by checking time since last jump)
    const now = this.scene.time.now;
    if (now - this.lastJumpTime > 100 && this.audioManager && this.audioSounds?.jump) {
      this.audioManager.playSFX(this.audioSounds.jump, 0.5);
      this.lastJumpTime = now;
    }
  }

  private doWallJump(body: Phaser.Physics.Arcade.Body): void {
    body.setVelocityY(WALL_JUMP_VY);
    body.setVelocityX(-this.wallDir * WALL_JUMP_VX);

    // Restore 1 double-jump after wall jump
    this.jumpsLeft   = 1;
    this.bufferTimer = 0;
    this.coyoteTimer = 0;
    this.wallLockTimer = WALL_JUMP_LOCK_MS;

    // Face away from the wall we jumped off
    this.setFlipX(this.wallDir === 1);
  }

  // ─── Horizontal movement ─────────────────────────────────────────────────────

  private handleHorizontal(body: Phaser.Physics.Arcade.Body, delta: number): void {
    // Briefly lock horizontal control right after a wall jump so the player
    // can't immediately stick back to the same wall.
    if (this.wallLockTimer > 0) {
      this.wallLockTimer = Math.max(0, this.wallLockTimer - delta);
      return;
    }

    const left  = this.cursors.left.isDown  || this.keyA.isDown;
    const right = this.cursors.right.isDown || this.keyD.isDown;

    const accel = this.isGrounded ? ACCEL_GROUND : ACCEL_AIR;
    const drag  = this.isGrounded ? DRAG_GROUND  : DRAG_AIR;

    if (left && !right) {
      body.setAccelerationX(-accel);
      body.setDragX(0);
      this.setFlipX(true);
    } else if (right && !left) {
      body.setAccelerationX(accel);
      body.setDragX(0);
      this.setFlipX(false);
    } else {
      body.setAccelerationX(0);
      body.setDragX(drag);
    }

    // Hard-clamp to max speed (handles cases where accel overshoots)
    if (Math.abs(body.velocity.x) > MAX_SPEED) {
      body.setVelocityX(Phaser.Math.Clamp(body.velocity.x, -MAX_SPEED, MAX_SPEED));
    }
  }

  // ─── Variable-height gravity ──────────────────────────────────────────────────

  private applyVariableGravity(body: Phaser.Physics.Arcade.Body): void {
    if (this.isWallSliding) {
      // Disable extra gravity; velocity cap in capWallSlideSpeed() handles it
      body.setGravityY(0);
    } else if (body.velocity.y < 0 && !this.jumpHeld) {
      // Rising but jump released early → cut the jump height
      body.setGravityY(CUT_JUMP_EXTRA_G);
    } else if (body.velocity.y > 60) {
      // Falling → snappier descent
      body.setGravityY(FALL_EXTRA_G);
    } else {
      body.setGravityY(0);
    }
  }

  private capWallSlideSpeed(body: Phaser.Physics.Arcade.Body): void {
    if (this.isWallSliding && body.velocity.y > WALL_SLIDE_SPEED) {
      body.setVelocityY(WALL_SLIDE_SPEED);
    }
  }

  // ─── Invincibility flash ─────────────────────────────────────────────────────

  private tickInvincibility(delta: number): void {
    if (!this.invincible) return;

    this.invTimer   -= delta;
    this.flashTimer -= delta;

    if (this.flashTimer <= 0) {
      this.setVisible(!this.visible);
      this.flashTimer = INV_FLASH_MS;
    }

    if (this.invTimer <= 0) {
      this.invincible = false;
      this.setVisible(true);
      this.setAlpha(1);
    }
  }

  // ─── Animation state machine ──────────────────────────────────────────────────

  private updateAnimation(body: Phaser.Physics.Arcade.Body): void {
    let next: AnimKey;

    if (this.isWallSliding) {
      next = 'wallslide';
    } else if (!this.isGrounded && body.velocity.y < -10) {
      next = 'jump';
    } else if (!this.isGrounded && body.velocity.y > 10) {
      next = 'fall';
    } else if (Math.abs(body.velocity.x) > 15) {
      next = 'run';
    } else {
      next = 'idle';
    }

    if (next !== this.currentAnim) {
      this.currentAnim = next;
      this.play(next, true);
    }

    // Wall slide: always face away from the wall
    if (this.isWallSliding) {
      this.setFlipX(this.wallDir === 1);
    }

    // Squash & stretch scale for juiciness
    if (!this.wasGrounded && this.isGrounded) {
      // Landing squash
      this.setScale(1.3, 0.7);
      this.scene.tweens.add({
        targets: this,
        scaleX: 1, scaleY: 1,
        duration: 120,
        ease: 'Back.Out',
      });
    }
  }

  // ─── Take damage (called by scene overlap handler) ────────────────────────────

  takeDamage(enemyX: number): void {
    if (this.invincible) return;

    this._lives--;
    this.onLivesChanged?.(this._lives);

    // Knockback away from the enemy
    const body = this.body as Phaser.Physics.Arcade.Body;
    const dir  = this.x >= enemyX ? 1 : -1;
    body.setVelocity(dir * KNOCKBACK_VX, KNOCKBACK_VY);

    // Start invincibility + play hurt flash
    this.invincible  = true;
    this.invTimer    = INV_DURATION_MS;
    this.flashTimer  = INV_FLASH_MS;
    this.play('hurt', true);
    this.currentAnim = 'idle';   // reset so next state triggers properly

    // Enhanced damage shake with multiple pulses
    const camera = this.scene.cameras.main;
    const shakeDuration = 200;
    const shakeIntensity = 0.012;

    // Initial strong shake
    camera.shake(shakeDuration, shakeIntensity);

    // Secondary lighter shake for juice
    this.scene.time.delayedCall(100, () => {
      camera.shake(100, shakeIntensity * 0.5);
    });

    if (this._lives <= 0) {
      this.onDeath?.();
    }
  }
}
