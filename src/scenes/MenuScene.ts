import Phaser from 'phaser';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
  }

  create(): void {
    // Background with NYC-style city silhouette
    this.cameras.main.setBackgroundColor('#0a0e27');
    this.createCityBackground();

    const cx = this.scale.width / 2;
    const cy = this.scale.height / 2;

    // Game title
    this.add.text(cx, cy - 120, 'SKATE QUEST', {
      fontSize: '72px',
      color: '#ffff00',
      fontStyle: 'bold',
      fontFamily: 'Arial, sans-serif',
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(10);

    // Subtitle
    this.add.text(cx, cy - 40, 'A Platformer Adventure', {
      fontSize: '24px',
      color: '#aaaaff',
      fontStyle: 'italic',
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(10);

    // Start instruction (with blink animation)
    const startText = this.add.text(cx, cy + 80, 'Press SPACE to Start', {
      fontSize: '28px',
      color: '#ffffff',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(10);

    // Blinking animation
    this.tweens.add({
      targets: startText,
      alpha: 0.3,
      duration: 600,
      yoyo: true,
      repeat: -1,
    });

    // Controls hint
    this.add.text(cx, cy + 180, 'Use ← → or A D to move   |   ↑ W or Space to jump', {
      fontSize: '14px',
      color: '#888888',
      fontStyle: 'italic',
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(10);

    // Start game on Space
    const spaceKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    spaceKey.on('down', () => {
      this.scene.start('GameScene');
    });
  }

  private createCityBackground(): void {
    const g = this.add.graphics().setDepth(-10);

    // Starfield
    g.fillStyle(0xffffff, 0.8);
    const rng = new Phaser.Math.RandomDataGenerator(['menu-stars']);
    for (let i = 0; i < 100; i++) {
      const sx = rng.between(0, 800);
      const sy = rng.between(0, 300);
      g.fillRect(sx, sy, rng.pick([1, 1, 1, 2]), rng.pick([1, 1, 1, 2]));
    }

    // NYC-style skyline with tall buildings
    g.fillStyle(0x1a1a3a);
    const buildings = [
      { x: 0, h: 200 },
      { x: 40, h: 280 },
      { x: 90, h: 150 },
      { x: 140, h: 320 },
      { x: 200, h: 240 },
      { x: 260, h: 180 },
      { x: 310, h: 300 },
      { x: 380, h: 220 },
      { x: 440, h: 270 },
      { x: 500, h: 160 },
      { x: 550, h: 310 },
      { x: 620, h: 200 },
      { x: 670, h: 290 },
      { x: 740, h: 170 },
    ];

    for (const b of buildings) {
      g.fillRect(b.x, 600 - b.h, 50, b.h);

      // Windows
      g.fillStyle(0x2a4a7a, 0.6);
      for (let row = 0; row < Math.floor(b.h / 20); row++) {
        for (let col = 0; col < 3; col++) {
          const wx = b.x + 8 + col * 12;
          const wy = 600 - b.h + 10 + row * 20;
          g.fillRect(wx, wy, 8, 8);
        }
      }
      g.fillStyle(0x1a1a3a);
    }

    g.destroy();
  }
}
