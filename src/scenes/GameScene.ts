import Phaser from 'phaser';
import { Player, MAX_LIVES } from '../entities/Player';
import { Enemy } from '../entities/Enemy';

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
  private platforms!: Phaser.Physics.Arcade.StaticGroup;

  // HUD
  private skateIcons: Phaser.GameObjects.Image[] = [];
  private scoreText!: Phaser.GameObjects.Text;
  private score: number = 0;
  private isGameOver = false;

  constructor() {
    super({ key: 'GameScene' });
  }

  create(): void {
    this.isGameOver = false;
    this.score = 0;

    // Background gradient
    this.cameras.main.setBackgroundColor('#1a1a2e');
    this.createBackground();

    // Level
    this.platforms = this.physics.add.staticGroup();
    this.buildLevel();

    // Enemies
    this.enemies = this.add.group();
    this.spawnEnemies();

    // Player
    this.player = new Player(this, 120, 530);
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
      },
      undefined,
      this,
    );

    // HUD (rendered above game objects)
    this.createHUD();

    // Controls hint
    this.add.text(8, this.scale.height - 22,
      '← → / A D  move   |   ↑ / W / Space  jump (hold = higher, tap twice = double jump)',
      { fontSize: '11px', color: '#aaaaaa' },
    ).setScrollFactor(0).setDepth(100);
  }

  update(_time: number, delta: number): void {
    if (this.isGameOver) {
      return;
    }

    this.player.update(delta);
    this.enemies.getChildren().forEach((e) => (e as Enemy).update());
  }

  addScore(points: number): void {
    this.score += points;
    this.scoreText.setText(`Score: ${this.score}`);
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

  // ─── HUD ─────────────────────────────────────────────────────────────────────

  private createHUD(): void {
    // Score (top left)
    this.scoreText = this.add.text(10, 10, `Score: ${this.score}`, {
      fontSize: '18px',
      color: '#ffff00',
      fontStyle: 'bold',
    })
      .setScrollFactor(0)
      .setDepth(100);

    // Lives label (top right)
    this.add.text(this.scale.width - 150, 10, 'Lives:', {
      fontSize: '14px',
      color: '#ffffff',
    })
      .setScrollFactor(0)
      .setDepth(100);

    // Skate icons for lives (top right, below label)
    this.skateIcons = [];
    for (let i = 0; i < MAX_LIVES; i++) {
      const img = this.add.image(this.scale.width - 140 + i * 25, 35, 'skate')
        .setScrollFactor(0)
        .setDepth(100);
      this.skateIcons.push(img);
    }
  }

  private updateHUD(lives: number): void {
    for (let i = 0; i < this.skateIcons.length; i++) {
      this.skateIcons[i].setVisible(i < lives);
    }
  }

  // ─── Game over ────────────────────────────────────────────────────────────

  private triggerGameOver(): void {
    this.isGameOver = true;
    this.player.setActive(false);
    this.player.setVisible(false);

    // Stop all enemies
    this.enemies.getChildren().forEach((e) => {
      const body = (e as Enemy).body as Phaser.Physics.Arcade.Body;
      body.setVelocity(0, 0);
      body.setAllowGravity(false);
    });

    // Transition to GameOverScene with score
    this.time.delayedCall(500, () => {
      this.scene.start('GameOverScene', { score: this.score });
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
