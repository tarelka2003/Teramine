import {
  Biome,
  CHUNK_WIDTH,
  DEEPSLATE_START,
  Item,
  InventorySlot,
  SEA_LEVEL,
  SPAWN_TX,
  TILE_DEFS,
  Tile,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './constants';

function hash2(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function noise1D(x: number, seed: number): number {
  const xi = Math.floor(x);
  const xf = x - xi;
  const u = fade(xf);
  return lerp(hash2(xi, 0, seed), hash2(xi + 1, 0, seed), u);
}

function noise2D(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = fade(xf);
  const v = fade(yf);
  const aa = hash2(xi, yi, seed);
  const ba = hash2(xi + 1, yi, seed);
  const ab = hash2(xi, yi + 1, seed);
  const bb = hash2(xi + 1, yi + 1, seed);
  return lerp(lerp(aa, ba, u), lerp(ab, bb, u), v);
}

function fbm1D(x: number, seed: number, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += noise1D(x * freq, seed + i * 1013) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

export function getBiomeAt(tx: number, seed: number): Biome {
  const distFromSpawn = Math.abs(tx - SPAWN_TX);
  // Guarantee welcoming Plains around spawn X: -180..+180
  if (distFromSpawn < 180) return Biome.PLAINS;

  const temp = fbm1D(tx * 0.0022 + 13.7, seed + 17, 3);
  const moist = fbm1D(tx * 0.0026 + 41.2, seed + 53, 3);
  const cont = fbm1D(tx * 0.0017 + 91.5, seed + 97, 3);

  if (cont < 0.23 && distFromSpawn > 320) return Biome.OCEAN;
  if (cont > 0.77) return Biome.MOUNTAINS;

  if (temp < 0.30) return moist > 0.52 ? Biome.TAIGA : Biome.SNOWY;
  if (temp > 0.68) {
    if (moist < 0.35) return Biome.DESERT;
    if (moist < 0.58) return Biome.SAVANNA;
    return Biome.JUNGLE;
  }
  if (moist > 0.68) return Biome.SWAMP;
  if (moist > 0.48) return Biome.FOREST;
  return Biome.PLAINS;
}

export function getSurfaceY(tx: number, seed: number): number {
  const biome = getBiomeAt(tx, seed);
  const base = fbm1D(tx * 0.015, seed + 301, 4);
  const detail = fbm1D(tx * 0.06, seed + 409, 2);

  let y = SEA_LEVEL - 4 - (base - 0.5) * 16 - (detail - 0.5) * 4;
  if (biome === Biome.PLAINS) {
    y = SEA_LEVEL - 3 - (base - 0.5) * 9 - (detail - 0.5) * 2;
  } else if (biome === Biome.FOREST) {
    y = SEA_LEVEL - 5 - (base - 0.5) * 12 - (detail - 0.5) * 3;
  } else if (biome === Biome.DESERT) {
    y = SEA_LEVEL - 3 - (base - 0.5) * 8;
  } else if (biome === Biome.SAVANNA) {
    y = SEA_LEVEL - 4 - (base - 0.5) * 9;
  } else if (biome === Biome.SWAMP) {
    y = SEA_LEVEL - 1 - (base - 0.5) * 5;
  } else if (biome === Biome.TAIGA || biome === Biome.SNOWY) {
    y = SEA_LEVEL - 6 - (base - 0.5) * 15;
  } else if (biome === Biome.JUNGLE) {
    y = SEA_LEVEL - 6 - (base - 0.5) * 18;
  } else if (biome === Biome.MOUNTAINS) {
    const peak = fbm1D(tx * 0.024, seed + 521, 4);
    y = SEA_LEVEL - 18 - peak * 28 - (detail - 0.5) * 6;
  } else if (biome === Biome.OCEAN) {
    y = SEA_LEVEL + 6 + (0.5 - base) * 14 + 4;
  }

  // Smooth gently right at spawn platform X: -8..+8
  const dSpawn = Math.abs(tx - SPAWN_TX);
  if (dSpawn < 12) {
    const t = dSpawn / 12;
    const flatY = SEA_LEVEL - 4;
    y = lerp(flatY, y, fade(t));
  }

  return Math.max(16, Math.min(WORLD_HEIGHT - 36, Math.round(y)));
}

export interface GeneratedChunk {
  tiles: Uint8Array; // size CHUNK_WIDTH * WORLD_HEIGHT
  bg: Uint8Array; // background walls
  biomes: Biome[];
  lootChests: { tx: number; ty: number; items: (InventorySlot | null)[] }[];
}

function makeLootChest(seed: number, tx: number, ty: number, isSurface: boolean): (InventorySlot | null)[] {
  const slots: (InventorySlot | null)[] = new Array(27).fill(null);
  const pick = (i: number) => hash2(tx + i * 7, ty + i * 13, seed + 8888);
  const pool: { id: number; min: number; max: number; chance: number }[] = isSurface
    ? [
        { id: Item.BREAD, min: 2, max: 6, chance: 0.9 },
        { id: Tile.OAK_PLANKS, min: 8, max: 20, chance: 0.8 },
        { id: Tile.TORCH, min: 4, max: 12, chance: 0.85 },
        { id: Item.APPLE, min: 2, max: 5, chance: 0.7 },
        { id: Item.IRON_INGOT, min: 1, max: 4, chance: 0.6 },
        { id: Item.WOOD_PICKAXE, min: 1, max: 1, chance: 0.5 },
        { id: Item.COAL, min: 4, max: 10, chance: 0.8 },
      ]
    : [
        { id: Item.IRON_INGOT, min: 2, max: 6, chance: 0.85 },
        { id: Item.GOLD_INGOT, min: 1, max: 5, chance: 0.65 },
        { id: Item.DIAMOND, min: 1, max: 3, chance: 0.35 },
        { id: Item.REDSTONE, min: 4, max: 12, chance: 0.75 },
        { id: Item.LAPIS, min: 3, max: 9, chance: 0.65 },
        { id: Tile.TORCH, min: 8, max: 20, chance: 0.9 },
        { id: Tile.RAIL, min: 6, max: 16, chance: 0.8 },
        { id: Item.BREAD, min: 2, max: 5, chance: 0.7 },
        { id: Item.GOLDEN_APPLE, min: 1, max: 2, chance: 0.3 },
        { id: Item.STRING, min: 3, max: 8, chance: 0.75 },
        { id: Item.EMERALD, min: 1, max: 3, chance: 0.3 },
      ];

  let idx = 0;
  for (let i = 0; i < pool.length && idx < 27; i++) {
    const p = pool[i];
    if (pick(i) < p.chance) {
      const count = p.min + Math.floor(pick(i + 50) * (p.max - p.min + 1));
      const slotPos = Math.floor(pick(i + 90) * 27);
      const pos = slots[slotPos] ? idx : slotPos;
      slots[pos] = { id: p.id, count };
      idx++;
    }
  }
  return slots;
}

export function generateChunk(chunkIdx: number, seed: number): GeneratedChunk {
  const startTx = chunkIdx * CHUNK_WIDTH;
  const tiles = new Uint8Array(CHUNK_WIDTH * WORLD_HEIGHT);
  const bg = new Uint8Array(CHUNK_WIDTH * WORLD_HEIGHT);
  const biomes: Biome[] = new Array(CHUNK_WIDTH);
  const surfaceHeights: number[] = new Array(CHUNK_WIDTH);
  const lootChests: { tx: number; ty: number; items: (InventorySlot | null)[] }[] = [];

  const setTile = (lx: number, y: number, id: number) => {
    if (lx < 0 || lx >= CHUNK_WIDTH || y < 0 || y >= WORLD_HEIGHT) return;
    tiles[y * CHUNK_WIDTH + lx] = id;
  };
  const getTile = (lx: number, y: number): number => {
    if (lx < 0 || lx >= CHUNK_WIDTH || y < 0 || y >= WORLD_HEIGHT) return 0;
    return tiles[y * CHUNK_WIDTH + lx];
  };
  const setBg = (lx: number, y: number, id: number) => {
    if (lx < 0 || lx >= CHUNK_WIDTH || y < 0 || y >= WORLD_HEIGHT) return;
    bg[y * CHUNK_WIDTH + lx] = id;
  };
  const getBg = (lx: number, y: number): number => {
    if (lx < 0 || lx >= CHUNK_WIDTH || y < 0 || y >= WORLD_HEIGHT) return 0;
    return bg[y * CHUNK_WIDTH + lx];
  };

  // Pass 1: Terrain columns, deepslate, bedrock, oceans, background walls
  for (let lx = 0; lx < CHUNK_WIDTH; lx++) {
    const tx = startTx + lx;
    if (tx >= WORLD_WIDTH) break;
    const biome = getBiomeAt(tx, seed);
    biomes[lx] = biome;
    const sy = getSurfaceY(tx, seed);
    surfaceHeights[lx] = sy;

    const topBlock =
      biome === Biome.DESERT || biome === Biome.OCEAN
        ? Tile.SAND
        : biome === Biome.SNOWY
        ? Tile.SNOW_GRASS
        : biome === Biome.SAVANNA
        ? Tile.SAVANNA_GRASS
        : biome === Biome.SWAMP
        ? Tile.SWAMP_GRASS
        : biome === Biome.JUNGLE
        ? Tile.JUNGLE_GRASS
        : biome === Biome.TAIGA && hash2(tx, 11, seed + 77) > 0.65
        ? Tile.PODZOL
        : biome === Biome.MOUNTAINS && sy < 34
        ? Tile.SNOW_BLOCK
        : biome === Biome.MOUNTAINS && sy < 44
        ? Tile.STONE
        : Tile.GRASS;

    const subBlock = biome === Biome.DESERT ? Tile.SAND : Tile.DIRT;
    const subDepth = biome === Biome.DESERT ? 4 + Math.floor(hash2(tx, 3, seed) * 3) : 3 + Math.floor(hash2(tx, 5, seed) * 3);
    const deepLine = DEEPSLATE_START + Math.floor((hash2(tx, 19, seed + 91) - 0.5) * 6);

    for (let y = 0; y < WORLD_HEIGHT; y++) {
      if (y < sy) {
        if (y >= SEA_LEVEL) {
          setTile(lx, y, biome === Biome.SNOWY && y === SEA_LEVEL ? Tile.ICE : Tile.WATER);
        }
        continue;
      }

      // Bedrock ragged bottom
      if (y >= WORLD_HEIGHT - 1 || (y >= WORLD_HEIGHT - 4 && hash2(tx, y, seed + 999) > (y - (WORLD_HEIGHT - 5)) * 0.25)) {
        setTile(lx, y, Tile.BEDROCK);
        setBg(lx, y, Tile.BEDROCK);
        continue;
      }

      // Surface & sub-surface
      if (y === sy) {
        setTile(lx, y, biome === Biome.OCEAN && hash2(tx, y, seed + 33) > 0.72 ? Tile.GRAVEL : topBlock);
        setBg(lx, y, subBlock);
      } else if (y < sy + subDepth) {
        setTile(lx, y, subBlock);
        setBg(lx, y, subBlock);
      } else if (biome === Biome.DESERT && y < sy + subDepth + 4) {
        setTile(lx, y, Tile.SANDSTONE);
        setBg(lx, y, Tile.SANDSTONE);
      } else if (y >= deepLine + (hash2(tx, y, seed + 333) > 0.5 ? 2 : -2)) {
        setTile(lx, y, Tile.DEEPSLATE);
        setBg(lx, y, Tile.DEEPSLATE);
      } else {
        setTile(lx, y, Tile.STONE);
        setBg(lx, y, Tile.STONE);
      }
    }

    // Snow dusting on snowy plains
    if (biome === Biome.SNOWY && sy < SEA_LEVEL && getTile(lx, sy - 1) === Tile.AIR) {
      setTile(lx, sy - 1, Tile.SNOW_LAYER);
    }

    // Ocean clay patches
    if (biome === Biome.OCEAN && hash2(tx, 7, seed + 55) > 0.78) {
      setTile(lx, sy, Tile.CLAY);
    }
  }

  // Pass 2: Caves & caverns & ore veins
  for (let lx = 0; lx < CHUNK_WIDTH; lx++) {
    const tx = startTx + lx;
    if (tx >= WORLD_WIDTH) break;
    const sy = surfaceHeights[lx];
    const biome = biomes[lx];

    for (let y = sy + 3; y < WORLD_HEIGHT - 4; y++) {
      const cur = getTile(lx, y);
      if (cur === Tile.AIR || cur === Tile.WATER || cur === Tile.BEDROCK) continue;

      // Carve organic caves
      const c1 = noise2D(tx * 0.065, y * 0.09, seed + 701);
      const c2 = noise2D(tx * 0.13 + 30, y * 0.15 + 15, seed + 709);
      const isWorm = Math.abs(c1 - 0.5) < 0.072 && y > sy + 4;
      const isCavern = c1 > 0.76 && c2 > 0.54 && y > sy + 14 && y < WORLD_HEIGHT - 8;
      // Don't flood directly under ocean bed
      const underOceanSafe = biome !== Biome.OCEAN || y > sy + 8;

      if ((isWorm || isCavern) && underOceanSafe) {
        if (y > 158) {
          setTile(lx, y, Tile.LAVA);
        } else {
          setTile(lx, y, Tile.AIR);
        }
        continue;
      }

      // Gravel / Dirt pockets in stone
      if (cur === Tile.STONE) {
        const pocket = noise2D(tx * 0.18, y * 0.18, seed + 811);
        if (pocket > 0.85) {
          setTile(lx, y, y < sy + 35 ? Tile.DIRT : Tile.GRAVEL);
          continue;
        }
      }

      // Ore generation with authentic depths
      const isDeep = cur === Tile.DEEPSLATE;
      const r = hash2(tx, y, seed + 1231);
      const r2 = noise2D(tx * 0.25, y * 0.25, seed + 1301);

      if (r2 > 0.74) {
        if (y > 132 && y < 186 && r < 0.14) {
          setTile(lx, y, isDeep ? Tile.DEEPSLATE_DIAMOND_ORE : Tile.DIAMOND_ORE);
        } else if (biome === Biome.MOUNTAINS && y > 35 && y < 150 && r < 0.08) {
          setTile(lx, y, isDeep ? Tile.DEEPSLATE_EMERALD_ORE : Tile.EMERALD_ORE);
        } else if (y > 102 && y < 178 && r < 0.28) {
          setTile(lx, y, isDeep ? Tile.DEEPSLATE_REDSTONE_ORE : Tile.REDSTONE_ORE);
        } else if (y > 88 && y < 172 && r < 0.36) {
          setTile(lx, y, isDeep ? Tile.DEEPSLATE_GOLD_ORE : Tile.GOLD_ORE);
        } else if (y > 78 && y < 160 && r < 0.43) {
          setTile(lx, y, isDeep ? Tile.DEEPSLATE_LAPIS_ORE : Tile.LAPIS_ORE);
        } else if (y > 40 && y < 166 && r < 0.65) {
          setTile(lx, y, isDeep ? Tile.DEEPSLATE_IRON_ORE : Tile.IRON_ORE);
        } else if (y > 42 && y < 118 && r < 0.78) {
          setTile(lx, y, Tile.COPPER_ORE);
        } else if (y > 22 && y < 138 && r < 0.94) {
          setTile(lx, y, isDeep ? Tile.DEEPSLATE_COAL_ORE : Tile.COAL_ORE);
        }
      }
    }
  }

  // Pass 3: Rare Abandoned Mineshaft segment inside chunk
  const mineRoll = hash2(chunkIdx, 42, seed + 4444);
  if (mineRoll < 0.11 && Math.abs(startTx - SPAWN_TX) > 25) {
    const my = 94 + Math.floor(hash2(chunkIdx, 99, seed + 4445) * 48);
    for (let lx = 2; lx < CHUNK_WIDTH - 2; lx++) {
      for (let dy = -2; dy <= 0; dy++) {
        setTile(lx, my + dy, Tile.AIR);
        setBg(lx, my + dy, Tile.OAK_PLANKS);
      }
      setTile(lx, my + 1, Tile.OAK_PLANKS);
      if (lx % 6 === 3) {
        setTile(lx, my, Tile.OAK_FENCE);
        setTile(lx, my - 1, Tile.OAK_FENCE);
        setTile(lx, my - 2, Tile.OAK_PLANKS);
        if (lx === 9) setTile(lx, my - 1, Tile.TORCH);
      } else if (lx % 3 === 0) {
        setTile(lx, my, Tile.RAIL);
      }
      if (hash2(startTx + lx, my - 2, seed + 4450) > 0.88 && getTile(lx, my - 2) === Tile.AIR) {
        setTile(lx, my - 2, Tile.COBWEB);
      }
    }
    // Loot chest in mineshaft
    const chestLx = 16;
    setTile(chestLx, my, Tile.CHEST);
    lootChests.push({
      tx: startTx + chestLx,
      ty: my,
      items: makeLootChest(seed, startTx + chestLx, my, false),
    });
  }

  // Pass 4: Occasional wooden surface cabin or desert ruin
  const cabinRoll = hash2(chunkIdx, 7, seed + 5555);
  if (cabinRoll < 0.06 && Math.abs(startTx + 14 - SPAWN_TX) > 28) {
    const cx = 12;
    const baseY = surfaceHeights[cx];
    const b = biomes[cx];
    if (b === Biome.PLAINS || b === Biome.FOREST || b === Biome.TAIGA || b === Biome.SAVANNA) {
      const planks = b === Biome.TAIGA ? Tile.SPRUCE_PLANKS : b === Biome.SAVANNA ? Tile.ACACIA_PLANKS : Tile.OAK_PLANKS;
      const log = b === Biome.TAIGA ? Tile.SPRUCE_LOG : b === Biome.SAVANNA ? Tile.ACACIA_LOG : Tile.OAK_LOG;
      // Level foundation
      for (let x = cx - 4; x <= cx + 4; x++) {
        for (let y = baseY; y <= baseY + 3; y++) setTile(x, y, Tile.COBBLESTONE);
        for (let y = baseY - 1; y >= baseY - 5; y--) {
          setTile(x, y, Tile.AIR);
          setBg(x, y, planks);
        }
      }
      // Walls & roof
      for (let y = baseY - 1; y >= baseY - 4; y--) {
        setTile(cx - 4, y, y === baseY - 2 ? Tile.GLASS : log);
        setTile(cx + 4, y, y === baseY - 2 ? Tile.GLASS : log);
      }
      for (let x = cx - 5; x <= cx + 5; x++) setTile(x, baseY - 5, log);
      setTile(cx - 4, baseY - 1, Tile.DOOR_CLOSED);
      setTile(cx - 2, baseY - 1, Tile.CRAFTING_TABLE);
      setTile(cx - 1, baseY - 1, Tile.FURNACE);
      setTile(cx + 1, baseY - 1, Tile.BED);
      setTile(cx + 3, baseY - 1, Tile.CHEST);
      setTile(cx, baseY - 3, Tile.TORCH);
      lootChests.push({
        tx: startTx + cx + 3,
        ty: baseY - 1,
        items: makeLootChest(seed, startTx + cx + 3, baseY - 1, true),
      });
      // Don't spawn trees on top of cabin
      return { tiles, bg, biomes, lootChests };
    }
  }

  // Pass 5: Trees & surface flora (kept safely inside [3..CHUNK_WIDTH-4] so zero clipping!)
  let lastTreeLx = -10;
  for (let lx = 3; lx < CHUNK_WIDTH - 3; lx++) {
    const tx = startTx + lx;
    if (tx >= WORLD_WIDTH) break;
    const biome = biomes[lx];
    const sy = surfaceHeights[lx];
    const top = getTile(lx, sy);
    if (getTile(lx, sy - 1) !== Tile.AIR && getTile(lx, sy - 1) !== Tile.SNOW_LAYER) continue;
    // Keep spawn platform clear
    if (Math.abs(tx - SPAWN_TX) < 5) continue;

    const r = hash2(tx, 17, seed + 6601);
    const treeChance =
      biome === Biome.FOREST ? 0.28 :
      biome === Biome.JUNGLE ? 0.32 :
      biome === Biome.TAIGA ? 0.24 :
      biome === Biome.PLAINS ? 0.08 :
      biome === Biome.SWAMP ? 0.14 :
      biome === Biome.SAVANNA ? 0.10 :
      biome === Biome.SNOWY ? 0.07 :
      biome === Biome.MOUNTAINS ? 0.06 : 0;

    if (r < treeChance && lx - lastTreeLx >= 4 && TILE_DEFS[top as Tile]?.solid && top !== Tile.STONE && top !== Tile.SAND && top !== Tile.WATER) {
      lastTreeLx = lx;
      let log: Tile = Tile.OAK_LOG;
      let leaves: Tile = Tile.OAK_LEAVES;
      let trunkH = 4 + Math.floor(hash2(tx, 23, seed + 6602) * 3);

      if (biome === Biome.FOREST && hash2(tx, 29, seed + 6603) > 0.55) {
        log = Tile.BIRCH_LOG;
        leaves = Tile.BIRCH_LEAVES;
      } else if (biome === Biome.TAIGA || biome === Biome.SNOWY) {
        log = Tile.SPRUCE_LOG;
        leaves = Tile.SPRUCE_LEAVES;
        trunkH = 5 + Math.floor(hash2(tx, 23, seed + 6602) * 3);
      } else if (biome === Biome.JUNGLE) {
        log = Tile.JUNGLE_LOG;
        leaves = Tile.JUNGLE_LEAVES;
        trunkH = 7 + Math.floor(hash2(tx, 23, seed + 6602) * 5);
      } else if (biome === Biome.SAVANNA) {
        log = Tile.ACACIA_LOG;
        leaves = Tile.ACACIA_LEAVES;
        trunkH = 5 + Math.floor(hash2(tx, 23, seed + 6602) * 2);
      }

      // Trunk (background layer — no hitbox)
      for (let i = 1; i <= trunkH; i++) {
        setBg(lx, sy - i, log);
      }

      // Canopy (background layer — no hitbox)
      const topY = sy - trunkH;
      if (biome === Biome.TAIGA || biome === Biome.SNOWY) {
        // Pine cone canopy
        for (let dy = -1; dy <= 3; dy++) {
          const rad = dy === -1 ? 0 : dy <= 0 ? 1 : dy <= 2 ? 2 : 1;
          for (let dx = -rad; dx <= rad; dx++) {
            if (getTile(lx + dx, topY + dy) === Tile.AIR && getBg(lx + dx, topY + dy) === Tile.AIR) {
              setBg(lx + dx, topY + dy, leaves);
            }
          }
        }
      } else {
        for (let dy = -2; dy <= 0; dy++) {
          const rad = dy === -2 ? 1 : 2;
          for (let dx = -rad; dx <= rad; dx++) {
            if (Math.abs(dx) === 2 && dy === -1 && hash2(tx + dx, topY + dy, seed + 77) > 0.7) continue;
            if (getTile(lx + dx, topY + dy) === Tile.AIR && getBg(lx + dx, topY + dy) === Tile.AIR) {
              setBg(lx + dx, topY + dy, leaves);
            }
          }
        }
      }
      continue;
    }

    // Desert Cactus & Dead bush (background layer — no hitbox)
    if (biome === Biome.DESERT && top === Tile.SAND) {
      if (r < 0.09 && lx - lastTreeLx >= 3) {
        lastTreeLx = lx;
        const h = 2 + Math.floor(hash2(tx, 31, seed + 6700) * 2);
        for (let i = 1; i <= h; i++) setBg(lx, sy - i, Tile.CACTUS);
      } else if (r > 0.88) {
        setBg(lx, sy - 1, Tile.DEAD_BUSH);
      }
      continue;
    }

    // Flowers, tall grass, pumpkins, melons, sugar cane
    if (top === Tile.GRASS || top === Tile.SAVANNA_GRASS || top === Tile.SWAMP_GRASS || top === Tile.JUNGLE_GRASS) {
      const f = hash2(tx, 61, seed + 6800);
      if (sy === SEA_LEVEL - 1 && f < 0.35 && (biome === Biome.SWAMP || biome === Biome.PLAINS || biome === Biome.JUNGLE)) {
        const h = 2 + Math.floor(f * 5);
        for (let i = 1; i <= h; i++) setBg(lx, sy - i, Tile.SUGAR_CANE);
      } else if (f < 0.28) {
        setBg(lx, sy - 1, Tile.TALL_GRASS);
      } else if (f < 0.33) {
        setBg(lx, sy - 1, Tile.POPPY);
      } else if (f < 0.38) {
        setBg(lx, sy - 1, Tile.DANDELION);
      } else if (f < 0.41 && (biome === Biome.PLAINS || biome === Biome.FOREST)) {
        setBg(lx, sy - 1, Tile.CORNFLOWER);
      } else if (f > 0.985 && biome === Biome.PLAINS) {
        setTile(lx, sy - 1, Tile.PUMPKIN);
      } else if (f > 0.975 && biome === Biome.JUNGLE) {
        setTile(lx, sy - 1, Tile.MELON);
      } else if (f > 0.96 && biome === Biome.SWAMP) {
        setBg(lx, sy - 1, hash2(tx, 62, seed) > 0.5 ? Tile.RED_MUSHROOM : Tile.BROWN_MUSHROOM);
      }
    }
  }

  return { tiles, bg, biomes, lootChests };
}
