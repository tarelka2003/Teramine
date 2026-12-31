import { getToolDef, InventorySlot } from '../game/constants';
import { getIconUrl } from '../game/textures';

interface ItemIconProps {
  id: number;
  count?: number;
  durability?: number;
  size?: number;
}

export function ItemIcon({ id, count, durability, size = 32 }: ItemIconProps) {
  const url = getIconUrl(id);
  const def = getToolDef(id);
  const maxDur = def?.durability;
  const durPct = maxDur && durability !== undefined ? Math.max(0, Math.min(1, durability / maxDur)) : null;

  return (
    <div className="relative flex items-center justify-center pointer-events-none" style={{ width: size, height: size }}>
      {url && (
        <img
          src={url}
          alt=""
          draggable={false}
          className="pixelated select-none"
          style={{ width: size, height: size }}
        />
      )}
      {count !== undefined && count > 1 && (
        <span
          className="absolute -bottom-0.5 -right-0.5 text-[12px] font-bold leading-none tracking-tight text-white mc-text-shadow tabular-nums"
          style={{ fontFamily: '"JetBrains Mono", monospace' }}
        >
          {count}
        </span>
      )}
      {durPct !== null && durPct < 1 && (
        <div className="absolute bottom-0 left-0.5 right-0.5 h-[3px] bg-black">
          <div
            className="h-full"
            style={{
              width: `${Math.round(durPct * 100)}%`,
              backgroundColor: durPct > 0.55 ? '#55ff55' : durPct > 0.25 ? '#ffff55' : '#ff3333',
            }}
          />
        </div>
      )}
    </div>
  );
}

export function SlotView({
  slot,
  size = 44,
  selected = false,
  title,
  onClick,
  onContextMenu,
  children,
}: {
  slot: InventorySlot | null;
  size?: number;
  selected?: boolean;
  title?: string;
  onClick?: (e: React.MouseEvent) => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  children?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      onContextMenu={(e) => {
        e.preventDefault();
        onContextMenu?.(e);
      }}
      className={`mc-slot relative flex items-center justify-center shrink-0 cursor-pointer transition-none focus-visible:outline-2 focus-visible:outline-white ${
        selected ? 'ring-2 ring-white z-10' : ''
      }`}
      style={{ width: size, height: size }}
    >
      {slot ? (
        <ItemIcon id={slot.id} count={slot.count} durability={slot.durability} size={Math.round(size * 0.72)} />
      ) : (
        children
      )}
    </button>
  );
}
