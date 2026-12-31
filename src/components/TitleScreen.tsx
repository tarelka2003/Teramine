import { useEffect, useMemo, useState } from 'react';
import { Volume2, VolumeX, Layers, Bug } from 'lucide-react';
import { Tile, type GameMode } from '../game/constants';
import { soundEngine } from '../game/audio';
import { getIconUrl } from '../game/textures';
import type { WorldSummary } from '../game/engine';

interface ServerInfo {
  id: string;
  name: string;
  online: number;
  maxPlayers: number;
  motd: string;
  mode: GameMode;
  seed: number;
  timeOfDay?: number;
  dayCount: number;
}

interface TitleScreenProps {
  worlds: WorldSummary[];
  currentMode: GameMode;
  currentSeed: number;
  muted: boolean;
  wallMode: boolean;
  showDebug: boolean;
  onOpenWorld: (id: string) => void;
  onJoinServer: (nickname: string) => Promise<{ ok: boolean; error?: string }>;
  onNewWorld: (name: string, seed: number, mode: GameMode) => void;
  onDeleteWorld: (id: string) => void;
  onToggleMode: (mode: GameMode) => void;
  onToggleMute: () => void;
  onToggleWallMode: () => void;
  onToggleDebug: () => void;
}

type MenuView = 'main' | 'worlds' | 'multiplayer' | 'create' | 'options' | 'controls';

const SPLASHES = [
  '10 000 блоков!',
  'Также попробуйте Terraria!',
  'От −5000 до +5000!',
  'Осторожно, крипер!',
  'Копай глубже!',
  'Не копай под себя!',
  '100% кубический!',
  'Теперь с й/Q выбросом!',
];

const CONTROLS_LIST: [string, string][] = [
  ['A / D или ← / →', 'Движение влево / вправо'],
  ['Пробел / W / ↑', 'Прыжок (двойной — полёт в творческом)'],
  ['ЛКМ (зажать)', 'Копать блок / атаковать моба'],
  ['ПКМ (1 клик / зажать)', 'Фон (без хитбокса) / передний план / открыть блок'],
  ['Й (Q)', 'Выбросить 1 предмет из руки'],
  ['Ctrl + Й (Q)', 'Выбросить весь стак из руки'],
  ['E / Tab', 'Открыть инвентарь и крафт 2×2'],
  ['1–9 / колесо мыши', 'Выбор слота на панели'],
  ['B', 'Переключить: Блок / Стена (фон)'],
  ['F3', 'Показать / скрыть координаты и отладку'],
  ['M', 'Включить / выключить звук'],
  ['Esc / P', 'Меню паузы'],
];

