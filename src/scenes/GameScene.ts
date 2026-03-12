import Phaser from 'phaser';
import { Player, MAX_LIVES } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { InvestmentBanker } from '../entities/InvestmentBanker';
import { AngryCop } from '../entities/AngryCop';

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
  type: 'banker' | 'cop';
}

const ENEMIES: EnemyDef[] = [
  // Ground patrol - banker
  { x: 350, y: 536, left: 120, right: 650, type: 'banker' },
  // On lower-middle platform - cop
  { x: 380, y: 356, left: 300, right: 490, type: 'cop' },
  // On lower-right platform - banker
  { x: 620, y: 284, left: 560, right: 730, type: 'banker' },
];

// ─── Scene ───────────────────────────────────────────────────────────────────

export class GameScene extends Phaser.Scene {
  private player!:   Player;
  private enemies!:  Phaser.GameObjects.Group;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;

  // HUD
  private heartImages: Phaser.GameObjects.Image[] = [];
  private gameOverGroup!: Phaser.GameObjects.Group;
  private isGameOver = false;
  private keyR!: Phaser.Input.Keyboard.Key;

  constructor() {
    super({ key: 'GameScene' });
  }

  create(): void {
    this.isGameOver = false;

    // Background gradient
    this.cameras.main.setBackgroundColor('#1a1a2e');
    this.createBackground();

    // Level
    this.platforms = this.physics.add.staticGroup();
    this.buildLevel();

    // Player (must be created before enemies for cop AI to reference)
    this.player = new Player(this, 120, 530);
    this.player.onLivesChanged = (lives) => this.updateHUD(lives);
    this.player.onDeath        = ()      => this.triggerGameOver();

    // Enemies
    this.enemies = this.add.group();
    this.spawnEnemies();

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

    // Game-over overlay (hidden until needed)
    this.createGameOverOverlay();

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
      let e: Enemy;
      if (def.type === 'banker') {
        e = new InvestmentBanker(this, def.x, def.y, def.left, def.right);
      } else {
        e = new AngryCop(this, def.x, def.y, def.left, def.right, this.player);
      }
      this.enemies.add(e);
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
