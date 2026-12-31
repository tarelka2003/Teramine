export const WORLD_HALF_WIDTH = 5000;
export const WORLD_WIDTH = WORLD_HALF_WIDTH * 2 + 1; // 10,001 columns: -5000 .. +5000
export const SPAWN_TX = WORLD_HALF_WIDTH; // column 5000 === X: 0
export const WORLD_HEIGHT = 192; // Y: +128 (sky top) .. -63 (bedrock)
export const SEA_LEVEL = 64; // Y: 64
export const DEEPSLATE_START = 126; // Y: +2
export const CHUNK_WIDTH = 32;
export const NUM_CHUNKS = Math.ceil(WORLD_WIDTH / CHUNK_WIDTH);
export const TILE_SIZE = 32; // logical world pixel size (rendered crisp from 16x16 sprites)

export const GRAVITY = 28;
export const PLAYER_WIDTH = 0.62;
export const PLAYER_HEIGHT = 1.82;
export const PLAYER_REACH = 5.8;
export const DAY_DURATION_SEC = 600; // 10 minutes full day-night cycle

export type GameMode = 'survival' | 'creative';
export type ToolType = 'none' | 'pickaxe' | 'axe' | 'shovel' | 'sword' | 'shears';
export type MaterialSound = 'stone' | 'dirt' | 'grass' | 'wood' | 'sand' | 'gravel' | 'glass' | 'metal' | 'snow' | 'cloth' | 'water' | 'none';
export type ArmorSlot = 'helmet' | 'chestplate' | 'leggings' | 'boots';

export enum Biome {
  PLAINS = 'plains',
  FOREST = 'forest',
  TAIGA = 'taiga',
  DESERT = 'desert',
  MOUNTAINS = 'mountains',
  JUNGLE = 'jungle',
  SNOWY = 'snowy',
  OCEAN = 'ocean',
  SWAMP = 'swamp',
  SAVANNA = 'savanna',
}

export const BIOME_NAMES: Record<Biome, string> = {
  [Biome.PLAINS]: 'Равнина',
  [Biome.FOREST]: 'Лес',
  [Biome.TAIGA]: 'Тайга',
  [Biome.DESERT]: 'Пустыня',
  [Biome.MOUNTAINS]: 'Горы',
  [Biome.JUNGLE]: 'Джунгли',
  [Biome.SNOWY]: 'Снежная тундра',
  [Biome.OCEAN]: 'Океан',
  [Biome.SWAMP]: 'Болото',
  [Biome.SAVANNA]: 'Саванна',
};

export enum Tile {
  AIR = 0,
  GRASS = 1,
  DIRT = 2,
  STONE = 3,
  COBBLESTONE = 4,
  DEEPSLATE = 5,
  COBBLED_DEEPSLATE = 6,
  BEDROCK = 7,
  SAND = 8,
  SANDSTONE = 9,
  GRAVEL = 10,
  CLAY = 11,
  SNOW_GRASS = 12,
  SNOW_BLOCK = 13,
  ICE = 14,
  WATER = 15,
  LAVA = 16,
  OBSIDIAN = 17,

  OAK_LOG = 18,
  OAK_LEAVES = 19,
  OAK_PLANKS = 20,
  BIRCH_LOG = 21,
  BIRCH_LEAVES = 22,
  BIRCH_PLANKS = 23,
  SPRUCE_LOG = 24,
  SPRUCE_LEAVES = 25,
  SPRUCE_PLANKS = 26,
  JUNGLE_LOG = 27,
  JUNGLE_LEAVES = 28,
  JUNGLE_PLANKS = 29,
  ACACIA_LOG = 30,
  ACACIA_LEAVES = 31,
  ACACIA_PLANKS = 32,

  COAL_ORE = 33,
  IRON_ORE = 34,
  COPPER_ORE = 35,
  GOLD_ORE = 36,
  REDSTONE_ORE = 37,
  LAPIS_ORE = 38,
  DIAMOND_ORE = 39,
  EMERALD_ORE = 40,

  DEEPSLATE_COAL_ORE = 41,
  DEEPSLATE_IRON_ORE = 42,
  DEEPSLATE_GOLD_ORE = 43,
  DEEPSLATE_REDSTONE_ORE = 44,
  DEEPSLATE_LAPIS_ORE = 45,
  DEEPSLATE_DIAMOND_ORE = 46,
  DEEPSLATE_EMERALD_ORE = 47,

  CRAFTING_TABLE = 48,
  FURNACE = 49,
  FURNACE_LIT = 50,
  CHEST = 51,
  TORCH = 52,
  LADDER = 53,
  DOOR_CLOSED = 54,
  DOOR_OPEN = 55,
  BED = 56,
  GLASS = 57,
  BRICKS = 58,
  STONE_BRICKS = 59,
  MOSSY_COBBLESTONE = 60,
  BOOKSHELF = 61,
  TNT = 62,
  GLOWSTONE = 63,
  WOOL_WHITE = 64,
  WOOL_RED = 65,
  WOOL_BLUE = 66,
  WOOL_GREEN = 67,
  WOOL_YELLOW = 68,
  HAY_BALE = 69,
  PUMPKIN = 70,
  JACK_O_LANTERN = 71,
  MELON = 72,
  CACTUS = 73,
  SUGAR_CANE = 74,
  TALL_GRASS = 75,
  POPPY = 76,
  DANDELION = 77,
  CORNFLOWER = 78,
  RED_MUSHROOM = 79,
  BROWN_MUSHROOM = 80,
  DEAD_BUSH = 81,
  COBWEB = 82,
  OAK_FENCE = 83,
  OAK_SAPLING = 84,
  SNOW_LAYER = 85,
  IRON_BLOCK = 86,
  GOLD_BLOCK = 87,
  DIAMOND_BLOCK = 88,
  EMERALD_BLOCK = 89,
  COAL_BLOCK = 90,
  SAVANNA_GRASS = 91,
  SWAMP_GRASS = 92,
  JUNGLE_GRASS = 93,
  PODZOL = 94,
  COARSE_DIRT = 95,
  RAIL = 96,
}

export enum Item {
  COAL = 200,
  RAW_IRON = 201,
  RAW_COPPER = 202,
  RAW_GOLD = 203,
  IRON_INGOT = 204,
  COPPER_INGOT = 205,
  GOLD_INGOT = 206,
  DIAMOND = 207,
  EMERALD = 208,
  REDSTONE = 209,
  LAPIS = 210,
  BRICK = 211,
  STICK = 212,
  FLINT = 213,
  STRING = 214,
  FEATHER = 215,
  LEATHER = 216,
  BONE = 217,
  GUNPOWDER = 218,
  ROTTEN_FLESH = 219,
  ENDER_PEARL = 220,
  ARROW = 221,
  BOW = 222,
  BOOK = 223,
  PAPER = 224,
  WHEAT = 225,
  SEEDS = 226,
  CLAY_BALL = 227,
  GLOWSTONE_DUST = 228,

