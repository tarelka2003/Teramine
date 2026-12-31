import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Pause, Layers, Bug, MessageSquare } from 'lucide-react';
import { WORLD_HALF_WIDTH } from '../game/constants';
import type { HudSnapshot } from '../game/engine';
import { ItemIcon } from './ItemIcon';

interface HudProps {
  hud: HudSnapshot;
  onSelectSlot: (idx: number) => void;
  onToggleMute: () => void;
  onToggleWallMode: () => void;
  onToggleDebug: () => void;
  onPause: () => void;
  onSendChat: (text: string) => void;
}

function HeartIcon({ state }: { state: 'full' | 'half' | 'empty' }) {
  return (
    <svg width="16" height="16" viewBox="0 0 9 9" className="pixelated shrink-0">
      <path d="M2 1h2v1h1V1h2v1h1v3H7v1H6v1H5v1H4V7H3V6H2V5H1V2h1V1z" fill="#000000" />
      <path d="M2 2h2v1h1V2h2v2H6v1H5v1H4V5H3V4H2V2z" fill="#3a3a3a" />
      {state === 'full' && (
        <>
          <path d="M2 2h2v1h1V2h2v2H6v1H5v1H4V5H3V4H2V2z" fill="#e01e1e" />
          <rect x="2" y="2" width="1" height="1" fill="#ff9c9c" />
        </>
      )}
      {state === 'half' && (
        <>
          <path d="M2 2h2v4H3V5H2V2z" fill="#e01e1e" />
          <rect x="2" y="2" width="1" height="1" fill="#ff9c9c" />
        </>
      )}
    </svg>
  );
}

function ArmorIcon({ state }: { state: 'full' | 'half' | 'empty' }) {
  return (
    <svg width="15" height="15" viewBox="0 0 9 9" className="pixelated shrink-0">
      <path d="M1 1h2v1h3V1h2v3H7v4H2V4H1V1z" fill="#000000" />
      <path d="M2 2h1v1h3V2h1v2H6v3H3V4H2V2z" fill={state === 'empty' ? '#3a3a3a' : '#d8d8d8'} />
      {state === 'half' && <rect x="5" y="2" width="2" height="5" fill="#3a3a3a" />}
      {state === 'full' && <rect x="2" y="2" width="1" height="2" fill="#ffffff" />}
    </svg>
  );
}

function HungerIcon({ state }: { state: 'full' | 'half' | 'empty' }) {
  return (
    <svg width="16" height="16" viewBox="0 0 9 9" className="pixelated shrink-0">
      <path d="M2 1h3v1h1v2H5v1H4v1H3v1H2V6H1V2h1V1z" fill="#000000" />
      <path d="M2 2h3v2H4v1H2V2z" fill={state === 'empty' ? '#3a3a3a' : '#b8682e'} />
      {state === 'half' && <rect x="4" y="2" width="1" height="2" fill="#3a3a3a" />}
      <rect x="5" y="5" width="2" height="2" fill={state === 'empty' ? '#3a3a3a' : '#e8dec3'} />
      {state === 'full' && <rect x="2" y="2" width="1" height="1" fill="#e6a165" />}
    </svg>
  );
}

function BubbleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 9 9" className="pixelated shrink-0">
      <rect x="2" y="1" width="5" height="7" fill="#1851a8" />
      <rect x="1" y="2" width="7" height="5" fill="#1851a8" />
      <rect x="2" y="2" width="5" height="5" fill="#4fa2ff" />
      <rect x="2" y="2" width="2" height="2" fill="#d9efff" />
    </svg>
  );
}

