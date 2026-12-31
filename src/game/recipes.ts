import { Item, Tile, InventorySlot } from './constants';

export interface RecipeIngredient {
  id: number; // specific id, or -1 for any planks, -2 for any log
  count: number;
}

export interface Recipe {
  id: string;
  out: { id: number; count: number };
  ingredients: RecipeIngredient[];
  requiresTable: boolean; // false => 2x2 OK, true => needs 3x3 crafting table
  category: 'blocks' | 'tools' | 'armor' | 'misc';
}

export const ANY_PLANKS = -1;
export const ANY_LOG = -2;

export function isPlanks(id: number): boolean {
  return (
    id === Tile.OAK_PLANKS ||
    id === Tile.BIRCH_PLANKS ||
    id === Tile.SPRUCE_PLANKS ||
    id === Tile.JUNGLE_PLANKS ||
    id === Tile.ACACIA_PLANKS
  );
}

export function isLog(id: number): boolean {
  return (
    id === Tile.OAK_LOG ||
    id === Tile.BIRCH_LOG ||
    id === Tile.SPRUCE_LOG ||
    id === Tile.JUNGLE_LOG ||
    id === Tile.ACACIA_LOG
  );
}

export function matchesIngredient(slotId: number, ingId: number): boolean {
  if (ingId === ANY_PLANKS) return isPlanks(slotId);
  if (ingId === ANY_LOG) return isLog(slotId);
  return slotId === ingId;
}

