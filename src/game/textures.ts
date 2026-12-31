import { Item, Tile } from './constants';

const sprites = new Map<number, HTMLCanvasElement>();
const dataUrls = new Map<number, string>();
const crackSprites: HTMLCanvasElement[] = [];

function hash(x: number, y: number, s: number): number {
  let n = x * 374761393 + y * 668265263 + s * 1442695041;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967295;
}

function makeCanvas(w = 16, h = 16): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function fillNoise(ctx: CanvasRenderingContext2D, palette: string[], seed: number, yStart = 0, yEnd = 16) {
  for (let y = yStart; y < yEnd; y++) {
    for (let x = 0; x < 16; x++) {
      const idx = Math.floor(hash(x, y, seed) * palette.length);
      px(ctx, x, y, palette[idx]);
    }
  }
}

function drawOre(ctx: CanvasRenderingContext2D, basePalette: string[], orePalette: string[], seed: number) {
  fillNoise(ctx, basePalette, seed);
  // Classic Minecraft ore vein clusters
  const spots: [number, number][] = [
    [2, 3], [3, 3], [3, 4], [4, 4],
    [10, 2], [11, 2], [11, 3], [12, 3],
    [5, 8], [6, 8], [6, 9], [7, 9], [7, 8],
    [11, 10], [12, 10], [12, 11], [10, 11],
    [2, 12], [3, 12], [3, 13], [4, 12],
    [8, 13], [9, 13],
  ];
  for (const [x, y] of spots) {
    if (hash(x, y, seed + 99) > 0.22) {
      px(ctx, x, y, orePalette[Math.floor(hash(x, y, seed + 200) * orePalette.length)]);
    }
  }
}

function drawGrassBlock(ctx: CanvasRenderingContext2D, topColors: string[], seed: number) {
  const dirt = ['#866043', '#79553a', '#966c4a', '#6d4c33', '#8b6344'];
  fillNoise(ctx, dirt, seed);
  // Hanging grass edge
  for (let x = 0; x < 16; x++) {
    const drop = 2 + Math.floor(hash(x, 1, seed + 5) * 4);
    for (let y = 0; y < drop; y++) {
      const c = topColors[Math.floor(hash(x, y, seed + 17) * topColors.length)];
      px(ctx, x, y, c);
    }
    // subtle shadow under grass blade
    px(ctx, x, drop, '#593d28');
  }
}

function drawPlanks(ctx: CanvasRenderingContext2D, cols: string[], seam: string, seed: number) {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const c = cols[Math.floor(hash(Math.floor(x / 2), y, seed) * cols.length)];
      px(ctx, x, y, c);
    }
  }
  for (const sy of [3, 7, 11, 15]) {
    px(ctx, 0, sy, seam, 16, 1);
  }
  px(ctx, 7, 0, seam, 1, 4);
  px(ctx, 13, 4, seam, 1, 4);
  px(ctx, 4, 8, seam, 1, 4);
  px(ctx, 10, 12, seam, 1, 4);
}

function drawLog(ctx: CanvasRenderingContext2D, bark: string[], grooves: string, seed: number) {
  for (let x = 0; x < 16; x++) {
    const isEdge = x === 0 || x === 15;
    for (let y = 0; y < 16; y++) {
      const v = hash(x, y, seed);
      if (isEdge || (x % 4 === 2 && v > 0.45)) {
        px(ctx, x, y, grooves);
      } else {
        px(ctx, x, y, bark[Math.floor(v * bark.length)]);
      }
    }
  }
}

function drawLeaves(ctx: CanvasRenderingContext2D, cols: string[], seed: number) {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const v = hash(x, y, seed);
      if (v > 0.16) {
        px(ctx, x, y, cols[Math.floor(hash(x, y, seed + 50) * cols.length)]);
      }
    }
  }
}

function drawMineralBlock(ctx: CanvasRenderingContext2D, light: string, mid: string, dark: string, shine: string) {
  px(ctx, 0, 0, dark, 16, 16);
  px(ctx, 1, 1, mid, 14, 14);
  px(ctx, 0, 0, light, 15, 1);
  px(ctx, 0, 0, light, 1, 15);
  px(ctx, 2, 2, light, 12, 12);
  px(ctx, 3, 3, mid, 10, 10);
  px(ctx, 3, 3, shine, 4, 1);
  px(ctx, 3, 3, shine, 1, 4);
  px(ctx, 11, 11, dark, 2, 2);
}

function drawCobble(ctx: CanvasRenderingContext2D, cols: string[], mortar: string, seed: number, mossy = false) {
  px(ctx, 0, 0, mortar, 16, 16);
  const rects: [number, number, number, number][] = [
    [0, 0, 7, 4], [8, 0, 8, 5],
    [0, 5, 5, 5], [6, 5, 6, 4], [13, 6, 3, 5],
    [0, 11, 7, 5], [8, 10, 5, 6], [14, 12, 2, 4],
  ];
  for (let i = 0; i < rects.length; i++) {
    const [rx, ry, rw, rh] = rects[i];
    for (let y = ry; y < Math.min(15, ry + rh - 1); y++) {
      for (let x = rx; x < Math.min(15, rx + rw - 1); x++) {
        let c = cols[Math.floor(hash(x, y, seed + i * 11) * cols.length)];
        if (mossy && hash(x, y, seed + 555) > 0.62) {
          c = hash(x, y, seed + 777) > 0.5 ? '#5c843c' : '#4a6b31';
        }
        px(ctx, x, y, c);
      }
    }
    px(ctx, rx, ry, mossy && i % 2 === 0 ? '#6e9649' : cols[0], Math.max(1, rw - 2), 1);
  }
}

function drawPickaxe(ctx: CanvasRenderingContext2D, head: string, headLight: string, headDark: string) {
  const stick = '#6e4e2a';
  const stickL = '#8c653a';
  for (let i = 2; i <= 11; i++) {
    px(ctx, i, 15 - i, stick);
    if (i < 11) px(ctx, i + 1, 15 - i, stickL);
  }
  // Curved head
  const pts: [number, number, string][] = [
    [5, 2, headDark], [6, 1, head], [7, 1, headLight], [8, 1, headLight], [9, 1, head], [10, 2, head],
    [11, 2, headDark], [12, 3, head], [13, 4, head], [13, 5, headDark], [14, 6, headDark], [14, 7, head],
    [14, 8, headDark], [14, 9, headDark],
    [6, 2, headLight], [7, 2, head], [8, 2, head], [9, 2, head], [10, 3, headLight],
    [11, 3, head], [12, 4, headLight], [12, 5, head], [13, 6, head], [13, 7, head], [13, 8, head],
    [10, 4, headDark], [11, 4, headDark], [11, 5, head], [12, 6, headDark],
  ];
  for (const [x, y, c] of pts) px(ctx, x, y, c);
}

function drawAxe(ctx: CanvasRenderingContext2D, head: string, headLight: string, headDark: string) {
  const stick = '#6e4e2a';
  const stickL = '#8c653a';
  for (let i = 2; i <= 11; i++) {
    px(ctx, i, 15 - i, stick);
    if (i < 11) px(ctx, i + 1, 15 - i, stickL);
  }
  const blade: [number, number, string][] = [
    [6, 2, headDark], [7, 1, headLight], [8, 1, head], [9, 2, head], [10, 2, head],
    [6, 3, head], [7, 2, headLight], [8, 2, headLight], [9, 3, head], [10, 3, head], [11, 3, headDark],
    [7, 3, head], [8, 3, head], [9, 4, head], [10, 4, head], [11, 4, head], [12, 4, headDark],
    [10, 5, headDark], [11, 5, head], [12, 5, head],
    [11, 6, headDark], [12, 6, headDark],
  ];
  for (const [x, y, c] of blade) px(ctx, x, y, c);
}

