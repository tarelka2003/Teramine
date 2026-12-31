import { useEffect, useRef, useState } from 'react';
import { Hud } from './components/Hud';
import { InventoryModal } from './components/InventoryModal';
import { TitleScreen } from './components/TitleScreen';
import { GameEngine, HudSnapshot, WorldSummary } from './game/engine';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [worlds, setWorlds] = useState<WorldSummary[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new GameEngine(canvas, (snap) => {
      setHud(snap);
    });
    engineRef.current = engine;
    setWorlds(engine.listWorlds());
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const engine = engineRef.current;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#1a1a1a] select-none">
      {/* Full-viewport 2D Minecraft Canvas */}
      <canvas ref={canvasRef} className="block w-full h-full pixelated cursor-crosshair" />

      {/* Title Screen over live panning world */}
      {hud && engine && hud.screen === 'title' && (
        <TitleScreen
          worlds={worlds}
          currentMode={hud.mode}
          currentSeed={hud.seed}
          muted={hud.muted}
          wallMode={hud.wallMode}
          showDebug={hud.showDebug}
          onOpenWorld={(id) => engine.openWorld(id)}
          onJoinServer={(nickname) => engine.connectToServer(nickname)}
          onNewWorld={(name, seed, mode) => {
            engine.createNewWorld(name, seed, mode);
            setWorlds(engine.listWorlds());
          }}
          onDeleteWorld={(id) => {
            engine.deleteWorld(id);
            setWorlds(engine.listWorlds());
          }}
          onToggleMode={(mode) => engine.setMode(mode)}
          onToggleMute={() => engine.toggleMute()}
          onToggleWallMode={() => engine.toggleWallMode()}
          onToggleDebug={() => engine.toggleDebug()}
        />
      )}

      {/* Active Gameplay HUD */}
      {hud && engine && hud.screen === 'playing' && (
        <Hud
          hud={hud}
          onSelectSlot={(idx) => engine.selectSlot(idx)}
          onToggleMute={() => engine.toggleMute()}
          onToggleWallMode={() => engine.toggleWallMode()}
          onToggleDebug={() => engine.toggleDebug()}
          onPause={() => engine.setModal('pause')}
          onSendChat={(text) => engine.sendChat(text)}
        />
      )}

      {/* Inventory / Crafting Table / Furnace / Chest Modal */}
      {hud &&
        engine &&
        hud.screen === 'playing' &&
        (hud.modal === 'inventory' || hud.modal === 'crafting' || hud.modal === 'furnace' || hud.modal === 'chest') && (
          <InventoryModal hud={hud} engine={engine} onClose={() => engine.setModal('none')} />
        )}

      {/* Authentic Minecraft Java Edition Pause Menu */}
      {hud && engine && hud.screen === 'playing' && hud.modal === 'pause' && (
        <div
          className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-black/58 px-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) engine.setModal('none');
          }}
        >
          <h2 className="text-2xl font-normal text-white mc-text-shadow mb-6">Меню игры</h2>

          <div className="w-full max-w-[408px] flex flex-col gap-[8px]">
            <button
              type="button"
              onClick={() => engine.setModal('none')}
              className="mc-java-btn w-full h-[42px] text-[16px] cursor-pointer"
            >
              Вернуться к игре
            </button>

            <div className="grid grid-cols-2 gap-[8px]">
              <button
                type="button"
                onClick={() => engine.setMode(hud.mode === 'survival' ? 'creative' : 'survival')}
                className="mc-java-btn h-[40px] text-[15px] cursor-pointer whitespace-nowrap px-2"
              >
                {hud.mode === 'survival' ? 'Выживание' : 'Творческий'}
              </button>
              <button
                type="button"
                disabled={hud.isMultiplayer}
                onClick={() => {
                  engine.saveToStorage();
                  setWorlds(engine.listWorlds());
                }}
                className="mc-java-btn h-[40px] text-[15px] cursor-pointer whitespace-nowrap px-2"
              >
                {hud.isMultiplayer ? `Игроков: ${hud.onlineCount}/${hud.maxPlayers}` : 'Сохранить мир'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-[8px]">
              <button
                type="button"
                onClick={() => engine.toggleMute()}
                className="mc-java-btn h-[40px] text-[15px] cursor-pointer whitespace-nowrap px-2"
              >
                Звук: {hud.muted ? 'ВЫКЛ' : 'ВКЛ'}
              </button>
              <button
                type="button"
                onClick={() => engine.toggleDebug()}
                className="mc-java-btn h-[40px] text-[15px] cursor-pointer whitespace-nowrap px-2"
              >
                Отладка (F3): {hud.showDebug ? 'ВКЛ' : 'ВЫКЛ'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                if (hud.isMultiplayer) {
                  engine.disconnectServer(true);
                } else {
                  engine.saveToStorage();
                }
                setWorlds(engine.listWorlds());
                engine.screen = 'title';
                engine.setModal('none');
              }}
              className="mc-java-btn w-full h-[42px] text-[16px] cursor-pointer mt-1"
            >
              {hud.isMultiplayer ? 'Отключиться' : 'Сохранить и выйти в меню'}
            </button>
          </div>

          <div className="mt-6 text-xs text-white/75 mc-text-shadow text-center tabular-nums">
            X: {hud.playerX} / Y: {hud.playerY} · {hud.biomeName} ·{' '}
            {hud.isMultiplayer ? `Сид сервера: ${hud.seed}` : `Сид: ${hud.seed}`}
            <div className="mt-1">
              {hud.isMultiplayer
                ? 'Мир сервера не синхронизирован с вашим одиночным миром'
                : 'E — инвентарь · Й (Q) — выбросить · Ctrl+Й — стак · B — стена'}
            </div>
          </div>
        </div>
      )}

      {/* Authentic Red Death Screen */}
      {hud && engine && hud.screen === 'playing' && hud.modal === 'dead' && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-gradient-to-b from-[#6e0b0b]/70 to-[#4a0505]/80 p-4">
          <h2 className="text-5xl font-bold text-white mc-text-shadow mb-3">Вы умерли!</h2>
          <p className="text-base text-white mc-text-shadow mb-8 tabular-nums">
            Счёт: <span className="text-[#ffff55]">{hud.xpLevel}</span> · Прожито дней: {hud.dayCount}
          </p>
          <div className="flex flex-col gap-[8px] w-full max-w-[320px]">
            <button
              type="button"
              onClick={() => engine.respawn()}
              className="mc-java-btn w-full h-[42px] text-[16px] cursor-pointer"
            >
              Возродиться
            </button>
            <button
              type="button"
              onClick={() => {
                if (hud.isMultiplayer) {
                  engine.disconnectServer(true);
                } else {
                  engine.saveToStorage();
                }
                setWorlds(engine.listWorlds());
                engine.screen = 'title';
                engine.setModal('none');
              }}
              className="mc-java-btn w-full h-[42px] text-[16px] cursor-pointer"
            >
              Главное меню
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
