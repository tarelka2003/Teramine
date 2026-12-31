import { useMemo, useState } from 'react';
import { X, Flame, ArrowRight, BookOpen } from 'lucide-react';
import {
  ArmorSlot,
  getCreativeCatalog,
  getMaxStack,
  getName,
  getToolDef,
  InventorySlot,
  Item,
  ITEM_DEFS,
} from '../game/constants';
import type { GameEngine, HudSnapshot } from '../game/engine';
import { canCraftRecipe, matchesIngredient, matchCraftGrid, Recipe, RECIPES } from '../game/recipes';
import { ItemIcon, SlotView } from './ItemIcon';

interface InventoryModalProps {
  hud: HudSnapshot;
  engine: GameEngine;
  onClose: () => void;
}

const ARMOR_SLOTS: { slot: ArmorSlot; label: string }[] = [
  { slot: 'helmet', label: 'Шлем' },
  { slot: 'chestplate', label: 'Нагрудник' },
  { slot: 'leggings', label: 'Поножи' },
  { slot: 'boots', label: 'Ботинки' },
];

export function InventoryModal({ hud, engine, onClose }: InventoryModalProps) {
  const isTable = hud.modal === 'crafting';
  const isFurnace = hud.modal === 'furnace';
  const isChest = hud.modal === 'chest';
  const gridDim = isTable ? 3 : 2;

  const [cursor, setCursor] = useState<InventorySlot | null>(null);
  const [craftGrid, setCraftGrid] = useState<(InventorySlot | null)[]>(() => new Array(gridDim * gridDim).fill(null));
  const [showRecipes, setShowRecipes] = useState(true);
  const [recipeCat, setRecipeCat] = useState<'all' | 'craftable' | 'blocks' | 'tools' | 'armor' | 'misc'>('all');
  const [creativeMode, setCreativeMode] = useState(hud.mode === 'creative' && hud.modal === 'inventory');
  const [hoverName, setHoverName] = useState<string>('');

  const matchedRecipe = useMemo(() => matchCraftGrid(craftGrid, isTable), [craftGrid, isTable]);
  const creativeItems = useMemo(() => getCreativeCatalog(), []);

  const filteredRecipes = useMemo(() => {
    return RECIPES.filter((r) => {
      if (r.requiresTable && !isTable) return false;
      if (recipeCat === 'craftable') return canCraftRecipe(r, hud.inventory, isTable);
      if (recipeCat === 'all') return true;
      return r.category === recipeCat;
    });
  }, [hud.inventory, isTable, recipeCat]);

  const handleClose = () => {
    // Return items from cursor & crafting grid back to inventory safely
    engine.mutateInventory(() => {
      if (cursor) engine.addItem(cursor.id, cursor.count, cursor.durability);
      for (const s of craftGrid) {
        if (s) engine.addItem(s.id, s.count, s.durability);
      }
    });
    setCursor(null);
    setCraftGrid(new Array(gridDim * gridDim).fill(null));
    onClose();
  };

  const swapWithCursor = (
    current: InventorySlot | null,
    setter: (next: InventorySlot | null) => void,
    rightClick = false
  ) => {
    if (!cursor && !current) return;
    if (!cursor && current) {
      if (rightClick && current.count > 1) {
        const take = Math.ceil(current.count / 2);
        setCursor({ ...current, count: take });
        setter({ ...current, count: current.count - take });
      } else {
        setCursor(current);
        setter(null);
      }
      return;
    }
    if (cursor && !current) {
      if (rightClick && cursor.count > 1) {
        setter({ ...cursor, count: 1 });
        setCursor({ ...cursor, count: cursor.count - 1 });
      } else {
        setter(cursor);
        setCursor(null);
      }
      return;
    }
    if (cursor && current) {
      if (cursor.id === current.id && cursor.durability === undefined && current.durability === undefined) {
        const max = getMaxStack(current.id);
        const add = rightClick ? 1 : Math.min(cursor.count, max - current.count);
        if (add > 0 && current.count + add <= max) {
          setter({ ...current, count: current.count + add });
          const left = cursor.count - add;
          setCursor(left > 0 ? { ...cursor, count: left } : null);
          return;
        }
      }
      setter(cursor);
      setCursor(current);
    }
  };

  const handleInvSlot = (idx: number, rightClick = false, shiftClick = false) => {
    const slot = engine.inventory[idx];
    // Shift-click equips armor quickly
    if (shiftClick && slot && slot.id >= 200) {
      const def = ITEM_DEFS[slot.id as Item];
      if (def?.armorSlot) {
        engine.mutateInventory(() => {
          const prev = engine.armorSlots[def.armorSlot!];
          engine.armorSlots[def.armorSlot!] = slot;
          engine.inventory[idx] = prev;
        });
        return;
      }
      // Or move between hotbar & main
      engine.mutateInventory(() => {
        const targetStart = idx < 9 ? 9 : 0;
        const targetEnd = idx < 9 ? 36 : 9;
        const empty = engine.inventory.findIndex((s, i) => i >= targetStart && i < targetEnd && !s);
        if (empty >= 0) {
          engine.inventory[empty] = slot;
          engine.inventory[idx] = null;
        }
      });
      return;
    }

    engine.mutateInventory(() => {
      swapWithCursor(engine.inventory[idx], (n) => {
        engine.inventory[idx] = n;
      }, rightClick);
    });
  };

  const handleArmorSlot = (slotType: ArmorSlot) => {
    if (cursor) {
      const def = ITEM_DEFS[cursor.id as Item];
      if (!def || def.armorSlot !== slotType) return;
    }
    engine.mutateInventory(() => {
      swapWithCursor(engine.armorSlots[slotType], (n) => {
        engine.armorSlots[slotType] = n;
      });
    });
  };

  const handleCraftSlot = (idx: number, rightClick = false) => {
    swapWithCursor(
      craftGrid[idx],
      (n) => {
        setCraftGrid((prev) => {
          const next = [...prev];
          next[idx] = n;
          return next;
        });
      },
      rightClick
    );
  };

  const takeCraftResult = () => {
    if (!matchedRecipe) return;
    const out = matchedRecipe.out;
    const def = getToolDef(out.id);
    if (cursor && (cursor.id !== out.id || cursor.count + out.count > getMaxStack(out.id))) return;

    // Deduct 1 of each non-empty ingredient
    const nextGrid = craftGrid.map((s) => {
      if (!s) return null;
      const left = s.count - 1;
      return left > 0 ? { ...s, count: left } : null;
    });
    setCraftGrid(nextGrid);
    setCursor(
      cursor
        ? { ...cursor, count: cursor.count + out.count }
        : { id: out.id, count: out.count, ...(def?.durability ? { durability: def.durability } : {}) }
    );
  };

  const quickCraftRecipe = (recipe: Recipe) => {
    if (!canCraftRecipe(recipe, engine.inventory, isTable)) return;
    engine.mutateInventory(() => {
      for (const ing of recipe.ingredients) {
        let need = ing.count;
        for (let i = 0; i < 36 && need > 0; i++) {
          const s = engine.inventory[i];
          if (s && matchesIngredient(s.id, ing.id)) {
            const take = Math.min(need, s.count);
            need -= take;
            s.count -= take;
            if (s.count <= 0) engine.inventory[i] = null;
          }
        }
      }
      const def = getToolDef(recipe.out.id);
      const left = engine.addItem(recipe.out.id, recipe.out.count, def?.durability);
      if (left > 0) engine.showToast('Инвентарь полон!');
    });
  };

  const handleFurnaceSlot = (field: 'input' | 'fuel' | 'output', rightClick = false) => {
    if (!hud.openFurnaceKey) return;
    const f = engine.openFurnaceKey ? (hud.openFurnace as any) : null;
    if (!f) return;
    engine.mutateInventory(() => {
      const ref = (engine as unknown as { furnaces: Map<string, any> }).furnaces.get(hud.openFurnaceKey!);
      if (!ref) return;
      if (field === 'output' && cursor) return;
      swapWithCursor(ref[field], (n) => {
        ref[field] = n;
      }, rightClick);
    });
  };

  const handleChestSlot = (idx: number, rightClick = false) => {
    if (!hud.openChestKey) return;
    engine.mutateInventory(() => {
      const chest = (engine as unknown as { chests: Map<string, (InventorySlot | null)[]> }).chests.get(hud.openChestKey!);
      if (!chest) return;
      swapWithCursor(chest[idx], (n) => {
        chest[idx] = n;
      }, rightClick);
    });
  };

  const burnPct = hud.openFurnace && hud.openFurnace.burnMax > 0 ? (hud.openFurnace.burnTime / hud.openFurnace.burnMax) * 100 : 0;
  const cookPct = hud.openFurnace ? (hud.openFurnace.cookTime / hud.openFurnace.cookMax) * 100 : 0;

  return (
    <div
      className="fixed inset-0 z-20 flex items-center justify-center bg-black/55 p-3"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="flex flex-col lg:flex-row items-stretch gap-3 max-w-full max-h-[92vh]">
        {/* Optional Recipe Book (Left Side) */}
        {!isFurnace && !isChest && !creativeMode && showRecipes && (
          <div className="mc-panel p-3 w-full lg:w-[270px] max-h-[42vh] lg:max-h-[540px] flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#2b2b2b] text-sm">Книга рецептов</span>
              <span className="text-[11px] text-[#555555]">{isTable ? '3×3' : '2×2'}</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  ['all', 'Все'],
                  ['craftable', 'Доступно'],
                  ['blocks', 'Блоки'],
                  ['tools', 'Инстр.'],
                  ['armor', 'Броня'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setRecipeCat(k)}
                  className={`px-2 py-0.5 text-[11px] font-medium cursor-pointer border ${
                    recipeCat === k
                      ? 'bg-[#3b8526] text-white border-[#1f4c13]'
                      : 'bg-[#8b8b8b] text-white border-[#373737] hover:bg-[#9c9c9c]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-y-auto mc-scrollbar grid grid-cols-5 gap-1 pr-1 content-start">
              {filteredRecipes.map((r) => {
                const ok = canCraftRecipe(r, hud.inventory, isTable);
                const ingText = r.ingredients
                  .map((i) => `${i.id === -1 ? 'Любые доски' : i.id === -2 ? 'Любое бревно' : getName(i.id)} ×${i.count}`)
                  .join(', ');
                return (
                  <button
                    key={r.id}
                    type="button"
                    disabled={!ok}
                    title={`${getName(r.out.id)} ×${r.out.count}\nНужно: ${ingText}`}
                    onClick={() => quickCraftRecipe(r)}
                    onMouseEnter={() => setHoverName(`${getName(r.out.id)} (${ingText})`)}
                    onMouseLeave={() => setHoverName('')}
                    className={`mc-slot w-[42px] h-[42px] flex items-center justify-center relative ${
                      ok ? 'cursor-pointer hover:!bg-[#a6cfa0]' : 'opacity-40 cursor-not-allowed'
                    }`}
                  >
                    <ItemIcon id={r.out.id} count={r.out.count} size={28} />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Main Minecraft Panel */}
        <div className="mc-panel p-4 flex flex-col gap-3 min-w-[340px] max-w-[460px] max-h-[90vh] overflow-y-auto mc-scrollbar">
          {/* Header */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-[#2b2b2b]">
                {isTable
                  ? 'Верстак'
                  : isFurnace
                  ? 'Печь'
                  : isChest
                  ? 'Сундук'
                  : creativeMode
                  ? 'Творческий каталог'
                  : 'Инвентарь'}
              </h2>
              {hud.mode === 'creative' && hud.modal === 'inventory' && (
                <button
                  type="button"
                  onClick={() => setCreativeMode((v) => !v)}
                  className="mc-btn px-2 py-0.5 text-xs cursor-pointer"
                >
                  {creativeMode ? 'К инвентарю' : 'Каталог'}
                </button>
              )}
              {!isFurnace && !isChest && !creativeMode && (
                <button
                  type="button"
                  onClick={() => setShowRecipes((v) => !v)}
                  title="Книга рецептов"
                  className={`p-1 border cursor-pointer ${
                    showRecipes ? 'bg-[#3b8526] text-white border-[#1f4c13]' : 'bg-[#8b8b8b] text-white border-[#373737]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="mc-btn p-1 cursor-pointer"
              aria-label="Закрыть"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Creative Catalog */}
          {creativeMode ? (
            <div className="grid grid-cols-8 sm:grid-cols-9 gap-1 max-h-[260px] overflow-y-auto mc-scrollbar pr-1">
              {creativeItems.map((id) => (
                <button
                  key={id}
                  type="button"
                  title={getName(id)}
                  onClick={() => engine.giveCreativeItem(id)}
                  onMouseEnter={() => setHoverName(getName(id))}
                  onMouseLeave={() => setHoverName('')}
                  className="mc-slot w-[40px] h-[40px] flex items-center justify-center cursor-pointer"
                >
                  <ItemIcon id={id} size={28} />
                </button>
              ))}
            </div>
          ) : isChest && hud.openChest ? (
            <div className="grid grid-cols-9 gap-[2px]">
              {hud.openChest.map((slot, i) => (
                <SlotView
                  key={i}
                  slot={slot}
                  size={42}
                  title={slot ? getName(slot.id) : undefined}
                  onClick={() => handleChestSlot(i, false)}
                  onContextMenu={() => handleChestSlot(i, true)}
                />
              ))}
            </div>
          ) : isFurnace && hud.openFurnace ? (
            <div className="flex items-center justify-center gap-5 py-3">
              <div className="flex flex-col items-center gap-2">
                <SlotView
                  slot={hud.openFurnace.input}
                  size={48}
                  title={hud.openFurnace.input ? getName(hud.openFurnace.input.id) : 'Руда / Еда / Песок'}
                  onClick={() => handleFurnaceSlot('input', false)}
                  onContextMenu={() => handleFurnaceSlot('input', true)}
                />
                <div className="relative w-6 h-6 flex items-center justify-center">
                  <Flame className="w-5 h-5 text-[#555555]" />
                  <div
                    className="absolute bottom-0 left-0 right-0 overflow-hidden flex items-end justify-center"
                    style={{ height: `${burnPct}%` }}
                  >
                    <Flame className="w-5 h-5 text-[#ff7d1a] fill-[#ffc824] shrink-0" />
                  </div>
                </div>
                <SlotView
                  slot={hud.openFurnace.fuel}
                  size={48}
                  title={hud.openFurnace.fuel ? getName(hud.openFurnace.fuel.id) : 'Топливо (уголь, доски, палки)'}
                  onClick={() => handleFurnaceSlot('fuel', false)}
                  onContextMenu={() => handleFurnaceSlot('fuel', true)}
                />
              </div>
              <div className="relative w-12 h-8 flex items-center justify-center bg-[#787878]/30 border border-[#555]/40">
                <ArrowRight className="w-6 h-6 text-[#555]" />
                <div
                  className="absolute left-0 top-0 bottom-0 bg-[#3b8526]/45 pointer-events-none"
                  style={{ width: `${cookPct}%` }}
                />
              </div>
              <SlotView
                slot={hud.openFurnace.output}
                size={52}
                title={hud.openFurnace.output ? getName(hud.openFurnace.output.id) : 'Результат'}
                onClick={() => handleFurnaceSlot('output', false)}
              />
            </div>
          ) : (
            /* Inventory / Crafting Table top section */
            <div className="flex items-center justify-between gap-4 py-1">
              {!isTable && (
                <div className="flex flex-col gap-1">
                  {ARMOR_SLOTS.map(({ slot, label }) => (
                    <SlotView
                      key={slot}
                      slot={hud.armorSlots[slot]}
                      size={38}
                      title={label}
                      onClick={() => handleArmorSlot(slot)}
                    >
                      <span className="text-[9px] text-[#4f4f4f] leading-none">{label.slice(0, 2)}</span>
                    </SlotView>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-3 mx-auto">
                <div
                  className="grid gap-[2px]"
                  style={{ gridTemplateColumns: `repeat(${gridDim}, minmax(0, 1fr))` }}
                >
                  {craftGrid.map((slot, i) => (
                    <SlotView
                      key={i}
                      slot={slot}
                      size={44}
                      title={slot ? getName(slot.id) : undefined}
                      onClick={() => handleCraftSlot(i, false)}
                      onContextMenu={() => handleCraftSlot(i, true)}
                    />
                  ))}
                </div>
                <ArrowRight className="w-6 h-6 text-[#4f4f4f]" />
                <SlotView
                  slot={matchedRecipe ? { id: matchedRecipe.out.id, count: matchedRecipe.out.count } : null}
                  size={50}
                  title={matchedRecipe ? getName(matchedRecipe.out.id) : 'Результат крафта'}
                  onClick={takeCraftResult}
                />
              </div>
            </div>
          )}

          {/* Hover info bar */}
          <div className="h-4 text-xs font-medium text-[#3b3b3b] truncate">
            {hoverName || (cursor ? `В руке: ${getName(cursor.id)} ×${cursor.count}` : 'Shift+клик — надеть броню / перенести')}
          </div>

          {/* Main Inventory (27 slots: indices 9..35) */}
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-9 gap-[2px]">
              {hud.inventory.slice(9, 36).map((slot, i) => {
                const idx = i + 9;
                return (
                  <SlotView
                    key={idx}
                    slot={slot}
                    size={42}
                    title={slot ? getName(slot.id) : undefined}
                    onClick={(e) => {
                      setHoverName(slot ? getName(slot.id) : '');
                      handleInvSlot(idx, false, e.shiftKey);
                    }}
                    onContextMenu={() => handleInvSlot(idx, true, false)}
                  />
                );
              })}
            </div>

            {/* Hotbar (indices 0..8) */}
            <div className="grid grid-cols-9 gap-[2px] pt-1 border-t-2 border-[#787878]">
              {hud.inventory.slice(0, 9).map((slot, idx) => (
                <SlotView
                  key={idx}
                  slot={slot}
                  size={42}
                  selected={idx === hud.selectedSlot}
                  title={slot ? getName(slot.id) : undefined}
                  onClick={(e) => {
                    setHoverName(slot ? getName(slot.id) : '');
                    handleInvSlot(idx, false, e.shiftKey);
                  }}
                  onContextMenu={() => handleInvSlot(idx, true, false)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
