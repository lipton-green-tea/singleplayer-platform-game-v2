import Phaser from 'phaser';
import { Player, MAX_LIVES } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { Collectible } from '../entities/Collectible';
import { AudioManager } from '../audio/AudioManager';

// ─── Level layout helpers ─────────────────────────────────────────────────────

interface PlatformDef {
  x: number; y: number;
  w: number; h: number;
  tile?: 'platform-tile' | 'ground-tile';
}

// All x/y are TOP-LEFT corners.  World is 800 × 600.
const PLATFORMS: PlatformDef[] = [
  // Ground
  { x:   0, y: 568, w: 800, h: 32, tile: 'ground-tile'   },

  // Lower platforms
  { x:  50, y: 460, w: 200, h: 16, tile: 'platform-tile' },
  { x: 300, y: 388, w: 200, h: 16, tile: 'platform-tile' },
  { x: 560, y: 316, w: 200, h: 16, tile: 'platform-tile' },

  // Upper platforms
  { x:  80, y: 244, w: 140, h: 16, tile: 'platform-tile' },
  { x: 330, y: 172, w: 140, h: 16, tile: 'platform-tile' },
  { x: 560, y: 172, w: 100, h: 16, tile: 'platform-tile' },

  // Tall wall block (great for wall-jumping practice)
  { x: 744, y: 316, w: 16,  h: 252, tile: 'platform-tile' },

  // Small step connecting lower-left → upper-left
  { x: 200, y: 352, w:  80, h: 16, tile: 'platform-tile' },
];

interface EnemyDef {
  x: number; y: number;
  left: number; right: number;
}

const ENEMIES: EnemyDef[] = [
  // Ground patrol
  { x: 350, y: 536, left: 120, right: 650 },
  // On lower-middle platform (y=388 → feet at 388-28=360)
  { x: 380, y: 356, left: 300, right: 490 },
  // On lower-right platform  (y=316 → feet at 316-28=288)
  { x: 620, y: 284, left: 560, right: 730 },
];

// ─── Scene ───────────────────────────────────────────────────────────────────

export class GameScene extends Phaser.Scene {
  private player!:   Player;
  private enemies!:  Phaser.GameObjects.Group;
  private collectibles!: Phaser.GameObjects.Group;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private audioManager!: AudioManager;

  // HUD
  private heartImages: Phaser.GameObjects.Image[] = [];
  private gameOverGroup!: Phaser.GameObjects.Group;
  private isGameOver = false;
  private keyR!: Phaser.Input.Keyboard.Key;

  // Camera follow
  private cameraLeadX = 0;
  private cameraLeadY = 0;
  private cameraFollowSpeed = 0.1;

  constructor() {
    super({ key: 'GameScene' });
  }

  create(): void {
    this.isGameOver = false;

    // Get audio manager and sounds from registry
    this.audioManager = this.registry.get('audioManager');
    const audioSounds = this.registry.get('audioSounds');

    // Background gradient
    this.cameras.main.setBackgroundColor('#1a1a2e');
    this.createBackground();

    // Level
    this.platforms = this.physics.add.staticGroup();
    this.buildLevel();

    // Enemies
    this.enemies = this.add.group();
    this.spawnEnemies();

    // Collectibles
    this.collectibles = this.add.group();
    this.spawnCollectibles();

    // Player
    this.player = new Player(this, 120, 530, this.audioManager, audioSounds);
    this.player.onLivesChanged = (lives) => this.updateHUD(lives);
    this.player.onDeath        = ()      => this.triggerGameOver();

    // Colliders
    this.physics.add.collider(this.player,  this.platforms);
    this.physics.add.collider(this.enemies, this.platforms);

    // Player ↔ enemy overlap → damage
    this.physics.add.overlap(
      this.player,
      this.enemies,
      (_p, enemy) => {
        this.player.takeDamage((enemy as Enemy).x);
        this.audioManager.playSFX(audioSounds.hit, 0.6);
      },
      undefined,
      this,
    );

    // Player ↔ collectible overlap → pickup
    this.physics.add.overlap(
      this.player,
      this.collectibles,
      (_p, collectible) => {
        (collectible as Collectible).collect(this.audioManager, audioSounds);
      },
      undefined,
      this,
    );

    // Setup camera follow with lead
    this.cameras.main.startFollow(this.player);
    this.cameras.main.setBounds(0, 0, 800, 600);

    // HUD (rendered above game objects)
    this.createHUD();

    // Game-over overlay (hidden until needed)
    this.createGameOverOverlay();

    // Start background music
    this.audioManager.playMusic(audioSounds.bgm, 0.3);

    // Restart key
    this.keyR = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.R);