  // Food
  APPLE = 230,
  GOLDEN_APPLE = 231,
  BREAD = 232,
  RAW_PORK = 233,
  COOKED_PORK = 234,
  RAW_BEEF = 235,
  COOKED_BEEF = 236,
  RAW_MUTTON = 237,
  COOKED_MUTTON = 238,
  RAW_CHICKEN = 239,
  COOKED_CHICKEN = 240,
  MELON_SLICE = 241,

  // Buckets & Utility
  BUCKET = 250,
  WATER_BUCKET = 251,
  LAVA_BUCKET = 252,
  FLINT_AND_STEEL = 253,
  SHEARS = 254,
  COMPASS = 255,

  // Pickaxes
  WOOD_PICKAXE = 260,
  STONE_PICKAXE = 261,
  IRON_PICKAXE = 262,
  GOLD_PICKAXE = 263,
  DIAMOND_PICKAXE = 264,

  // Axes
  WOOD_AXE = 270,
  STONE_AXE = 271,
  IRON_AXE = 272,
  GOLD_AXE = 273,
  DIAMOND_AXE = 274,

  // Shovels
  WOOD_SHOVEL = 280,
  STONE_SHOVEL = 281,
  IRON_SHOVEL = 282,
  GOLD_SHOVEL = 283,
  DIAMOND_SHOVEL = 284,

  // Swords
  WOOD_SWORD = 290,
  STONE_SWORD = 291,
  IRON_SWORD = 292,
  GOLD_SWORD = 293,
  DIAMOND_SWORD = 294,

  // Armor - Leather
  LEATHER_HELMET = 300,
  LEATHER_CHESTPLATE = 301,
  LEATHER_LEGGINGS = 302,
  LEATHER_BOOTS = 303,

  // Armor - Iron
  IRON_HELMET = 310,
  IRON_CHESTPLATE = 311,
  IRON_LEGGINGS = 312,
  IRON_BOOTS = 313,

  // Armor - Gold
  GOLD_HELMET = 320,
  GOLD_CHESTPLATE = 321,
  GOLD_LEGGINGS = 322,
  GOLD_BOOTS = 323,

  // Armor - Diamond
  DIAMOND_HELMET = 330,
  DIAMOND_CHESTPLATE = 331,
  DIAMOND_LEGGINGS = 332,
  DIAMOND_BOOTS = 333,
}

export interface TileDef {
  id: Tile;
  name: string;
  solid: boolean; // blocks movement
  opaque: boolean; // blocks sky/light completely
  light?: number; // 0..15 emission
  lightPass?: number; // how much light is subtracted passing through (default 1 transparent, 15 opaque)
  hardness: number; // seconds to break by hand (Infinity for bedrock)
  tool?: ToolType;
  minTier?: number; // 0=hand, 1=wood, 2=stone, 3=iron, 4=diamond
  sound: MaterialSound;
  drop?: number; // item/tile id dropped (defaults to self)
  dropCount?: number;
  dropAlt?: { id: number; chance: number; min?: number; max?: number };
  particleColor: string;
  climbable?: boolean;
  gravity?: boolean;
  liquid?: boolean;
  replaceable?: boolean;
  nonFull?: boolean; // flora, torch, fence, door, bed, etc.
  flammable?: boolean;
}