function drawShovel(ctx: CanvasRenderingContext2D, head: string, headLight: string, headDark: string) {
  const stick = '#6e4e2a';
  const stickL = '#8c653a';
  for (let i = 2; i <= 9; i++) {
    px(ctx, i, 15 - i, stick);
    px(ctx, i + 1, 15 - i, stickL);
  }
  for (let y = 1; y <= 5; y++) {
    for (let x = 10; x <= 14; x++) {
      if ((x === 10 && y === 1) || (x === 14 && y === 5)) continue;
      let c = head;
      if (y === 1 || x === 14) c = headDark;
      else if (x === 11 && y <= 3) c = headLight;
      px(ctx, x, y, c);
    }
  }
  px(ctx, 9, 5, headDark, 2, 2);
}

function drawSword(ctx: CanvasRenderingContext2D, blade: string, bladeLight: string, bladeDark: string) {
  const stick = '#6e4e2a';
  const guard = '#5a4326';
  // Pommel & handle
  px(ctx, 1, 13, '#3f301b', 2, 2);
  px(ctx, 3, 12, stick); px(ctx, 4, 11, stick); px(ctx, 3, 11, '#8c653a');
  // Crossguard
  px(ctx, 3, 8, guard, 2, 2);
  px(ctx, 5, 10, guard, 2, 2);
  px(ctx, 4, 9, '#997a49', 2, 2);
  px(ctx, 6, 11, '#3f301b');
  px(ctx, 2, 7, '#3f301b');
  // Blade
  for (let i = 0; i < 8; i++) {
    const x = 6 + i;
    const y = 9 - i;
    px(ctx, x, y, bladeDark);
    px(ctx, x, y - 1, blade);
    px(ctx, x + 1, y, bladeLight);
  }
  px(ctx, 14, 1, bladeLight);
  px(ctx, 13, 1, blade);
  px(ctx, 14, 2, blade);
}

function drawIngot(ctx: CanvasRenderingContext2D, light: string, mid: string, dark: string) {
  const outline = '#262626';
  px(ctx, 3, 7, outline, 10, 5);
  px(ctx, 4, 6, outline, 8, 7);
  px(ctx, 2, 8, outline, 12, 3);
  px(ctx, 4, 7, light, 8, 2);
  px(ctx, 3, 8, mid, 10, 2);
  px(ctx, 4, 10, dark, 8, 2);
  px(ctx, 5, 7, '#ffffff', 4, 1);
}

function drawArmorIcon(ctx: CanvasRenderingContext2D, slot: 'helmet' | 'chest' | 'legs' | 'boots', light: string, mid: string, dark: string) {
  if (slot === 'helmet') {
    px(ctx, 3, 4, dark, 10, 8);
    px(ctx, 4, 3, light, 8, 3);
    px(ctx, 4, 5, mid, 8, 6);
    px(ctx, 5, 8, '#00000000', 6, 4);
    ctx.clearRect(5, 8, 6, 4);
    px(ctx, 4, 7, dark, 2, 4);
    px(ctx, 10, 7, dark, 2, 4);
  } else if (slot === 'chest') {
    px(ctx, 2, 3, dark, 12, 10);
    px(ctx, 3, 3, mid, 10, 9);
    px(ctx, 3, 3, light, 3, 2);
    px(ctx, 10, 3, light, 3, 2);
    ctx.clearRect(6, 3, 4, 3);
    ctx.clearRect(2, 8, 2, 5);
    ctx.clearRect(12, 8, 2, 5);
    px(ctx, 5, 5, light, 6, 2);
    px(ctx, 5, 11, dark, 6, 1);
  } else if (slot === 'legs') {
    px(ctx, 3, 2, dark, 10, 12);
    px(ctx, 4, 3, mid, 8, 10);
    px(ctx, 4, 3, light, 8, 2);
    ctx.clearRect(7, 7, 2, 7);
  } else {
    px(ctx, 2, 7, dark, 5, 6);
    px(ctx, 9, 7, dark, 5, 6);
    px(ctx, 3, 8, mid, 3, 4);
    px(ctx, 10, 8, mid, 3, 4);
    px(ctx, 2, 11, light, 5, 1);
    px(ctx, 9, 11, light, 5, 1);
  }
}

function drawFoodMeat(ctx: CanvasRenderingContext2D, main: string, light: string, dark: string, bone = '#efeae0') {
  px(ctx, 3, 5, dark, 10, 6);
  px(ctx, 4, 4, dark, 8, 8);
  px(ctx, 4, 5, main, 8, 6);
  px(ctx, 5, 5, light, 5, 2);
  px(ctx, 10, 7, bone, 3, 2);
  px(ctx, 11, 6, bone, 1, 1);
}

let initialized = false;

