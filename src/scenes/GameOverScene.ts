import Phaser from 'phaser';

export class GameOverScene extends Phaser.Scene {
  private finalScore: number = 0;
  private highScore: number = 0;

  constructor() {
    super({ key: 'GameOverScene' });
  }

  init(data: { score: number }): void {
    this.finalScore = data.score || 0;
    this.loadHighScore();
    this.updateHighScoreIfNeeded();
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#0a0e27');
    this.createBackground();

    const cx = this.scale.width / 2;
    const cy = this.scale.height / 2;

    // GAME OVER title
    this.add.text(cx, cy - 140, 'GAME OVER', {
      fontSize: '64px',
      color: '#ff4444',
      fontStyle: 'bold',
      fontFamily: 'Arial, sans-serif',
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(10);

    // Final score
    this.add.text(cx, cy - 60, 'Score', {
      fontSize: '20px',
      color: '#aaaaaa',
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(10);

    this.add.text(cx, cy - 20, this.finalScore.toString(), {
      fontSize: '48px',
      color: '#ffff00',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(10);

    // High score
    this.add.text(cx, cy + 50, 'High Score', {
      fontSize: '20px',
      color: '#aaaaaa',
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(10);

    this.add.text(cx, cy + 90, this.highScore.toString(), {
      fontSize: '48px',
      color: '#44ff44',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(10);

    // Play Again instruction
    const playAgainText = this.add.text(cx, cy + 160, 'Press SPACE to Play Again', {
      fontSize: '24px',
      color: '#ffffff',
      fontStyle: 'bold',
    })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(10);

    // Blinking animation
    this.tweens.add({
      targets: playAgainText,
      alpha: 0.3,
      duration: 600,
      yoyo: true,
      repeat: -1,
    });

    // Start game on Space
    const spaceKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    spaceKey.on('down', () => {
      this.scene.start('MenuScene');
    });
  }

  private createBackground(): void {
    const g = this.add.graphics().setDepth(-10);

    // Starfield
    g.fillStyle(0xffffff, 0.4);
    const rng = new Phaser.Math.RandomDataGenerator(['gameover-stars']);
    for (let i = 0; i < 80; i++) {
      const sx = rng.between(0, 800);
      const sy = rng.between(0, 300);
      g.fillRect(sx, sy, 1, 1);
    }

    // Darker city silhouette
    g.fillStyle(0x0a0a1a);
    for (let bx = 0; bx < 800; bx += 60) {
      const bh = 120 + Math.floor(Math.random() * 120);
      g.fillRect(bx, 600 - bh, 50, bh);
    }

    g.destroy();
  }

  private loadHighScore(): void {
    const stored = localStorage.getItem('skate-quest-highscore');
    this.highScore = stored ? parseInt(stored, 10) : 0;
  }

  private updateHighScoreIfNeeded(): void {
    if (this.finalScore > this.highScore) {
      this.highScore = this.finalScore;
      localStorage.setItem('skate-quest-highscore', this.highScore.toString());
    }
  }
}