export const TILE_DEFS: Record<Tile, TileDef> = {
  [Tile.AIR]: { id: Tile.AIR, name: 'Воздух', solid: false, opaque: false, hardness: 0, sound: 'none', particleColor: '#ffffff', replaceable: true },
  [Tile.GRASS]: { id: Tile.GRASS, name: 'Блок травы', solid: true, opaque: true, hardness: 0.75, tool: 'shovel', sound: 'grass', drop: Tile.DIRT, particleColor: '#6b9a3d' },
  [Tile.SAVANNA_GRASS]: { id: Tile.SAVANNA_GRASS, name: 'Трава саванны', solid: true, opaque: true, hardness: 0.75, tool: 'shovel', sound: 'grass', drop: Tile.DIRT, particleColor: '#a3a247' },
  [Tile.SWAMP_GRASS]: { id: Tile.SWAMP_GRASS, name: 'Болотная трава', solid: true, opaque: true, hardness: 0.75, tool: 'shovel', sound: 'grass', drop: Tile.DIRT, particleColor: '#5c7a49' },
  [Tile.JUNGLE_GRASS]: { id: Tile.JUNGLE_GRASS, name: 'Трава джунглей', solid: true, opaque: true, hardness: 0.75, tool: 'shovel', sound: 'grass', drop: Tile.DIRT, particleColor: '#4e9e2e' },
  [Tile.SNOW_GRASS]: { id: Tile.SNOW_GRASS, name: 'Заснеженная трава', solid: true, opaque: true, hardness: 0.75, tool: 'shovel', sound: 'snow', drop: Tile.DIRT, particleColor: '#e8f1f5' },
  [Tile.PODZOL]: { id: Tile.PODZOL, name: 'Подзол', solid: true, opaque: true, hardness: 0.75, tool: 'shovel', sound: 'dirt', drop: Tile.DIRT, particleColor: '#7a5430' },
  [Tile.COARSE_DIRT]: { id: Tile.COARSE_DIRT, name: 'Каменистая земля', solid: true, opaque: true, hardness: 0.75, tool: 'shovel', sound: 'dirt', particleColor: '#7a5738' },
  [Tile.DIRT]: { id: Tile.DIRT, name: 'Земля', solid: true, opaque: true, hardness: 0.7, tool: 'shovel', sound: 'dirt', particleColor: '#866043' },
  [Tile.STONE]: { id: Tile.STONE, name: 'Камень', solid: true, opaque: true, hardness: 2.2, tool: 'pickaxe', minTier: 1, sound: 'stone', drop: Tile.COBBLESTONE, particleColor: '#808080' },
  [Tile.COBBLESTONE]: { id: Tile.COBBLESTONE, name: 'Булыжник', solid: true, opaque: true, hardness: 2.6, tool: 'pickaxe', minTier: 1, sound: 'stone', particleColor: '#7a7a7a' },
  [Tile.MOSSY_COBBLESTONE]: { id: Tile.MOSSY_COBBLESTONE, name: 'Замшелый булыжник', solid: true, opaque: true, hardness: 2.6, tool: 'pickaxe', minTier: 1, sound: 'stone', particleColor: '#667a5e' },
  [Tile.DEEPSLATE]: { id: Tile.DEEPSLATE, name: 'Глубинный сланец', solid: true, opaque: true, hardness: 3.4, tool: 'pickaxe', minTier: 1, sound: 'stone', drop: Tile.COBBLED_DEEPSLATE, particleColor: '#505056' },
  [Tile.COBBLED_DEEPSLATE]: { id: Tile.COBBLED_DEEPSLATE, name: 'Колотый сланец', solid: true, opaque: true, hardness: 3.8, tool: 'pickaxe', minTier: 1, sound: 'stone', particleColor: '#48484f' },
  [Tile.BEDROCK]: { id: Tile.BEDROCK, name: 'Бедрок', solid: true, opaque: true, hardness: Infinity, sound: 'stone', particleColor: '#3a3a3a' },
  [Tile.SAND]: { id: Tile.SAND, name: 'Песок', solid: true, opaque: true, hardness: 0.65, tool: 'shovel', sound: 'sand', gravity: true, particleColor: '#dbcda0' },
  [Tile.SANDSTONE]: { id: Tile.SANDSTONE, name: 'Песчаник', solid: true, opaque: true, hardness: 1.6, tool: 'pickaxe', minTier: 1, sound: 'stone', particleColor: '#d9cb9a' },
  [Tile.GRAVEL]: { id: Tile.GRAVEL, name: 'Гравий', solid: true, opaque: true, hardness: 0.75, tool: 'shovel', sound: 'gravel', gravity: true, dropAlt: { id: Item.FLINT, chance: 0.25 }, particleColor: '#84807f' },
  [Tile.CLAY]: { id: Tile.CLAY, name: 'Глина', solid: true, opaque: true, hardness: 0.75, tool: 'shovel', sound: 'dirt', drop: Item.CLAY_BALL, dropCount: 4, particleColor: '#9ea6b5' },
  [Tile.SNOW_BLOCK]: { id: Tile.SNOW_BLOCK, name: 'Блок снега', solid: true, opaque: true, hardness: 0.5, tool: 'shovel', sound: 'snow', particleColor: '#eef6fa' },
  [Tile.SNOW_LAYER]: { id: Tile.SNOW_LAYER, name: 'Снег', solid: false, opaque: false, hardness: 0.2, tool: 'shovel', sound: 'snow', replaceable: true, nonFull: true, particleColor: '#f0f7fa' },
  [Tile.ICE]: { id: Tile.ICE, name: 'Лёд', solid: true, opaque: false, lightPass: 2, hardness: 0.7, tool: 'pickaxe', sound: 'glass', drop: Tile.AIR, particleColor: '#9cc4f5' },
  [Tile.WATER]: { id: Tile.WATER, name: 'Вода', solid: false, opaque: false, lightPass: 2, hardness: Infinity, sound: 'water', liquid: true, replaceable: true, particleColor: '#3f76e4' },
  [Tile.LAVA]: { id: Tile.LAVA, name: 'Лава', solid: false, opaque: false, light: 15, lightPass: 1, hardness: Infinity, sound: 'water', liquid: true, replaceable: true, particleColor: '#e86a17' },
  [Tile.OBSIDIAN]: { id: Tile.OBSIDIAN, name: 'Обсидиан', solid: true, opaque: true, hardness: 14, tool: 'pickaxe', minTier: 4, sound: 'stone', particleColor: '#1b122b' },

  [Tile.OAK_LOG]: { id: Tile.OAK_LOG, name: 'Дубовое бревно', solid: true, opaque: true, hardness: 1.8, tool: 'axe', sound: 'wood', particleColor: '#6f5534', flammable: true },
  [Tile.OAK_LEAVES]: { id: Tile.OAK_LEAVES, name: 'Листва дуба', solid: false, opaque: false, lightPass: 2, hardness: 0.35, tool: 'shears', sound: 'grass', drop: Tile.AIR, dropAlt: { id: Item.APPLE, chance: 0.08 }, particleColor: '#4e8a2c', flammable: true },
  [Tile.OAK_PLANKS]: { id: Tile.OAK_PLANKS, name: 'Дубовые доски', solid: true, opaque: true, hardness: 1.6, tool: 'axe', sound: 'wood', particleColor: '#b38f55', flammable: true },

  [Tile.BIRCH_LOG]: { id: Tile.BIRCH_LOG, name: 'Берёзовое бревно', solid: true, opaque: true, hardness: 1.8, tool: 'axe', sound: 'wood', particleColor: '#d9d6cf', flammable: true },
  [Tile.BIRCH_LEAVES]: { id: Tile.BIRCH_LEAVES, name: 'Листва берёзы', solid: false, opaque: false, lightPass: 2, hardness: 0.35, tool: 'shears', sound: 'grass', drop: Tile.AIR, dropAlt: { id: Tile.OAK_SAPLING, chance: 0.06 }, particleColor: '#6e9a49', flammable: true },
  [Tile.BIRCH_PLANKS]: { id: Tile.BIRCH_PLANKS, name: 'Берёзовые доски', solid: true, opaque: true, hardness: 1.6, tool: 'axe', sound: 'wood', particleColor: '#d2c08e', flammable: true },

  [Tile.SPRUCE_LOG]: { id: Tile.SPRUCE_LOG, name: 'Еловое бревно', solid: true, opaque: true, hardness: 1.8, tool: 'axe', sound: 'wood', particleColor: '#4a321e', flammable: true },
  [Tile.SPRUCE_LEAVES]: { id: Tile.SPRUCE_LEAVES, name: 'Хвоя ели', solid: false, opaque: false, lightPass: 2, hardness: 0.35, tool: 'shears', sound: 'grass', drop: Tile.AIR, particleColor: '#365c42', flammable: true },
  [Tile.SPRUCE_PLANKS]: { id: Tile.SPRUCE_PLANKS, name: 'Еловые доски', solid: true, opaque: true, hardness: 1.6, tool: 'axe', sound: 'wood', particleColor: '#7b5936', flammable: true },

  [Tile.JUNGLE_LOG]: { id: Tile.JUNGLE_LOG, name: 'Тропическое бревно', solid: true, opaque: true, hardness: 1.8, tool: 'axe', sound: 'wood', particleColor: '#68502e', flammable: true },
  [Tile.JUNGLE_LEAVES]: { id: Tile.JUNGLE_LEAVES, name: 'Листва джунглей', solid: false, opaque: false, lightPass: 2, hardness: 0.35, tool: 'shears', sound: 'grass', drop: Tile.AIR, particleColor: '#398c24', flammable: true },
  [Tile.JUNGLE_PLANKS]: { id: Tile.JUNGLE_PLANKS, name: 'Тропические доски', solid: true, opaque: true, hardness: 1.6, tool: 'axe', sound: 'wood', particleColor: '#b5845d', flammable: true },

  [Tile.ACACIA_LOG]: { id: Tile.ACACIA_LOG, name: 'Бревно акации', solid: true, opaque: true, hardness: 1.8, tool: 'axe', sound: 'wood', particleColor: '#6b655c', flammable: true },
  [Tile.ACACIA_LEAVES]: { id: Tile.ACACIA_LEAVES, name: 'Листва акации', solid: false, opaque: false, lightPass: 2, hardness: 0.35, tool: 'shears', sound: 'grass', drop: Tile.AIR, particleColor: '#78962e', flammable: true },
  [Tile.ACACIA_PLANKS]: { id: Tile.ACACIA_PLANKS, name: 'Доски акации', solid: true, opaque: true, hardness: 1.6, tool: 'axe', sound: 'wood', particleColor: '#b86437', flammable: true },

  [Tile.COAL_ORE]: { id: Tile.COAL_ORE, name: 'Угольная руда', solid: true, opaque: true, hardness: 2.8, tool: 'pickaxe', minTier: 1, sound: 'stone', drop: Item.COAL, particleColor: '#3a3a3a' },
  [Tile.IRON_ORE]: { id: Tile.IRON_ORE, name: 'Железная руда', solid: true, opaque: true, hardness: 3.1, tool: 'pickaxe', minTier: 2, sound: 'stone', drop: Item.RAW_IRON, particleColor: '#b8947b' },
  [Tile.COPPER_ORE]: { id: Tile.COPPER_ORE, name: 'Медная руда', solid: true, opaque: true, hardness: 3.0, tool: 'pickaxe', minTier: 2, sound: 'stone', drop: Item.RAW_COPPER, dropCount: 2, particleColor: '#c97851' },
  [Tile.GOLD_ORE]: { id: Tile.GOLD_ORE, name: 'Золотая руда', solid: true, opaque: true, hardness: 3.4, tool: 'pickaxe', minTier: 3, sound: 'stone', drop: Item.RAW_GOLD, particleColor: '#f2c938' },
  [Tile.REDSTONE_ORE]: { id: Tile.REDSTONE_ORE, name: 'Редстоун-руда', solid: true, opaque: true, light: 4, hardness: 3.4, tool: 'pickaxe', minTier: 3, sound: 'stone', drop: Item.REDSTONE, dropCount: 4, particleColor: '#c41e1e' },
  [Tile.LAPIS_ORE]: { id: Tile.LAPIS_ORE, name: 'Лазуритовая руда', solid: true, opaque: true, hardness: 3.2, tool: 'pickaxe', minTier: 2, sound: 'stone', drop: Item.LAPIS, dropCount: 4, particleColor: '#2c59c4' },
  [Tile.DIAMOND_ORE]: { id: Tile.DIAMOND_ORE, name: 'Алмазная руда', solid: true, opaque: true, hardness: 3.8, tool: 'pickaxe', minTier: 3, sound: 'stone', drop: Item.DIAMOND, particleColor: '#4be8de' },
  [Tile.EMERALD_ORE]: { id: Tile.EMERALD_ORE, name: 'Изумрудная руда', solid: true, opaque: true, hardness: 3.8, tool: 'pickaxe', minTier: 3, sound: 'stone', drop: Item.EMERALD, particleColor: '#19d65d' },

  [Tile.DEEPSLATE_COAL_ORE]: { id: Tile.DEEPSLATE_COAL_ORE, name: 'Глубинная угольная руда', solid: true, opaque: true, hardness: 3.6, tool: 'pickaxe', minTier: 1, sound: 'stone', drop: Item.COAL, particleColor: '#2d2d30' },
  [Tile.DEEPSLATE_IRON_ORE]: { id: Tile.DEEPSLATE_IRON_ORE, name: 'Глубинная железная руда', solid: true, opaque: true, hardness: 3.9, tool: 'pickaxe', minTier: 2, sound: 'stone', drop: Item.RAW_IRON, particleColor: '#9c7c66' },
  [Tile.DEEPSLATE_GOLD_ORE]: { id: Tile.DEEPSLATE_GOLD_ORE, name: 'Глубинная золотая руда', solid: true, opaque: true, hardness: 4.1, tool: 'pickaxe', minTier: 3, sound: 'stone', drop: Item.RAW_GOLD, particleColor: '#e5be2e' },
  [Tile.DEEPSLATE_REDSTONE_ORE]: { id: Tile.DEEPSLATE_REDSTONE_ORE, name: 'Глубинная редстоун-руда', solid: true, opaque: true, light: 4, hardness: 4.1, tool: 'pickaxe', minTier: 3, sound: 'stone', drop: Item.REDSTONE, dropCount: 4, particleColor: '#a81818' },
  [Tile.DEEPSLATE_LAPIS_ORE]: { id: Tile.DEEPSLATE_LAPIS_ORE, name: 'Глубинная лазуритовая руда', solid: true, opaque: true, hardness: 4.0, tool: 'pickaxe', minTier: 2, sound: 'stone', drop: Item.LAPIS, dropCount: 4, particleColor: '#284fb0' },
  [Tile.DEEPSLATE_DIAMOND_ORE]: { id: Tile.DEEPSLATE_DIAMOND_ORE, name: 'Глубинная алмазная руда', solid: true, opaque: true, hardness: 4.5, tool: 'pickaxe', minTier: 3, sound: 'stone', drop: Item.DIAMOND, particleColor: '#44ded4' },
  [Tile.DEEPSLATE_EMERALD_ORE]: { id: Tile.DEEPSLATE_EMERALD_ORE, name: 'Глубинная изумрудная руда', solid: true, opaque: true, hardness: 4.5, tool: 'pickaxe', minTier: 3, sound: 'stone', drop: Item.EMERALD, particleColor: '#19c755' },

  [Tile.CRAFTING_TABLE]: { id: Tile.CRAFTING_TABLE, name: 'Верстак', solid: true, opaque: true, hardness: 1.8, tool: 'axe', sound: 'wood', particleColor: '#9c6c3c' },
  [Tile.FURNACE]: { id: Tile.FURNACE, name: 'Печь', solid: true, opaque: true, hardness: 2.8, tool: 'pickaxe', minTier: 1, sound: 'stone', particleColor: '#787878' },
  [Tile.FURNACE_LIT]: { id: Tile.FURNACE_LIT, name: 'Печь (горит)', solid: true, opaque: true, light: 13, hardness: 2.8, tool: 'pickaxe', minTier: 1, sound: 'stone', drop: Tile.FURNACE, particleColor: '#e87c2a' },
  [Tile.CHEST]: { id: Tile.CHEST, name: 'Сундук', solid: false, opaque: false, hardness: 1.9, tool: 'axe', sound: 'wood', nonFull: true, particleColor: '#a67538' },
  [Tile.TORCH]: { id: Tile.TORCH, name: 'Факел', solid: false, opaque: false, light: 14, hardness: 0.05, sound: 'wood', nonFull: true, particleColor: '#ffbf36' },
  [Tile.LADDER]: { id: Tile.LADDER, name: 'Лестница', solid: false, opaque: false, hardness: 0.5, tool: 'axe', sound: 'wood', climbable: true, nonFull: true, particleColor: '#a8844c' },
  [Tile.DOOR_CLOSED]: { id: Tile.DOOR_CLOSED, name: 'Дубовая дверь', solid: true, opaque: false, hardness: 1.8, tool: 'axe', sound: 'wood', nonFull: true, particleColor: '#9c7840' },
  [Tile.DOOR_OPEN]: { id: Tile.DOOR_OPEN, name: 'Дубовая дверь (откр.)', solid: false, opaque: false, hardness: 1.8, tool: 'axe', sound: 'wood', drop: Tile.DOOR_CLOSED, nonFull: true, particleColor: '#9c7840' },
  [Tile.BED]: { id: Tile.BED, name: 'Кровать', solid: false, opaque: false, hardness: 0.4, sound: 'cloth', nonFull: true, particleColor: '#c92e2e' },
  [Tile.GLASS]: { id: Tile.GLASS, name: 'Стекло', solid: true, opaque: false, lightPass: 1, hardness: 0.45, sound: 'glass', drop: Tile.AIR, particleColor: '#d4f1fa' },
  [Tile.BRICKS]: { id: Tile.BRICKS, name: 'Кирпичи', solid: true, opaque: true, hardness: 2.6, tool: 'pickaxe', minTier: 1, sound: 'stone', particleColor: '#a45443' },
  [Tile.STONE_BRICKS]: { id: Tile.STONE_BRICKS, name: 'Каменные кирпичи', solid: true, opaque: true, hardness: 2.5, tool: 'pickaxe', minTier: 1, sound: 'stone', particleColor: '#828282' },
  [Tile.BOOKSHELF]: { id: Tile.BOOKSHELF, name: 'Книжная полка', solid: true, opaque: true, hardness: 1.5, tool: 'axe', sound: 'wood', drop: Item.BOOK, dropCount: 3, particleColor: '#9e7442' },
  [Tile.TNT]: { id: Tile.TNT, name: 'Динамит (TNT)', solid: true, opaque: true, hardness: 0.25, sound: 'grass', particleColor: '#db382b' },
  [Tile.GLOWSTONE]: { id: Tile.GLOWSTONE, name: 'Светокамень', solid: true, opaque: true, light: 15, hardness: 0.6, sound: 'glass', drop: Item.GLOWSTONE_DUST, dropCount: 3, particleColor: '#ffe073' },
  [Tile.WOOL_WHITE]: { id: Tile.WOOL_WHITE, name: 'Белая шерсть', solid: true, opaque: true, hardness: 0.8, tool: 'shears', sound: 'cloth', particleColor: '#e8e8e8' },
  [Tile.WOOL_RED]: { id: Tile.WOOL_RED, name: 'Красная шерсть', solid: true, opaque: true, hardness: 0.8, tool: 'shears', sound: 'cloth', particleColor: '#c92e2e' },
  [Tile.WOOL_BLUE]: { id: Tile.WOOL_BLUE, name: 'Синяя шерсть', solid: true, opaque: true, hardness: 0.8, tool: 'shears', sound: 'cloth', particleColor: '#2d57c4' },
  [Tile.WOOL_GREEN]: { id: Tile.WOOL_GREEN, name: 'Зелёная шерсть', solid: true, opaque: true, hardness: 0.8, tool: 'shears', sound: 'cloth', particleColor: '#4e8f2c' },
  [Tile.WOOL_YELLOW]: { id: Tile.WOOL_YELLOW, name: 'Жёлтая шерсть', solid: true, opaque: true, hardness: 0.8, tool: 'shears', sound: 'cloth', particleColor: '#e3c32d' },
  [Tile.HAY_BALE]: { id: Tile.HAY_BALE, name: 'Сноп сена', solid: true, opaque: true, hardness: 0.6, sound: 'grass', particleColor: '#c9a628' },
  [Tile.PUMPKIN]: { id: Tile.PUMPKIN, name: 'Тыква', solid: true, opaque: true, hardness: 1.0, tool: 'axe', sound: 'wood', particleColor: '#d97e1c' },
  [Tile.JACK_O_LANTERN]: { id: Tile.JACK_O_LANTERN, name: 'Светильник Джека', solid: true, opaque: true, light: 15, hardness: 1.0, tool: 'axe', sound: 'wood', particleColor: '#f09f1f' },
  [Tile.MELON]: { id: Tile.MELON, name: 'Арбуз', solid: true, opaque: true, hardness: 1.0, tool: 'axe', sound: 'wood', drop: Item.MELON_SLICE, dropCount: 4, particleColor: '#69992d' },
  [Tile.CACTUS]: { id: Tile.CACTUS, name: 'Кактус', solid: false, opaque: false, hardness: 0.45, sound: 'cloth', nonFull: true, particleColor: '#4d8231' },
  [Tile.SUGAR_CANE]: { id: Tile.SUGAR_CANE, name: 'Сахарный тростник', solid: false, opaque: false, hardness: 0.1, sound: 'grass', nonFull: true, particleColor: '#8db854' },
  [Tile.TALL_GRASS]: { id: Tile.TALL_GRASS, name: 'Трава', solid: false, opaque: false, hardness: 0.05, sound: 'grass', drop: Tile.AIR, dropAlt: { id: Item.SEEDS, chance: 0.25 }, replaceable: true, nonFull: true, particleColor: '#689c3b' },
  [Tile.POPPY]: { id: Tile.POPPY, name: 'Мак', solid: false, opaque: false, hardness: 0.05, sound: 'grass', nonFull: true, particleColor: '#d92828' },
  [Tile.DANDELION]: { id: Tile.DANDELION, name: 'Одуванчик', solid: false, opaque: false, hardness: 0.05, sound: 'grass', nonFull: true, particleColor: '#f5d227' },
  [Tile.CORNFLOWER]: { id: Tile.CORNFLOWER, name: 'Василёк', solid: false, opaque: false, hardness: 0.05, sound: 'grass', nonFull: true, particleColor: '#4169e1' },
  [Tile.RED_MUSHROOM]: { id: Tile.RED_MUSHROOM, name: 'Красный гриб', solid: false, opaque: false, hardness: 0.05, sound: 'grass', nonFull: true, particleColor: '#c92d2d' },
  [Tile.BROWN_MUSHROOM]: { id: Tile.BROWN_MUSHROOM, name: 'Коричневый гриб', solid: false, opaque: false, hardness: 0.05, sound: 'grass', nonFull: true, particleColor: '#8f6948' },
  [Tile.DEAD_BUSH]: { id: Tile.DEAD_BUSH, name: 'Мёртвый куст', solid: false, opaque: false, hardness: 0.05, sound: 'grass', drop: Item.STICK, dropCount: 1, replaceable: true, nonFull: true, particleColor: '#825f36' },
  [Tile.COBWEB]: { id: Tile.COBWEB, name: 'Паутина', solid: false, opaque: false, hardness: 2.2, tool: 'shears', sound: 'cloth', drop: Item.STRING, nonFull: true, particleColor: '#e8e8e8' },
  [Tile.OAK_FENCE]: { id: Tile.OAK_FENCE, name: 'Дубовый забор', solid: true, opaque: false, hardness: 1.6, tool: 'axe', sound: 'wood', nonFull: true, particleColor: '#b38f55' },
  [Tile.OAK_SAPLING]: { id: Tile.OAK_SAPLING, name: 'Саженец дуба', solid: false, opaque: false, hardness: 0.05, sound: 'grass', nonFull: true, particleColor: '#5c9132' },
  [Tile.IRON_BLOCK]: { id: Tile.IRON_BLOCK, name: 'Железный блок', solid: true, opaque: true, hardness: 4.0, tool: 'pickaxe', minTier: 2, sound: 'metal', particleColor: '#d8d8d8' },
  [Tile.GOLD_BLOCK]: { id: Tile.GOLD_BLOCK, name: 'Золотой блок', solid: true, opaque: true, hardness: 3.5, tool: 'pickaxe', minTier: 3, sound: 'metal', particleColor: '#f7d843' },
  [Tile.DIAMOND_BLOCK]: { id: Tile.DIAMOND_BLOCK, name: 'Алмазный блок', solid: true, opaque: true, hardness: 4.5, tool: 'pickaxe', minTier: 3, sound: 'metal', particleColor: '#52ede3' },
  [Tile.EMERALD_BLOCK]: { id: Tile.EMERALD_BLOCK, name: 'Изумрудный блок', solid: true, opaque: true, hardness: 4.5, tool: 'pickaxe', minTier: 3, sound: 'metal', particleColor: '#2de069' },
  [Tile.COAL_BLOCK]: { id: Tile.COAL_BLOCK, name: 'Угольный блок', solid: true, opaque: true, hardness: 3.5, tool: 'pickaxe', minTier: 1, sound: 'stone', particleColor: '#242424' },
  [Tile.RAIL]: { id: Tile.RAIL, name: 'Рельсы', solid: false, opaque: false, hardness: 0.7, tool: 'pickaxe', sound: 'metal', nonFull: true, particleColor: '#9c9c9c' },
};