export function initTextures() {
  if (initialized) return;
  initialized = true;

  const reg = (id: number, draw: (ctx: CanvasRenderingContext2D) => void) => {
    const [c, ctx] = makeCanvas(16, 16);
    draw(ctx);
    sprites.set(id, c);
  };

  // --- TERRAIN TILES ---
  reg(Tile.GRASS, (ctx) => drawGrassBlock(ctx, ['#5d9b34', '#6fb03b', '#52872b', '#79bf41'], 1));
  reg(Tile.SAVANNA_GRASS, (ctx) => drawGrassBlock(ctx, ['#a6a847', '#94943a', '#b8b651', '#878734'], 2));
  reg(Tile.SWAMP_GRASS, (ctx) => drawGrassBlock(ctx, ['#5c7344', '#4e6338', '#68824d', '#445730'], 3));
  reg(Tile.JUNGLE_GRASS, (ctx) => drawGrassBlock(ctx, ['#47a828', '#3c8f21', '#54bd33', '#367d1d'], 4));
  reg(Tile.SNOW_GRASS, (ctx) => drawGrassBlock(ctx, ['#f2f7fa', '#e1edf2', '#ffffff', '#d4e4eb'], 5));
  reg(Tile.PODZOL, (ctx) => drawGrassBlock(ctx, ['#7a542f', '#6b4726', '#8a5f37', '#5c3c20'], 6));
  reg(Tile.COARSE_DIRT, (ctx) => fillNoise(ctx, ['#7a5538', '#6e4d32', '#8f6544', '#5f5b58', '#665a52'], 7));
  reg(Tile.DIRT, (ctx) => fillNoise(ctx, ['#866043', '#79553a', '#966c4a', '#6d4c33', '#8b6344'], 8));
  reg(Tile.STONE, (ctx) => fillNoise(ctx, ['#7d7d7d', '#878787', '#737373', '#8f8f8f', '#6b6b6b'], 9));
  reg(Tile.COBBLESTONE, (ctx) => drawCobble(ctx, ['#8a8a8a', '#7c7c7c', '#969696', '#6e6e6e'], '#525252', 10));
  reg(Tile.MOSSY_COBBLESTONE, (ctx) => drawCobble(ctx, ['#8a8a8a', '#7c7c7c', '#969696', '#6e6e6e'], '#4b5743', 11, true));
  reg(Tile.DEEPSLATE, (ctx) => {
    fillNoise(ctx, ['#4c4c52', '#55555c', '#43434a', '#5d5d66', '#3a3a40'], 12);
    for (let y = 2; y < 16; y += 4) px(ctx, 0, y, '#39393f', 16, 1);
  });
  reg(Tile.COBBLED_DEEPSLATE, (ctx) => drawCobble(ctx, ['#525259', '#494950', '#5e5e66', '#3f3f45'], '#2d2d33', 13));
  reg(Tile.BEDROCK, (ctx) => fillNoise(ctx, ['#1c1c1c', '#333333', '#4f4f4f', '#262626', '#616161'], 14));
  reg(Tile.SAND, (ctx) => fillNoise(ctx, ['#dbd0a1', '#e3d9ad', '#cfc28f', '#d5c795'], 15));
  reg(Tile.SANDSTONE, (ctx) => {
    fillNoise(ctx, ['#d9cc96', '#cfc18a', '#e3d7a4', '#c7b87e'], 16);
    px(ctx, 0, 3, '#b8a96e', 16, 1);
    px(ctx, 0, 11, '#b8a96e', 16, 1);
  });
  reg(Tile.GRAVEL, (ctx) => fillNoise(ctx, ['#85817e', '#6f6b68', '#999592', '#777370', '#a6a09b'], 17));
  reg(Tile.CLAY, (ctx) => fillNoise(ctx, ['#9ea5b3', '#9299a8', '#aab2c2', '#89909e'], 18));
  reg(Tile.SNOW_BLOCK, (ctx) => fillNoise(ctx, ['#f2f8fa', '#e8f1f5', '#ffffff', '#dde8ed'], 19));
  reg(Tile.SNOW_LAYER, (ctx) => {
    for (let x = 0; x < 16; x++) {
      px(ctx, x, 13, '#ffffff', 1, 3);
      if (hash(x, 1, 20) > 0.5) px(ctx, x, 14, '#e0eef5');
    }
  });
  reg(Tile.ICE, (ctx) => {
    px(ctx, 0, 0, '#96bdf2', 16, 16);
    px(ctx, 2, 2, '#c5deff', 4, 1);
    px(ctx, 3, 3, '#c5deff', 3, 1);
    px(ctx, 9, 8, '#c5deff', 4, 1);
    px(ctx, 10, 9, '#c5deff', 3, 1);
    px(ctx, 0, 0, '#b5d2fc', 16, 1);
    px(ctx, 0, 0, '#b5d2fc', 1, 16);
  });
  reg(Tile.WATER, (ctx) => {
    ctx.fillStyle = 'rgba(56, 110, 224, 0.72)';
    ctx.fillRect(0, 0, 16, 16);
    for (let y = 0; y < 16; y += 4) {
      px(ctx, (y * 2) % 12, y, 'rgba(130, 178, 255, 0.55)', 5, 1);
    }
  });
  reg(Tile.LAVA, (ctx) => {
    fillNoise(ctx, ['#d94c14', '#e86a17', '#f58c1f', '#fcba2b', '#b8320d'], 21);
  });
  reg(Tile.OBSIDIAN, (ctx) => fillNoise(ctx, ['#140e21', '#1d1530', '#2b1f47', '#0e0a17', '#3a2a61'], 22));

  // --- WOODS ---
  reg(Tile.OAK_LOG, (ctx) => drawLog(ctx, ['#6f5534', '#7d603b', '#634b2e'], '#4c3820', 30));
  reg(Tile.OAK_LEAVES, (ctx) => drawLeaves(ctx, ['#3f7d22', '#4e8f2c', '#33661b', '#5ca635'], 31));
  reg(Tile.OAK_PLANKS, (ctx) => drawPlanks(ctx, ['#b89458', '#ab874e', '#c29e61', '#9e7c45'], '#6e522d', 32));

  reg(Tile.BIRCH_LOG, (ctx) => {
    fillNoise(ctx, ['#e0ddd5', '#d6d3cb', '#ebe9e1'], 33);
    px(ctx, 2, 2, '#3d3c39', 4, 1); px(ctx, 10, 5, '#3d3c39', 5, 1);
    px(ctx, 1, 9, '#3d3c39', 5, 2); px(ctx, 9, 12, '#3d3c39', 4, 1);
    px(ctx, 5, 14, '#52504c', 2, 1);
  });
  reg(Tile.BIRCH_LEAVES, (ctx) => drawLeaves(ctx, ['#5e8a3c', '#6e9e49', '#4f7831', '#7eb056'], 34));
  reg(Tile.BIRCH_PLANKS, (ctx) => drawPlanks(ctx, ['#d4c28e', '#c7b581', '#dfd09e', '#bda975'], '#8c7a4c', 35));

  reg(Tile.SPRUCE_LOG, (ctx) => drawLog(ctx, ['#47301c', '#523822', '#3d2817'], '#291a0e', 36));
  reg(Tile.SPRUCE_LEAVES, (ctx) => drawLeaves(ctx, ['#2f543b', '#386346', '#25422e', '#437352'], 37));
  reg(Tile.SPRUCE_PLANKS, (ctx) => drawPlanks(ctx, ['#7a5835', '#6e4e2e', '#87633d', '#614427'], '#422c17', 38));

  reg(Tile.JUNGLE_LOG, (ctx) => drawLog(ctx, ['#6b5231', '#7a5d38', '#5c4629'], '#3d2e1b', 39));
  reg(Tile.JUNGLE_LEAVES, (ctx) => drawLeaves(ctx, ['#32851f', '#3d9c28', '#276b17', '#49b531'], 40));
  reg(Tile.JUNGLE_PLANKS, (ctx) => drawPlanks(ctx, ['#b8835a', '#a87650', '#c79067', '#996a46'], '#6b472d', 41));

  reg(Tile.ACACIA_LOG, (ctx) => drawLog(ctx, ['#6b655c', '#756f65', '#5e5951'], '#45413b', 42));
  reg(Tile.ACACIA_LEAVES, (ctx) => drawLeaves(ctx, ['#6e8f29', '#7ea331', '#5d7a21', '#8fb53c'], 43));
  reg(Tile.ACACIA_PLANKS, (ctx) => drawPlanks(ctx, ['#ba6334', '#ab582c', '#c76e3e', '#994e26'], '#6b3216', 44));

  // --- ORES ---
  const stoneBase = ['#7d7d7d', '#878787', '#737373', '#8f8f8f', '#6b6b6b'];
  const deepBase = ['#4c4c52', '#55555c', '#43434a', '#5d5d66', '#3a3a40'];
  reg(Tile.COAL_ORE, (ctx) => drawOre(ctx, stoneBase, ['#212121', '#333333', '#121212'], 50));
  reg(Tile.IRON_ORE, (ctx) => drawOre(ctx, stoneBase, ['#d6b69d', '#b8947b', '#e6cab5'], 51));
  reg(Tile.COPPER_ORE, (ctx) => drawOre(ctx, stoneBase, ['#de7e50', '#b85c37', '#55b08e'], 52));
  reg(Tile.GOLD_ORE, (ctx) => drawOre(ctx, stoneBase, ['#f7d33b', '#deb221', '#fff078'], 53));
  reg(Tile.REDSTONE_ORE, (ctx) => drawOre(ctx, stoneBase, ['#e31e1e', '#b00c0c', '#ff5252'], 54));
  reg(Tile.LAPIS_ORE, (ctx) => drawOre(ctx, stoneBase, ['#2550cc', '#183799', '#4c7cff'], 55));
  reg(Tile.DIAMOND_ORE, (ctx) => drawOre(ctx, stoneBase, ['#4be8de', '#26c4ba', '#9cfcf6'], 56));
  reg(Tile.EMERALD_ORE, (ctx) => drawOre(ctx, stoneBase, ['#18db5d', '#0fa844', '#69ff9c'], 57));

  reg(Tile.DEEPSLATE_COAL_ORE, (ctx) => drawOre(ctx, deepBase, ['#212121', '#141414', '#2e2e2e'], 58));
  reg(Tile.DEEPSLATE_IRON_ORE, (ctx) => drawOre(ctx, deepBase, ['#d6b69d', '#b8947b', '#e6cab5'], 59));
  reg(Tile.DEEPSLATE_GOLD_ORE, (ctx) => drawOre(ctx, deepBase, ['#f7d33b', '#deb221', '#fff078'], 60));
  reg(Tile.DEEPSLATE_REDSTONE_ORE, (ctx) => drawOre(ctx, deepBase, ['#e31e1e', '#b00c0c', '#ff5252'], 61));
  reg(Tile.DEEPSLATE_LAPIS_ORE, (ctx) => drawOre(ctx, deepBase, ['#2550cc', '#183799', '#4c7cff'], 62));
  reg(Tile.DEEPSLATE_DIAMOND_ORE, (ctx) => drawOre(ctx, deepBase, ['#4be8de', '#26c4ba', '#9cfcf6'], 63));
  reg(Tile.DEEPSLATE_EMERALD_ORE, (ctx) => drawOre(ctx, deepBase, ['#18db5d', '#0fa844', '#69ff9c'], 64));

  // --- UTILITY & BUILDING ---
  reg(Tile.CRAFTING_TABLE, (ctx) => {
    drawPlanks(ctx, ['#9e6f40', '#8f6236', '#ad7b49'], '#59391c', 70);
    // Top rim
    px(ctx, 0, 0, '#bf8c56', 16, 3);
    px(ctx, 0, 3, '#52341a', 16, 1);
    // Grid marks on top band
    for (let x = 2; x < 14; x += 4) px(ctx, x, 1, '#4f3318', 1, 2);
    // Saw & Hammer silhouette on front
    px(ctx, 3, 6, '#3d3d3d', 2, 6);
    px(ctx, 2, 5, '#7a7a7a', 4, 2);
    px(ctx, 10, 6, '#525252', 3, 5);
    px(ctx, 11, 11, '#8c6239', 1, 3);
  });

  reg(Tile.FURNACE, (ctx) => {
    fillNoise(ctx, ['#787878', '#858585', '#6e6e6e', '#909090'], 71);
    px(ctx, 0, 0, '#525252', 16, 1);
    px(ctx, 0, 15, '#404040', 16, 1);
    px(ctx, 3, 3, '#4f4f4f', 10, 4);
    px(ctx, 4, 4, '#242424', 8, 2);
    px(ctx, 4, 9, '#2b2b2b', 8, 5);
    px(ctx, 5, 10, '#171717', 6, 4);
  });

  reg(Tile.FURNACE_LIT, (ctx) => {
    fillNoise(ctx, ['#787878', '#858585', '#6e6e6e', '#909090'], 71);
    px(ctx, 0, 0, '#525252', 16, 1);
    px(ctx, 0, 15, '#404040', 16, 1);
    px(ctx, 3, 3, '#4f4f4f', 10, 4);
    px(ctx, 4, 4, '#242424', 8, 2);
    px(ctx, 4, 9, '#4a210f', 8, 5);
    px(ctx, 5, 10, '#ff6d12', 6, 4);
    px(ctx, 6, 11, '#ffcf24', 4, 3);
    px(ctx, 7, 12, '#fff8a3', 2, 2);
  });

  reg(Tile.CHEST, (ctx) => {
    px(ctx, 1, 2, '#291b0c', 14, 13);
    px(ctx, 2, 3, '#b88237', 12, 11);
    px(ctx, 2, 3, '#d19847', 12, 2);
    px(ctx, 2, 6, '#3b2711', 12, 1);
    px(ctx, 7, 5, '#e8e8e8', 2, 3);
    px(ctx, 7, 7, '#a8a8a8', 2, 1);
  });

  reg(Tile.TORCH, (ctx) => {
    px(ctx, 7, 6, '#6e4e2a', 2, 10);
    px(ctx, 7, 7, '#8c653a', 1, 8);
    px(ctx, 6, 3, '#f57e16', 4, 4);
    px(ctx, 7, 2, '#f5b716', 2, 4);
    px(ctx, 7, 4, '#fffb9c', 2, 2);
  });

  reg(Tile.LADDER, (ctx) => {
    px(ctx, 2, 0, '#9c7840', 2, 16);
    px(ctx, 12, 0, '#9c7840', 2, 16);
    px(ctx, 2, 0, '#785a2d', 1, 16);
    px(ctx, 12, 0, '#785a2d', 1, 16);
    for (const y of [2, 6, 10, 14]) {
      px(ctx, 1, y, '#b58d4d', 14, 2);
      px(ctx, 1, y + 1, '#785a2d', 14, 1);
    }
  });

  reg(Tile.DOOR_CLOSED, (ctx) => {
    px(ctx, 1, 0, '#593c1e', 14, 16);
    px(ctx, 2, 1, '#a67b43', 12, 14);
    px(ctx, 3, 2, '#694722', 10, 5);
    ctx.clearRect(4, 3, 3, 3);
    ctx.clearRect(9, 3, 3, 3);
    px(ctx, 4, 9, '#855f31', 8, 5);
    px(ctx, 12, 8, '#383838', 1, 2);
  });

  reg(Tile.DOOR_OPEN, (ctx) => {
    px(ctx, 1, 0, 'rgba(89, 60, 30, 0.45)', 3, 16);
    px(ctx, 1, 0, '#593c1e', 1, 16);
  });

  reg(Tile.BED, (ctx) => {
    // Legs
    px(ctx, 0, 12, '#6e4e2a', 2, 4);
    px(ctx, 14, 12, '#6e4e2a', 2, 4);
    // Wooden frame
    px(ctx, 0, 11, '#8c6239', 16, 2);
    // Red blanket
    px(ctx, 4, 7, '#c92e2e', 12, 4);
    px(ctx, 4, 7, '#e04141', 12, 2);
    // White pillow
    px(ctx, 0, 6, '#f2f2f2', 4, 5);
    px(ctx, 0, 6, '#ffffff', 3, 2);
  });

  reg(Tile.GLASS, (ctx) => {
    px(ctx, 0, 0, '#a9d5e8', 16, 1);
    px(ctx, 0, 15, '#a9d5e8', 16, 1);
    px(ctx, 0, 0, '#a9d5e8', 1, 16);
    px(ctx, 15, 0, '#a9d5e8', 1, 16);
    ctx.fillStyle = 'rgba(210, 244, 255, 0.22)';
    ctx.fillRect(1, 1, 14, 14);
    px(ctx, 3, 3, '#e8fbff', 3, 1); px(ctx, 4, 4, '#e8fbff', 2, 1);
    px(ctx, 10, 10, '#e8fbff', 3, 1); px(ctx, 11, 11, '#e8fbff', 2, 1);
  });

  reg(Tile.BRICKS, (ctx) => {
    px(ctx, 0, 0, '#c4bdb0', 16, 16);
    const reds = ['#9e4637', '#a84f3f', '#8f3d2f', '#b55645'];
    for (let row = 0; row < 4; row++) {
      const y = row * 4;
      const off = (row % 2) * 4;
      for (let x = -4; x < 16; x += 8) {
        const bx = x + off;
        for (let dy = 0; dy < 3; dy++) {
          for (let dx = 0; dx < 7; dx++) {
            const tx = bx + dx;
            if (tx >= 0 && tx < 16) {
              px(ctx, tx, y + dy, reds[Math.floor(hash(tx, y + dy, 81) * reds.length)]);
            }
          }
        }
      }
    }
  });

  reg(Tile.STONE_BRICKS, (ctx) => {
    px(ctx, 0, 0, '#4f4f4f', 16, 16);
    const greys = ['#858585', '#7a7a7a', '#919191'];
    for (let row = 0; row < 2; row++) {
      const y = row * 8;
      const off = row === 1 ? 8 : 0;
      for (let x = -8; x < 16; x += 16) {
        for (let dy = 0; dy < 7; dy++) {
          for (let dx = 0; dx < 15; dx++) {
            const tx = (x + off + dx + 16) % 16;
            px(ctx, tx, y + dy, greys[Math.floor(hash(tx, y + dy, 82) * greys.length)]);
          }
        }
      }
    }
    px(ctx, 0, 0, '#9e9e9e', 15, 1);
    px(ctx, 0, 8, '#9e9e9e', 16, 1);
  });

  reg(Tile.BOOKSHELF, (ctx) => {
    drawPlanks(ctx, ['#b89458', '#ab874e'], '#6e522d', 83);
    px(ctx, 0, 2, '#3d2817', 16, 5);
    px(ctx, 0, 9, '#3d2817', 16, 5);
    const books = ['#b83227', '#2c6fb8', '#3e8e41', '#c9a326', '#7a3eb8', '#b8762c'];
    for (let x = 1; x < 15; x += 2) {
      const c1 = books[Math.floor(hash(x, 2, 84) * books.length)];
      const c2 = books[Math.floor(hash(x, 9, 85) * books.length)];
      px(ctx, x, 2, c1, 2, 5);
      px(ctx, x, 3, '#e8dcb5', 1, 1);
      px(ctx, x, 9, c2, 2, 5);
      px(ctx, x, 10, '#e8dcb5', 1, 1);
    }
  });

  reg(Tile.TNT, (ctx) => {
    for (let x = 0; x < 16; x++) {
      px(ctx, x, 0, x % 2 === 0 ? '#db382b' : '#b8281d', 1, 16);
    }
    px(ctx, 0, 5, '#ebebeb', 16, 6);
    px(ctx, 0, 5, '#d6d6d6', 16, 1);
    px(ctx, 0, 10, '#d6d6d6', 16, 1);
    // "TNT" pixel letters
    px(ctx, 2, 6, '#1a1a1a', 3, 1); px(ctx, 3, 7, '#1a1a1a', 1, 3);
    px(ctx, 6, 6, '#1a1a1a', 1, 4); px(ctx, 7, 7, '#1a1a1a', 1, 1); px(ctx, 8, 8, '#1a1a1a', 1, 1); px(ctx, 9, 6, '#1a1a1a', 1, 4);
    px(ctx, 11, 6, '#1a1a1a', 3, 1); px(ctx, 12, 7, '#1a1a1a', 1, 3);
  });

  reg(Tile.GLOWSTONE, (ctx) => fillNoise(ctx, ['#b8832c', '#d9a841', '#f7d86a', '#fff4a8', '#8f601d'], 88));
  reg(Tile.WOOL_WHITE, (ctx) => fillNoise(ctx, ['#ebebeb', '#e0e0e0', '#f5f5f5', '#d6d6d6'], 90));
  reg(Tile.WOOL_RED, (ctx) => fillNoise(ctx, ['#b82929', '#cc3535', '#9e2020', '#d94343'], 91));
  reg(Tile.WOOL_BLUE, (ctx) => fillNoise(ctx, ['#2b4eb8', '#355dcf', '#213f99', '#426be0'], 92));
  reg(Tile.WOOL_GREEN, (ctx) => fillNoise(ctx, ['#478529', '#549633', '#3a7020', '#60a83d'], 93));
  reg(Tile.WOOL_YELLOW, (ctx) => fillNoise(ctx, ['#debc28', '#ebd038', '#c7a41d', '#f5dc4c'], 94));

  reg(Tile.HAY_BALE, (ctx) => {
    fillNoise(ctx, ['#c9a628', '#b8941f', '#dbb93b', '#ad881a'], 95);
    px(ctx, 0, 4, '#b82e24', 16, 1);
    px(ctx, 0, 11, '#b82e24', 16, 1);
  });

  reg(Tile.PUMPKIN, (ctx) => {
    for (let x = 0; x < 16; x++) {
      px(ctx, x, 0, x % 4 === 0 ? '#a85a11' : '#d97e1c', 1, 16);
    }
    px(ctx, 0, 0, '#965110', 16, 1);
    px(ctx, 0, 15, '#8c4b0e', 16, 1);
    px(ctx, 7, 0, '#4f7a29', 2, 2);
  });

  reg(Tile.JACK_O_LANTERN, (ctx) => {
    for (let x = 0; x < 16; x++) px(ctx, x, 0, x % 4 === 0 ? '#a85a11' : '#d97e1c', 1, 16);
    px(ctx, 3, 4, '#fff27a', 3, 3); px(ctx, 10, 4, '#fff27a', 3, 3);
    px(ctx, 7, 7, '#fff27a', 2, 2);
    px(ctx, 3, 10, '#fff27a', 10, 3);
    px(ctx, 5, 10, '#d97e1c', 2, 1); px(ctx, 9, 10, '#d97e1c', 2, 1);
    px(ctx, 7, 12, '#d97e1c', 2, 1);
  });

  reg(Tile.MELON, (ctx) => {
    for (let x = 0; x < 16; x++) {
      px(ctx, x, 0, x % 4 < 2 ? '#6d9e2e' : '#4a701e', 1, 16);
    }
    for (let y = 0; y < 16; y += 3) {
      px(ctx, (y * 3) % 14, y, '#82b53c', 2, 1);
    }
  });

  reg(Tile.CACTUS, (ctx) => {
    px(ctx, 2, 0, '#487a2e', 12, 16);
    for (let x = 2; x < 14; x += 3) px(ctx, x, 0, '#365e21', 1, 16);
    px(ctx, 1, 3, '#1f3613', 1, 1); px(ctx, 14, 5, '#1f3613', 1, 1);
    px(ctx, 1, 10, '#1f3613', 1, 1); px(ctx, 14, 12, '#1f3613', 1, 1);
    px(ctx, 6, 4, '#1f3613', 1, 1); px(ctx, 9, 9, '#1f3613', 1, 1);
  });

  reg(Tile.SUGAR_CANE, (ctx) => {
    for (const sx of [3, 8, 12]) {
      px(ctx, sx, 0, '#8db854', 2, 16);
      px(ctx, sx, 4, '#6e943b', 2, 1);
      px(ctx, sx, 10, '#6e943b', 2, 1);
      px(ctx, sx + 1, 0, '#a8d46c', 1, 16);
    }
  });

  reg(Tile.TALL_GRASS, (ctx) => {
    for (const gx of [2, 4, 6, 8, 10, 12, 14]) {
      const h = 4 + Math.floor(hash(gx, 3, 99) * 8);
      px(ctx, gx, 16 - h, gx % 4 === 0 ? '#5c9132' : '#73ab41', 1, h);
    }
  });

  reg(Tile.POPPY, (ctx) => {
    px(ctx, 7, 8, '#3f7d22', 2, 8);
    px(ctx, 5, 11, '#4e8f2c', 2, 1);
    px(ctx, 5, 4, '#d92828', 6, 5);
    px(ctx, 6, 3, '#eb3b3b', 4, 5);
    px(ctx, 7, 5, '#2b1b1b', 2, 2);
  });

  reg(Tile.DANDELION, (ctx) => {
    px(ctx, 7, 9, '#4e8f2c', 2, 7);
    px(ctx, 6, 5, '#f5d227', 4, 4);
    px(ctx, 5, 6, '#ffe64d', 6, 2);
    px(ctx, 7, 6, '#d6a61a', 2, 2);
  });

  reg(Tile.CORNFLOWER, (ctx) => {
    px(ctx, 7, 9, '#3f7d22', 2, 7);
    px(ctx, 5, 5, '#3b6fe0', 6, 4);
    px(ctx, 6, 4, '#5a8cff', 4, 5);
    px(ctx, 7, 6, '#263a7d', 2, 2);
  });

  reg(Tile.RED_MUSHROOM, (ctx) => {
    px(ctx, 7, 10, '#d9ceb8', 2, 6);
    px(ctx, 4, 6, '#c92d2d', 8, 5);
    px(ctx, 5, 5, '#de3b3b', 6, 3);
    px(ctx, 5, 7, '#ffffff', 1, 1); px(ctx, 9, 6, '#ffffff', 1, 1); px(ctx, 10, 9, '#ffffff', 1, 1);
  });

  reg(Tile.BROWN_MUSHROOM, (ctx) => {
    px(ctx, 7, 11, '#d9ceb8', 2, 5);
    px(ctx, 5, 7, '#8f6948', 6, 4);
    px(ctx, 6, 6, '#a67b56', 4, 2);
  });

  reg(Tile.DEAD_BUSH, (ctx) => {
    px(ctx, 7, 10, '#785630', 2, 6);
    px(ctx, 4, 7, '#8c653a', 3, 2);
    px(ctx, 9, 6, '#8c653a', 3, 2);
    px(ctx, 3, 5, '#6e4e2a', 2, 2);
    px(ctx, 11, 4, '#6e4e2a', 2, 2);
  });

  reg(Tile.COBWEB, (ctx) => {
    ctx.strokeStyle = 'rgba(240,240,240,0.85)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 16; i++) {
      px(ctx, i, i, '#e8e8e8');
      px(ctx, 15 - i, i, '#e8e8e8');
    }
    px(ctx, 4, 7, '#d9d9d9', 8, 1);
    px(ctx, 7, 4, '#d9d9d9', 1, 8);
    px(ctx, 2, 2, '#f0f0f0', 12, 1);
    px(ctx, 2, 13, '#f0f0f0', 12, 1);
  });

  reg(Tile.OAK_FENCE, (ctx) => {
    px(ctx, 6, 0, '#9e7c45', 4, 16);
    px(ctx, 7, 0, '#b89458', 2, 16);
    px(ctx, 0, 4, '#8f6f3b', 16, 2);
    px(ctx, 0, 10, '#8f6f3b', 16, 2);
  });

  reg(Tile.OAK_SAPLING, (ctx) => {
    px(ctx, 7, 9, '#6e4e2a', 2, 7);
    px(ctx, 4, 3, '#4e8f2c', 8, 6);
    px(ctx, 5, 2, '#5ca635', 6, 4);
    px(ctx, 6, 5, '#3b6e20', 4, 2);
  });

  reg(Tile.IRON_BLOCK, (ctx) => drawMineralBlock(ctx, '#ededed', '#d4d4d4', '#a8a8a8', '#ffffff'));
  reg(Tile.GOLD_BLOCK, (ctx) => drawMineralBlock(ctx, '#ffea63', '#f5cb2f', '#c99b18', '#fff8ad'));
  reg(Tile.DIAMOND_BLOCK, (ctx) => drawMineralBlock(ctx, '#8ef7f0', '#48dbd2', '#26b0a7', '#d4fffc'));
  reg(Tile.EMERALD_BLOCK, (ctx) => drawMineralBlock(ctx, '#6bff9a', '#23d95f', '#12a342', '#b8ffd0'));
  reg(Tile.COAL_BLOCK, (ctx) => drawMineralBlock(ctx, '#383838', '#212121', '#0e0e0e', '#4d4d4d'));

  reg(Tile.RAIL, (ctx) => {
    for (const x of [2, 6, 10, 14]) px(ctx, x, 11, '#755330', 2, 5);
    px(ctx, 0, 10, '#8f8f8f', 16, 2);
    px(ctx, 0, 10, '#d1d1d1', 16, 1);
  });

  // --- ITEMS ---
  reg(Item.COAL, (ctx) => {
    px(ctx, 4, 4, '#171717', 8, 8);
    px(ctx, 5, 3, '#2b2b2b', 6, 9);
    px(ctx, 6, 5, '#474747', 3, 2);
    px(ctx, 5, 9, '#0f0f0f', 4, 2);
  });
  reg(Item.RAW_IRON, (ctx) => {
    px(ctx, 4, 5, '#7a6350', 8, 7);
    px(ctx, 5, 4, '#b8947b', 6, 6);
    px(ctx, 6, 5, '#e3c3ab', 3, 3);
    px(ctx, 9, 8, '#e3c3ab', 2, 2);
  });
  reg(Item.RAW_COPPER, (ctx) => {
    px(ctx, 4, 5, '#7a452d', 8, 7);
    px(ctx, 5, 4, '#d97848', 6, 6);
    px(ctx, 6, 6, '#55b08e', 2, 2);
    px(ctx, 9, 5, '#f29e6d', 2, 2);
  });
  reg(Item.RAW_GOLD, (ctx) => {
    px(ctx, 4, 5, '#a87d14', 8, 7);
    px(ctx, 5, 4, '#f5c731', 6, 6);
    px(ctx, 6, 5, '#fff078', 3, 3);
  });
  reg(Item.IRON_INGOT, (ctx) => drawIngot(ctx, '#e8e8e8', '#cfcfcf', '#999999'));
  reg(Item.COPPER_INGOT, (ctx) => drawIngot(ctx, '#f2a179', '#d6784b', '#a34f2c'));
  reg(Item.GOLD_INGOT, (ctx) => drawIngot(ctx, '#fff27a', '#f5c731', '#c49312'));
  reg(Item.DIAMOND, (ctx) => {
    px(ctx, 6, 2, '#1f9e96', 4, 12);
    px(ctx, 4, 4, '#2dc4ba', 8, 8);
    px(ctx, 3, 6, '#48ebe0', 10, 4);
    px(ctx, 5, 4, '#a6fff9', 4, 4);
    px(ctx, 6, 5, '#ffffff', 2, 2);
  });
  reg(Item.EMERALD, (ctx) => {
    px(ctx, 5, 2, '#0b732e', 6, 12);
    px(ctx, 4, 3, '#17b84d', 8, 10);
    px(ctx, 5, 4, '#4ff084', 6, 7);
    px(ctx, 6, 4, '#c7ffd9', 2, 3);
  });
  reg(Item.REDSTONE, (ctx) => {
    fillNoise(ctx, ['#00000000'], 0);
    const pts: [number, number, string][] = [
      [7, 4, '#e31e1e'], [8, 5, '#ff4545'], [5, 6, '#b00c0c'], [6, 7, '#e31e1e'],
      [7, 7, '#ff6666'], [8, 7, '#e31e1e'], [9, 6, '#b00c0c'], [10, 8, '#e31e1e'],
      [4, 9, '#b00c0c'], [5, 9, '#e31e1e'], [6, 10, '#ff4545'], [7, 9, '#e31e1e'],
      [8, 10, '#b00c0c'], [9, 9, '#e31e1e'], [11, 10, '#b00c0c'], [6, 11, '#b00c0c'],
    ];
    for (const [x, y, c] of pts) px(ctx, x, y, c);
  });
  reg(Item.LAPIS, (ctx) => {
    px(ctx, 4, 5, '#19358c', 8, 6);
    px(ctx, 5, 4, '#2752cc', 6, 8);
    px(ctx, 6, 5, '#5988ff', 4, 3);
  });
  reg(Item.BRICK, (ctx) => drawIngot(ctx, '#cc6a56', '#a84d3b', '#7a3325'));
  reg(Item.STICK, (ctx) => {
    for (let i = 3; i <= 12; i++) {
      px(ctx, i, 15 - i, '#6e4e2a');
      px(ctx, i + 1, 15 - i, '#8c653a');
    }
  });
  reg(Item.FLINT, (ctx) => {
    px(ctx, 4, 6, '#262626', 8, 6);
    px(ctx, 5, 4, '#454545', 6, 7);
    px(ctx, 6, 5, '#737373', 3, 2);
  });
  reg(Item.STRING, (ctx) => {
    for (let i = 0; i < 8; i++) px(ctx, 4 + i, 4 + i, '#f0f0f0');
    px(ctx, 3, 8, '#d9d9d9', 10, 1);
  });
  reg(Item.FEATHER, (ctx) => {
    for (let i = 2; i < 13; i++) px(ctx, i, 14 - i, '#e8e8e8', 2, 2);
    px(ctx, 2, 13, '#8c7e6a', 2, 2);
    px(ctx, 11, 2, '#ffffff', 3, 3);
  });
  reg(Item.LEATHER, (ctx) => {
    px(ctx, 3, 3, '#784421', 10, 10);
    px(ctx, 4, 4, '#a66235', 8, 8);
    px(ctx, 5, 5, '#bd7444', 5, 3);
  });
  reg(Item.BONE, (ctx) => {
    px(ctx, 3, 11, '#f0ece1', 2, 2); px(ctx, 11, 3, '#f0ece1', 2, 2);
    px(ctx, 4, 10, '#f0ece1', 2, 2); px(ctx, 10, 4, '#f0ece1', 2, 2);
    for (let i = 4; i <= 10; i++) px(ctx, i, 14 - i, '#fffdf7', 2, 2);
  });
  reg(Item.GUNPOWDER, (ctx) => {
    fillNoise(ctx, ['#00000000'], 0);
    const pts = [[5,7],[6,6],[7,6],[8,7],[9,6],[10,8],[6,9],[7,9],[8,10],[5,10],[9,9],[7,8],[11,10]];
    for (const [x, y] of pts) px(ctx, x, y, (x + y) % 2 === 0 ? '#4d4d4d' : '#737373');
  });
  reg(Item.ROTTEN_FLESH, (ctx) => drawFoodMeat(ctx, '#824632', '#52803e', '#592b1d', '#6e3222'));
  reg(Item.ENDER_PEARL, (ctx) => {
    px(ctx, 4, 4, '#0c3b35', 8, 8);
    px(ctx, 5, 3, '#0c3b35', 6, 10);
    px(ctx, 3, 5, '#0c3b35', 10, 6);
    px(ctx, 5, 5, '#198f7d', 6, 6);
    px(ctx, 6, 5, '#59e8d3', 3, 2);
    px(ctx, 7, 7, '#a8fff2', 2, 2);
  });
  reg(Item.ARROW, (ctx) => {
    for (let i = 3; i <= 11; i++) px(ctx, i, 15 - i, '#8c653a');
    px(ctx, 11, 2, '#b0b0b0', 3, 3);
    px(ctx, 2, 11, '#f0f0f0', 3, 3);
  });
  reg(Item.BOW, (ctx) => {
    px(ctx, 3, 2, '#78552d', 2, 3);
    px(ctx, 5, 1, '#9c713c', 4, 2);
    px(ctx, 9, 2, '#78552d', 2, 2);
    px(ctx, 11, 4, '#78552d', 2, 3);
    px(ctx, 12, 7, '#78552d', 2, 4);
    px(ctx, 10, 11, '#78552d', 2, 2);
    px(ctx, 3, 5, '#d9d9d9', 1, 7);
    px(ctx, 4, 12, '#d9d9d9', 6, 1);
  });
  reg(Item.BOOK, (ctx) => {
    px(ctx, 3, 3, '#6e4221', 10, 10);
    px(ctx, 4, 4, '#8f5930', 8, 8);
    px(ctx, 4, 11, '#f2ead3', 8, 2);
    px(ctx, 5, 5, '#a86b3d', 6, 5);
  });
  reg(Item.PAPER, (ctx) => {
    px(ctx, 3, 3, '#d9d9d9', 10, 10);
    px(ctx, 4, 4, '#f7f7f7', 8, 8);
    px(ctx, 5, 6, '#c4c4c4', 6, 1);
    px(ctx, 5, 9, '#c4c4c4', 5, 1);
  });
  reg(Item.WHEAT, (ctx) => {
    for (let i = 0; i < 3; i++) {
      const x = 4 + i * 3;
      px(ctx, x, 5, '#e8c435', 2, 8);
      px(ctx, x, 3, '#f7dc59', 2, 3);
      px(ctx, x + 1, 11, '#b8941f', 1, 4);
    }
    px(ctx, 3, 10, '#8f6b18', 10, 1);
  });
  reg(Item.SEEDS, (ctx) => {
    const pts = [[4,8],[6,6],[8,7],[10,9],[7,10],[5,11],[9,5]];
    for (const [x, y] of pts) px(ctx, x, y, '#6ca339', 2, 2);
  });
  reg(Item.CLAY_BALL, (ctx) => {
    px(ctx, 4, 5, '#89909e', 8, 6);
    px(ctx, 5, 4, '#a6aebf', 6, 8);
    px(ctx, 6, 5, '#c2cadb', 3, 2);
  });
  reg(Item.GLOWSTONE_DUST, (ctx) => {
    const pts = [[6,4],[7,5],[8,4],[5,7],[7,7],[9,6],[10,8],[6,9],[8,10],[4,10],[9,10]];
    for (const [x, y] of pts) px(ctx, x, y, (x + y) % 2 === 0 ? '#ffe666' : '#d99e26');
  });

  // --- FOOD ---
  reg(Item.APPLE, (ctx) => {
    px(ctx, 7, 2, '#6e4e2a', 2, 2);
    px(ctx, 8, 2, '#5ca635', 2, 2);
    px(ctx, 4, 4, '#b81d1d', 8, 9);
    px(ctx, 3, 6, '#d92828', 10, 6);
    px(ctx, 5, 5, '#f25757', 3, 3);
    px(ctx, 6, 5, '#ffa3a3', 1, 1);
  });
  reg(Item.GOLDEN_APPLE, (ctx) => {
    px(ctx, 7, 2, '#6e4e2a', 2, 2);
    px(ctx, 4, 4, '#c99316', 8, 9);
    px(ctx, 3, 6, '#f5c731', 10, 6);
    px(ctx, 5, 5, '#fff078', 3, 3);
    px(ctx, 6, 5, '#ffffff', 1, 1);
  });
  reg(Item.BREAD, (ctx) => {
    px(ctx, 2, 7, '#754e1d', 12, 5);
    px(ctx, 3, 5, '#ba8034', 10, 6);
    px(ctx, 4, 5, '#e0a955', 8, 3);
    px(ctx, 5, 6, '#ba8034', 1, 2); px(ctx, 9, 6, '#ba8034', 1, 2);
  });
  reg(Item.RAW_PORK, (ctx) => drawFoodMeat(ctx, '#f29ea5', '#ffbfc5', '#c96f77'));
  reg(Item.COOKED_PORK, (ctx) => drawFoodMeat(ctx, '#d9ad7c', '#edd0a6', '#a67b4d'));
  reg(Item.RAW_BEEF, (ctx) => drawFoodMeat(ctx, '#c93838', '#e66363', '#8c1f1f'));
  reg(Item.COOKED_BEEF, (ctx) => drawFoodMeat(ctx, '#73442e', '#996045', '#4a2819'));
  reg(Item.RAW_MUTTON, (ctx) => drawFoodMeat(ctx, '#d45050', '#eb8888', '#992e2e'));
  reg(Item.COOKED_MUTTON, (ctx) => drawFoodMeat(ctx, '#9c5f3f', '#bf825f', '#693c24'));
  reg(Item.RAW_CHICKEN, (ctx) => drawFoodMeat(ctx, '#f0d5be', '#fff0e0', '#cfa88c'));
  reg(Item.COOKED_CHICKEN, (ctx) => drawFoodMeat(ctx, '#c4833e', '#e0a25e', '#8c5422'));
  reg(Item.MELON_SLICE, (ctx) => {
    px(ctx, 3, 10, '#4f8226', 10, 3);
    px(ctx, 4, 7, '#e33b3b', 8, 4);
    px(ctx, 5, 5, '#f25757', 6, 3);
    px(ctx, 6, 7, '#261717', 1, 1); px(ctx, 9, 8, '#261717', 1, 1);
  });

  // --- UTILITY ---
  const drawBucket = (fill?: string, fillLight?: string) => (ctx: CanvasRenderingContext2D) => {
    px(ctx, 3, 4, '#6b6b6b', 10, 9);
    px(ctx, 4, 12, '#6b6b6b', 8, 2);
    px(ctx, 4, 5, '#b8b8b8', 8, 7);
    px(ctx, 5, 5, '#e0e0e0', 3, 7);
    if (fill) {
      px(ctx, 4, 4, fill, 8, 3);
      if (fillLight) px(ctx, 5, 5, fillLight, 4, 1);
    } else {
      px(ctx, 4, 4, '#474747', 8, 2);
    }
  };
  reg(Item.BUCKET, drawBucket());
  reg(Item.WATER_BUCKET, drawBucket('#2d6be0', '#7ab0ff'));
  reg(Item.LAVA_BUCKET, drawBucket('#e85a17', '#ffce3b'));

  reg(Item.FLINT_AND_STEEL, (ctx) => {
    px(ctx, 3, 6, '#8f8f8f', 6, 6);
    px(ctx, 4, 7, '#c4c4c4', 4, 4);
    px(ctx, 9, 4, '#363636', 4, 5);
    px(ctx, 10, 5, '#595959', 2, 2);
  });
  reg(Item.SHEARS, (ctx) => {
    px(ctx, 3, 9, '#9e9e9e', 4, 4);
    px(ctx, 9, 9, '#9e9e9e', 4, 4);
    px(ctx, 5, 7, '#cfcfcf', 6, 2);
    px(ctx, 4, 4, '#e6e6e6', 3, 4);
    px(ctx, 9, 4, '#e6e6e6', 3, 4);
  });
  reg(Item.COMPASS, (ctx) => {
    px(ctx, 3, 4, '#6e6e6e', 10, 8);
    px(ctx, 4, 3, '#a8a8a8', 8, 10);
    px(ctx, 5, 5, '#2b2b2b', 6, 6);
    px(ctx, 7, 5, '#e31e1e', 2, 3);
    px(ctx, 7, 8, '#e8e8e8', 2, 2);
  });

  // --- TOOLS ---
  const tiers: [string, string, string, number][] = [
    ['#8c6239', '#b07f4d', '#5e3f21', 0], // wood
    ['#8a8a8a', '#b3b3b3', '#595959', 1], // stone
    ['#cfcfcf', '#f5f5f5', '#8f8f8f', 2], // iron
    ['#f5c731', '#fff27a', '#b88912', 3], // gold
    ['#3ee0d6', '#9cfcf6', '#1e9991', 4], // diamond
  ];
  for (const [m, l, d, i] of tiers) {
    reg(Item.WOOD_PICKAXE + i, (ctx) => drawPickaxe(ctx, m, l, d));
    reg(Item.WOOD_AXE + i, (ctx) => drawAxe(ctx, m, l, d));
    reg(Item.WOOD_SHOVEL + i, (ctx) => drawShovel(ctx, m, l, d));
    reg(Item.WOOD_SWORD + i, (ctx) => drawSword(ctx, m, l, d));
  }

  // --- ARMOR ---
  const armorSets: [number, string, string, string][] = [
    [Item.LEATHER_HELMET, '#b86d3b', '#965429', '#5c3114'],
    [Item.IRON_HELMET, '#f5f5f5', '#cfcfcf', '#8c8c8c'],
    [Item.GOLD_HELMET, '#fff27a', '#f5c731', '#b58812'],
    [Item.DIAMOND_HELMET, '#9cfcf6', '#3ee0d6', '#1d948d'],
  ];
  for (const [base, l, m, d] of armorSets) {
    reg(base, (ctx) => drawArmorIcon(ctx, 'helmet', l, m, d));
    reg(base + 1, (ctx) => drawArmorIcon(ctx, 'chest', l, m, d));
    reg(base + 2, (ctx) => drawArmorIcon(ctx, 'legs', l, m, d));
    reg(base + 3, (ctx) => drawArmorIcon(ctx, 'boots', l, m, d));
  }

  // --- CRACK STAGES 0..9 ---
  for (let stage = 0; stage < 10; stage++) {
    const [c, ctx] = makeCanvas(16, 16);
    ctx.fillStyle = 'rgba(0,0,0,0.68)';
    const count = 4 + stage * 5;
    for (let i = 0; i < count; i++) {
      const a = hash(i, stage, 901) * Math.PI * 2;
      const dist = hash(i, stage, 902) * (2 + stage * 0.85);
      const x = Math.round(8 + Math.cos(a) * dist);
      const y = Math.round(8 + Math.sin(a) * dist);
      if (x >= 0 && x < 16 && y >= 0 && y < 16) {
        ctx.fillRect(x, y, 1, 1);
        if (stage >= 4 && i % 3 === 0) ctx.fillRect(Math.min(15, x + 1), y, 1, 1);
        if (stage >= 7 && i % 2 === 0) ctx.fillRect(x, Math.min(15, y + 1), 1, 1);
      }
    }
    crackSprites.push(c);
  }
}

export function getSprite(id: number): HTMLCanvasElement | undefined {
  if (!initialized) initTextures();
  return sprites.get(id);
}

export function getCrackSprite(stage: number): HTMLCanvasElement {
  if (!initialized) initTextures();
  return crackSprites[Math.max(0, Math.min(9, stage))];
}

export function getIconUrl(id: number): string {
  if (!initialized) initTextures();
  let url = dataUrls.get(id);
  if (!url) {
    const c = sprites.get(id);
    if (c) {
      url = c.toDataURL('image/png');
      dataUrls.set(id, url);
    } else {
      return '';
    }
  }
  return url;
}