export function Hud({
  hud,
  onSelectSlot,
  onToggleMute,
  onToggleWallMode,
  onToggleDebug,
  onPause,
  onSendChat,
}: HudProps) {
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const chatInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!hud.isMultiplayer) {
      setChatOpen(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (hud.modal !== 'none') return;
      if (document.activeElement?.tagName === 'INPUT') return;
      if (e.code === 'KeyT' || e.key === '/') {
        e.preventDefault();
        setChatOpen(true);
        window.setTimeout(() => chatInputRef.current?.focus(), 0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hud.isMultiplayer, hud.modal]);

  const submitChat = () => {
    const trimmed = chatInput.trim();
    if (trimmed) onSendChat(trimmed);
    setChatInput('');
    setChatOpen(false);
    chatInputRef.current?.blur();
  };

  const worldPct = Math.max(0, Math.min(100, ((hud.playerX + WORLD_HALF_WIDTH) / (WORLD_HALF_WIDTH * 2)) * 100));
  const xpPct = hud.xpToNext > 0 ? Math.min(100, (hud.xp / hud.xpToNext) * 100) : 0;

  // Format Minecraft clock time (6:00 sunrise = 0.0, 12:00 noon = 0.25)
  const hoursFloat = (hud.timeOfDay * 24 + 6) % 24;
  const hh = String(Math.floor(hoursFloat)).padStart(2, '0');
  const mm = String(Math.floor((hoursFloat % 1) * 60)).padStart(2, '0');

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between">
      {/* Top Bar: Minimal coords + 10,000 block compass strip + compact buttons */}
      <div className="flex items-start justify-between gap-4 p-3">
        {/* Top Left: Coords & world range strip */}
        <div className="flex flex-col gap-1.5 pointer-events-auto">
          <div className="bg-black/55 border border-white/15 px-2.5 py-1.5 text-xs sm:text-sm text-white mc-text-shadow flex items-center gap-2.5 tabular-nums">
            <span>
              X: <strong className="text-[#ffe84a]">{hud.playerX}</strong>
            </span>
            <span className="text-white/40">/</span>
            <span>
              Y: <strong className="text-[#9cfcf6]">{hud.playerY}</strong>
            </span>
            <span className="text-white/40 hidden sm:inline">·</span>
            <span className="hidden sm:inline text-white/90">{hud.biomeName}</span>
            <span className="text-white/40 hidden md:inline">·</span>
            <span className="hidden md:inline text-white/80">
              День {hud.dayCount} · {hh}:{mm}
            </span>
            {hud.isMultiplayer && (
              <>
                <span className="text-white/40">·</span>
                <span className="text-[#72d945]">
                  {hud.serverName} · {hud.onlineCount}/{hud.maxPlayers}
                </span>
              </>
            )}
          </div>

          {/* 10,000-block horizontal position strip */}
          <div className="bg-black/50 border border-white/15 px-2 py-1 flex items-center gap-2 w-[210px] sm:w-[240px]">
            <span className="text-[10px] text-white/65 tabular-nums">-5000</span>
            <div className="relative flex-1 h-2 bg-white/15">
              <div className="absolute top-0 bottom-0 left-1/2 w-[1px] bg-white/45" title="Спавн (X: 0)" />
              <div
                className="absolute -top-0.5 w-1.5 h-3 bg-[#72d945] border border-black -translate-x-1/2"
                style={{ left: `${worldPct}%` }}
              />
            </div>
            <span className="text-[10px] text-white/65 tabular-nums">+5000</span>
          </div>

          {/* Classic F3 Debug Overlay */}
          {hud.showDebug && (
            <div className="bg-black/65 px-2.5 py-1.5 text-[11px] font-mono leading-relaxed text-white tabular-nums max-w-xs">
              <div>Minecraft 2D · FPS: {hud.fps}</div>
              <div>XYZ: {hud.playerX} / {hud.playerY} (граница ±5000)</div>
              <div>Чанк: {hud.chunkIdx} · Биом: {hud.biomeName}</div>
              <div>Свет: {hud.lightAtPlayer}/15 · Мобов: {hud.mobCount}</div>
              <div>Сид: {hud.seed} · Спавн: {hud.spawnX}, {hud.spawnY}</div>
              {hud.flying && <div className="text-[#8ef7f0]">Режим полёта активен</div>}
            </div>
          )}
        </div>

        {/* Center Notification Toast */}
        <div className="flex flex-col items-center gap-1 pt-1">
          {hud.toast && (
            <div className="bg-black/75 border border-white/20 px-3 py-1 text-sm text-white mc-text-shadow">
              {hud.toast}
            </div>
          )}
          {hud.saveStatus && (
            <div className="text-xs text-[#9cfcf6] mc-text-shadow">{hud.saveStatus}</div>
          )}
        </div>

        {/* Top Right: Compact icon buttons */}
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={onToggleWallMode}
            title="Режим фона / стены (клавиша B)"
            className={`mc-btn px-2.5 py-1.5 flex items-center gap-1.5 text-xs font-medium cursor-pointer whitespace-nowrap ${
              hud.wallMode ? '!bg-[#b58b28] !border-t-[#ffe073]' : ''
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{hud.wallMode ? 'Стена' : 'Блок'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleDebug}
            title="Отладка (F3)"
            className={`mc-btn p-1.5 cursor-pointer ${hud.showDebug ? '!bg-[#3b8526]' : ''}`}
          >
            <Bug className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            title={hud.muted ? 'Включить звук (M)' : 'Выключить звук (M)'}
            className="mc-btn p-1.5 cursor-pointer"
          >
            {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onPause}
            title="Пауза (Esc)"
            className="mc-btn p-1.5 cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Multiplayer Chat (Bottom Left) */}
      {hud.isMultiplayer && hud.modal === 'none' && (
        <div className="fixed bottom-[96px] left-3 z-20 w-[300px] sm:w-[340px] flex flex-col gap-1 pointer-events-auto">
          {(hud.chatMessages.length > 0 || chatOpen) && (
            <div className="bg-black/48 px-2 py-1.5 max-h-[140px] overflow-y-auto mc-scrollbar flex flex-col gap-0.5 text-xs leading-snug">
              {hud.chatMessages.slice(-8).map((m) => (
                <div key={m.id} className={`mc-text-shadow break-words ${m.system ? 'text-[#ffff88]' : 'text-white'}`}>
                  {m.system ? m.text : (
                    <>
                      <span className="text-[#9cfcf6]">&lt;{m.sender}&gt;</span> {m.text}
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
          {chatOpen ? (
            <div className="flex gap-1">
              <input
                ref={chatInputRef}
                type="text"
                maxLength={140}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    submitChat();
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    setChatOpen(false);
                  }
                }}
                placeholder="Написать в чат..."
                className="flex-1 bg-black/75 border border-white/40 px-2 py-1 text-xs text-white outline-none"
              />
              <button
                type="button"
                onClick={submitChat}
                className="mc-java-btn px-2 py-1 text-xs cursor-pointer"
              >
                OK
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setChatOpen(true);
                window.setTimeout(() => chatInputRef.current?.focus(), 0);
              }}
              className="self-start bg-black/45 hover:bg-black/65 border border-white/20 px-2 py-1 text-[11px] text-white/85 flex items-center gap-1 cursor-pointer"
            >
              <MessageSquare className="w-3 h-3" />
              Чат (T)
            </button>
          )}
        </div>
      )}

      {/* Bottom Center: Status Bars + XP Bar + Authentic Minecraft Hotbar */}
      <div className="flex flex-col items-center pb-3 px-2 pointer-events-auto">
        {/* Held item floating name */}
        {hud.heldName && hud.heldNameTimer > 0 && (
          <div
            className="mb-1 text-sm sm:text-base text-white mc-text-shadow transition-opacity duration-200"
            style={{ opacity: Math.min(1, hud.heldNameTimer) }}
          >
            {hud.heldName}
          </div>
        )}

        {/* Survival Bars */}
        {hud.mode === 'survival' && (
          <div className="w-full max-w-[414px] flex flex-col gap-1 mb-1">
            {/* Armor + Oxygen row */}
            {(hud.armor > 0 || hud.oxygen < hud.maxOxygen) && (
              <div className="flex items-center justify-between px-0.5">
                <div className="flex items-center gap-[1px]">
                  {hud.armor > 0 &&
                    Array.from({ length: 10 }).map((_, i) => {
                      const val = hud.armor - i * 2;
                      return <ArmorIcon key={i} state={val >= 2 ? 'full' : val === 1 ? 'half' : 'empty'} />;
                    })}
                </div>
                <div className="flex items-center gap-[1px]">
                  {hud.oxygen < hud.maxOxygen &&
                    Array.from({ length: Math.ceil(hud.oxygen) }).map((_, i) => <BubbleIcon key={i} />)}
                </div>
              </div>
            )}

            {/* Hearts + Hunger row */}
            <div className="flex items-center justify-between px-0.5">
              <div className="flex items-center gap-[1px]" aria-label={`Здоровье ${hud.hp} из ${hud.maxHp}`}>
                {Array.from({ length: 10 }).map((_, i) => {
                  const val = hud.hp - i * 2;
                  return <HeartIcon key={i} state={val >= 2 ? 'full' : val === 1 ? 'half' : 'empty'} />;
                })}
              </div>
              <div className="flex items-center gap-[1px]" aria-label={`Голод ${hud.hunger} из ${hud.maxHunger}`}>
                {Array.from({ length: 10 }).map((_, i) => {
                  const val = hud.hunger - (9 - i) * 2;
                  return <HungerIcon key={i} state={val >= 2 ? 'full' : val === 1 ? 'half' : 'empty'} />;
                })}
              </div>
            </div>
          </div>
        )}

        {/* Experience Bar */}
        {hud.mode === 'survival' && (
          <div className="relative w-full max-w-[414px] h-[7px] bg-[#1a1a1a] border border-black mb-1">
            <div className="h-full bg-[#7be82f]" style={{ width: `${xpPct}%` }} />
            {hud.xpLevel > 0 && (
              <span className="absolute left-1/2 -translate-x-1/2 -top-3 text-sm font-bold text-[#7be82f] mc-text-shadow leading-none tabular-nums">
                {hud.xpLevel}
              </span>
            )}
          </div>
        )}

        {/* 9-Slot Hotbar */}
        <div className="flex bg-[#3b3b3b]/90 p-[3px] border-2 border-black shadow-xl">
          {hud.hotbar.map((slot, idx) => {
            const active = idx === hud.selectedSlot;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onSelectSlot(idx)}
                className={`relative w-[40px] h-[40px] sm:w-[45px] sm:h-[45px] flex items-center justify-center cursor-pointer transition-none ${
                  active
                    ? 'bg-[#b3b3b3]/60 border-[3px] border-white -m-[1px] z-10 shadow-md'
                    : 'bg-[#8b8b8b]/70 border border-[#2a2a2a] hover:bg-[#9c9c9c]/80'
                }`}
              >
                <span className="absolute top-0 left-1 text-[9px] text-white/60 pointer-events-none">{idx + 1}</span>
                {slot && (
                  <ItemIcon id={slot.id} count={slot.count} durability={slot.durability} size={30} />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