export const RECIPES: Recipe[] = [
  // Planks from Logs
  { id: 'oak_planks', out: { id: Tile.OAK_PLANKS, count: 4 }, ingredients: [{ id: Tile.OAK_LOG, count: 1 }], requiresTable: false, category: 'blocks' },
  { id: 'birch_planks', out: { id: Tile.BIRCH_PLANKS, count: 4 }, ingredients: [{ id: Tile.BIRCH_LOG, count: 1 }], requiresTable: false, category: 'blocks' },
  { id: 'spruce_planks', out: { id: Tile.SPRUCE_PLANKS, count: 4 }, ingredients: [{ id: Tile.SPRUCE_LOG, count: 1 }], requiresTable: false, category: 'blocks' },
  { id: 'jungle_planks', out: { id: Tile.JUNGLE_PLANKS, count: 4 }, ingredients: [{ id: Tile.JUNGLE_LOG, count: 1 }], requiresTable: false, category: 'blocks' },
  { id: 'acacia_planks', out: { id: Tile.ACACIA_PLANKS, count: 4 }, ingredients: [{ id: Tile.ACACIA_LOG, count: 1 }], requiresTable: false, category: 'blocks' },

  // Basic Survival
  { id: 'sticks', out: { id: Item.STICK, count: 4 }, ingredients: [{ id: ANY_PLANKS, count: 2 }], requiresTable: false, category: 'misc' },
  { id: 'crafting_table', out: { id: Tile.CRAFTING_TABLE, count: 1 }, ingredients: [{ id: ANY_PLANKS, count: 4 }], requiresTable: false, category: 'blocks' },
  { id: 'torch', out: { id: Tile.TORCH, count: 4 }, ingredients: [{ id: Item.COAL, count: 1 }, { id: Item.STICK, count: 1 }], requiresTable: false, category: 'misc' },
  { id: 'furnace', out: { id: Tile.FURNACE, count: 1 }, ingredients: [{ id: Tile.COBBLESTONE, count: 8 }], requiresTable: true, category: 'blocks' },
  { id: 'chest', out: { id: Tile.CHEST, count: 1 }, ingredients: [{ id: ANY_PLANKS, count: 8 }], requiresTable: true, category: 'blocks' },
  { id: 'bed', out: { id: Tile.BED, count: 1 }, ingredients: [{ id: Tile.WOOL_WHITE, count: 3 }, { id: ANY_PLANKS, count: 3 }], requiresTable: true, category: 'misc' },
  { id: 'bed_red', out: { id: Tile.BED, count: 1 }, ingredients: [{ id: Tile.WOOL_RED, count: 3 }, { id: ANY_PLANKS, count: 3 }], requiresTable: true, category: 'misc' },
  { id: 'ladder', out: { id: Tile.LADDER, count: 3 }, ingredients: [{ id: Item.STICK, count: 7 }], requiresTable: true, category: 'blocks' },
  { id: 'door', out: { id: Tile.DOOR_CLOSED, count: 3 }, ingredients: [{ id: ANY_PLANKS, count: 6 }], requiresTable: true, category: 'blocks' },
  { id: 'fence', out: { id: Tile.OAK_FENCE, count: 3 }, ingredients: [{ id: ANY_PLANKS, count: 4 }, { id: Item.STICK, count: 2 }], requiresTable: true, category: 'blocks' },

  // Wood Tools
  { id: 'wood_pickaxe', out: { id: Item.WOOD_PICKAXE, count: 1 }, ingredients: [{ id: ANY_PLANKS, count: 3 }, { id: Item.STICK, count: 2 }], requiresTable: true, category: 'tools' },
  { id: 'wood_axe', out: { id: Item.WOOD_AXE, count: 1 }, ingredients: [{ id: ANY_PLANKS, count: 3 }, { id: Item.STICK, count: 2 }], requiresTable: true, category: 'tools' },
  { id: 'wood_shovel', out: { id: Item.WOOD_SHOVEL, count: 1 }, ingredients: [{ id: ANY_PLANKS, count: 1 }, { id: Item.STICK, count: 2 }], requiresTable: true, category: 'tools' },
  { id: 'wood_sword', out: { id: Item.WOOD_SWORD, count: 1 }, ingredients: [{ id: ANY_PLANKS, count: 2 }, { id: Item.STICK, count: 1 }], requiresTable: true, category: 'tools' },

  // Stone Tools
  { id: 'stone_pickaxe', out: { id: Item.STONE_PICKAXE, count: 1 }, ingredients: [{ id: Tile.COBBLESTONE, count: 3 }, { id: Item.STICK, count: 2 }], requiresTable: true, category: 'tools' },
  { id: 'stone_axe', out: { id: Item.STONE_AXE, count: 1 }, ingredients: [{ id: Tile.COBBLESTONE, count: 3 }, { id: Item.STICK, count: 2 }], requiresTable: true, category: 'tools' },
  { id: 'stone_shovel', out: { id: Item.STONE_SHOVEL, count: 1 }, ingredients: [{ id: Tile.COBBLESTONE, count: 1 }, { id: Item.STICK, count: 2 }], requiresTable: true, category: 'tools' },
  { id: 'stone_sword', out: { id: Item.STONE_SWORD, count: 1 }, ingredients: [{ id: Tile.COBBLESTONE, count: 2 }, { id: Item.STICK, count: 1 }], requiresTable: true, category: 'tools' },

  // Iron Tools
  { id: 'iron_pickaxe', out: { id: Item.IRON_PICKAXE, count: 1 }, ingredients: [{ id: Item.IRON_INGOT, count: 3 }, { id: Item.STICK, count: 2 }], requiresTable: true, category: 'tools' },
  { id: 'iron_axe', out: { id: Item.IRON_AXE, count: 1 }, ingredients: [{ id: Item.IRON_INGOT, count: 3 }, { id: Item.STICK, count: 2 }], requiresTable: true, category: 'tools' },
  { id: 'iron_shovel', out: { id: Item.IRON_SHOVEL, count: 1 }, ingredients: [{ id: Item.IRON_INGOT, count: 1 }, { id: Item.STICK, count: 2 }], requiresTable: true, category: 'tools' },
  { id: 'iron_sword', out: { id: Item.IRON_SWORD, count: 1 }, ingredients: [{ id: Item.IRON_INGOT, count: 2 }, { id: Item.STICK, count: 1 }], requiresTable: true, category: 'tools' },

  // Gold Tools
  { id: 'gold_pickaxe', out: { id: Item.GOLD_PICKAXE, count: 1 }, ingredients: [{ id: Item.GOLD_INGOT, count: 3 }, { id: Item.STICK, count: 2 }], requiresTable: true, category: 'tools' },
  { id: 'gold_axe', out: { id: Item.GOLD_AXE, count: 1 }, ingredients: [{ id: Item.GOLD_INGOT, count: 3 }, { id: Item.STICK, count: 2 }], requiresTable: true, category: 'tools' },
  { id: 'gold_shovel', out: { id: Item.GOLD_SHOVEL, count: 1 }, ingredients: [{ id: Item.GOLD_INGOT, count: 1 }, { id: Item.STICK, count: 2 }], requiresTable: true, category: 'tools' },
  { id: 'gold_sword', out: { id: Item.GOLD_SWORD, count: 1 }, ingredients: [{ id: Item.GOLD_INGOT, count: 2 }, { id: Item.STICK, count: 1 }], requiresTable: true, category: 'tools' },

  // Diamond Tools
  { id: 'diamond_pickaxe', out: { id: Item.DIAMOND_PICKAXE, count: 1 }, ingredients: [{ id: Item.DIAMOND, count: 3 }, { id: Item.STICK, count: 2 }], requiresTable: true, category: 'tools' },
  { id: 'diamond_axe', out: { id: Item.DIAMOND_AXE, count: 1 }, ingredients: [{ id: Item.DIAMOND, count: 3 }, { id: Item.STICK, count: 2 }], requiresTable: true, category: 'tools' },
  { id: 'diamond_shovel', out: { id: Item.DIAMOND_SHOVEL, count: 1 }, ingredients: [{ id: Item.DIAMOND, count: 1 }, { id: Item.STICK, count: 2 }], requiresTable: true, category: 'tools' },
  { id: 'diamond_sword', out: { id: Item.DIAMOND_SWORD, count: 1 }, ingredients: [{ id: Item.DIAMOND, count: 2 }, { id: Item.STICK, count: 1 }], requiresTable: true, category: 'tools' },

  // Utility
  { id: 'bucket', out: { id: Item.BUCKET, count: 1 }, ingredients: [{ id: Item.IRON_INGOT, count: 3 }], requiresTable: true, category: 'tools' },
  { id: 'shears', out: { id: Item.SHEARS, count: 1 }, ingredients: [{ id: Item.IRON_INGOT, count: 2 }], requiresTable: false, category: 'tools' },
  { id: 'flint_and_steel', out: { id: Item.FLINT_AND_STEEL, count: 1 }, ingredients: [{ id: Item.IRON_INGOT, count: 1 }, { id: Item.FLINT, count: 1 }], requiresTable: false, category: 'tools' },
  { id: 'compass', out: { id: Item.COMPASS, count: 1 }, ingredients: [{ id: Item.IRON_INGOT, count: 4 }, { id: Item.REDSTONE, count: 1 }], requiresTable: true, category: 'tools' },
  { id: 'bow', out: { id: Item.BOW, count: 1 }, ingredients: [{ id: Item.STICK, count: 3 }, { id: Item.STRING, count: 3 }], requiresTable: true, category: 'tools' },
  { id: 'arrow', out: { id: Item.ARROW, count: 4 }, ingredients: [{ id: Item.FLINT, count: 1 }, { id: Item.STICK, count: 1 }, { id: Item.FEATHER, count: 1 }], requiresTable: true, category: 'tools' },

  // Armor - Leather
  { id: 'l_helm', out: { id: Item.LEATHER_HELMET, count: 1 }, ingredients: [{ id: Item.LEATHER, count: 5 }], requiresTable: true, category: 'armor' },
  { id: 'l_chest', out: { id: Item.LEATHER_CHESTPLATE, count: 1 }, ingredients: [{ id: Item.LEATHER, count: 8 }], requiresTable: true, category: 'armor' },
  { id: 'l_legs', out: { id: Item.LEATHER_LEGGINGS, count: 1 }, ingredients: [{ id: Item.LEATHER, count: 7 }], requiresTable: true, category: 'armor' },
  { id: 'l_boots', out: { id: Item.LEATHER_BOOTS, count: 1 }, ingredients: [{ id: Item.LEATHER, count: 4 }], requiresTable: true, category: 'armor' },

  // Armor - Iron
  { id: 'i_helm', out: { id: Item.IRON_HELMET, count: 1 }, ingredients: [{ id: Item.IRON_INGOT, count: 5 }], requiresTable: true, category: 'armor' },
  { id: 'i_chest', out: { id: Item.IRON_CHESTPLATE, count: 1 }, ingredients: [{ id: Item.IRON_INGOT, count: 8 }], requiresTable: true, category: 'armor' },
  { id: 'i_legs', out: { id: Item.IRON_LEGGINGS, count: 1 }, ingredients: [{ id: Item.IRON_INGOT, count: 7 }], requiresTable: true, category: 'armor' },
  { id: 'i_boots', out: { id: Item.IRON_BOOTS, count: 1 }, ingredients: [{ id: Item.IRON_INGOT, count: 4 }], requiresTable: true, category: 'armor' },

  // Armor - Gold
  { id: 'g_helm', out: { id: Item.GOLD_HELMET, count: 1 }, ingredients: [{ id: Item.GOLD_INGOT, count: 5 }], requiresTable: true, category: 'armor' },
  { id: 'g_chest', out: { id: Item.GOLD_CHESTPLATE, count: 1 }, ingredients: [{ id: Item.GOLD_INGOT, count: 8 }], requiresTable: true, category: 'armor' },
  { id: 'g_legs', out: { id: Item.GOLD_LEGGINGS, count: 1 }, ingredients: [{ id: Item.GOLD_INGOT, count: 7 }], requiresTable: true, category: 'armor' },
  { id: 'g_boots', out: { id: Item.GOLD_BOOTS, count: 1 }, ingredients: [{ id: Item.GOLD_INGOT, count: 4 }], requiresTable: true, category: 'armor' },

  // Armor - Diamond
  { id: 'd_helm', out: { id: Item.DIAMOND_HELMET, count: 1 }, ingredients: [{ id: Item.DIAMOND, count: 5 }], requiresTable: true, category: 'armor' },
  { id: 'd_chest', out: { id: Item.DIAMOND_CHESTPLATE, count: 1 }, ingredients: [{ id: Item.DIAMOND, count: 8 }], requiresTable: true, category: 'armor' },
  { id: 'd_legs', out: { id: Item.DIAMOND_LEGGINGS, count: 1 }, ingredients: [{ id: Item.DIAMOND, count: 7 }], requiresTable: true, category: 'armor' },
  { id: 'd_boots', out: { id: Item.DIAMOND_BOOTS, count: 1 }, ingredients: [{ id: Item.DIAMOND, count: 4 }], requiresTable: true, category: 'armor' },

  // Building & Decorative
  { id: 'stone_bricks', out: { id: Tile.STONE_BRICKS, count: 4 }, ingredients: [{ id: Tile.STONE, count: 4 }], requiresTable: false, category: 'blocks' },
  { id: 'bricks', out: { id: Tile.BRICKS, count: 1 }, ingredients: [{ id: Item.BRICK, count: 4 }], requiresTable: false, category: 'blocks' },
  { id: 'sandstone', out: { id: Tile.SANDSTONE, count: 1 }, ingredients: [{ id: Tile.SAND, count: 4 }], requiresTable: false, category: 'blocks' },
  { id: 'bookshelf', out: { id: Tile.BOOKSHELF, count: 1 }, ingredients: [{ id: ANY_PLANKS, count: 6 }, { id: Item.BOOK, count: 3 }], requiresTable: true, category: 'blocks' },
  { id: 'paper', out: { id: Item.PAPER, count: 3 }, ingredients: [{ id: Tile.SUGAR_CANE, count: 3 }], requiresTable: true, category: 'misc' },
  { id: 'book', out: { id: Item.BOOK, count: 1 }, ingredients: [{ id: Item.PAPER, count: 3 }, { id: Item.LEATHER, count: 1 }], requiresTable: false, category: 'misc' },
  { id: 'tnt', out: { id: Tile.TNT, count: 1 }, ingredients: [{ id: Item.GUNPOWDER, count: 5 }, { id: Tile.SAND, count: 4 }], requiresTable: true, category: 'misc' },
  { id: 'glowstone', out: { id: Tile.GLOWSTONE, count: 1 }, ingredients: [{ id: Item.GLOWSTONE_DUST, count: 4 }], requiresTable: false, category: 'blocks' },
  { id: 'jack_o_lantern', out: { id: Tile.JACK_O_LANTERN, count: 1 }, ingredients: [{ id: Tile.PUMPKIN, count: 1 }, { id: Tile.TORCH, count: 1 }], requiresTable: false, category: 'blocks' },
  { id: 'wool_from_string', out: { id: Tile.WOOL_WHITE, count: 1 }, ingredients: [{ id: Item.STRING, count: 4 }], requiresTable: false, category: 'blocks' },
  { id: 'hay_bale', out: { id: Tile.HAY_BALE, count: 1 }, ingredients: [{ id: Item.WHEAT, count: 9 }], requiresTable: true, category: 'blocks' },
  { id: 'rail', out: { id: Tile.RAIL, count: 16 }, ingredients: [{ id: Item.IRON_INGOT, count: 6 }, { id: Item.STICK, count: 1 }], requiresTable: true, category: 'blocks' },

  // Mineral Blocks
  { id: 'coal_block', out: { id: Tile.COAL_BLOCK, count: 1 }, ingredients: [{ id: Item.COAL, count: 9 }], requiresTable: true, category: 'blocks' },
  { id: 'iron_block', out: { id: Tile.IRON_BLOCK, count: 1 }, ingredients: [{ id: Item.IRON_INGOT, count: 9 }], requiresTable: true, category: 'blocks' },
  { id: 'gold_block', out: { id: Tile.GOLD_BLOCK, count: 1 }, ingredients: [{ id: Item.GOLD_INGOT, count: 9 }], requiresTable: true, category: 'blocks' },
  { id: 'diamond_block', out: { id: Tile.DIAMOND_BLOCK, count: 1 }, ingredients: [{ id: Item.DIAMOND, count: 9 }], requiresTable: true, category: 'blocks' },
  { id: 'emerald_block', out: { id: Tile.EMERALD_BLOCK, count: 1 }, ingredients: [{ id: Item.EMERALD, count: 9 }], requiresTable: true, category: 'blocks' },

  // Unpack Mineral Blocks
  { id: 'iron_unpack', out: { id: Item.IRON_INGOT, count: 9 }, ingredients: [{ id: Tile.IRON_BLOCK, count: 1 }], requiresTable: false, category: 'misc' },
  { id: 'gold_unpack', out: { id: Item.GOLD_INGOT, count: 9 }, ingredients: [{ id: Tile.GOLD_BLOCK, count: 1 }], requiresTable: false, category: 'misc' },
  { id: 'diamond_unpack', out: { id: Item.DIAMOND, count: 9 }, ingredients: [{ id: Tile.DIAMOND_BLOCK, count: 1 }], requiresTable: false, category: 'misc' },
  { id: 'emerald_unpack', out: { id: Item.EMERALD, count: 9 }, ingredients: [{ id: Tile.EMERALD_BLOCK, count: 1 }], requiresTable: false, category: 'misc' },
  { id: 'coal_unpack', out: { id: Item.COAL, count: 9 }, ingredients: [{ id: Tile.COAL_BLOCK, count: 1 }], requiresTable: false, category: 'misc' },

  // Food
  { id: 'bread', out: { id: Item.BREAD, count: 1 }, ingredients: [{ id: Item.WHEAT, count: 3 }], requiresTable: true, category: 'misc' },
  { id: 'golden_apple', out: { id: Item.GOLDEN_APPLE, count: 1 }, ingredients: [{ id: Item.GOLD_INGOT, count: 8 }, { id: Item.APPLE, count: 1 }], requiresTable: true, category: 'misc' },
];