export function TitleScreen({
  worlds,
  currentMode,
  currentSeed,
  muted,
  wallMode,
  showDebug,
  onOpenWorld,
  onJoinServer,
  onNewWorld,
  onDeleteWorld,
  onToggleMode,
  onToggleMute,
  onToggleWallMode,
  onToggleDebug,
}: TitleScreenProps) {
  const [view, setView] = useState<MenuView>('main');
  const [worldName, setWorldName] = useState('Новый мир');
  const [seedInput, setSeedInput] = useState(String(currentSeed));
  const [newMode, setNewMode] = useState<GameMode>(currentMode);
  const [selectedWorldId, setSelectedWorldId] = useState<string | null>(worlds[0]?.id ?? null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [mpSubView, setMpSubView] = useState<'list' | 'direct' | 'add'>('list');
  const [serverAddr, setServerAddr] = useState('server-1');
  const [mpStatus, setMpStatus] = useState<string | null>(null);
  const [servers, setServers] = useState<ServerInfo[]>([]);
  const [selectedServerId, setSelectedServerId] = useState<string | null>('server-1');
  const [loadingServers, setLoadingServers] = useState(false);
  const [joiningServer, setJoiningServer] = useState(false);
  const [nickname, setNickname] = useState(() => {
    try {
      return localStorage.getItem('mc2d_nickname') || 'Стив';
    } catch {
      return 'Стив';
    }
  });

  const refreshServers = async () => {
    setLoadingServers(true);
    setMpStatus(null);
    try {
      const res = await fetch('/api/servers');
      if (!res.ok) throw new Error('HTTP error');
      const data = await res.json();
      const list: ServerInfo[] = Array.isArray(data.servers) ? data.servers : [];
      setServers(list);
      if (list.length > 0 && !list.some((s) => s.id === selectedServerId)) {
        setSelectedServerId(list[0].id);
      }
    } catch {
      setMpStatus('Не удалось получить список серверов.');
    } finally {
      setLoadingServers(false);
    }
  };

  useEffect(() => {
    if (worlds.length === 0) {
      setSelectedWorldId(null);
    } else if (!selectedWorldId || !worlds.some((w) => w.id === selectedWorldId)) {
      setSelectedWorldId(worlds[0].id);
    }
  }, [worlds, selectedWorldId]);

  useEffect(() => {
    if (view !== 'multiplayer') return;
    refreshServers();
    const timer = window.setInterval(refreshServers, 5000);
    return () => window.clearInterval(timer);
  }, [view]);

  const splash = useMemo(() => SPLASHES[Math.floor(Math.random() * SPLASHES.length)], []);
  const dirtUrl = useMemo(() => getIconUrl(Tile.DIRT), []);
  const grassUrl = useMemo(() => getIconUrl(Tile.GRASS), []);

  const dirtBgStyle = dirtUrl
    ? {
        backgroundImage: `linear-gradient(rgba(0,0,0,0.62), rgba(0,0,0,0.62)), url(${dirtUrl})`,
        backgroundSize: 'auto, 64px 64px',
        backgroundRepeat: 'repeat',
      }
    : undefined;

  const click = (fn: () => void) => {
    soundEngine.unlock();
    soundEngine.playClick();
    fn();
  };

  const handleCreateWorld = () => {
    const parsed = parseInt(seedInput.trim(), 10);
    const seed =
      Number.isFinite(parsed) && parsed !== 0 ? Math.abs(parsed) : Math.floor(Math.random() * 900000) + 100000;
    const cleanName = worldName.trim() || `Мир ${worlds.length + 1}`;
    onNewWorld(cleanName, seed, newMode);
  };

  // --- Sub-Screen: Select World (Выбор мира) ---
  if (view === 'worlds') {
    const selectedWorld = worlds.find((w) => w.id === selectedWorldId) ?? null;
    return (
      <div className="fixed inset-0 z-30 flex flex-col mc-dirt-bg pixelated" style={dirtBgStyle}>
        <header className="py-5 text-center shrink-0">
          <h2 className="text-xl sm:text-2xl font-normal text-white mc-text-shadow">Выбор мира</h2>
        </header>

        <div className="flex-1 mc-dirt-list overflow-y-auto px-4 py-4 flex justify-center">
          <div className="w-full max-w-[540px] flex flex-col gap-2">
            {worlds.length > 0 ? (
              worlds.map((w) => {
                const isSelected = w.id === selectedWorldId;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => click(() => setSelectedWorldId(w.id))}
                    onDoubleClick={() => click(() => onOpenWorld(w.id))}
                    className={`w-full flex items-center gap-3 p-2 text-left cursor-pointer ${
                      isSelected ? 'bg-black/75 border-2 border-[#c6c6c6]' : 'border-2 border-transparent hover:bg-black/45'
                    }`}
                  >
                    <div className="w-14 h-14 bg-[#242424] border border-black shrink-0 flex items-center justify-center overflow-hidden">
                      {grassUrl && <img src={grassUrl} alt="" className="w-12 h-12 pixelated" />}
                    </div>
                    <div className="min-w-0 flex-1 leading-snug">
                      <div className="text-base text-white mc-text-shadow truncate">{w.name}</div>
                      <div className="text-xs text-[#969696] tabular-nums truncate">
                        Сид: {w.seed} · День {w.dayCount} · X: {w.playerX}, Y: {w.playerY}
                      </div>
                      <div className="text-xs text-[#7e7e7e]">
                        {w.mode === 'survival' ? 'Выживание' : 'Творческий'} · 10 000 блоков
                      </div>
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="py-12 text-center text-[#b0b0b0] text-sm mc-text-shadow">
                Сохранённых миров пока нет
              </div>
            )}
          </div>
        </div>

        <footer className="py-4 px-4 flex flex-col items-center gap-2 shrink-0">
          {!confirmDelete ? (
            <>
              <div className="grid grid-cols-2 gap-2 w-full max-w-[540px]">
                <button
                  type="button"
                  disabled={!selectedWorld}
                  onClick={() => selectedWorld && click(() => onOpenWorld(selectedWorld.id))}
                  className="mc-java-btn h-10 text-[13px] sm:text-[14px] cursor-pointer whitespace-nowrap px-3"
                >
                  Играть в выбранном мире
                </button>
                <button
                  type="button"
                  onClick={() =>
                    click(() => {
                      setWorldName(`Новый мир ${worlds.length + 1}`);
                      setSeedInput(String(Math.floor(Math.random() * 900000) + 100000));
                      setNewMode(currentMode);
                      setView('create');
                    })
                  }
                  className="mc-java-btn h-10 text-[13px] sm:text-[14px] cursor-pointer whitespace-nowrap px-3"
                >
                  Создать новый мир
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 w-full max-w-[540px]">
                <button
                  type="button"
                  disabled={!selectedWorld}
                  onClick={() => click(() => setConfirmDelete(true))}
                  className="mc-java-btn h-9 text-sm cursor-pointer whitespace-nowrap px-3"
                >
                  Удалить
                </button>
                <button
                  type="button"
                  onClick={() => click(() => setView('main'))}
                  className="mc-java-btn h-9 text-sm cursor-pointer whitespace-nowrap px-3"
                >
                  Отмена
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center gap-2 w-full max-w-[460px]">
              <div className="text-sm text-[#ff8888] mc-text-shadow text-center truncate max-w-full">
                Удалить мир «{selectedWorld?.name}» навсегда?
              </div>
              <div className="grid grid-cols-2 gap-2 w-full">
                <button
                  type="button"
                  onClick={() =>
                    selectedWorld &&
                    click(() => {
                      onDeleteWorld(selectedWorld.id);
                      setConfirmDelete(false);
                    })
                  }
                  className="mc-java-btn h-10 text-sm !text-[#ffaaaa] cursor-pointer"
                >
                  Да, удалить
                </button>
                <button
                  type="button"
                  onClick={() => click(() => setConfirmDelete(false))}
                  className="mc-java-btn h-10 text-sm cursor-pointer"
                >
                  Отмена
                </button>
              </div>
            </div>
          )}
        </footer>
      </div>
    );
  }

  // --- Sub-Screen: Create New World (Создание мира) ---
  if (view === 'create') {
    return (
      <div className="fixed inset-0 z-30 flex flex-col mc-dirt-bg pixelated" style={dirtBgStyle}>
        <header className="py-6 text-center shrink-0">
          <h2 className="text-xl sm:text-2xl font-normal text-white mc-text-shadow">Создание нового мира</h2>
        </header>

        <div className="flex-1 mc-dirt-list overflow-y-auto px-4 py-8 flex justify-center">
          <div className="w-full max-w-[400px] flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="mc-world-name" className="text-sm text-[#a0a0a0] mc-text-shadow">
                Название мира
              </label>
              <input
                id="mc-world-name"
                type="text"
                value={worldName}
                onChange={(e) => setWorldName(e.target.value)}
                className="mc-java-input h-10 px-3 text-base"
              />
            </div>

            <button
              type="button"
              onClick={() => click(() => setNewMode(newMode === 'survival' ? 'creative' : 'survival'))}
              className="mc-java-btn h-10 w-full text-base cursor-pointer"
            >
              Режим игры: {newMode === 'survival' ? 'Выживание' : 'Творческий'}
            </button>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="mc-world-seed" className="text-sm text-[#a0a0a0] mc-text-shadow">
                Ключ для генератора мира (сид)
              </label>
              <input
                id="mc-world-seed"
                type="text"
                value={seedInput}
                onChange={(e) => setSeedInput(e.target.value)}
                placeholder="Оставьте пустым для случайного"
                className="mc-java-input h-10 px-3 text-base tabular-nums"
              />
            </div>

            <div className="text-xs text-[#a0a0a0] text-center leading-relaxed mc-text-shadow">
              Размер мира: 10 000 × 192 блоков (5000 влево и 5000 вправо от спавна)
            </div>
          </div>
        </div>

        <footer className="py-5 px-4 flex justify-center shrink-0">
          <div className="grid grid-cols-2 gap-3 w-full max-w-[400px]">
            <button
              type="button"
              onClick={() => click(handleCreateWorld)}
              className="mc-java-btn h-10 text-base cursor-pointer"
            >
              Создать новый мир
            </button>
            <button
              type="button"
              onClick={() => click(() => setView('worlds'))}
              className="mc-java-btn h-10 text-sm cursor-pointer"
            >
              Отмена
            </button>
          </div>
        </footer>
      </div>
    );
  }

  // --- Sub-Screen: Options (Настройки) ---
  if (view === 'options') {
    return (
      <div className="fixed inset-0 z-30 flex flex-col mc-dirt-bg pixelated" style={dirtBgStyle}>
        <header className="py-6 text-center shrink-0">
          <h2 className="text-xl sm:text-2xl font-normal text-white mc-text-shadow">Настройки</h2>
        </header>

        <div className="flex-1 mc-dirt-list overflow-y-auto px-4 py-8 flex justify-center">
          <div className="w-full max-w-[520px] grid grid-cols-1 sm:grid-cols-2 gap-3 content-start">
            <button
              type="button"
              onClick={() => click(onToggleMute)}
              className="mc-java-btn h-10 px-3 text-base cursor-pointer"
            >
              Звук: {muted ? 'ВЫКЛ' : 'ВКЛ'}
            </button>
            <button
              type="button"
              onClick={() => click(() => onToggleMode(currentMode === 'survival' ? 'creative' : 'survival'))}
              className="mc-java-btn h-10 px-3 text-base cursor-pointer"
            >
              Режим: {currentMode === 'survival' ? 'Выживание' : 'Творческий'}
            </button>
            <button
              type="button"
              onClick={() => click(onToggleWallMode)}
              className="mc-java-btn h-10 px-3 text-base cursor-pointer"
            >
              Размещение: {wallMode ? 'Стена (фон)' : 'Блок'}
            </button>
            <button
              type="button"
              onClick={() => click(onToggleDebug)}
              className="mc-java-btn h-10 px-3 text-base cursor-pointer"
            >
              Отладка (F3): {showDebug ? 'ВКЛ' : 'ВЫКЛ'}
            </button>
            <button
              type="button"
              onClick={() => click(() => setView('controls'))}
              className="mc-java-btn h-10 px-3 text-base cursor-pointer sm:col-span-2"
            >
              Управление...
            </button>
          </div>
        </div>

        <footer className="py-5 px-4 flex justify-center shrink-0">
          <button
            type="button"
            onClick={() => click(() => setView('main'))}
            className="mc-java-btn h-10 w-full max-w-[300px] text-base cursor-pointer"
          >
            Готово
          </button>
        </footer>
      </div>
    );
  }

  // --- Sub-Screen: Controls (Управление) ---
  if (view === 'controls') {
    return (
      <div className="fixed inset-0 z-30 flex flex-col mc-dirt-bg pixelated" style={dirtBgStyle}>
        <header className="py-5 text-center shrink-0">
          <h2 className="text-xl sm:text-2xl font-normal text-white mc-text-shadow">Управление</h2>
        </header>

        <div className="flex-1 mc-dirt-list overflow-y-auto px-4 py-4 flex justify-center">
          <div className="w-full max-w-[540px] flex flex-col gap-1.5">
            {CONTROLS_LIST.map(([keyLabel, action]) => (
              <div
                key={keyLabel}
                className="flex items-center justify-between gap-4 py-1.5 px-2 border-b border-white/10 text-sm"
              >
                <span className="text-[#e0e0e0] mc-text-shadow">{action}</span>
                <span className="text-[#ffffa0] mc-text-shadow whitespace-nowrap shrink-0 tabular-nums">
                  {keyLabel}
                </span>
              </div>
            ))}
          </div>
        </div>

        <footer className="py-5 px-4 flex justify-center shrink-0">
          <button
            type="button"
            onClick={() => click(() => setView('options'))}
            className="mc-java-btn h-10 w-full max-w-[300px] text-base cursor-pointer"
          >
            Готово
          </button>
        </footer>
      </div>
    );
  }

  // --- Sub-Screen: Multiplayer (Сетевая игра) ---
  if (view === 'multiplayer') {
    const selectedServer = servers.find((s) => s.id === selectedServerId) ?? null;

    const handleJoin = async () => {
      if (joiningServer) return;
      const cleanName = nickname.trim().slice(0, 16) || 'Стив';
      try {
        localStorage.setItem('mc2d_nickname', cleanName);
      } catch {
        // ignore
      }
      setJoiningServer(true);
      setMpStatus('Подключение к «1 сервер»...');
      const result = await onJoinServer(cleanName);
      if (!result.ok) {
        setMpStatus(result.error || 'Не удалось подключиться к серверу.');
        setJoiningServer(false);
      }
    };

    const tryDirectConnect = () => {
      const addr = serverAddr.trim().toLowerCase();
      if (!addr || addr === '1' || addr === 'server-1' || addr === '1 сервер' || addr === window.location.host.toLowerCase()) {
        handleJoin();
        return;
      }
      setMpStatus('Неизвестный адрес. Для входа выберите «1 сервер».');
    };

    return (
      <div className="fixed inset-0 z-30 flex flex-col mc-dirt-bg pixelated" style={dirtBgStyle}>
        <header className="py-5 text-center shrink-0">
          <h2 className="text-xl sm:text-2xl font-normal text-white mc-text-shadow">
            {mpSubView === 'direct' ? 'Прямое подключение' : 'Сетевая игра'}
          </h2>
        </header>

        <div className="flex-1 mc-dirt-list overflow-y-auto px-4 py-5 flex justify-center">
          {mpSubView === 'list' ? (
            <div className="w-full max-w-[560px] flex flex-col gap-3">
              {/* Nickname Input */}
              <div className="flex items-center gap-3 pb-2 border-b border-white/10">
                <label htmlFor="mc-nickname" className="text-sm text-[#b8b8b8] mc-text-shadow whitespace-nowrap shrink-0">
                  Ваш ник:
                </label>
                <input
                  id="mc-nickname"
                  type="text"
                  maxLength={16}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="Стив"
                  className="mc-java-input h-9 px-3 text-sm flex-1 max-w-[240px]"
                />
              </div>

              {/* Server List */}
              {servers.map((srv) => {
                const selected = srv.id === selectedServerId;
                const full = srv.online >= srv.maxPlayers;
                const hoursFloat = (((srv.timeOfDay ?? 0.14) * 24) + 6) % 24;
                const hh = String(Math.floor(hoursFloat)).padStart(2, '0');
                const mm = String(Math.floor((hoursFloat % 1) * 60)).padStart(2, '0');
                return (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => click(() => setSelectedServerId(srv.id))}
                    onDoubleClick={() => click(handleJoin)}
                    className={`w-full flex items-center gap-3 p-2.5 text-left cursor-pointer ${
                      selected ? 'bg-black/75 border-2 border-[#c6c6c6]' : 'border-2 border-transparent hover:bg-black/45'
                    }`}
                  >
                    <div className="w-14 h-14 bg-[#242424] border border-black shrink-0 flex items-center justify-center">
                      {grassUrl && <img src={grassUrl} alt="" className="w-12 h-12 pixelated" />}
                    </div>

                    <div className="min-w-0 flex-1 leading-snug">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-lg text-white mc-text-shadow truncate">{srv.name}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`text-sm tabular-nums mc-text-shadow ${full ? 'text-[#ff6666]' : 'text-[#aaaaaa]'}`}
                          >
                            {srv.online}/{srv.maxPlayers}
                          </span>
                          {/* Classic Minecraft green signal bars */}
                          <div className="flex items-end gap-[2px] h-3.5" aria-label="Сигнал">
                            <span className="w-[3px] h-[4px] bg-[#55ff55]" />
                            <span className="w-[3px] h-[7px] bg-[#55ff55]" />
                            <span className="w-[3px] h-[10px] bg-[#55ff55]" />
                            <span className="w-[3px] h-[13px] bg-[#55ff55]" />
                          </div>
                        </div>
                      </div>
                      <div className="text-sm text-[#9e9e9e] truncate">{srv.motd}</div>
                      <div className="text-xs text-[#7a7a7a] tabular-nums">
                        Сид: {srv.seed} · Время: {hh}:{mm} (День {srv.dayCount})
                      </div>
                    </div>
                  </button>
                );
              })}

              <div className="text-xs text-[#9a9a9a] mc-text-shadow text-center pt-1">
                У сервера свой сид и время — ваш одиночный мир не синхронизируется с сервером
              </div>

              {loadingServers && servers.length === 0 && (
                <div className="py-10 text-center text-[#b0b0b0] text-sm mc-text-shadow">
                  Загрузка списка серверов...
                </div>
              )}

              {mpStatus && (
                <div className="text-sm text-[#ffff88] mc-text-shadow text-center pt-2">{mpStatus}</div>
              )}
            </div>
          ) : (
            <div className="w-full max-w-[400px] flex flex-col gap-4 pt-6">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="mc-server-addr" className="text-sm text-[#a0a0a0] mc-text-shadow">
                  Адрес сервера
                </label>
                <input
                  id="mc-server-addr"
                  type="text"
                  value={serverAddr}
                  onChange={(e) => {
                    setServerAddr(e.target.value);
                    setMpStatus(null);
                  }}
                  placeholder="server-1"
                  className="mc-java-input h-10 px-3 text-base"
                />
              </div>
              {mpStatus && <div className="text-sm text-[#ff8888] mc-text-shadow text-center">{mpStatus}</div>}
            </div>
          )}
        </div>

        <footer className="py-4 px-4 flex flex-col items-center gap-2 shrink-0">
          {mpSubView === 'list' ? (
            <>
              <div className="grid grid-cols-2 gap-2 w-full max-w-[480px]">
                <button
                  type="button"
                  disabled={!selectedServer || joiningServer || selectedServer.online >= selectedServer.maxPlayers}
                  onClick={() => click(handleJoin)}
                  className="mc-java-btn h-10 text-base cursor-pointer whitespace-nowrap px-3"
                >
                  {joiningServer ? 'Вход...' : 'Подключиться'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    click(() => {
                      setMpStatus(null);
                      setMpSubView('direct');
                    })
                  }
                  className="mc-java-btn h-10 text-base cursor-pointer whitespace-nowrap px-3"
                >
                  По адресу
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 w-full max-w-[480px]">
                <button
                  type="button"
                  onClick={() => click(refreshServers)}
                  className="mc-java-btn h-9 text-sm cursor-pointer whitespace-nowrap px-3"
                >
                  Обновить
                </button>
                <button
                  type="button"
                  onClick={() =>
                    click(() => {
                      setMpStatus(null);
                      setView('main');
                    })
                  }
                  className="mc-java-btn h-9 text-sm cursor-pointer whitespace-nowrap px-3"
                >
                  Отмена
                </button>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-2 w-full max-w-[400px]">
              <button
                type="button"
                disabled={joiningServer}
                onClick={() => click(tryDirectConnect)}
                className="mc-java-btn h-10 text-base cursor-pointer whitespace-nowrap px-3"
              >
                {joiningServer ? 'Вход...' : 'Подключиться'}
              </button>
              <button
                type="button"
                onClick={() =>
                  click(() => {
                    setMpStatus(null);
                    setMpSubView('list');
                  })
                }
                className="mc-java-btn h-10 text-base cursor-pointer whitespace-nowrap px-3"
              >
                Отмена
              </button>
            </div>
          )}
        </footer>
      </div>
    );
  }

  // --- Main Menu (Exact Minecraft Java Edition Layout) ---
  return (
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-between px-4 py-3 bg-black/20 backdrop-blur-[1.5px]">
      {/* Top spacer */}
      <div className="h-6 sm:h-12 shrink-0" />

      {/* Center: Authentic 3D Stone Block Logo + Tilted Splash + Classic Stacked Buttons */}
      <div className="flex flex-col items-center w-full max-w-[480px] -mt-6">
        {/* Authentic Minecraft 3D stone wordmark with Creeper 'A' & tilted yellow splash */}
        <div className="relative mb-12 sm:mb-14 select-none">
          <h1
            className="text-[46px] sm:text-[72px] font-bold tracking-[0.06em] leading-none text-[#e3e3e3] mc-logo-shadow flex items-center"
            style={{ fontFamily: '"Pixelify Sans", monospace' }}
          >
            <span>MINECRAFT</span>
          </h1>
          <div className="text-center mt-2 text-sm sm:text-base tracking-[0.22em] text-[#cfcfcf] mc-text-shadow">
            TERRARIA EDITION
          </div>

          {/* Iconic bouncing tilted golden splash text */}
          <div className="mc-splash absolute -right-2 sm:-right-8 bottom-1 sm:bottom-2 text-sm sm:text-lg font-bold whitespace-nowrap pointer-events-none">
            {splash}
          </div>
        </div>

        {/* Classic Java Edition Button Stack */}
        <div className="flex flex-col gap-[8px] w-full max-w-[440px]">
          <button
            type="button"
            onClick={() => click(() => setView('worlds'))}
            className="mc-java-btn w-full h-[42px] text-[15px] cursor-pointer whitespace-nowrap"
          >
            Одиночная игра
          </button>

          <button
            type="button"
            onClick={() =>
              click(() => {
                setMpStatus(null);
                setMpSubView('list');
                setView('multiplayer');
              })
            }
            className="mc-java-btn w-full h-[42px] text-[15px] cursor-pointer whitespace-nowrap"
          >
            Сетевая игра
          </button>

          <button
            type="button"
            onClick={() => click(() => onToggleMode(currentMode === 'survival' ? 'creative' : 'survival'))}
            className="mc-java-btn w-full h-[42px] text-[15px] cursor-pointer whitespace-nowrap"
          >
            Режим: {currentMode === 'survival' ? 'Выживание' : 'Творческий'}
          </button>

          {/* Bottom Java Edition Row: [Sound Icon] [Настройки...] [Управление...] [Debug Icon] */}
          <div className="flex items-center gap-[8px] mt-5">
            <button
              type="button"
              title={muted ? 'Включить звук' : 'Выключить звук'}
              onClick={() => click(onToggleMute)}
              className="mc-java-btn w-[42px] h-[42px] shrink-0 flex items-center justify-center cursor-pointer"
              aria-label="Звук"
            >
              {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => click(() => setView('options'))}
              className="mc-java-btn flex-1 h-[42px] text-[14px] cursor-pointer whitespace-nowrap px-2"
            >
              Настройки...
            </button>

            <button
              type="button"
              onClick={() => click(() => setView('controls'))}
              className="mc-java-btn flex-1 h-[42px] text-[14px] cursor-pointer whitespace-nowrap px-2"
            >
              Управление...
            </button>

            <button
              type="button"
              title={wallMode ? 'Режим: Стена (фон)' : 'Режим: Блок'}
              onClick={() => click(onToggleWallMode)}
              className="mc-java-btn w-[42px] h-[42px] shrink-0 flex items-center justify-center cursor-pointer"
              aria-label="Режим размещения"
            >
              {wallMode ? <Layers className="w-5 h-5 text-[#ffffa0]" /> : <Bug className="w-5 h-5 opacity-90" />}
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Corners — exact Java Edition footer */}
      <div className="w-full flex items-end justify-between text-xs sm:text-sm text-white mc-text-shadow px-1">
        <span>Minecraft 2D</span>
        <span className="tabular-nums text-right">Мир 10 000 блоков (−5000 .. +5000)</span>
      </div>
    </div>
  );
}