export interface ItemDef {
  id: Item;
  name: string;
  maxStack: number;
  tool?: ToolType;
  tier?: number; // 1=wood, 2=stone, 3=iron, 4=diamond, 2.5=gold speed handled via speed
  speed?: number;
  damage?: number;
  durability?: number;
  food?: number; // hunger restored (half drumsticks, 20 max)
  saturation?: number;
  heal?: number;
  armorSlot?: ArmorSlot;
  defense?: number;
  armorColor?: string;
}

export const ITEM_DEFS: Record<Item, ItemDef> = {
  [Item.COAL]: { id: Item.COAL, name: 'Уголь', maxStack: 64 },
  [Item.RAW_IRON]: { id: Item.RAW_IRON, name: 'Рудное железо', maxStack: 64 },
  [Item.RAW_COPPER]: { id: Item.RAW_COPPER, name: 'Рудная медь', maxStack: 64 },
  [Item.RAW_GOLD]: { id: Item.RAW_GOLD, name: 'Рудное золото', maxStack: 64 },
  [Item.IRON_INGOT]: { id: Item.IRON_INGOT, name: 'Железный слиток', maxStack: 64 },
  [Item.COPPER_INGOT]: { id: Item.COPPER_INGOT, name: 'Медный слиток', maxStack: 64 },
  [Item.GOLD_INGOT]: { id: Item.GOLD_INGOT, name: 'Золотой слиток', maxStack: 64 },
  [Item.DIAMOND]: { id: Item.DIAMOND, name: 'Алмаз', maxStack: 64 },
  [Item.EMERALD]: { id: Item.EMERALD, name: 'Изумруд', maxStack: 64 },
  [Item.REDSTONE]: { id: Item.REDSTONE, name: 'Редстоун', maxStack: 64 },
  [Item.LAPIS]: { id: Item.LAPIS, name: 'Лазурит', maxStack: 64 },
  [Item.BRICK]: { id: Item.BRICK, name: 'Кирпич', maxStack: 64 },
  [Item.STICK]: { id: Item.STICK, name: 'Палка', maxStack: 64 },
  [Item.FLINT]: { id: Item.FLINT, name: 'Кремень', maxStack: 64 },
  [Item.STRING]: { id: Item.STRING, name: 'Нить', maxStack: 64 },
  [Item.FEATHER]: { id: Item.FEATHER, name: 'Перо', maxStack: 64 },
  [Item.LEATHER]: { id: Item.LEATHER, name: 'Кожа', maxStack: 64 },
  [Item.BONE]: { id: Item.BONE, name: 'Кость', maxStack: 64 },
  [Item.GUNPOWDER]: { id: Item.GUNPOWDER, name: 'Порох', maxStack: 64 },
  [Item.ROTTEN_FLESH]: { id: Item.ROTTEN_FLESH, name: 'Гнилая плоть', maxStack: 64, food: 4 },
  [Item.ENDER_PEARL]: { id: Item.ENDER_PEARL, name: 'Жемчуг Эндера', maxStack: 16 },
  [Item.ARROW]: { id: Item.ARROW, name: 'Стрела', maxStack: 64 },
  [Item.BOW]: { id: Item.BOW, name: 'Лук', maxStack: 1, durability: 384, damage: 7 },
  [Item.BOOK]: { id: Item.BOOK, name: 'Книга', maxStack: 64 },
  [Item.PAPER]: { id: Item.PAPER, name: 'Бумага', maxStack: 64 },
  [Item.WHEAT]: { id: Item.WHEAT, name: 'Пшеница', maxStack: 64 },
  [Item.SEEDS]: { id: Item.SEEDS, name: 'Семена', maxStack: 64 },
  [Item.CLAY_BALL]: { id: Item.CLAY_BALL, name: 'Глина', maxStack: 64 },
  [Item.GLOWSTONE_DUST]: { id: Item.GLOWSTONE_DUST, name: 'Светопыль', maxStack: 64 },

  [Item.APPLE]: { id: Item.APPLE, name: 'Яблоко', maxStack: 64, food: 4 },
  [Item.GOLDEN_APPLE]: { id: Item.GOLDEN_APPLE, name: 'Золотое яблоко', maxStack: 64, food: 6, heal: 8 },
  [Item.BREAD]: { id: Item.BREAD, name: 'Хлеб', maxStack: 64, food: 5 },
  [Item.RAW_PORK]: { id: Item.RAW_PORK, name: 'Сырая свинина', maxStack: 64, food: 3 },
  [Item.COOKED_PORK]: { id: Item.COOKED_PORK, name: 'Жареная свинина', maxStack: 64, food: 8 },
  [Item.RAW_BEEF]: { id: Item.RAW_BEEF, name: 'Сырая говядина', maxStack: 64, food: 3 },
  [Item.COOKED_BEEF]: { id: Item.COOKED_BEEF, name: 'Стейк', maxStack: 64, food: 8 },
  [Item.RAW_MUTTON]: { id: Item.RAW_MUTTON, name: 'Сырая баранина', maxStack: 64, food: 2 },
  [Item.COOKED_MUTTON]: { id: Item.COOKED_MUTTON, name: 'Жареная баранина', maxStack: 64, food: 6 },
  [Item.RAW_CHICKEN]: { id: Item.RAW_CHICKEN, name: 'Сырая курятина', maxStack: 64, food: 2 },
  [Item.COOKED_CHICKEN]: { id: Item.COOKED_CHICKEN, name: 'Жареная курятина', maxStack: 64, food: 6 },
  [Item.MELON_SLICE]: { id: Item.MELON_SLICE, name: 'Ломтик арбуза', maxStack: 64, food: 2 },

  [Item.BUCKET]: { id: Item.BUCKET, name: 'Ведро', maxStack: 16 },
  [Item.WATER_BUCKET]: { id: Item.WATER_BUCKET, name: 'Ведро воды', maxStack: 1 },
  [Item.LAVA_BUCKET]: { id: Item.LAVA_BUCKET, name: 'Ведро лавы', maxStack: 1 },
  [Item.FLINT_AND_STEEL]: { id: Item.FLINT_AND_STEEL, name: 'Огниво', maxStack: 1, durability: 64 },
  [Item.SHEARS]: { id: Item.SHEARS, name: 'Ножницы', maxStack: 1, tool: 'shears', tier: 2, speed: 6, durability: 238 },
  [Item.COMPASS]: { id: Item.COMPASS, name: 'Компас', maxStack: 64 },

  [Item.WOOD_PICKAXE]: { id: Item.WOOD_PICKAXE, name: 'Деревянная кирка', maxStack: 1, tool: 'pickaxe', tier: 1, speed: 2.5, damage: 2, durability: 59 },
  [Item.STONE_PICKAXE]: { id: Item.STONE_PICKAXE, name: 'Каменная кирка', maxStack: 1, tool: 'pickaxe', tier: 2, speed: 4.5, damage: 3, durability: 131 },
  [Item.IRON_PICKAXE]: { id: Item.IRON_PICKAXE, name: 'Железная кирка', maxStack: 1, tool: 'pickaxe', tier: 3, speed: 6.5, damage: 4, durability: 250 },
  [Item.GOLD_PICKAXE]: { id: Item.GOLD_PICKAXE, name: 'Золотая кирка', maxStack: 1, tool: 'pickaxe', tier: 2, speed: 10.5, damage: 3, durability: 32 },
  [Item.DIAMOND_PICKAXE]: { id: Item.DIAMOND_PICKAXE, name: 'Алмазная кирка', maxStack: 1, tool: 'pickaxe', tier: 4, speed: 9.0, damage: 5, durability: 1561 },

  [Item.WOOD_AXE]: { id: Item.WOOD_AXE, name: 'Деревянный топор', maxStack: 1, tool: 'axe', tier: 1, speed: 2.5, damage: 4, durability: 59 },
  [Item.STONE_AXE]: { id: Item.STONE_AXE, name: 'Каменный топор', maxStack: 1, tool: 'axe', tier: 2, speed: 4.5, damage: 5, durability: 131 },
  [Item.IRON_AXE]: { id: Item.IRON_AXE, name: 'Железный топор', maxStack: 1, tool: 'axe', tier: 3, speed: 6.5, damage: 6, durability: 250 },
  [Item.GOLD_AXE]: { id: Item.GOLD_AXE, name: 'Золотой топор', maxStack: 1, tool: 'axe', tier: 2, speed: 10.0, damage: 4, durability: 32 },
  [Item.DIAMOND_AXE]: { id: Item.DIAMOND_AXE, name: 'Алмазный топор', maxStack: 1, tool: 'axe', tier: 4, speed: 8.5, damage: 8, durability: 1561 },

  [Item.WOOD_SHOVEL]: { id: Item.WOOD_SHOVEL, name: 'Деревянная лопата', maxStack: 1, tool: 'shovel', tier: 1, speed: 2.5, damage: 2, durability: 59 },
  [Item.STONE_SHOVEL]: { id: Item.STONE_SHOVEL, name: 'Каменная лопата', maxStack: 1, tool: 'shovel', tier: 2, speed: 4.5, damage: 3, durability: 131 },
  [Item.IRON_SHOVEL]: { id: Item.IRON_SHOVEL, name: 'Железная лопата', maxStack: 1, tool: 'shovel', tier: 3, speed: 6.5, damage: 4, durability: 250 },
  [Item.GOLD_SHOVEL]: { id: Item.GOLD_SHOVEL, name: 'Золотая лопата', maxStack: 1, tool: 'shovel', tier: 2, speed: 10.0, damage: 2, durability: 32 },
  [Item.DIAMOND_SHOVEL]: { id: Item.DIAMOND_SHOVEL, name: 'Алмазная лопата', maxStack: 1, tool: 'shovel', tier: 4, speed: 8.5, damage: 5, durability: 1561 },

  [Item.WOOD_SWORD]: { id: Item.WOOD_SWORD, name: 'Деревянный меч', maxStack: 1, tool: 'sword', tier: 1, speed: 1.5, damage: 4, durability: 59 },
  [Item.STONE_SWORD]: { id: Item.STONE_SWORD, name: 'Каменный меч', maxStack: 1, tool: 'sword', tier: 2, speed: 1.5, damage: 5, durability: 131 },
  [Item.IRON_SWORD]: { id: Item.IRON_SWORD, name: 'Железный меч', maxStack: 1, tool: 'sword', tier: 3, speed: 1.5, damage: 6, durability: 250 },
  [Item.GOLD_SWORD]: { id: Item.GOLD_SWORD, name: 'Золотой меч', maxStack: 1, tool: 'sword', tier: 2, speed: 1.5, damage: 4, durability: 32 },
  [Item.DIAMOND_SWORD]: { id: Item.DIAMOND_SWORD, name: 'Алмазный меч', maxStack: 1, tool: 'sword', tier: 4, speed: 1.5, damage: 8, durability: 1561 },

  [Item.LEATHER_HELMET]: { id: Item.LEATHER_HELMET, name: 'Кожаный шлем', maxStack: 1, armorSlot: 'helmet', defense: 1, durability: 55, armorColor: '#9c5a30' },
  [Item.LEATHER_CHESTPLATE]: { id: Item.LEATHER_CHESTPLATE, name: 'Кожаная куртка', maxStack: 1, armorSlot: 'chestplate', defense: 3, durability: 80, armorColor: '#9c5a30' },
  [Item.LEATHER_LEGGINGS]: { id: Item.LEATHER_LEGGINGS, name: 'Кожаные штаны', maxStack: 1, armorSlot: 'leggings', defense: 2, durability: 75, armorColor: '#9c5a30' },
  [Item.LEATHER_BOOTS]: { id: Item.LEATHER_BOOTS, name: 'Кожаные ботинки', maxStack: 1, armorSlot: 'boots', defense: 1, durability: 65, armorColor: '#9c5a30' },

  [Item.IRON_HELMET]: { id: Item.IRON_HELMET, name: 'Железный шлем', maxStack: 1, armorSlot: 'helmet', defense: 2, durability: 165, armorColor: '#d0d0d0' },
  [Item.IRON_CHESTPLATE]: { id: Item.IRON_CHESTPLATE, name: 'Железный нагрудник', maxStack: 1, armorSlot: 'chestplate', defense: 6, durability: 240, armorColor: '#d0d0d0' },
  [Item.IRON_LEGGINGS]: { id: Item.IRON_LEGGINGS, name: 'Железные поножи', maxStack: 1, armorSlot: 'leggings', defense: 5, durability: 225, armorColor: '#d0d0d0' },
  [Item.IRON_BOOTS]: { id: Item.IRON_BOOTS, name: 'Железные ботинки', maxStack: 1, armorSlot: 'boots', defense: 2, durability: 195, armorColor: '#d0d0d0' },

  [Item.GOLD_HELMET]: { id: Item.GOLD_HELMET, name: 'Золотой шлем', maxStack: 1, armorSlot: 'helmet', defense: 2, durability: 77, armorColor: '#f5ce42' },
  [Item.GOLD_CHESTPLATE]: { id: Item.GOLD_CHESTPLATE, name: 'Золотой нагрудник', maxStack: 1, armorSlot: 'chestplate', defense: 5, durability: 112, armorColor: '#f5ce42' },
  [Item.GOLD_LEGGINGS]: { id: Item.GOLD_LEGGINGS, name: 'Золотые поножи', maxStack: 1, armorSlot: 'leggings', defense: 3, durability: 105, armorColor: '#f5ce42' },
  [Item.GOLD_BOOTS]: { id: Item.GOLD_BOOTS, name: 'Золотые ботинки', maxStack: 1, armorSlot: 'boots', defense: 1, durability: 91, armorColor: '#f5ce42' },

  [Item.DIAMOND_HELMET]: { id: Item.DIAMOND_HELMET, name: 'Алмазный шлем', maxStack: 1, armorSlot: 'helmet', defense: 3, durability: 363, armorColor: '#4be8de' },
  [Item.DIAMOND_CHESTPLATE]: { id: Item.DIAMOND_CHESTPLATE, name: 'Алмазный нагрудник', maxStack: 1, armorSlot: 'chestplate', defense: 8, durability: 528, armorColor: '#4be8de' },
  [Item.DIAMOND_LEGGINGS]: { id: Item.DIAMOND_LEGGINGS, name: 'Алмазные поножи', maxStack: 1, armorSlot: 'leggings', defense: 6, durability: 495, armorColor: '#4be8de' },
  [Item.DIAMOND_BOOTS]: { id: Item.DIAMOND_BOOTS, name: 'Алмазные ботинки', maxStack: 1, armorSlot: 'boots', defense: 3, durability: 429, armorColor: '#4be8de' },
};