export const SMELT_RECIPES: Record<number, number> = {
  [Item.RAW_IRON]: Item.IRON_INGOT,
  [Tile.IRON_ORE]: Item.IRON_INGOT,
  [Tile.DEEPSLATE_IRON_ORE]: Item.IRON_INGOT,
  [Item.RAW_COPPER]: Item.COPPER_INGOT,
  [Tile.COPPER_ORE]: Item.COPPER_INGOT,
  [Item.RAW_GOLD]: Item.GOLD_INGOT,
  [Tile.GOLD_ORE]: Item.GOLD_INGOT,
  [Tile.DEEPSLATE_GOLD_ORE]: Item.GOLD_INGOT,
  [Tile.SAND]: Tile.GLASS,
  [Tile.COBBLESTONE]: Tile.STONE,
  [Tile.COBBLED_DEEPSLATE]: Tile.DEEPSLATE,
  [Item.CLAY_BALL]: Item.BRICK,
  [Item.RAW_PORK]: Item.COOKED_PORK,
  [Item.RAW_BEEF]: Item.COOKED_BEEF,
  [Item.RAW_MUTTON]: Item.COOKED_MUTTON,
  [Item.RAW_CHICKEN]: Item.COOKED_CHICKEN,
  [Tile.OAK_LOG]: Item.COAL,
  [Tile.BIRCH_LOG]: Item.COAL,
  [Tile.SPRUCE_LOG]: Item.COAL,
  [Tile.JUNGLE_LOG]: Item.COAL,
  [Tile.ACACIA_LOG]: Item.COAL,
};