    // Controls hint
    this.add.text(8, this.scale.height - 22,
      '← → / A D  move   |   ↑ / W / Space  jump (hold = higher, tap twice = double jump)   |   R  restart',
      { fontSize: '11px', color: '#aaaaaa' },
    ).setScrollFactor(0).setDepth(100);
  }

  update(_time: number, delta: number): void {
    if (this.isGameOver) {
      if (Phaser.Input.Keyboard.JustDown(this.keyR)) {
        this.scene.restart();
      }
      return;
    }

    this.player.update(delta);
    this.enemies.getChildren().forEach((e) => (e as Enemy).update());
    this.collectibles.getChildren().forEach((c) => (c as Collectible).update(_time, delta));

    // Update camera follow with lead based on player velocity
    this.updateCameraFollow();
  }

  /**
   * Update camera follow with lead in direction of movement.
   */
  private updateCameraFollow(): void {
    const playerBody = this.player.body as Phaser.Physics.Arcade.Body;
    const playerVelX = playerBody.velocity.x;

    // Lead amount: follow player's horizontal velocity to lead ahead
    const leadDistance = 80;
    const targetLeadX = (playerVelX > 20) ? leadDistance : (playerVelX < -20) ? -leadDistance : 0;

    // Smoothly interpolate camera lead
    this.cameraLeadX += (targetLeadX - this.cameraLeadX) * this.cameraFollowSpeed;

    // Apply lead to camera
    const camera = this.cameras.main;
    const targetX = this.player.x + this.cameraLeadX;

    // Clamp camera to world bounds
    const clampedX = Phaser.Math.Clamp(
      targetX - camera.width / 2,
      0,
      800 - camera.width,
    );

    camera.setScroll(clampedX, 0);
  }

  // ─── Level building ──────────────────────────────────────────────────────────

  private buildLevel(): void {
    for (const def of PLATFORMS) {
      const tileKey = def.tile ?? 'platform-tile';
      const tileW   = 16;
      const tileH   = def.h;

      // Tile the texture across the platform width
      const tilesX = Math.ceil(def.w / tileW);
      for (let i = 0; i < tilesX; i++) {
        const tx = def.x + i * tileW + tileW / 2;
        const ty = def.y + tileH / 2;
        const actualW = (i === tilesX - 1) ? def.w - i * tileW : tileW;
        const tile = this.platforms
          .create(tx, ty, tileKey) as Phaser.Physics.Arcade.Image;
        tile.setDisplaySize(actualW, tileH).refreshBody();
      }
    }
  }

  // ─── Enemy spawning ───────────────────────────────────────────────────────────

  private spawnEnemies(): void {
    for (const def of ENEMIES) {
      const e = new Enemy(this, def.x, def.y, def.left, def.right);
      this.enemies.add(e);
    }
  }

  // ─── Collectible spawning ─────────────────────────────────────────────────────

  private spawnCollectibles(): void {
    // Place collectibles on platforms throughout the level
    const positions = [
      { x: 150, y: 420 },   // Lower-left platform
      { x: 400, y: 348 },   // Lower-middle platform
      { x: 650, y: 276 },   // Lower-right platform
      { x: 150, y: 200 },   // Upper-left platform
      { x: 400, y: 120 },   // Upper-middle platform
      { x: 620, y: 120 },   // Upper-right platform
    ];

    for (const pos of positions) {
      const c = new Collectible(this, pos.x, pos.y);
      this.collectibles.add(c);
    }
  }

  // ─── HUD ─────────────────────────────────────────────────────────────────────

  private createHUD(): void {
    this.add.text(10, 10, 'Lives', {
      fontSize: '14px',
      color: '#ffffff',
    }).setScrollFactor(0).setDepth(100);

    this.heartImages = [];
    for (let i = 0; i < MAX_LIVES; i++) {
      const img = this.add.image(76 + i * 22, 18, 'heart')
        .setScrollFactor(0)
        .setDepth(100);
      this.heartImages.push(img);
    }
  }

  private updateHUD(lives: number): void {
    for (let i = 0; i < this.heartImages.length; i++) {
      this.heartImages[i].setVisible(i < lives);
    }
  }

  // ─── Game over overlay ────────────────────────────────────────────────────────

  private createGameOverOverlay(): void {
    this.gameOverGroup = this.add.group();

    const cx = this.scale.width  / 2;
    const cy = this.scale.height / 2;

    const bg = this.add.rectangle(cx, cy, 360, 180, 0x000000, 0.75)
      .setScrollFactor(0).setDepth(200);

    const title = this.add.text(cx, cy - 40, 'GAME OVER', {
      fontSize: '40px',
      color: '#ff4444',
      fontStyle: 'bold',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(201);

    const sub = this.add.text(cx, cy + 20, 'Press  R  to restart', {
      fontSize: '20px',
      color: '#ffffff',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(201);

    this.gameOverGroup.addMultiple([bg, title, sub]);
    this.gameOverGroup.setVisible(false);
  }

  private triggerGameOver(): void {
    this.isGameOver = true;
    this.player.setActive(false);
    this.player.setVisible(false);
    this.gameOverGroup.setVisible(true);

    // Stop background music and play game over sound
    const audioSounds = this.registry.get('audioSounds');
    this.audioManager.stopMusic(500);
    this.audioManager.playSFX(audioSounds.gameover, 0.8);

    // Stop all enemies
    this.enemies.getChildren().forEach((e) => {
      const body = (e as Enemy).body as Phaser.Physics.Arcade.Body;
      body.setVelocity(0, 0);
      body.setAllowGravity(false);
    });
  }

  // ─── Decorative background ────────────────────────────────────────────────────

  private createBackground(): void {
    // Starfield (simple dots)
    const g = this.add.graphics().setDepth(-10);
    g.fillStyle(0xffffff, 0.6);
    const rng = new Phaser.Math.RandomDataGenerator(['seed42']);
    for (let i = 0; i < 80; i++) {
      const sx = rng.between(0, 800);
      const sy = rng.between(0, 560);
      g.fillRect(sx, sy, rng.pick([1, 1, 1, 2]), rng.pick([1, 1, 1, 2]));
    }

    // Distant "city" silhouette
    g.fillStyle(0x22223a);
    for (let bx = 0; bx < 800; bx += 30 + Math.floor(Math.random() * 20)) {
      const bh = 40 + Math.floor(Math.random() * 100);
      g.fillRect(bx, 568 - bh, 20 + Math.floor(Math.random() * 15), bh);
    }
  }
}
