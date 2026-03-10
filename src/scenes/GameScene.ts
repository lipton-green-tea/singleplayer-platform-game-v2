import Phaser from 'phaser';
import { Player, MAX_LIVES } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { MovingPlatform } from '../entities/MovingPlatform';
import { LevelManager, LevelData } from '../levels/LevelManager';

// ─── Scene ───────────────────────────────────────────────────────────────────

export class GameScene extends Phaser.Scene {
  private player!: Player;
  private enemies!: Phaser.GameObjects.Group;
  private platforms!: Phaser.Physics.Arcade.StaticGroup;
  private movingPlatforms: MovingPlatform[] = [];

  // Level management
  private currentLevel!: LevelData;
  private currentLevelName: string = 'level-1';

  // HUD
  private heartImages: Phaser.GameObjects.Image[] = [];
  private gameOverGroup!: Phaser.GameObjects.Group;
  private levelCompleteGroup!: Phaser.GameObjects.Group;
  private isGameOver = false;
  private levelComplete = false;
  private keyR!: Phaser.Input.Keyboard.Key;
  private keyN!: Phaser.Input.Keyboard.Key;

  constructor() {
    super({ key: 'GameScene' });
  }

  init(data: { levelName?: string }): void {
    // Allow passing in a level name on scene initialization
    if (data?.levelName) {
      this.currentLevelName = data.levelName;
    }
  }

  create(): void {
    this.isGameOver = false;
    this.levelComplete = false;

    // Load the current level
    const level = LevelManager.getLevel(this.currentLevelName);
    if (!level) {
      console.error(`Level ${this.currentLevelName} not found`);
      this.currentLevel = LevelManager.getFirstLevel();
    } else {
      this.currentLevel = level;
    }

    // Set the physics world bounds to match level size
    this.physics.world.setBounds(0, 0, this.currentLevel.width, this.currentLevel.height);

    // Background gradient
    this.cameras.main.setBackgroundColor('#1a1a2e');
    this.createBackground();

    // Level
    this.platforms = this.physics.add.staticGroup();
    this.movingPlatforms = [];
    this.buildLevel();

    // Enemies
    this.enemies = this.add.group();
    this.spawnEnemies();

    // Player
    const spawn = this.currentLevel.playerStart;
    this.player = new Player(this, spawn.x, spawn.y);
    this.player.onLivesChanged = (lives) => this.updateHUD(lives);
    this.player.onDeath = () => this.triggerGameOver();

    // Colliders
    this.physics.add.collider(this.player, this.platforms);
    this.physics.add.collider(this.enemies, this.platforms);

    // Colliders with moving platforms
    for (const movPlatform of this.movingPlatforms) {
      this.physics.add.collider(this.player, movPlatform);
      this.physics.add.collider(this.enemies, movPlatform);
    }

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

    // Level complete overlay
    this.createLevelCompleteOverlay();

    // Camera setup: follow the player with bounds
    this.cameras.main.setBounds(0, 0, this.currentLevel.width, this.currentLevel.height);
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);