// Burn time in seconds
export function getFuelDuration(id: number): number {
  if (id === Tile.COAL_BLOCK) return 80;
  if (id === Item.COAL) return 24;
  if (id === Item.LAVA_BUCKET) return 100;
  if (isLog(id)) return 10;
  if (isPlanks(id)) return 6;
  if (id === Tile.CRAFTING_TABLE || id === Tile.CHEST || id === Tile.BOOKSHELF || id === Tile.OAK_FENCE) return 6;
  if (id === Item.STICK || id === Tile.OAK_SAPLING) return 2.5;
  return 0;
}

export function canCraftRecipe(recipe: Recipe, inventory: (InventorySlot | null)[], hasTable: boolean): boolean {
  if (recipe.requiresTable && !hasTable) return false;
  for (const ing of recipe.ingredients) {
    let total = 0;
    for (const slot of inventory) {
      if (slot && matchesIngredient(slot.id, ing.id)) total += slot.count;
    }
    if (total < ing.count) return false;
  }
  return true;
}

export function matchCraftGrid(grid: (InventorySlot | null)[], hasTable: boolean): Recipe | null {
  const nonEmpty = grid.filter((s): s is InventorySlot => !!s && s.count > 0);
  if (nonEmpty.length === 0) return null;

  for (const recipe of RECIPES) {
    if (recipe.requiresTable && !hasTable) continue;
    // Count ingredients in grid
    const remaining = [...nonEmpty.map((s) => ({ id: s.id, count: s.count }))];
    let ok = true;
    for (const ing of recipe.ingredients) {
      let need = ing.count;
      for (const r of remaining) {
        if (r.count > 0 && matchesIngredient(r.id, ing.id)) {
          const take = Math.min(need, r.count);
          need -= take;
          r.count -= take;
          if (need === 0) break;
        }
      }
      if (need > 0) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    // Ensure no extra unused types
    const leftover = remaining.some((r) => r.count > 0);
    if (!leftover) return recipe;
  }
  return null;
}
