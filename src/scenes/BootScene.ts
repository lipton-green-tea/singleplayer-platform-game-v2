import Phaser from 'phaser';

/** Multiply each RGB channel of an integer color by `factor` (0–1). */
function darkenColor(color: number, factor: number): number {
  const r = Math.floor(((color >> 16) & 0xff) * factor);
  const g = Math.floor(((color >>  8) & 0xff) * factor);
  const b = Math.floor( (color        & 0xff) * factor);
  return (r << 16) | (g << 8) | b;
}

/**
 * BootScene: generates all placeholder textures and defines animations,
 * then hands off to GameScene.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create(): void {
    this.createPlayerTextures();
    this.createEnemyTextures();
    this.createBankerTextures();
    this.createCopTextures();
    this.createEnvironmentTextures();
    this.createAnimations();
    this.scene.start('GameScene');
  }

  // ─── Player textures ──────────────────────────────────────────────────────

  private createPlayerTextures(): void {
    const W = 24, H = 32;
    const g = this.make.graphics({ add: false });

    // Helper: draw a basic humanoid rectangle with eyes + hat line
    const drawPlayer = (
      ox: number, oy: number,
      bodyColor: number,
      w = W, h = H,
      eyeYOffset = 0,
    ) => {
      // Body
      g.fillStyle(bodyColor);
      g.fillRect(ox, oy + (H - h), w, h);

      // Darker bottom half (legs area)
      g.fillStyle(darkenColor(bodyColor, 0.6));
      g.fillRect(ox + 2, oy + H - 12, w - 4, 10);

      // Eyes (white)
      g.fillStyle(0xffffff);
      g.fillRect(ox + 4, oy + 6 + eyeYOffset, 5, 5);
      g.fillRect(ox + 15, oy + 6 + eyeYOffset, 5, 5);

      // Pupils (black)
      g.fillStyle(0x111111);
      g.fillRect(ox + 6, oy + 7 + eyeYOffset, 3, 3);
      g.fillRect(ox + 17, oy + 7 + eyeYOffset, 3, 3);

      // Hat / headband stripe
      g.fillStyle(0x000000, 0.3);
      g.fillRect(ox, oy + (H - h) + 1, w, 3);
    };

    // Frame 0 – idle (cornflower blue)
    drawPlayer(0, 0, 0x4488ee);

    // Frame 1 – run-A: body slightly compressed downward (stepping up)
    drawPlayer(W, 2, 0x22aaff, W, H - 2);

    // Frame 2 – run-B: normal height, lighter shade (stepping down)
    drawPlayer(W * 2, 0, 0x44ccff);

    // Frame 3 – jump: tall and narrow (stretch upward)
    drawPlayer(W * 3, 0, 0xffdd00, W - 2, H + 2);

    // Frame 4 – fall: wide and short (spread out)
    drawPlayer(W * 4, 3, 0xff9900, W + 4, H - 3);

    // Frame 5 – wallslide: purple, slight squash
    drawPlayer(W * 5, 1, 0xaa44ff, W - 2, H - 2);

    // Frame 6 – hurt: red flash
    drawPlayer(W * 6, 0, 0xff2222);

    const totalW = W * 7;
    g.generateTexture('player-sheet', totalW, H + 4);
    g.destroy();

    // Register frame data so generateFrameNumbers works
    const tex = this.textures.get('player-sheet');
    for (let i = 0; i < 7; i++) {
      tex.add(i, 0, i * W, 0, W, H);
    }
  }

  // ─── Enemy textures ───────────────────────────────────────────────────────

  private createEnemyTextures(): void {
    const EW = 28, EH = 28;
    const g = this.make.graphics({ add: false });

    const drawEnemy = (ox: number, legOffset: number) => {
      // Body
      g.fillStyle(0xcc2222);
      g.fillRect(ox, legOffset, EW, EH - legOffset);

      // Horns
      g.fillStyle(0x882200);
      g.fillTriangle(
        ox + 5, 0 + legOffset,
        ox + 2, legOffset - 6,
        ox + 8, legOffset - 6,
      );
      g.fillTriangle(
        ox + EW - 5, 0 + legOffset,
        ox + EW - 8, legOffset - 6,
        ox + EW - 2, legOffset - 6,
      );

      // Eyes (yellow)
      g.fillStyle(0xffee00);
      g.fillRect(ox + 5, legOffset + 5, 6, 6);
      g.fillRect(ox + EW - 11, legOffset + 5, 6, 6);

      // Pupils
      g.fillStyle(0x000000);
      g.fillRect(ox + 7, legOffset + 7, 3, 3);
      g.fillRect(ox + EW - 9, legOffset + 7, 3, 3);

      // Mouth (angry line)
      g.fillStyle(0x000000);
      g.fillRect(ox + 6, legOffset + 18, EW - 12, 3);
      // teeth
      g.fillStyle(0xffffff);
      g.fillRect(ox + 8, legOffset + 18, 3, 3);
      g.fillRect(ox + 14, legOffset + 18, 3, 3);
    };

    // Frame 0 – walk A: normal
    drawEnemy(0, 2);
    // Frame 1 – walk B: slight bob (2px lower)
    drawEnemy(EW, 0);

    g.generateTexture('enemy-sheet', EW * 2, EH + 2);
    g.destroy();

    const tex = this.textures.get('enemy-sheet');
    tex.add(0, 0, 0,    0, EW, EH);
    tex.add(1, 0, EW,   0, EW, EH);
  }

  // ─── Banker textures ───────────────────────────────────────────────────────

  private createBankerTextures(): void {
    const BW = 28, BH = 28;
    const g = this.make.graphics({ add: false });

    const drawBanker = (ox: number, legOffset: number) => {
      // Body (blue suit)
      g.fillStyle(0x1a3a66);
      g.fillRect(ox, legOffset, BW, BH - legOffset);

      // Lighter torso
      g.fillStyle(0x2a5aaa);
      g.fillRect(ox + 2, legOffset + 2, BW - 4, 12);

      // Head (skin tone)
      g.fillStyle(0xddaa99);
      g.fillRect(ox + 6, legOffset - 6, 16, 8);

      // Hair (dark)
      g.fillStyle(0x333333);
      g.fillRect(ox + 5, legOffset - 8, 18, 4);

      // Eyes (black)
      g.fillStyle(0x000000);
      g.fillRect(ox + 9, legOffset - 4, 3, 3);
      g.fillRect(ox + 16, legOffset - 4, 3, 3);

      // Briefcase (dark brown, right side)
      g.fillStyle(0x664422);
      g.fillRect(ox + BW - 8, legOffset + 4, 7, 8);
      // Briefcase handle
      g.fillStyle(0x552211);
      g.fillRect(ox + BW - 6, legOffset + 2, 3, 3);
    };

    // Frame 0 – walk A: normal stance
    drawBanker(0, 2);
    // Frame 1 – walk B: slight bob
    drawBanker(BW, 0);

    g.generateTexture('banker-sheet', BW * 2, BH + 2);
    g.destroy();

    const tex = this.textures.get('banker-sheet');
    tex.add(0, 0, 0,   0, BW, BH);
    tex.add(1, 0, BW,  0, BW, BH);
  }

  // ─── Cop textures ──────────────────────────────────────────────────────────

  private createCopTextures(): void {
    const CW = 28, CH = 28;
    const g = this.make.graphics({ add: false });

    const drawCop = (ox: number, legOffset: number) => {
      // Body (dark uniform)
      g.fillStyle(0x333355);
      g.fillRect(ox, legOffset, CW, CH - legOffset);

      // Badge (yellow)
      g.fillStyle(0xffdd00);
      g.fillRect(ox + 10, legOffset + 3, 8, 8);

      // Head (skin tone)
      g.fillStyle(0xddaa99);
      g.fillRect(ox + 6, legOffset - 6, 16, 8);

      // Cop hat (dark, flat top)
      g.fillStyle(0x1a1a2e);
      g.fillRect(ox + 5, legOffset - 9, 18, 4);
      g.fillRect(ox + 4, legOffset - 8, 20, 2);

      // Eyes (alert white)
      g.fillStyle(0xffffff);
      g.fillRect(ox + 9, legOffset - 4, 3, 3);
      g.fillRect(ox + 16, legOffset - 4, 3, 3);

      // Pupils (black, looking aggressive)
      g.fillStyle(0x000000);
      g.fillRect(ox + 10, legOffset - 3, 2, 2);
      g.fillRect(ox + 17, legOffset - 3, 2, 2);

      // Angry mouth
      g.fillStyle(0x000000);
      g.fillRect(ox + 8, legOffset + 16, 12, 2);
    };

    // Frame 0 – walk A: normal stance
    drawCop(0, 2);
    // Frame 1 – walk B: slight bob
    drawCop(CW, 0);

    g.generateTexture('cop-sheet', CW * 2, CH + 2);
    g.destroy();

    const tex = this.textures.get('cop-sheet');
    tex.add(0, 0, 0,  0, CW, CH);
    tex.add(1, 0, CW, 0, CW, CH);
  }

  // ─── Environment textures ─────────────────────────────────────────────────

  private createEnvironmentTextures(): void {
    const g = this.make.graphics({ add: false });

    // Platform tile (16×16 tiling surface)
    g.fillStyle(0x555577);
    g.fillRect(0, 0, 16, 16);
    g.fillStyle(0x7777aa);
    g.fillRect(0, 0, 16, 4);   // top highlight
    g.fillStyle(0x333355);
    g.fillRect(0, 12, 16, 4);  // bottom shadow
    g.generateTexture('platform-tile', 16, 16);
    g.clear();

    // Ground tile (16×16, earthy brown)
    g.fillStyle(0x664422);
    g.fillRect(0, 0, 16, 16);
    g.fillStyle(0x55aa33);
    g.fillRect(0, 0, 16, 5);   // grass top
    g.fillStyle(0x443311);
    g.fillRect(0, 12, 16, 4);  // darker dirt bottom
    g.generateTexture('ground-tile', 16, 16);
    g.clear();

    // Heart for HUD (16×16)
    g.fillStyle(0xff2244);
    g.fillRect(2, 5, 5, 9);
    g.fillRect(9, 5, 5, 9);
    g.fillRect(0, 3, 4, 5);
    g.fillRect(12, 3, 4, 5);
    g.fillRect(4, 1, 8, 4);
    g.fillRect(5, 12, 6, 3);
    g.fillRect(6, 14, 4, 2);
    g.generateTexture('heart', 16, 16);
    g.destroy();
  }

  // ─── Animations ───────────────────────────────────────────────────────────

  private createAnimations(): void {
    // Player
    this.anims.create({
      key: 'idle',
      frames: this.anims.generateFrameNumbers('player-sheet', { start: 0, end: 0 }),
      frameRate: 4,
      repeat: -1,
    });

    this.anims.create({
      key: 'run',
      frames: this.anims.generateFrameNumbers('player-sheet', { start: 1, end: 2 }),
      frameRate: 10,
      repeat: -1,
    });

    this.anims.create({
      key: 'jump',
      frames: this.anims.generateFrameNumbers('player-sheet', { start: 3, end: 3 }),
      frameRate: 1,
      repeat: 0,
    });

    this.anims.create({
      key: 'fall',
      frames: this.anims.generateFrameNumbers('player-sheet', { start: 4, end: 4 }),
      frameRate: 1,
      repeat: 0,
    });

    this.anims.create({
      key: 'wallslide',
      frames: this.anims.generateFrameNumbers('player-sheet', { start: 5, end: 5 }),
      frameRate: 1,
      repeat: 0,
    });

    this.anims.create({
      key: 'hurt',
      frames: this.anims.generateFrameNumbers('player-sheet', { start: 6, end: 6 }),
      frameRate: 8,
      repeat: -1,
    });

    // Enemy (generic)
    this.anims.create({
      key: 'enemy-walk',
      frames: this.anims.generateFrameNumbers('enemy-sheet', { start: 0, end: 1 }),
      frameRate: 6,
      repeat: -1,
    });

    // Banker
    this.anims.create({
      key: 'banker-walk',
      frames: this.anims.generateFrameNumbers('banker-sheet', { start: 0, end: 1 }),
      frameRate: 5,
      repeat: -1,
    });

    // Cop
    this.anims.create({
      key: 'cop-walk',
      frames: this.anims.generateFrameNumbers('cop-sheet', { start: 0, end: 1 }),
      frameRate: 8,
      repeat: -1,
    });
  }
}