    // Restart key
    this.keyR = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.R);
    this.keyN = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.N);

    // Controls hint
    const hintText = this.currentLevel.nextLevel
      ? '← → / A D  move   |   ↑ / W / Space  jump   |   R  restart   |   N  next level'
      : '← → / A D  move   |   ↑ / W / Space  jump   |   R  restart';

    this.add.text(8, this.currentLevel.height - 22, hintText, {
      fontSize: '11px',
      color: '#aaaaaa',
    })
      .setScrollFactor(0)
      .setDepth(100);

    // Level indicator
    this.add.text(this.currentLevel.width - 200, 10, `Level: ${this.currentLevel.name.toUpperCase()}`, {
      fontSize: '14px',
      color: '#ffff00',
      fontStyle: 'bold',
    })
      .setScrollFactor(0)
      .setDepth(100);
  }

  update(_time: number, delta: number): void {
    if (this.isGameOver) {
      if (Phaser.Input.Keyboard.JustDown(this.keyR)) {
        this.scene.restart();
      }
      return;
    }

    if (this.levelComplete) {
      if (Phaser.Input.Keyboard.JustDown(this.keyN) && this.currentLevel.nextLevel) {
        this.scene.start('GameScene', { levelName: this.currentLevel.nextLevel });
      }
      if (Phaser.Input.Keyboard.JustDown(this.keyR)) {
        this.scene.restart();
      }
      return;
    }

    this.player.update(delta);
    this.enemies.getChildren().forEach((e) => (e as Enemy).update());
    this.movingPlatforms.forEach((p) => p.update(delta));

    // Check if player reached the top (simple level completion condition)
    if (this.player.y < 50) {
      this.triggerLevelComplete();
    }

    // Fall off world bounds → death
    if (this.player.y > this.currentLevel.height + 100) {
      this.player.takeDamage(this.player.x);
    }
  }

  // ─── Level building ──────────────────────────────────────────────────────────

  private buildLevel(): void {
    for (const def of this.currentLevel.platforms) {
      if (def.moving) {
        // Create a moving platform
        const tileKey = def.tile ?? 'platform-tile';
        const movPlatform = new MovingPlatform(
          this,
          def.x + def.w / 2,
          def.y + def.h / 2,
          tileKey,
          def.w,
          def.h,
          def.moveX,
          def.moveY,
          def.speed,
        );
        this.movingPlatforms.push(movPlatform);
      } else {
        // Create a static platform
        const tileKey = def.tile ?? 'platform-tile';
        const tileW = 16;
        const tileH = def.h;

        // Tile the texture across the platform width
        const tilesX = Math.ceil(def.w / tileW);
        for (let i = 0; i < tilesX; i++) {
          const tx = def.x + i * tileW + tileW / 2;
          const ty = def.y + tileH / 2;
          const actualW = i === tilesX - 1 ? def.w - i * tileW : tileW;
          const tile = this.platforms.create(tx, ty, tileKey) as Phaser.Physics.Arcade.Image;
          tile.setDisplaySize(actualW, tileH).refreshBody();
        }
      }
    }
  }

  // ─── Enemy spawning ───────────────────────────────────────────────────────────

  private spawnEnemies(): void {
    for (const def of this.currentLevel.enemies) {
      const e = new Enemy(this, def.x, def.y, def.left, def.right);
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

    const cx = this.cameras.main.centerX;
    const cy = this.cameras.main.centerY;

    const bg = this.add.rectangle(cx, cy, 360, 180, 0x000000, 0.75)
      .setScrollFactor(0)
      .setDepth(200);

    const title = this.add.text(cx, cy - 40, 'GAME OVER', {
      fontSize: '40px',
      color: '#ff4444',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(201);

    const sub = this.add.text(cx, cy + 20, 'Press  R  to restart', {
      fontSize: '20px',
      color: '#ffffff',
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(201);

    this.gameOverGroup.addMultiple([bg, title, sub]);
    this.gameOverGroup.setVisible(false);
  }

  private createLevelCompleteOverlay(): void {
    this.levelCompleteGroup = this.add.group();

    const cx = this.cameras.main.centerX;
    const cy = this.cameras.main.centerY;

    const bg = this.add.rectangle(cx, cy, 400, 200, 0x000000, 0.75)
      .setScrollFactor(0)
      .setDepth(200);

    const title = this.add.text(cx, cy - 50, 'LEVEL COMPLETE!', {
      fontSize: '40px',
      color: '#44ff44',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(201);

    const nextText = this.currentLevel.nextLevel ? 'Press  N  for next level' : 'This is the final level!';

    const sub = this.add.text(cx, cy + 20, nextText, {
      fontSize: '18px',
      color: '#ffffff',
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(201);

    const restartText = this.add.text(cx, cy + 60, 'Press  R  to restart', {
      fontSize: '16px',
      color: '#aaaaaa',
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(201);

    this.levelCompleteGroup.addMultiple([bg, title, sub, restartText]);
    this.levelCompleteGroup.setVisible(false);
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

  private triggerLevelComplete(): void {
    this.levelComplete = true;
    this.player.setActive(false);
    this.levelCompleteGroup.setVisible(true);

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
    const numStars = Math.floor((this.currentLevel.width * this.currentLevel.height) / 10000);
    for (let i = 0; i < numStars; i++) {
      const sx = rng.between(0, this.currentLevel.width);
      const sy = rng.between(0, this.currentLevel.height);
      g.fillRect(sx, sy, rng.pick([1, 1, 1, 2]), rng.pick([1, 1, 1, 2]));
    }

    // Distant "city" silhouette
    g.fillStyle(0x22223a);
    const groundY = this.currentLevel.height - 32; // assuming ground is 32 pixels tall
    for (
      let bx = 0;
      bx < this.currentLevel.width;
      bx += 30 + Math.floor(Math.random() * 20)
    ) {
      const bh = 40 + Math.floor(Math.random() * 100);
      g.fillRect(bx, groundY - bh, 20 + Math.floor(Math.random() * 15), bh);
    }
  }
}
