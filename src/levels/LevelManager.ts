/**
 * Level Design System
 * Manages level data, platforms, enemies, and player spawn points.
 */

export interface PlatformDef {
  x: number;
  y: number;
  w: number;
  h: number;
  tile?: 'platform-tile' | 'ground-tile';
  moving?: boolean;  // true if this is a moving platform
  moveX?: number;    // horizontal movement range (-moveX to +moveX from starting x)
  moveY?: number;    // vertical movement range (-moveY to +moveY from starting y)
  speed?: number;    // pixels per second
}

export interface EnemyDef {
  x: number;
  y: number;
  left: number;
  right: number;
}

export interface LevelData {
  name: string;
  width: number;
  height: number;
  playerStart: { x: number; y: number };
  platforms: PlatformDef[];
  enemies: EnemyDef[];
  nextLevel?: string; // name of next level for transitions
}

/**
 * Level 1: Tutorial/Training Ground
 * - Multiple platforms at varying heights
 * - Simple layout to learn controls
 * - One moving platform
 */
const LEVEL_1: LevelData = {
  name: 'level-1',
  width: 800,
  height: 600,
  playerStart: { x: 120, y: 530 },
  platforms: [
    // Ground
    { x: 0, y: 568, w: 800, h: 32, tile: 'ground-tile' },

    // Lower platforms
    { x: 50, y: 460, w: 200, h: 16, tile: 'platform-tile' },
    { x: 300, y: 388, w: 200, h: 16, tile: 'platform-tile' },
    { x: 560, y: 316, w: 200, h: 16, tile: 'platform-tile' },

    // Upper platforms
    { x: 80, y: 244, w: 140, h: 16, tile: 'platform-tile' },
    { x: 330, y: 172, w: 140, h: 16, tile: 'platform-tile' },
    { x: 560, y: 172, w: 100, h: 16, tile: 'platform-tile' },

    // Tall wall block (great for wall-jumping practice)
    { x: 744, y: 316, w: 16, h: 252, tile: 'platform-tile' },

    // Small step connecting lower-left → upper-left
    { x: 200, y: 352, w: 80, h: 16, tile: 'platform-tile' },

    // Moving platform (oscillates vertically)
    {
      x: 450,
      y: 450,
      w: 100,
      h: 16,
      tile: 'platform-tile',
      moving: true,
      moveY: 80,
      speed: 100,
    },
  ],
  enemies: [
    // Ground patrol
    { x: 350, y: 536, left: 120, right: 650 },
    // On lower-middle platform (y=388 → feet at 388-28=360)
    { x: 380, y: 356, left: 300, right: 490 },
    // On lower-right platform (y=316 → feet at 316-28=288)
    { x: 620, y: 284, left: 560, right: 730 },
  ],
  nextLevel: 'level-2',
};

/**
 * Level 2: Advanced Challenge
 * - Higher platforms with more gaps
 * - Multiple moving platforms
 * - Higher difficulty
 */
const LEVEL_2: LevelData = {
  name: 'level-2',
  width: 1000,
  height: 700,
  playerStart: { x: 50, y: 630 },
  platforms: [
    // Ground platforms (with gaps)
    { x: 0, y: 668, w: 150, h: 32, tile: 'ground-tile' },
    { x: 250, y: 668, w: 200, h: 32, tile: 'ground-tile' },
    { x: 600, y: 668, w: 400, h: 32, tile: 'ground-tile' },

    // First section: rising staircase
    { x: 50, y: 600, w: 120, h: 16, tile: 'platform-tile' },
    { x: 180, y: 550, w: 120, h: 16, tile: 'platform-tile' },
    { x: 310, y: 500, w: 120, h: 16, tile: 'platform-tile' },
    { x: 440, y: 450, w: 120, h: 16, tile: 'platform-tile' },

    // Gap section with moving platforms
    {
      x: 600,
      y: 420,
      w: 90,
      h: 16,
      tile: 'platform-tile',
      moving: true,
      moveX: 100,
      speed: 120,
    },
    {
      x: 750,
      y: 380,
      w: 90,
      h: 16,
      tile: 'platform-tile',
      moving: true,
      moveY: 60,
      speed: 100,
    },

    // Upper section: narrow platforms
    { x: 50, y: 320, w: 80, h: 16, tile: 'platform-tile' },
    { x: 200, y: 280, w: 80, h: 16, tile: 'platform-tile' },
    { x: 350, y: 240, w: 80, h: 16, tile: 'platform-tile' },
    { x: 500, y: 200, w: 80, h: 16, tile: 'platform-tile' },
    { x: 650, y: 160, w: 80, h: 16, tile: 'platform-tile' },
    { x: 800, y: 140, w: 180, h: 16, tile: 'platform-tile' },

    // Wall for practice
    { x: 30, y: 250, w: 20, h: 300, tile: 'platform-tile' },

    // Final moving platform to exit
    {
      x: 850,
      y: 80,
      w: 120,
      h: 16,
      tile: 'platform-tile',
      moving: true,
      moveY: 40,
      speed: 80,
    },
  ],
  enemies: [
    // Ground level patrols
    { x: 100, y: 636, left: 0, right: 150 },
    { x: 350, y: 636, left: 250, right: 450 },
    { x: 750, y: 636, left: 600, right: 1000 },

    // Platform patrols
    { x: 120, y: 568, left: 50, right: 170 },
    { x: 250, y: 468, left: 200, right: 350 },
    { x: 500, y: 348, left: 400, right: 600 },
    { x: 750, y: 288, left: 650, right: 880 },
  ],
  nextLevel: undefined, // Last level for now
};

/**
 * LevelManager: provides access to level data
 */
export class LevelManager {
  private static readonly levels: Map<string, LevelData> = new Map([
    ['level-1', LEVEL_1],
    ['level-2', LEVEL_2],
  ]);

  static getLevel(name: string): LevelData | undefined {
    return this.levels.get(name);
  }

  static getFirstLevel(): LevelData {
    return LEVEL_1;
  }

  static getNextLevel(currentLevelName: string): LevelData | undefined {
    const currentLevel = this.getLevel(currentLevelName);
    if (!currentLevel || !currentLevel.nextLevel) {
      return undefined;
    }
    return this.getLevel(currentLevel.nextLevel);
  }

  static getAllLevelNames(): string[] {
    return Array.from(this.levels.keys());
  }
}