export interface InventorySlot {
  id: number;
  count: number;
  durability?: number;
}

export function getName(id: number): string {
  if (id >= 200) return ITEM_DEFS[id as Item]?.name ?? `Предмет #${id}`;
  return TILE_DEFS[id as Tile]?.name ?? `Блок #${id}`;
}

export function getMaxStack(id: number): number {
  if (id >= 200) return ITEM_DEFS[id as Item]?.maxStack ?? 64;
  return 64;
}

export function isPlaceableTile(id: number): boolean {
  if (id <= 0 || id >= 200) return false;
  const def = TILE_DEFS[id as Tile];
  return !!def && !def.liquid && id !== Tile.BEDROCK;
}

export function getToolDef(id: number | undefined): ItemDef | undefined {
  if (!id || id < 200) return undefined;
  return ITEM_DEFS[id as Item];
}

export function getCreativeCatalog(): number[] {
  const tiles = [
    Tile.GRASS, Tile.DIRT, Tile.COARSE_DIRT, Tile.PODZOL, Tile.STONE, Tile.COBBLESTONE, Tile.MOSSY_COBBLESTONE,
    Tile.DEEPSLATE, Tile.COBBLED_DEEPSLATE, Tile.SAND, Tile.SANDSTONE, Tile.GRAVEL, Tile.CLAY, Tile.SNOW_BLOCK, Tile.ICE,
    Tile.OBSIDIAN, Tile.OAK_LOG, Tile.OAK_PLANKS, Tile.BIRCH_LOG, Tile.BIRCH_PLANKS, Tile.SPRUCE_LOG, Tile.SPRUCE_PLANKS,
    Tile.JUNGLE_LOG, Tile.JUNGLE_PLANKS, Tile.ACACIA_LOG, Tile.ACACIA_PLANKS, Tile.OAK_LEAVES, Tile.BIRCH_LEAVES,
    Tile.SPRUCE_LEAVES, Tile.BRICKS, Tile.STONE_BRICKS, Tile.GLASS, Tile.BOOKSHELF, Tile.CRAFTING_TABLE, Tile.FURNACE,
    Tile.CHEST, Tile.TORCH, Tile.LADDER, Tile.DOOR_CLOSED, Tile.OAK_FENCE, Tile.BED, Tile.TNT, Tile.GLOWSTONE,
    Tile.WOOL_WHITE, Tile.WOOL_RED, Tile.WOOL_BLUE, Tile.WOOL_GREEN, Tile.WOOL_YELLOW, Tile.HAY_BALE, Tile.PUMPKIN,
    Tile.JACK_O_LANTERN, Tile.MELON, Tile.CACTUS, Tile.SUGAR_CANE, Tile.POPPY, Tile.DANDELION, Tile.CORNFLOWER,
    Tile.OAK_SAPLING, Tile.RAIL,
    Tile.COAL_ORE, Tile.IRON_ORE, Tile.COPPER_ORE, Tile.GOLD_ORE, Tile.REDSTONE_ORE, Tile.LAPIS_ORE, Tile.DIAMOND_ORE, Tile.EMERALD_ORE,
    Tile.COAL_BLOCK, Tile.IRON_BLOCK, Tile.GOLD_BLOCK, Tile.DIAMOND_BLOCK, Tile.EMERALD_BLOCK,
  ];
  const items = [
    Item.DIAMOND_PICKAXE, Item.DIAMOND_AXE, Item.DIAMOND_SHOVEL, Item.DIAMOND_SWORD,
    Item.IRON_PICKAXE, Item.IRON_AXE, Item.IRON_SHOVEL, Item.IRON_SWORD,
    Item.BOW, Item.ARROW, Item.FLINT_AND_STEEL, Item.SHEARS, Item.BUCKET, Item.WATER_BUCKET, Item.LAVA_BUCKET, Item.COMPASS,
    Item.DIAMOND_HELMET, Item.DIAMOND_CHESTPLATE, Item.DIAMOND_LEGGINGS, Item.DIAMOND_BOOTS,
    Item.IRON_HELMET, Item.IRON_CHESTPLATE, Item.IRON_LEGGINGS, Item.IRON_BOOTS,
    Item.GOLDEN_APPLE, Item.COOKED_BEEF, Item.BREAD,
    Item.COAL, Item.IRON_INGOT, Item.GOLD_INGOT, Item.COPPER_INGOT, Item.DIAMOND, Item.EMERALD, Item.REDSTONE, Item.LAPIS, Item.STICK, Item.ENDER_PEARL,
  ];
  return [...tiles, ...items];
}
