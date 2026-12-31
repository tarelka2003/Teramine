import {
  ArmorSlot,
  Biome,
  BIOME_NAMES,
  CHUNK_WIDTH,
  DAY_DURATION_SEC,
  GameMode,
  getMaxStack,
  getName,
  getToolDef,
  GRAVITY,
  InventorySlot,
  isPlaceableTile,
  Item,
  ITEM_DEFS,
  NUM_CHUNKS,
  PLAYER_HEIGHT,
  PLAYER_REACH,
  PLAYER_WIDTH,
  SEA_LEVEL,
  SPAWN_TX,
  TILE_DEFS,
  TILE_SIZE,
  Tile,
  WORLD_HALF_WIDTH,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './constants';
import { soundEngine } from './audio';
import { getFuelDuration, SMELT_RECIPES } from './recipes';
import { getCrackSprite, getSprite, initTextures } from './textures';
import { generateChunk, GeneratedChunk, getBiomeAt, getSurfaceY } from './worldGen';

export interface FurnaceState {
  input: InventorySlot | null;
  fuel: InventorySlot | null;
  output: InventorySlot | null;
  burnTime: number;
  burnMax: number;
  cookTime: number;
  cookMax: number;
}

export interface DroppedItem {
  id: number;
  count: number;
  durability?: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  bob: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromPlayer: boolean;
  damage: number;
  life: number;
}

export interface PrimedTnt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fuse: number;
}

export type MobType = 'cow' | 'pig' | 'sheep' | 'chicken' | 'zombie' | 'skeleton' | 'creeper' | 'spider' | 'enderman';

export interface Mob {
  id: number;
  type: MobType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  facing: number; // -1 or 1
  aiTimer: number;
  walkPhase: number;
  hurtTimer: number;
  attackCooldown: number;
  fuseTimer: number; // creeper
  sheared?: boolean; // sheep
  angry?: boolean; // enderman
  onGround: boolean;
}

export type ActiveModal = 'none' | 'inventory' | 'crafting' | 'furnace' | 'chest' | 'pause' | 'dead';

export interface HudSnapshot {
  screen: 'title' | 'playing';
  mode: GameMode;
  modal: ActiveModal;
  hp: number;
  maxHp: number;
  hunger: number;
  maxHunger: number;
  oxygen: number;
  maxOxygen: number;
  armor: number;
  xp: number;
  xpLevel: number;
  xpToNext: number;
  selectedSlot: number;
  hotbar: (InventorySlot | null)[];
  inventory: (InventorySlot | null)[]; // 27 main + 9 hotbar => we keep 36 where 0..8 = hotbar, 9..35 = main
  armorSlots: Record<ArmorSlot, InventorySlot | null>;
  openFurnaceKey: string | null;
  openFurnace: FurnaceState | null;
  openChestKey: string | null;
  openChest: (InventorySlot | null)[] | null;
  wallMode: boolean;
  showDebug: boolean;
  muted: boolean;
  flying: boolean;
  seed: number;
  playerX: number; // -5000..+5000
  playerY: number; // -63..+128
  spawnX: number;
  spawnY: number;
  biome: Biome;
  biomeName: string;
  timeOfDay: number; // 0..1
  dayCount: number;
  fps: number;
  lightAtPlayer: number;
  chunkIdx: number;
  toast: string | null;
  heldName: string;
  heldNameTimer: number;
  mobCount: number;
  isNight: boolean;
  saveStatus: string | null;
  isMultiplayer: boolean;
  serverName: string | null;
  onlineCount: number;
  maxPlayers: number;
  playerName: string;
  chatMessages: ChatMessage[];
}

export interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  system?: boolean;
  ts: number;
}

export interface RemotePlayer {
  id: string;
  name: string;
  x: number;
  y: number;
  tx: number; // interpolation target
  ty: number;
  facing: number;
  walkPhase: number;
  swinging: boolean;
  heldId: number;
  armor: {
    helmet: number | null;
    chestplate: number | null;
    leggings: number | null;
    boots: number | null;
  };
}

const LEGACY_SAVE_KEY = 'mc2d_world_v1';
const WORLDS_INDEX_KEY = 'mc2d_worlds_index_v1';
const WORLD_DATA_PREFIX = 'mc2d_world_data_';

export interface WorldSummary {
  id: string;
  name: string;
  seed: number;
  mode: GameMode;
  dayCount: number;
  playerX: number;
  playerY: number;
  updatedAt: number;
}

interface SavedData {
  id?: string;
  name?: string;
  seed: number;
  mode: GameMode;
  timeOfDay: number;
  dayCount: number;
  px: number;
  py: number;
  spawnTx: number;
  spawnTy: number;
  hp: number;
  hunger: number;
  xp: number;
  xpLevel: number;
  selectedSlot: number;
  inventory: (InventorySlot | null)[];
  armorSlots: Record<ArmorSlot, InventorySlot | null>;
  modTiles: [number, number, number][]; // [tx, ty, tileId]
  modBg: [number, number, number][];
  chests: [string, (InventorySlot | null)[]][];
  furnaces: [string, FurnaceState][];
}

export class GameEngine {
  public canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  public screen: 'title' | 'playing' = 'title';
  public mode: GameMode = 'survival';
  public modal: ActiveModal = 'none';
  public seed = 133742;
  public currentWorldId: string | null = null;
  public currentWorldName = 'Новый мир';

  private chunks = new Map<number, GeneratedChunk>();
  private modTiles = new Map<string, number>(); // "tx,ty" -> id
  private modBg = new Map<string, number>();
  private chests = new Map<string, (InventorySlot | null)[]>();
  private furnaces = new Map<string, FurnaceState>();

  public openFurnaceKey: string | null = null;
  public openChestKey: string | null = null;

  // Player state (in tile units; x is 0..10000 where 5000 is X:0)
  public px = SPAWN_TX + 0.5;
  public py = 58;
  public vx = 0;
  public vy = 0;
  public facing = 1;
  public onGround = false;
  public inWater = false;
  public inLava = false;
  public onLadder = false;
  public flying = false;
  public lastSpaceTime = 0;
  public fallStartY = 0;
  public wasAirborne = false;

  public spawnTx = SPAWN_TX;
  public spawnTy = 58;

  public hp = 20;
  public maxHp = 20;
  public hunger = 20;
  public maxHunger = 20;
  public hungerDrain = 0;
  public healTimer = 0;
  public oxygen = 10;
  public maxOxygen = 10;
  public invulnTimer = 0;
  public hurtFlash = 0;
  public xp = 0;
  public xpLevel = 0;

  public walkPhase = 0;
  public swingTimer = 0;
  public wallMode = false;
  public showDebug = false;

  // Inventory: 0..8 hotbar, 9..35 main inventory
  public inventory: (InventorySlot | null)[] = new Array(36).fill(null);
  public selectedSlot = 0;
  public armorSlots: Record<ArmorSlot, InventorySlot | null> = {
    helmet: null,
    chestplate: null,
    leggings: null,
    boots: null,
  };

  // World entities
  public mobs: Mob[] = [];
  private nextMobId = 1;
  public drops: DroppedItem[] = [];
  public particles: Particle[] = [];
  public projectiles: Projectile[] = [];
  public tnts: PrimedTnt[] = [];

  // Time & Lighting
  public timeOfDay = 0.14; // morning!
  public dayCount = 1;
  private titlePanTime = 0;

  private camX = SPAWN_TX;
  private camY = 58;
  private viewW = 1280;
  private viewH = 720;
  private zoom = 1;

  // Input
  private keys = new Set<string>();
  private mouseX = 640;
  private mouseY = 360;
  private mouseLeft = false;
  private mouseRight = false;
  private rightHoldActive = false;
  private rightHoldTimer = 0;
  private rightHoldPlacedFg = false;
  private rightHoldTx = -1;
  private rightHoldTy = -1;
  private readonly rightHoldThreshold = 0.24;
  private targetTx = -1;
  private targetTy = -1;
  private mineTx = -1;
  private mineTy = -1;
  private mineProgress = 0;
  private placeCooldown = 0;
  private attackCooldown = 0;
  private eatCooldown = 0;

  // Light buffer (recomputed for visible viewport + pad)
  private lightPad = 16;
  private lightX0 = 0;
  private lightY0 = 0;
  private lightW = 0;
  private lightH = 0;
  private skyLight = new Uint8Array(0);
  private blockLight = new Uint8Array(0);
  private lightDirty = true;
  private lightTimer = 0;

  // Timers
  private rafId = 0;
  private lastTs = 0;
  private accFps = 0;
  private fpsFrames = 0;
  public fps = 60;
  private hudTimer = 0;
  private liquidTimer = 0;
  private mobSpawnTimer = 0;
  private autoSaveTimer = 0;
  private toast: string | null = null;
  private toastTimer = 0;
  private heldNameTimer = 0;
  private saveStatus: string | null = null;
  private saveStatusTimer = 0;

  private onHudUpdate: (snap: HudSnapshot) => void;
  private destroyed = false;

  // Multiplayer state
  private ws: WebSocket | null = null;
  public isMultiplayer = false;
  public serverName: string | null = null;
  public onlineCount = 0;
  public maxPlayers = 100;
  public playerName = 'Стив';
  private remotePlayers = new Map<string, RemotePlayer>();
  private isRemoteUpdate = false;
  private netSendTimer = 0;
  public chatMessages: ChatMessage[] = [];
  private selfId: string | null = null;

  constructor(canvas: HTMLCanvasElement, onHudUpdate: (snap: HudSnapshot) => void) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.onHudUpdate = onHudUpdate;
    initTextures();

    this.migrateLegacySave();
    const worlds = this.listWorlds();
    const loaded = worlds.length > 0 ? this.loadFromStorage(worlds[0].id) : false;
    if (!loaded) {
      this.currentWorldId = null;
      this.newWorld(Math.floor(Math.random() * 900000) + 100000, 'survival', false);
    }

    this.resize();
    this.bindEvents();
    this.lastTs = performance.now();
    this.emitHud();
    this.loop(this.lastTs);
  }

  private migrateLegacySave() {
    try {
      const legacyRaw = localStorage.getItem(LEGACY_SAVE_KEY);
      if (!legacyRaw) return;
      const existing = localStorage.getItem(WORLDS_INDEX_KEY);
      if (existing) {
        const parsed = JSON.parse(existing);
        if (Array.isArray(parsed) && parsed.length > 0) return;
      }
      const data = JSON.parse(legacyRaw) as SavedData;
      const id = `w_legacy_${Date.now()}`;
      const name = data.name || 'Мой мир';
      const summary: WorldSummary = {
        id,
        name,
        seed: data.seed || 133742,
        mode: data.mode || 'survival',
        dayCount: data.dayCount ?? 1,
        playerX: Math.floor((data.px ?? SPAWN_TX) - SPAWN_TX),
        playerY: Math.floor(WORLD_HEIGHT - (data.py ?? 58)),
        updatedAt: Date.now(),
      };
      data.id = id;
      data.name = name;
      localStorage.setItem(WORLD_DATA_PREFIX + id, JSON.stringify(data));
      localStorage.setItem(WORLDS_INDEX_KEY, JSON.stringify([summary]));
      localStorage.removeItem(LEGACY_SAVE_KEY);
    } catch {
      // ignore storage errors
    }
  }

  public listWorlds(): WorldSummary[] {
    try {
      const raw = localStorage.getItem(WORLDS_INDEX_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((w): w is WorldSummary => !!w && typeof w.id === 'string' && typeof w.name === 'string')
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    } catch {
      return [];
    }
  }

  private writeWorldsIndex(list: WorldSummary[]) {
    localStorage.setItem(WORLDS_INDEX_KEY, JSON.stringify(list));
  }

  public hasSavedWorld(): boolean {
    return this.listWorlds().length > 0;
  }

  public createNewWorld(name: string, seed: number, mode: GameMode): string {
    const cleanName = name.trim().slice(0, 32) || `Мир ${this.listWorlds().length + 1}`;
    const id = `w_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    this.currentWorldId = id;
    this.currentWorldName = cleanName;
    this.newWorld(seed, mode, true);
    return id;
  }

  public openWorld(id: string): boolean {
    const loaded = this.loadFromStorage(id);
    if (!loaded) return false;
    this.startGame();
    return true;
  }

  public deleteWorld(id: string) {
    try {
      localStorage.removeItem(WORLD_DATA_PREFIX + id);
      const next = this.listWorlds().filter((w) => w.id !== id);
      this.writeWorldsIndex(next);
      if (this.currentWorldId === id) {
        if (next.length > 0) {
          this.loadFromStorage(next[0].id);
        } else {
          this.currentWorldId = null;
          this.currentWorldName = 'Новый мир';
          this.newWorld(Math.floor(Math.random() * 900000) + 100000, 'survival', false);
        }
      }
    } catch {
      // ignore storage errors
    }
    this.emitHud();
  }

  public startGame() {
    soundEngine.unlock();
    soundEngine.playClick();
    this.screen = 'playing';
    this.modal = 'none';
    this.camX = this.px;
    this.camY = this.py - 1;
    this.lightDirty = true;
    this.emitHud();
  }

  public newWorld(seed: number, mode: GameMode, enterGame = true) {
    this.seed = seed || 133742;
    this.mode = mode;
    this.chunks.clear();
    this.modTiles.clear();
    this.modBg.clear();
    this.chests.clear();
    this.furnaces.clear();
    this.mobs = [];
    this.drops = [];
    this.particles = [];
    this.projectiles = [];
    this.tnts = [];
    this.timeOfDay = 0.12;
    this.dayCount = 1;

    const sy = getSurfaceY(SPAWN_TX, this.seed);
    this.spawnTx = SPAWN_TX;
    this.spawnTy = sy - 2;
    this.px = SPAWN_TX + 0.5;
    this.py = sy - 1;
    this.vx = 0;
    this.vy = 0;
    this.camX = this.px;
    this.camY = this.py - 1;
    this.hp = this.maxHp;
    this.hunger = this.maxHunger;
    this.oxygen = this.maxOxygen;
    this.xp = 0;
    this.xpLevel = 0;
    this.flying = false;
    this.openChestKey = null;
    this.openFurnaceKey = null;

    this.inventory = new Array(36).fill(null);
    this.armorSlots = { helmet: null, chestplate: null, leggings: null, boots: null };
    this.selectedSlot = 0;

    // Preload spawn chunks
    const sc = Math.floor(SPAWN_TX / CHUNK_WIDTH);
    this.ensureChunk(sc - 1);
    this.ensureChunk(sc);
    this.ensureChunk(sc + 1);

    // Spawn a few friendly animals near spawn
    for (let i = 0; i < 6; i++) {
      const mx = SPAWN_TX + (i % 2 === 0 ? -1 : 1) * (6 + i * 3);
      const my = getSurfaceY(Math.floor(mx), this.seed) - 2;
      const types: MobType[] = ['sheep', 'cow', 'pig', 'chicken'];
      this.spawnMob(types[i % types.length], mx + 0.5, my);
    }

    this.lightDirty = true;
    this.heldNameTimer = 2.5;
    if (enterGame) {
      soundEngine.unlock();
      this.screen = 'playing';
      this.modal = 'none';
      this.showToast(`Новый мир создан · Сид: ${this.seed}`);
      this.saveToStorage();
    }
    this.emitHud();
  }

  public setMode(mode: GameMode) {
    this.mode = mode;
    if (mode === 'creative') {
      this.hp = this.maxHp;
      this.hunger = this.maxHunger;
    } else {
      this.flying = false;
    }
    this.showToast(mode === 'creative' ? 'Режим: Творческий' : 'Режим: Выживание');
    this.emitHud();
  }

  public setModal(m: ActiveModal) {
    this.modal = m;
    this.mouseLeft = false;
    this.mouseRight = false;
    this.rightHoldActive = false;
    this.rightHoldTimer = 0;
    this.rightHoldPlacedFg = false;
    if (m !== 'furnace') this.openFurnaceKey = null;
    if (m !== 'chest') this.openChestKey = null;
    this.emitHud();
  }

  public toggleMute() {
    soundEngine.muted = !soundEngine.muted;
    this.emitHud();
  }

  public toggleWallMode() {
    this.wallMode = !this.wallMode;
    this.showToast(this.wallMode ? 'Режим размещения: Стена (фон)' : 'Режим размещения: Блок');
    this.emitHud();
  }

  public toggleDebug() {
    this.showDebug = !this.showDebug;
    this.emitHud();
  }

  public selectSlot(idx: number) {
    const n = ((idx % 9) + 9) % 9;
    if (n !== this.selectedSlot) {
      this.selectedSlot = n;
      this.heldNameTimer = 2.2;
      this.mineProgress = 0;
      this.emitHud();
    }
  }

  public respawn() {
    this.hp = this.maxHp;
    this.hunger = this.maxHunger;
    this.oxygen = this.maxOxygen;
    this.invulnTimer = 1.5;
    this.vx = 0;
    this.vy = 0;
    this.px = this.spawnTx + 0.5;
    this.py = this.spawnTy;
    this.modal = 'none';
    this.lightDirty = true;
    this.showToast('Вы возродились!');
    this.emitHud();
  }

  public showToast(msg: string) {
    this.toast = msg;
    this.toastTimer = 2.6;
    this.emitHud();
  }

  // --- CHUNK & TILE ACCESS ---
  private ensureChunk(cIdx: number): GeneratedChunk | null {
    if (cIdx < 0 || cIdx >= NUM_CHUNKS) return null;
    let c = this.chunks.get(cIdx);
    if (!c) {
      c = generateChunk(cIdx, this.seed);
      this.chunks.set(cIdx, c);
      for (const ch of c.lootChests) {
        const key = `${ch.tx},${ch.ty}`;
        if (!this.chests.has(key)) this.chests.set(key, ch.items);
      }
      // Keep memory tidy if player runs across the entire 10,000 blocks
      if (this.chunks.size > 48) {
        const playerC = Math.floor(this.px / CHUNK_WIDTH);
        for (const k of this.chunks.keys()) {
          if (Math.abs(k - playerC) > 22) this.chunks.delete(k);
        }
      }
    }
    return c;
  }

  public getTile(tx: number, ty: number): number {
    if (tx < 0 || tx >= WORLD_WIDTH) return Tile.BEDROCK;
    if (ty < 0) return Tile.AIR;
    if (ty >= WORLD_HEIGHT) return Tile.BEDROCK;
    const mod = this.modTiles.get(`${tx},${ty}`);
    if (mod !== undefined) return mod;
    const cIdx = Math.floor(tx / CHUNK_WIDTH);
    const c = this.ensureChunk(cIdx);
    if (!c) return Tile.AIR;
    const lx = tx - cIdx * CHUNK_WIDTH;
    return c.tiles[ty * CHUNK_WIDTH + lx];
  }

  public getBg(tx: number, ty: number): number {
    if (tx < 0 || tx >= WORLD_WIDTH || ty < 0 || ty >= WORLD_HEIGHT) return Tile.AIR;
    const mod = this.modBg.get(`${tx},${ty}`);
    if (mod !== undefined) return mod;
    const cIdx = Math.floor(tx / CHUNK_WIDTH);
    const c = this.ensureChunk(cIdx);
    if (!c) return Tile.AIR;
    const lx = tx - cIdx * CHUNK_WIDTH;
    return c.bg[ty * CHUNK_WIDTH + lx];
  }

  public setTile(tx: number, ty: number, id: number, sync = true) {
    if (tx < 0 || tx >= WORLD_WIDTH || ty < 0 || ty >= WORLD_HEIGHT) return;
    this.modTiles.set(`${tx},${ty}`, id);
    this.lightDirty = true;
    if (id === Tile.CHEST && !this.chests.has(`${tx},${ty}`)) {
      this.chests.set(`${tx},${ty}`, new Array(27).fill(null));
    }
    if (id === Tile.FURNACE && !this.furnaces.has(`${tx},${ty}`)) {
      this.furnaces.set(`${tx},${ty}`, {
        input: null,
        fuel: null,
        output: null,
        burnTime: 0,
        burnMax: 0,
        cookTime: 0,
        cookMax: 5,
      });
    }
    if (id !== Tile.CHEST) this.chests.delete(`${tx},${ty}`);
    if (id !== Tile.FURNACE && id !== Tile.FURNACE_LIT) this.furnaces.delete(`${tx},${ty}`);

    if (sync && !this.isRemoteUpdate && this.ws && this.ws.readyState === WebSocket.OPEN && id !== Tile.BEDROCK) {
      this.ws.send(JSON.stringify({ type: 'tile', tx, ty, id }));
    }
  }

  public setBg(tx: number, ty: number, id: number, sync = true) {
    if (tx < 0 || tx >= WORLD_WIDTH || ty < 0 || ty >= WORLD_HEIGHT) return;
    this.modBg.set(`${tx},${ty}`, id);
    if (sync && !this.isRemoteUpdate && this.ws && this.ws.readyState === WebSocket.OPEN && id !== Tile.BEDROCK) {
      this.ws.send(JSON.stringify({ type: 'bg', tx, ty, id }));
    }
  }

  public connectToServer(rawName: string): Promise<{ ok: boolean; error?: string }> {
    soundEngine.unlock();
    this.disconnectServer(false);

    const name = rawName.trim().slice(0, 16) || `Игрок ${Math.floor(Math.random() * 900 + 100)}`;
    this.playerName = name;

    return new Promise((resolve) => {
      let settled = false;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      this.ws = ws;

      const fail = (error: string) => {
        if (!settled) {
          settled = true;
          resolve({ ok: false, error });
        }
      };

      const timeout = window.setTimeout(() => {
        if (!settled) {
          ws.close();
          fail('Превышено время ожидания подключения к серверу.');
        }
      }, 6000);

      ws.addEventListener('open', () => {
        ws.send(JSON.stringify({ type: 'join', name }));
      });

      ws.addEventListener('message', (ev) => {
        let msg: any;
        try {
          msg = JSON.parse(String(ev.data));
        } catch {
          return;
        }
        if (msg.type === 'error') {
          window.clearTimeout(timeout);
          fail(msg.message || 'Сервер отклонил подключение.');
          this.disconnectServer(false);
          return;
        }
        if (msg.type === 'init') {
          window.clearTimeout(timeout);
          this.isMultiplayer = true;
          this.selfId = msg.selfId;
          this.playerName = msg.selfName || name;
          this.serverName = msg.serverName || '1 сервер';
          this.onlineCount = msg.online || 1;
          this.maxPlayers = msg.maxPlayers || 100;
          this.chatMessages = Array.isArray(msg.chatHistory) ? msg.chatHistory : [];

          this.isRemoteUpdate = true;
          this.newWorld(msg.seed || 7772026, 'survival', true);
          this.timeOfDay = typeof msg.timeOfDay === 'number' ? msg.timeOfDay : 0.14;
          this.dayCount = typeof msg.dayCount === 'number' ? msg.dayCount : 1;
          this.modTiles.clear();
          this.modBg.clear();
          for (const [tx, ty, id] of msg.modTiles || []) {
            this.modTiles.set(`${tx},${ty}`, id);
          }
          for (const [tx, ty, id] of msg.modBg || []) {
            this.modBg.set(`${tx},${ty}`, id);
          }
          this.lightDirty = true;
          this.isRemoteUpdate = false;

          this.remotePlayers.clear();
          for (const rp of msg.players || []) {
            if (rp.id && rp.id !== this.selfId) {
              this.remotePlayers.set(rp.id, { ...rp, tx: rp.x, ty: rp.y });
            }
          }
          this.showToast(`Подключено: ${this.serverName} (${this.onlineCount}/${this.maxPlayers})`);
          this.emitHud();
          if (!settled) {
            settled = true;
            resolve({ ok: true });
          }
          return;
        }
        if (msg.type === 'player:join' && msg.player && msg.player.id !== this.selfId) {
          const rp = msg.player;
          if (!this.remotePlayers.has(rp.id)) {
            this.remotePlayers.set(rp.id, { ...rp, tx: rp.x, ty: rp.y });
          }
          if (typeof msg.online === 'number') this.onlineCount = msg.online;
          this.emitHud();
          return;
        }
        if (msg.type === 'player:move' && msg.player && msg.player.id !== this.selfId) {
          const rp = msg.player;
          const existing = this.remotePlayers.get(rp.id);
          if (existing) {
            existing.tx = rp.x;
            existing.ty = rp.y;
            existing.facing = rp.facing;
            existing.walkPhase = rp.walkPhase;
            existing.swinging = rp.swinging;
            existing.heldId = rp.heldId;
            existing.armor = rp.armor;
          } else {
            this.remotePlayers.set(rp.id, { ...rp, tx: rp.x, ty: rp.y });
          }
          return;
        }
        if (msg.type === 'player:leave') {
          this.remotePlayers.delete(msg.id);
          if (typeof msg.online === 'number') this.onlineCount = msg.online;
          this.emitHud();
          return;
        }
        if (msg.type === 'tile:update') {
          this.isRemoteUpdate = true;
          this.setTile(msg.tx, msg.ty, msg.id, false);
          this.isRemoteUpdate = false;
          return;
        }
        if (msg.type === 'bg:update') {
          this.isRemoteUpdate = true;
          this.setBg(msg.tx, msg.ty, msg.id, false);
          this.isRemoteUpdate = false;
          return;
        }
        if (msg.type === 'time:sync') {
          if (typeof msg.timeOfDay === 'number' && Number.isFinite(msg.timeOfDay)) {
            const delta = Math.abs(this.timeOfDay - msg.timeOfDay);
            this.timeOfDay = ((msg.timeOfDay % 1) + 1) % 1;
            if (delta > 0.005) this.lightDirty = true;
          }
          if (typeof msg.dayCount === 'number' && Number.isInteger(msg.dayCount) && msg.dayCount >= 1) {
            this.dayCount = msg.dayCount;
          }
          return;
        }
        if (msg.type === 'chat' && msg.message) {
          if (!this.chatMessages.some((m) => m.id === msg.message.id)) {
            this.chatMessages = [...this.chatMessages.slice(-29), msg.message];
            this.emitHud();
          }
        }
      });

      ws.addEventListener('error', () => {
        window.clearTimeout(timeout);
        fail('Не удалось подключиться к «1 сервер».');
      });

      ws.addEventListener('close', () => {
        window.clearTimeout(timeout);
        if (!settled) {
          fail('Соединение с сервером разорвано.');
        } else if (this.isMultiplayer && this.ws === ws) {
          this.disconnectServer(true);
          this.screen = 'title';
          this.modal = 'none';
          this.showToast('Связь с сервером потеряна — ваш одиночный мир не изменён');
          this.emitHud();
        }
      });
    });
  }

  public disconnectServer(restoreLocal = true) {
    const oldWs = this.ws;
    this.ws = null;
    if (oldWs) {
      try {
        oldWs.close();
      } catch {
        // ignore
      }
    }
    this.isMultiplayer = false;
    this.isRemoteUpdate = false;
    this.serverName = null;
    this.selfId = null;
    this.onlineCount = 0;
    this.remotePlayers.clear();
    this.chatMessages = [];
    if (restoreLocal) {
      this.chunks.clear();
      this.mobs = [];
      this.drops = [];
      this.particles = [];
      this.projectiles = [];
      this.tnts = [];
      this.openChestKey = null;
      this.openFurnaceKey = null;
      const fallbackId = this.currentWorldId ?? this.listWorlds()[0]?.id ?? null;
      const loaded = fallbackId ? this.loadFromStorage(fallbackId) : false;
      if (!loaded) {
        this.currentWorldId = null;
        this.newWorld(Math.floor(Math.random() * 900000) + 100000, 'survival', false);
      }
    }
    this.emitHud();
  }

  public sendChat(text: string) {
    if (!this.isMultiplayer || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const trimmed = text.trim();
    if (!trimmed) return;
    this.ws.send(JSON.stringify({ type: 'chat', text: trimmed.slice(0, 140) }));
  }

  public isSolid(tx: number, ty: number): boolean {
    const t = this.getTile(tx, ty);
    return !!TILE_DEFS[t as Tile]?.solid;
  }

  public getLightAt(tx: number, ty: number): number {
    if (tx < this.lightX0 || tx >= this.lightX0 + this.lightW || ty < this.lightY0 || ty >= this.lightY0 + this.lightH) {
      return 12;
    }
    const idx = (ty - this.lightY0) * this.lightW + (tx - this.lightX0);
    const skyFactor = this.getSkyBrightness();
    const sky = Math.round(this.skyLight[idx] * skyFactor);
    return Math.max(sky, this.blockLight[idx]);
  }

  public getSkyBrightness(): number {
    // 0.0 = dawn, 0.25 = noon, 0.5 = sunset, 0.75 = midnight
    const t = this.timeOfDay;
    if (t >= 0.1 && t <= 0.44) return 1.0;
    if (t > 0.44 && t < 0.56) {
      const k = (t - 0.44) / 0.12;
      return 1.0 - k * 0.80;
    }
    if (t >= 0.56 && t <= 0.92) return 0.20;
    if (t > 0.92) {
      const k = (t - 0.92) / 0.08;
      return 0.20 + k * 0.40;
    }
    // 0.0..0.1
    return 0.60 + (t / 0.1) * 0.40;
  }

  // --- INVENTORY HELPERS ---
  public addItem(id: number, count: number, durability?: number): number {
    const maxStack = getMaxStack(id);
    let left = count;
    // First stack with existing
    if (durability === undefined) {
      for (let i = 0; i < 36 && left > 0; i++) {
        const s = this.inventory[i];
        if (s && s.id === id && s.count < maxStack) {
          const add = Math.min(left, maxStack - s.count);
          s.count += add;
          left -= add;
        }
      }
    }
    // Empty slots
    for (let i = 0; i < 36 && left > 0; i++) {
      if (!this.inventory[i]) {
        const add = Math.min(left, maxStack);
        this.inventory[i] = { id, count: add, ...(durability !== undefined ? { durability } : {}) };
        left -= add;
      }
    }
    return left;
  }

  public consumeFromSlot(idx: number, count = 1) {
    if (this.mode === 'creative') return;
    const s = this.inventory[idx];
    if (!s) return;
    s.count -= count;
    if (s.count <= 0) this.inventory[idx] = null;
  }

  public damageHeldTool() {
    if (this.mode === 'creative') return;
    const s = this.inventory[this.selectedSlot];
    if (!s) return;
    const def = getToolDef(s.id);
    if (!def?.durability) return;
    if (s.durability === undefined) s.durability = def.durability;
    s.durability -= 1;
    if (s.durability <= 0) {
      this.inventory[this.selectedSlot] = null;
      soundEngine.playBlock('glass', 0.7);
      this.showToast(`${def.name} сломался!`);
    }
  }

  public countItem(id: number): number {
    let total = 0;
    for (const s of this.inventory) {
      if (s && s.id === id) total += s.count;
    }
    return total;
  }

  public getDefense(): number {
    let d = 0;
    for (const slot of ['helmet', 'chestplate', 'leggings', 'boots'] as ArmorSlot[]) {
      const s = this.armorSlots[slot];
      if (s) d += ITEM_DEFS[s.id as Item]?.defense ?? 0;
    }
    return d;
  }

  public addXp(amount: number) {
    this.xp += amount;
    let needed = this.getXpToNext();
    while (this.xp >= needed) {
      this.xp -= needed;
      this.xpLevel++;
      needed = this.getXpToNext();
      soundEngine.playPop();
    }
  }

  private getXpToNext(): number {
    return 10 + this.xpLevel * 6;
  }

  public dropActiveItem(dropStack = false) {
    const s = this.inventory[this.selectedSlot];
    if (!s) return;
    const dropCount = dropStack ? s.count : 1;
    const startX = this.px + this.facing * 0.35;
    const spawnX = this.isSolid(Math.floor(startX), Math.floor(this.py - 1.3)) ? this.px : startX;
    this.drops.push({
      id: s.id,
      count: dropCount,
      durability: s.durability,
      x: spawnX,
      y: this.py - 1.3,
      vx: this.facing * 6.0,
      vy: -3.2,
      age: -1.15, // ~1.5s pickup delay before d.age > 0.35 so item doesn't immediately bounce back
      bob: Math.random() * 6,
    });
    const remaining = s.count - dropCount;
    this.inventory[this.selectedSlot] = remaining > 0 ? { ...s, count: remaining } : null;
    this.swingTimer = 0.16;
    soundEngine.playPop();
    this.emitHud();
  }

  public giveCreativeItem(id: number) {
    const def = getToolDef(id);
    const maxStack = getMaxStack(id);
    const emptyIdx = this.inventory.findIndex((s) => !s);
    const target = emptyIdx >= 0 ? emptyIdx : this.selectedSlot;
    this.inventory[target] = {
      id,
      count: maxStack,
      ...(def?.durability ? { durability: def.durability } : {}),
    };
    soundEngine.playPop();
    this.emitHud();
  }

  public mutateInventory(fn: () => void) {
    fn();
    this.emitHud();
  }

  // --- SAVE / LOAD ---
  public saveToStorage() {
    if (this.isMultiplayer || this.isRemoteUpdate || !this.currentWorldId) return;
    try {
      const id = this.currentWorldId;
      const name = this.currentWorldName || 'Мой мир';
      const data: SavedData = {
        id,
        name,
        seed: this.seed,
        mode: this.mode,
        timeOfDay: this.timeOfDay,
        dayCount: this.dayCount,
        px: this.px,
        py: this.py,
        spawnTx: this.spawnTx,
        spawnTy: this.spawnTy,
        hp: this.hp,
        hunger: this.hunger,
        xp: this.xp,
        xpLevel: this.xpLevel,
        selectedSlot: this.selectedSlot,
        inventory: this.inventory,
        armorSlots: this.armorSlots,
        modTiles: Array.from(this.modTiles.entries()).map(([k, v]) => {
          const [tx, ty] = k.split(',').map(Number);
          return [tx, ty, v];
        }),
        modBg: Array.from(this.modBg.entries()).map(([k, v]) => {
          const [tx, ty] = k.split(',').map(Number);
          return [tx, ty, v];
        }),
        chests: Array.from(this.chests.entries()),
        furnaces: Array.from(this.furnaces.entries()),
      };
      localStorage.setItem(WORLD_DATA_PREFIX + id, JSON.stringify(data));

      const summary: WorldSummary = {
        id,
        name,
        seed: this.seed,
        mode: this.mode,
        dayCount: this.dayCount,
        playerX: Math.floor(this.px - SPAWN_TX),
        playerY: Math.floor(WORLD_HEIGHT - this.py),
        updatedAt: Date.now(),
      };
      const others = this.listWorlds().filter((w) => w.id !== id);
      this.writeWorldsIndex([summary, ...others]);

      this.saveStatus = 'Мир сохранён';
      this.saveStatusTimer = 2.0;
      this.emitHud();
    } catch {
      this.saveStatus = 'Недостаточно места в браузере';
      this.saveStatusTimer = 2.5;
    }
  }

  private loadFromStorage(worldId?: string): boolean {
    try {
      const targetId = worldId ?? this.currentWorldId ?? this.listWorlds()[0]?.id;
      if (!targetId) return false;
      const raw = localStorage.getItem(WORLD_DATA_PREFIX + targetId);
      if (!raw) return false;
      const data = JSON.parse(raw) as SavedData;
      const summary = this.listWorlds().find((w) => w.id === targetId);
      this.currentWorldId = targetId;
      this.currentWorldName = data.name || summary?.name || 'Мой мир';
      this.seed = data.seed;
      this.mode = data.mode || 'survival';
      this.timeOfDay = data.timeOfDay ?? 0.14;
      this.dayCount = data.dayCount ?? 1;
      this.px = data.px ?? SPAWN_TX + 0.5;
      this.py = data.py ?? 58;
      this.spawnTx = data.spawnTx ?? SPAWN_TX;
      this.spawnTy = data.spawnTy ?? 58;
      this.hp = data.hp ?? 20;
      this.hunger = data.hunger ?? 20;
      this.xp = data.xp ?? 0;
      this.xpLevel = data.xpLevel ?? 0;
      this.selectedSlot = data.selectedSlot ?? 0;
      this.inventory = data.inventory?.length === 36 ? data.inventory : new Array(36).fill(null);
      this.armorSlots = data.armorSlots ?? { helmet: null, chestplate: null, leggings: null, boots: null };
      this.modTiles.clear();
      for (const [tx, ty, v] of data.modTiles || []) this.modTiles.set(`${tx},${ty}`, v);
      this.modBg.clear();
      for (const [tx, ty, v] of data.modBg || []) this.modBg.set(`${tx},${ty}`, v);
      this.chests = new Map(data.chests || []);
      this.furnaces = new Map(data.furnaces || []);
      this.chunks.clear();
      this.mobs = [];
      this.drops = [];
      this.particles = [];
      this.projectiles = [];
      this.tnts = [];
      this.camX = this.px;
      this.camY = this.py - 1;
      this.lightDirty = true;
      return true;
    } catch {
      return false;
    }
  }

  // --- EVENTS ---
  private handleResize = () => this.resize();

  public resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.viewW = w;
    this.viewH = h;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    this.zoom = w < 700 ? 0.9 : w > 1800 ? 1.15 : 1.05;
    this.lightDirty = true;
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) {
      if (document.activeElement?.tagName !== 'INPUT') e.preventDefault();
    }
    if (document.activeElement?.tagName === 'INPUT') return;

    const code = e.code;
    if (this.screen !== 'playing') return;

    if (code === 'Escape' || code === 'KeyP') {
      if (this.modal !== 'none' && this.modal !== 'dead') {
        this.setModal('none');
      } else if (this.modal === 'none') {
        this.setModal('pause');
      }
      return;
    }
    if (code === 'KeyE' || code === 'Tab') {
      if (this.modal === 'none') this.setModal('inventory');
      else if (this.modal !== 'dead' && this.modal !== 'pause') this.setModal('none');
      return;
    }
    if (code === 'KeyF' && this.modal === 'none') {
      // quick craft table toggle only if nearby, else ignored
    }
    if (code === 'F3') {
      e.preventDefault();
      this.toggleDebug();
      return;
    }
    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }
    if (code === 'KeyB' && this.modal === 'none') {
      this.toggleWallMode();
      return;
    }
    const keyLower = e.key.toLowerCase();
    if ((code === 'KeyQ' || keyLower === 'q' || keyLower === 'й') && this.modal === 'none') {
      e.preventDefault();
      this.dropActiveItem(e.ctrlKey || e.metaKey);
      return;
    }
    if (code.startsWith('Digit') && this.modal === 'none') {
      const n = parseInt(code.slice(5), 10);
      if (n >= 1 && n <= 9) this.selectSlot(n - 1);
      return;
    }
    if (code === 'Space' && !this.keys.has('Space') && this.mode === 'creative' && this.modal === 'none') {
      const now = performance.now();
      if (now - this.lastSpaceTime < 280) {
        this.flying = !this.flying;
        this.vy = 0;
        this.showToast(this.flying ? 'Полёт включён' : 'Полёт выключен');
      }
      this.lastSpaceTime = now;
    }

    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onMouseMove = (e: MouseEvent) => {
    this.mouseX = e.clientX;
    this.mouseY = e.clientY;
  };

  private onMouseDown = (e: MouseEvent) => {
    if (this.screen !== 'playing' || this.modal !== 'none') return;
    if (e.target !== this.canvas) return;
    soundEngine.unlock();
    this.mouseX = e.clientX;
    this.mouseY = e.clientY;
    const w = this.screenToWorld(this.mouseX, this.mouseY);
    this.targetTx = Math.floor(w.x);
    this.targetTy = Math.floor(w.y);
    if (e.button === 0) this.mouseLeft = true;
    if (e.button === 2) {
      this.mouseRight = true;
      this.startRightClick();
    }
    if (e.button === 1) {
      e.preventDefault();
      // Pick block (creative / if in inventory)
      const tid = this.getTile(this.targetTx, this.targetTy) || this.getBg(this.targetTx, this.targetTy);
      if (tid > 0) {
        const idx = this.inventory.findIndex((s) => s && s.id === tid);
        if (idx >= 0 && idx < 9) this.selectSlot(idx);
        else if (this.mode === 'creative') this.giveCreativeItem(tid);
      }
    }
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) this.mouseLeft = false;
    if (e.button === 2) {
      this.mouseRight = false;
      if (this.rightHoldActive && !this.rightHoldPlacedFg && this.screen === 'playing' && this.modal === 'none') {
        this.placeTileAt(this.rightHoldTx, this.rightHoldTy, 'bg');
      }
      this.rightHoldActive = false;
      this.rightHoldPlacedFg = false;
      this.rightHoldTimer = 0;
    }
  };

  private onWheel = (e: WheelEvent) => {
    if (this.screen !== 'playing' || this.modal !== 'none') return;
    if (e.deltaY > 0) this.selectSlot(this.selectedSlot + 1);
    else if (e.deltaY < 0) this.selectSlot(this.selectedSlot - 1);
  };

  private onContextMenu = (e: MouseEvent) => {
    if (e.target === this.canvas) e.preventDefault();
  };

  private onBeforeUnload = () => {
    if (this.screen === 'playing' && !this.isMultiplayer) this.saveToStorage();
  };

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('wheel', this.onWheel, { passive: true });
    window.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('beforeunload', this.onBeforeUnload);
  }

  public destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('beforeunload', this.onBeforeUnload);
    this.disconnectServer(false);
  }

  // --- INTERACTION ---
  private inReach(tx: number, ty: number): boolean {
    const cx = tx + 0.5;
    const cy = ty + 0.5;
    const dx = cx - this.px;
    const dy = cy - (this.py - 1.15);
    return Math.hypot(dx, dy) <= PLAYER_REACH;
  }

  private isUtilityTile(id: number): boolean {
    return (
      id === Tile.CRAFTING_TABLE ||
      id === Tile.FURNACE ||
      id === Tile.FURNACE_LIT ||
      id === Tile.CHEST ||
      id === Tile.TORCH ||
      id === Tile.LADDER ||
      id === Tile.DOOR_CLOSED ||
      id === Tile.DOOR_OPEN ||
      id === Tile.BED ||
      id === Tile.RAIL
    );
  }

  private isNatureBgTile(id: number): boolean {
    return (
      id === Tile.OAK_LOG ||
      id === Tile.BIRCH_LOG ||
      id === Tile.SPRUCE_LOG ||
      id === Tile.JUNGLE_LOG ||
      id === Tile.ACACIA_LOG ||
      id === Tile.OAK_LEAVES ||
      id === Tile.BIRCH_LEAVES ||
      id === Tile.SPRUCE_LEAVES ||
      id === Tile.JUNGLE_LEAVES ||
      id === Tile.ACACIA_LEAVES ||
      id === Tile.TALL_GRASS ||
      id === Tile.POPPY ||
      id === Tile.DANDELION ||
      id === Tile.CORNFLOWER ||
      id === Tile.SUGAR_CANE ||
      id === Tile.CACTUS ||
      id === Tile.DEAD_BUSH ||
      id === Tile.RED_MUSHROOM ||
      id === Tile.BROWN_MUSHROOM ||
      id === Tile.OAK_SAPLING
    );
  }

  private placeTileAt(tx: number, ty: number, layer: 'bg' | 'fg') {
    const held = this.inventory[this.selectedSlot];
    if (!held || !isPlaceableTile(held.id) || !this.inReach(tx, ty)) return;
    const placeDef = TILE_DEFS[held.id as Tile];
    if (!placeDef) return;

    if (layer === 'bg') {
      if (this.getBg(tx, ty) !== held.id) {
        this.setBg(tx, ty, held.id);
        this.consumeFromSlot(this.selectedSlot, 1);
        soundEngine.playBlock(placeDef.sound, 0.85);
        this.swingTimer = 0.16;
        this.emitHud();
      }
      return;
    }

    const targetTile = this.getTile(tx, ty);
    const cur = TILE_DEFS[targetTile as Tile];
    if (!cur || cur.replaceable || targetTile === Tile.AIR) {
      // Prevent trapping player inside solid foreground block
      if (placeDef.solid) {
        const pLeft = this.px - PLAYER_WIDTH / 2 + 0.05;
        const pRight = this.px + PLAYER_WIDTH / 2 - 0.05;
        const pTop = this.py - PLAYER_HEIGHT + 0.05;
        const pBot = this.py - 0.05;
        if (tx < pRight && tx + 1 > pLeft && ty < pBot && ty + 1 > pTop) return;
      }
      this.setTile(tx, ty, held.id);
      this.consumeFromSlot(this.selectedSlot, 1);
      soundEngine.playBlock(placeDef.sound, 1.05);
      this.swingTimer = 0.18;
      this.emitHud();
    }
  }

  private startRightClick() {
    const held = this.inventory[this.selectedSlot];
    const tx = this.targetTx;
    const ty = this.targetTy;
    this.rightHoldActive = false;
    this.rightHoldPlacedFg = false;
    this.rightHoldTimer = 0;

    // 1. Eating food
    if (held && held.id >= 200) {
      const def = ITEM_DEFS[held.id as Item];
      if (def?.food && (this.hunger < this.maxHunger || this.mode === 'creative' || def.heal)) {
        if (this.eatCooldown <= 0) {
          this.hunger = Math.min(this.maxHunger, this.hunger + def.food);
          if (def.heal) this.hp = Math.min(this.maxHp, this.hp + def.heal);
          this.consumeFromSlot(this.selectedSlot, 1);
          this.eatCooldown = 0.35;
          soundEngine.playEat();
          this.emitHud();
        }
        return;
      }

      // Bow shooting
      if (held.id === Item.BOW && this.attackCooldown <= 0) {
        const arrowIdx = this.inventory.findIndex((s) => s && s.id === Item.ARROW);
        if (arrowIdx >= 0 || this.mode === 'creative') {
          const wPos = this.screenToWorld(this.mouseX, this.mouseY);
          const dx = wPos.x - this.px;
          const dy = wPos.y - (this.py - 1.15);
          const len = Math.max(0.01, Math.hypot(dx, dy));
          this.projectiles.push({
            x: this.px,
            y: this.py - 1.25,
            vx: (dx / len) * 20,
            vy: (dy / len) * 20 - 1.5,
            fromPlayer: true,
            damage: 7,
            life: 3.5,
          });
          if (arrowIdx >= 0) this.consumeFromSlot(arrowIdx, 1);
          this.damageHeldTool();
          soundEngine.playBow();
          this.attackCooldown = 0.38;
          this.swingTimer = 0.2;
          return;
        } else {
          this.showToast('Нужны стрелы!');
          return;
        }
      }

      // Buckets
      if (held.id === Item.BUCKET && this.inReach(tx, ty)) {
        const target = this.getTile(tx, ty);
        if (target === Tile.WATER || target === Tile.LAVA) {
          this.setTile(tx, ty, Tile.AIR);
          this.inventory[this.selectedSlot] = { id: target === Tile.WATER ? Item.WATER_BUCKET : Item.LAVA_BUCKET, count: 1 };
          soundEngine.playBlock('water');
          this.emitHud();
          return;
        }
      }
      if ((held.id === Item.WATER_BUCKET || held.id === Item.LAVA_BUCKET) && this.inReach(tx, ty)) {
        const target = this.getTile(tx, ty);
        if (target === Tile.AIR || TILE_DEFS[target as Tile]?.replaceable) {
          this.setTile(tx, ty, held.id === Item.WATER_BUCKET ? Tile.WATER : Tile.LAVA);
          if (this.mode !== 'creative') this.inventory[this.selectedSlot] = { id: Item.BUCKET, count: 1 };
          soundEngine.playBlock('water');
          this.emitHud();
          return;
        }
      }

      // Shears on sheep
      if (held.id === Item.SHEARS) {
        for (const m of this.mobs) {
          if (m.type === 'sheep' && !m.sheared && Math.hypot(m.x - this.px, m.y - this.py) < 4.5) {
            m.sheared = true;
            this.spawnDrop(Tile.WOOL_WHITE, 2, m.x, m.y - 0.5);
            this.damageHeldTool();
            soundEngine.playBlock('cloth');
            return;
          }
        }
      }
    }

    if (!this.inReach(tx, ty)) return;
    const targetTile = this.getTile(tx, ty);

    // 2. TNT ignition with Flint & Steel
    if (targetTile === Tile.TNT && held?.id === Item.FLINT_AND_STEEL) {
      this.setTile(tx, ty, Tile.AIR);
      this.tnts.push({ x: tx + 0.5, y: ty + 0.5, vx: (Math.random() - 0.5) * 2, vy: -3.5, fuse: 2.2 });
      this.damageHeldTool();
      soundEngine.playHiss();
      return;
    }

    // 3. Interactive blocks (when not holding Shift)
    if (!this.keys.has('ShiftLeft') && !this.keys.has('ShiftRight')) {
      if (targetTile === Tile.CRAFTING_TABLE) {
        soundEngine.playClick();
        this.setModal('crafting');
        return;
      }
      if (targetTile === Tile.FURNACE || targetTile === Tile.FURNACE_LIT) {
        const key = `${tx},${ty}`;
        if (!this.furnaces.has(key)) {
          this.furnaces.set(key, { input: null, fuel: null, output: null, burnTime: 0, burnMax: 0, cookTime: 0, cookMax: 5 });
        }
        this.openFurnaceKey = key;
        soundEngine.playClick();
        this.setModal('furnace');
        return;
      }
      if (targetTile === Tile.CHEST) {
        const key = `${tx},${ty}`;
        if (!this.chests.has(key)) this.chests.set(key, new Array(27).fill(null));
        this.openChestKey = key;
        soundEngine.playBlock('wood', 0.85);
        this.setModal('chest');
        return;
      }
      if (targetTile === Tile.DOOR_CLOSED || targetTile === Tile.DOOR_OPEN) {
        this.setTile(tx, ty, targetTile === Tile.DOOR_CLOSED ? Tile.DOOR_OPEN : Tile.DOOR_CLOSED);
        soundEngine.playBlock('wood', 1.1);
        return;
      }
      if (targetTile === Tile.BED) {
        this.spawnTx = tx;
        this.spawnTy = ty - 1;
        if (this.isMultiplayer) {
          this.showToast(`Точка спавна установлена (время управляется сервером)`);
        } else if (this.timeOfDay >= 0.48 && this.timeOfDay <= 0.94) {
          this.timeOfDay = 0.08;
          this.dayCount++;
          this.lightDirty = true;
          this.showToast(`Доброе утро! День ${this.dayCount} · Точка спавна обновлена`);
        } else {
          this.showToast(`Точка спавна установлена (X: ${tx - SPAWN_TX})`);
        }
        this.emitHud();
        return;
      }
    }

    // 4. Place Block: 1 quick click -> background (no hitbox), hold -> foreground (solid)
    if (held && isPlaceableTile(held.id)) {
      const forceBg = this.wallMode || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
      if (forceBg) {
        this.placeTileAt(tx, ty, 'bg');
        this.placeCooldown = 0.18;
        return;
      }
      // Functional utility blocks (torch, chest, workbench, furnace, door, bed, ladder, rail) go to foreground
      if (this.isUtilityTile(held.id)) {
        this.placeTileAt(tx, ty, 'fg');
        this.placeCooldown = 0.18;
        return;
      }
      // Begin tap-vs-hold detection
      this.rightHoldActive = true;
      this.rightHoldTimer = 0;
      this.rightHoldPlacedFg = false;
      this.rightHoldTx = tx;
      this.rightHoldTy = ty;
    }
  }

  private tryAttackMob(): boolean {
    if (this.attackCooldown > 0) return false;
    const wPos = this.screenToWorld(this.mouseX, this.mouseY);
    let hitMob: Mob | null = null;
    for (const m of this.mobs) {
      const distPlayer = Math.hypot(m.x - this.px, m.y - m.h / 2 - (this.py - 1.0));
      if (distPlayer > 4.6) continue;
      if (Math.abs(wPos.x - m.x) < m.w * 0.85 + 0.4 && wPos.y >= m.y - m.h - 0.35 && wPos.y <= m.y + 0.35) {
        hitMob = m;
        break;
      }
    }
    if (!hitMob) return false;

    const held = this.inventory[this.selectedSlot];
    const tool = getToolDef(held?.id);
    const dmg = tool?.damage ?? 1.5;
    this.damageMob(hitMob, dmg, this.px < hitMob.x ? 1 : -1);
    this.damageHeldTool();
    this.attackCooldown = 0.32;
    this.swingTimer = 0.22;
    return true;
  }

  private damageMob(m: Mob, dmg: number, dir: number) {
    m.hp -= dmg;
    m.hurtTimer = 0.28;
    m.vx = dir * 6.5;
    m.vy = -4.2;
    if (m.type === 'enderman') m.angry = true;
    soundEngine.playHurt();
    this.spawnParticles(m.x, m.y - m.h / 2, '#d92828', 6);

    if (m.hp <= 0) {
      // Loot drops
      if (m.type === 'cow') {
        this.spawnDrop(Item.RAW_BEEF, 1 + Math.floor(Math.random() * 2), m.x, m.y - 0.5);
        this.spawnDrop(Item.LEATHER, 1 + Math.floor(Math.random() * 2), m.x, m.y - 0.5);
        this.addXp(2);
      } else if (m.type === 'pig') {
        this.spawnDrop(Item.RAW_PORK, 1 + Math.floor(Math.random() * 2), m.x, m.y - 0.5);
        this.addXp(2);
      } else if (m.type === 'sheep') {
        if (!m.sheared) this.spawnDrop(Tile.WOOL_WHITE, 1, m.x, m.y - 0.5);
        this.spawnDrop(Item.RAW_MUTTON, 1 + Math.floor(Math.random() * 2), m.x, m.y - 0.5);
        this.addXp(2);
      } else if (m.type === 'chicken') {
        this.spawnDrop(Item.RAW_CHICKEN, 1, m.x, m.y - 0.5);
        this.spawnDrop(Item.FEATHER, 1 + Math.floor(Math.random() * 2), m.x, m.y - 0.5);
        this.addXp(1);
      } else if (m.type === 'zombie') {
        this.spawnDrop(Item.ROTTEN_FLESH, 1 + Math.floor(Math.random() * 2), m.x, m.y - 0.5);
        if (Math.random() < 0.1) this.spawnDrop(Item.IRON_INGOT, 1, m.x, m.y - 0.5);
        this.addXp(5);
      } else if (m.type === 'skeleton') {
        this.spawnDrop(Item.BONE, 1 + Math.floor(Math.random() * 2), m.x, m.y - 0.5);
        this.spawnDrop(Item.ARROW, 1 + Math.floor(Math.random() * 3), m.x, m.y - 0.5);
        this.addXp(5);
      } else if (m.type === 'creeper') {
        this.spawnDrop(Item.GUNPOWDER, 1 + Math.floor(Math.random() * 2), m.x, m.y - 0.5);
        this.addXp(5);
      } else if (m.type === 'spider') {
        this.spawnDrop(Item.STRING, 1 + Math.floor(Math.random() * 2), m.x, m.y - 0.5);
        this.addXp(5);
      } else if (m.type === 'enderman') {
        this.spawnDrop(Item.ENDER_PEARL, 1, m.x, m.y - 0.5);
        this.addXp(10);
      }
      this.mobs = this.mobs.filter((x) => x.id !== m.id);
    }
  }

  private damagePlayer(rawDmg: number, knockX = 0) {
    if (this.mode === 'creative' || this.invulnTimer > 0 || this.modal === 'dead') return;
    const def = this.getDefense();
    const reduced = Math.max(1, Math.round(rawDmg * (1 - def * 0.032)));
    this.hp = Math.max(0, this.hp - reduced);
    this.invulnTimer = 0.65;
    this.hurtFlash = 0.25;
    if (knockX !== 0) {
      this.vx = knockX * 6;
      this.vy = -4.2;
    }
    soundEngine.playHurt();
    if (this.hp <= 0) {
      this.setModal('dead');
    } else {
      this.emitHud();
    }
  }

  private spawnDrop(id: number, count: number, x: number, y: number) {
    if (id <= 0) return;
    this.drops.push({
      id,
      count,
      x,
      y,
      vx: (Math.random() - 0.5) * 4.5,
      vy: -3.2 - Math.random() * 2,
      age: 0,
      bob: Math.random() * 6,
    });
  }

  private spawnParticles(x: number, y: number, color: string, count = 8) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 0.5,
        y: y + (Math.random() - 0.5) * 0.5,
        vx: (Math.random() - 0.5) * 5.5,
        vy: -Math.random() * 4.5 - 1,
        size: 3 + Math.random() * 3,
        color,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
        gravity: 16,
      });
    }
  }

  private explode(cx: number, cy: number, radius: number) {
    soundEngine.playExplode();
    this.spawnParticles(cx, cy, '#ffaa33', 22);
    this.spawnParticles(cx, cy, '#e8e8e8', 18);
    const r2 = radius * radius;
    for (let dy = -Math.ceil(radius); dy <= Math.ceil(radius); dy++) {
      for (let dx = -Math.ceil(radius); dx <= Math.ceil(radius); dx++) {
        if (dx * dx + dy * dy <= r2) {
          const tx = Math.floor(cx) + dx;
          const ty = Math.floor(cy) + dy;
          const t = this.getTile(tx, ty);
          if (t !== Tile.AIR && t !== Tile.BEDROCK && t !== Tile.OBSIDIAN && t !== Tile.WATER) {
            if (Math.random() < 0.35) {
              const def = TILE_DEFS[t as Tile];
              const drop = def?.drop !== undefined ? def.drop : t;
              if (drop > 0) this.spawnDrop(drop, 1, tx + 0.5, ty + 0.5);
            }
            this.setTile(tx, ty, Tile.AIR);
          }
        }
      }
    }
    const dist = Math.hypot(this.px - cx, this.py - 1 - cy);
    if (dist < radius + 2.5) {
      this.damagePlayer(Math.round((1 - dist / (radius + 2.5)) * 18), this.px >= cx ? 1 : -1);
    }
    for (const m of [...this.mobs]) {
      const md = Math.hypot(m.x - cx, m.y - cy);
      if (md < radius + 2.5) {
        this.damageMob(m, Math.round((1 - md / (radius + 2.5)) * 22), m.x >= cx ? 1 : -1);
      }
    }
  }

  // --- MAIN LOOP ---
  private loop = (ts: number) => {
    if (this.destroyed) return;
    const rawDt = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    const dt = Math.min(rawDt, 0.05);

    this.fpsFrames++;
    this.accFps += rawDt;
    if (this.accFps >= 0.5) {
      this.fps = Math.round(this.fpsFrames / this.accFps);
      this.fpsFrames = 0;
      this.accFps = 0;
    }

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number) {
    // Always tick furnaces even when menu is open!
    this.tickFurnaces(dt);

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast = null;
    }
    if (this.saveStatusTimer > 0) {
      this.saveStatusTimer -= dt;
      if (this.saveStatusTimer <= 0) this.saveStatus = null;
    }
    if (this.heldNameTimer > 0) this.heldNameTimer -= dt;

    if (this.screen === 'title') {
      this.titlePanTime += dt;
      this.timeOfDay = (this.timeOfDay + dt * 0.008) % 1;
      this.camX = SPAWN_TX + Math.sin(this.titlePanTime * 0.14) * 32;
      this.camY = getSurfaceY(Math.floor(this.camX), this.seed) - 3;
      this.updateMobs(dt);
      this.lightTimer += dt;
      if (this.lightTimer > 0.25) {
        this.lightTimer = 0;
        this.lightDirty = true;
      }
      return;
    }

    if (this.modal === 'pause' || this.modal === 'dead') return;

    // Day/night cycle
    this.timeOfDay += dt / DAY_DURATION_SEC;
    if (this.timeOfDay >= 1) {
      this.timeOfDay -= 1;
      this.dayCount++;
    }

    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.hurtFlash > 0) this.hurtFlash -= dt;
    if (this.swingTimer > 0) this.swingTimer -= dt;
    if (this.attackCooldown > 0) this.attackCooldown -= dt;
    if (this.placeCooldown > 0) this.placeCooldown -= dt;
    if (this.eatCooldown > 0) this.eatCooldown -= dt;

    if (this.modal === 'none') {
      this.updatePlayer(dt);
      this.updateTargetAndMining(dt);
    }

    this.updateMobs(dt);
    this.updateDrops(dt);
    this.updateProjectiles(dt);
    this.updateTnts(dt);
    this.updateParticles(dt);

    // Periodic cellular liquid & gravity sand update around camera
    this.liquidTimer += dt;
    if (this.liquidTimer >= 0.18) {
      this.liquidTimer = 0;
      this.tickEnvironment();
    }

    // Smooth camera follow
    const targetCamX = this.px;
    const targetCamY = this.py - 1.5;
    this.camX += (targetCamX - this.camX) * Math.min(1, dt * 10);
    this.camY += (targetCamY - this.camY) * Math.min(1, dt * 10);

    // Periodic lighting refresh (smooth sky cycle)
    this.lightTimer += dt;
    if (this.lightTimer > 0.22) {
      this.lightTimer = 0;
      this.lightDirty = true;
    }

    // Mob spawning
    this.mobSpawnTimer += dt;
    if (this.mobSpawnTimer >= 3.0) {
      this.mobSpawnTimer = 0;
      this.trySpawnMob();
    }

    // Interpolate remote players smoothly & broadcast local position
    if (this.isMultiplayer) {
      for (const rp of this.remotePlayers.values()) {
        rp.x += (rp.tx - rp.x) * Math.min(1, dt * 14);
        rp.y += (rp.ty - rp.y) * Math.min(1, dt * 14);
      }
      this.netSendTimer += dt;
      if (this.netSendTimer >= 0.065 && this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.netSendTimer = 0;
        const held = this.inventory[this.selectedSlot];
        this.ws.send(
          JSON.stringify({
            type: 'move',
            x: Number(this.px.toFixed(3)),
            y: Number(this.py.toFixed(3)),
            facing: this.facing,
            walkPhase: Number(this.walkPhase.toFixed(2)),
            swinging: this.swingTimer > 0,
            heldId: held?.id ?? 0,
            armor: {
              helmet: this.armorSlots.helmet?.id ?? null,
              chestplate: this.armorSlots.chestplate?.id ?? null,
              leggings: this.armorSlots.leggings?.id ?? null,
              boots: this.armorSlots.boots?.id ?? null,
            },
          })
        );
      }
    }

    // Auto-save every 20s (singleplayer only)
    if (!this.isMultiplayer) {
      this.autoSaveTimer += dt;
      if (this.autoSaveTimer >= 20) {
        this.autoSaveTimer = 0;
        this.saveToStorage();
      }
    }

    // Periodic HUD snapshot
    this.hudTimer += dt;
    if (this.hudTimer >= 0.1) {
      this.hudTimer = 0;
      this.emitHud();
    }
  }

  private updatePlayer(dt: number) {
    const moveLeft = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    const moveRight = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    const moveUp = this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.keys.has('Space');
    const moveDown = this.keys.has('KeyS') || this.keys.has('ArrowDown');

    const footTile = this.getTile(Math.floor(this.px), Math.floor(this.py - 0.3));
    const headTile = this.getTile(Math.floor(this.px), Math.floor(this.py - 1.45));
    this.inWater = footTile === Tile.WATER || headTile === Tile.WATER;
    this.inLava = footTile === Tile.LAVA || headTile === Tile.LAVA;
    this.onLadder = footTile === Tile.LADDER || headTile === Tile.LADDER;

    if (this.inLava && this.mode === 'survival') {
      this.damagePlayer(4);
    }

    // Oxygen underwater
    if (this.mode === 'survival' && headTile === Tile.WATER) {
      this.oxygen = Math.max(0, this.oxygen - dt * 1.15);
      if (this.oxygen <= 0) this.damagePlayer(2);
    } else {
      this.oxygen = Math.min(this.maxOxygen, this.oxygen + dt * 5);
    }

    // Hunger & Natural regen
    if (this.mode === 'survival') {
      if (moveLeft || moveRight) this.hungerDrain += dt * 0.08;
      if (this.hungerDrain >= 1) {
        this.hungerDrain -= 1;
        this.hunger = Math.max(0, this.hunger - 0.5);
      }
      if (this.hunger >= 17 && this.hp < this.maxHp) {
        this.healTimer += dt;
        if (this.healTimer >= 2.2) {
          this.healTimer = 0;
          this.hp = Math.min(this.maxHp, this.hp + 1);
        }
      } else if (this.hunger <= 0) {
        this.healTimer += dt;
        if (this.healTimer >= 3.0 && this.hp > 1) {
          this.healTimer = 0;
          this.damagePlayer(1);
        }
      }
    }

    const speed = this.flying ? 12.5 : this.inWater ? 4.2 : 6.4;
    if (moveLeft && !moveRight) {
      this.vx = -speed;
      this.facing = -1;
    } else if (moveRight && !moveLeft) {
      this.vx = speed;
      this.facing = 1;
    } else {
      this.vx *= this.onGround ? 0.65 : 0.9;
      if (Math.abs(this.vx) < 0.08) this.vx = 0;
    }

    // Face cursor when mining/swinging
    const cursorW = this.screenToWorld(this.mouseX, this.mouseY);
    if (this.mouseLeft || this.swingTimer > 0) {
      this.facing = cursorW.x >= this.px ? 1 : -1;
    }

    if (this.flying) {
      this.vy = moveUp ? -9 : moveDown ? 9 : 0;
    } else if (this.onLadder) {
      this.vy = moveUp ? -4.8 : moveDown ? 4.8 : 0;
      this.fallStartY = this.py;
    } else if (this.inWater) {
      this.vy += GRAVITY * 0.25 * dt;
      if (moveUp) this.vy = -5.4;
      this.vy = Math.max(-6, Math.min(4.2, this.vy));
      this.fallStartY = this.py;
    } else {
      this.vy += GRAVITY * dt;
      this.vy = Math.min(24, this.vy);
      if (moveUp && this.onGround) {
        this.vy = -10.35;
        this.onGround = false;
      }
    }

    // Horizontal move + auto 1-block step? Classic Terraria feel uses smooth jump; let's collide strictly like Minecraft!
    this.moveEntityX(this.vx * dt);
    this.moveEntityY(this.vy * dt);

    // Clamp to world border: -5000 .. +5000!
    if (this.px < 0.5) {
      this.px = 0.5;
      this.vx = 0;
    } else if (this.px > WORLD_WIDTH - 0.5) {
      this.px = WORLD_WIDTH - 0.5;
      this.vx = 0;
    }

    // Fall damage tracking
    if (!this.onGround && !this.flying && !this.inWater && !this.onLadder) {
      if (!this.wasAirborne) {
        this.wasAirborne = true;
        this.fallStartY = this.py;
      } else if (this.py < this.fallStartY) {
        this.fallStartY = this.py;
      }
    } else {
      if (this.wasAirborne && this.onGround && this.mode === 'survival') {
        const fell = this.py - this.fallStartY;
        if (fell > 4.2) {
          this.damagePlayer(Math.floor(fell - 3.2));
        }
      }
      this.wasAirborne = false;
    }

    if (Math.abs(this.vx) > 0.5 && this.onGround) {
      this.walkPhase += dt * 10;
    } else if (this.onGround) {
      this.walkPhase = 0;
    }
  }

  private moveEntityX(dx: number) {
    if (dx === 0) return;
    const hw = PLAYER_WIDTH / 2;
    this.px += dx;
    const top = Math.floor(this.py - PLAYER_HEIGHT + 0.08);
    const bot = Math.floor(this.py - 0.08);
    if (dx > 0) {
      const rx = Math.floor(this.px + hw);
      for (let ty = top; ty <= bot; ty++) {
        if (this.isSolid(rx, ty)) {
          this.px = rx - hw - 0.001;
          this.vx = 0;
          break;
        }
      }
    } else {
      const lx = Math.floor(this.px - hw);
      for (let ty = top; ty <= bot; ty++) {
        if (this.isSolid(lx, ty)) {
          this.px = lx + 1 + hw + 0.001;
          this.vx = 0;
          break;
        }
      }
    }
  }

  private moveEntityY(dy: number) {
    const hw = PLAYER_WIDTH / 2 - 0.04;
    this.py += dy;
    this.onGround = false;
    const lx = Math.floor(this.px - hw);
    const rx = Math.floor(this.px + hw);
    if (dy >= 0) {
      const by = Math.floor(this.py);
      for (let tx = lx; tx <= rx; tx++) {
        if (this.isSolid(tx, by)) {
          this.py = by;
          this.vy = 0;
          this.onGround = true;
          break;
        }
      }
    } else {
      const ty = Math.floor(this.py - PLAYER_HEIGHT);
      for (let tx = lx; tx <= rx; tx++) {
        if (this.isSolid(tx, ty)) {
          this.py = ty + 1 + PLAYER_HEIGHT;
          this.vy = 0;
          break;
        }
      }
    }
  }

  private updateTargetAndMining(dt: number) {
    const w = this.screenToWorld(this.mouseX, this.mouseY);
    this.targetTx = Math.floor(w.x);
    this.targetTy = Math.floor(w.y);

    if (this.mouseRight) {
      const held = this.inventory[this.selectedSlot];
      const forceBg = this.wallMode || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
      if (held && isPlaceableTile(held.id)) {
        if (forceBg) {
          if (this.placeCooldown <= 0) {
            this.placeTileAt(this.targetTx, this.targetTy, 'bg');
            this.placeCooldown = 0.18;
          }
        } else if (this.rightHoldActive) {
          this.rightHoldTimer += dt;
          if (!this.rightHoldPlacedFg && this.rightHoldTimer >= this.rightHoldThreshold) {
            this.placeTileAt(this.targetTx, this.targetTy, 'fg');
            this.rightHoldPlacedFg = true;
            this.placeCooldown = 0.18;
          } else if (this.rightHoldPlacedFg && this.placeCooldown <= 0) {
            this.placeTileAt(this.targetTx, this.targetTy, 'fg');
            this.placeCooldown = 0.18;
          }
        } else if (this.isUtilityTile(held.id) && this.placeCooldown <= 0) {
          this.placeTileAt(this.targetTx, this.targetTy, 'fg');
          this.placeCooldown = 0.18;
        }
      }
    }

    if (!this.mouseLeft) {
      this.mineProgress = 0;
      this.mineTx = -1;
      this.mineTy = -1;
      return;
    }

    // Attack mob first if cursor is over one
    if (this.tryAttackMob()) {
      this.mineProgress = 0;
      return;
    }

    const tx = this.targetTx;
    const ty = this.targetTy;
    if (!this.inReach(tx, ty)) {
      this.mineProgress = 0;
      return;
    }

    // Mine foreground first; if empty air, mine background layer (trees, flora, back walls)
    const fgTid = this.getTile(tx, ty);
    const fgDef = TILE_DEFS[fgTid as Tile];
    const miningBg = fgTid === Tile.AIR && this.getBg(tx, ty) !== Tile.AIR;
    const tid = miningBg ? this.getBg(tx, ty) : fgTid;
    const def = miningBg ? TILE_DEFS[tid as Tile] : fgDef;

    if (!def || tid === Tile.AIR || (!miningBg && def.liquid)) {
      this.mineProgress = 0;
      return;
    }

    if (this.mode === 'creative') {
      if (this.attackCooldown <= 0) {
        if (miningBg) this.setBg(tx, ty, Tile.AIR);
        else this.setTile(tx, ty, Tile.AIR);
        this.spawnParticles(tx + 0.5, ty + 0.5, def.particleColor, 6);
        soundEngine.playBlock(def.sound, miningBg ? 0.85 : 1);
        this.swingTimer = 0.16;
        this.attackCooldown = 0.12;
      }
      return;
    }

    if (!Number.isFinite(def.hardness)) {
      this.mineProgress = 0;
      return;
    }

    if (this.mineTx !== tx || this.mineTy !== ty) {
      this.mineTx = tx;
      this.mineTy = ty;
      this.mineProgress = 0;
    }

    const held = this.inventory[this.selectedSlot];
    const tool = getToolDef(held?.id);
    const rightTool = def.tool && tool?.tool === def.tool;
    const tier = rightTool ? tool!.tier ?? 1 : 0;
    const canHarvest = !def.minTier || (rightTool && tier >= def.minTier);

    let speed = rightTool ? tool!.speed ?? 2 : 1;
    if (def.minTier && !canHarvest) speed *= 0.35;

    const prevStage = Math.floor(this.mineProgress * 10);
    this.mineProgress += (dt * speed) / Math.max(0.05, def.hardness);
    this.swingTimer = 0.18;

    if (Math.floor(this.mineProgress * 10) > prevStage) {
      soundEngine.playBlock(def.sound, 0.9 + Math.random() * 0.2);
      this.spawnParticles(tx + 0.5, ty + 0.5, def.particleColor, 2);
    }

    if (this.mineProgress >= 1) {
      // Save furnace/chest contents before removing? Drop them!
      const key = `${tx},${ty}`;
      if (tid === Tile.CHEST && this.chests.has(key)) {
        for (const s of this.chests.get(key)!) {
          if (s) this.spawnDrop(s.id, s.count, tx + 0.5, ty + 0.5);
        }
      }
      if ((tid === Tile.FURNACE || tid === Tile.FURNACE_LIT) && this.furnaces.has(key)) {
        const f = this.furnaces.get(key)!;
        if (f.input) this.spawnDrop(f.input.id, f.input.count, tx + 0.5, ty + 0.5);
        if (f.fuel) this.spawnDrop(f.fuel.id, f.fuel.count, tx + 0.5, ty + 0.5);
        if (f.output) this.spawnDrop(f.output.id, f.output.count, tx + 0.5, ty + 0.5);
      }

      if (miningBg) {
        this.setBg(tx, ty, Tile.AIR);
      } else {
        this.setTile(tx, ty, Tile.AIR);
      }
      this.spawnParticles(tx + 0.5, ty + 0.5, def.particleColor, 10);
      soundEngine.playBlock(def.sound, miningBg ? 0.9 : 1.15);

      if (canHarvest) {
        const dropId = def.drop !== undefined ? def.drop : tid;
        if (tid === Tile.OAK_LEAVES || tid === Tile.BIRCH_LEAVES || tid === Tile.SPRUCE_LEAVES || tid === Tile.JUNGLE_LEAVES || tid === Tile.ACACIA_LEAVES) {
          if (tool?.tool === 'shears') this.spawnDrop(tid, 1, tx + 0.5, ty + 0.5);
          else if (def.dropAlt && Math.random() < def.dropAlt.chance) this.spawnDrop(def.dropAlt.id, 1, tx + 0.5, ty + 0.5);
        } else if (def.dropAlt && Math.random() < def.dropAlt.chance) {
          this.spawnDrop(def.dropAlt.id, 1, tx + 0.5, ty + 0.5);
        } else if (dropId > 0) {
          this.spawnDrop(dropId, def.dropCount ?? 1, tx + 0.5, ty + 0.5);
        }

        // XP from ores
        if (tid === Tile.COAL_ORE || tid === Tile.DEEPSLATE_COAL_ORE) this.addXp(1);
        if (tid === Tile.REDSTONE_ORE || tid === Tile.LAPIS_ORE || tid === Tile.DEEPSLATE_REDSTONE_ORE || tid === Tile.DEEPSLATE_LAPIS_ORE) this.addXp(2);
        if (tid === Tile.DIAMOND_ORE || tid === Tile.EMERALD_ORE || tid === Tile.DEEPSLATE_DIAMOND_ORE || tid === Tile.DEEPSLATE_EMERALD_ORE) this.addXp(4);
      }

      if (rightTool) this.damageHeldTool();
      this.mineProgress = 0;
      this.hungerDrain += 0.05;
    }
  }

  private tickFurnaces(dt: number) {
    let anyChanged = false;
    for (const [key, f] of this.furnaces.entries()) {
      const resultId = f.input ? SMELT_RECIPES[f.input.id] : undefined;
      const canOutput =
        resultId !== undefined && (!f.output || (f.output.id === resultId && f.output.count < getMaxStack(resultId)));

      const wasBurning = f.burnTime > 0;
      if (f.burnTime > 0) {
        f.burnTime = Math.max(0, f.burnTime - dt);
      }

      if (canOutput && f.burnTime <= 0 && f.fuel) {
        const fuelDur = getFuelDuration(f.fuel.id);
        if (fuelDur > 0) {
          f.burnTime = fuelDur;
          f.burnMax = fuelDur;
          const isLavaBucket = f.fuel.id === Item.LAVA_BUCKET;
          f.fuel.count--;
          if (f.fuel.count <= 0) {
            f.fuel = isLavaBucket ? { id: Item.BUCKET, count: 1 } : null;
          }
          anyChanged = true;
        }
      }

      if (canOutput && f.burnTime > 0 && f.input) {
        f.cookTime += dt;
        if (f.cookTime >= f.cookMax) {
          f.cookTime = 0;
          f.input.count--;
          if (f.input.count <= 0) f.input = null;
          if (!f.output) f.output = { id: resultId!, count: 1 };
          else f.output.count++;
          anyChanged = true;
        }
      } else if (!canOutput || f.burnTime <= 0) {
        f.cookTime = Math.max(0, f.cookTime - dt * 2);
      }

      const isBurning = f.burnTime > 0;
      if (wasBurning !== isBurning) {
        const [tx, ty] = key.split(',').map(Number);
        const cur = this.getTile(tx, ty);
        if (cur === Tile.FURNACE || cur === Tile.FURNACE_LIT) {
          this.setTile(tx, ty, isBurning ? Tile.FURNACE_LIT : Tile.FURNACE);
        }
      }
    }
    if (anyChanged && this.modal === 'furnace') this.emitHud();
  }

  private tickEnvironment() {
    const cx = Math.floor(this.camX);
    const cy = Math.floor(this.camY);
    const rx = 24;
    const ry = 18;
    const moves: { tx: number; ty: number; id: number }[] = [];

    for (let y = Math.min(WORLD_HEIGHT - 2, cy + ry); y >= Math.max(1, cy - ry); y--) {
      for (let x = Math.max(1, cx - rx); x <= Math.min(WORLD_WIDTH - 2, cx + rx); x++) {
        const t = this.getTile(x, y);
        // Gravity blocks: Sand & Gravel
        if (t === Tile.SAND || t === Tile.GRAVEL) {
          const below = this.getTile(x, y + 1);
          if (below === Tile.AIR || below === Tile.WATER || below === Tile.LAVA) {
            moves.push({ tx: x, ty: y, id: Tile.AIR });
            moves.push({ tx: x, ty: y + 1, id: t });
          }
          continue;
        }

        // Cellular Water/Lava flow
        if (t === Tile.WATER || t === Tile.LAVA) {
          const below = this.getTile(x, y + 1);
          if (below === Tile.AIR || below === Tile.TALL_GRASS || below === Tile.TORCH) {
            moves.push({ tx: x, ty: y + 1, id: t });
          } else if (t === Tile.LAVA && below === Tile.WATER) {
            moves.push({ tx: x, ty: y + 1, id: Tile.STONE });
          } else if (t === Tile.WATER && below === Tile.LAVA) {
            moves.push({ tx: x, ty: y + 1, id: Tile.OBSIDIAN });
          } else if (this.getTile(x, y + 1) !== t) {
            const left = this.getTile(x - 1, y);
            const right = this.getTile(x + 1, y);
            if (left === Tile.AIR && Math.random() < 0.35) moves.push({ tx: x - 1, ty: y, id: t });
            if (right === Tile.AIR && Math.random() < 0.35) moves.push({ tx: x + 1, ty: y, id: t });
            if (t === Tile.WATER && left === Tile.LAVA) moves.push({ tx: x - 1, ty: y, id: Tile.OBSIDIAN });
            if (t === Tile.WATER && right === Tile.LAVA) moves.push({ tx: x + 1, ty: y, id: Tile.OBSIDIAN });
          }
        }
      }
    }

    for (const m of moves.slice(0, 28)) {
      this.setTile(m.tx, m.ty, m.id, false);
    }
  }

  // --- MOBS ---
  private spawnMob(type: MobType, x: number, y: number) {
    const stats: Record<MobType, { w: number; h: number; hp: number }> = {
      cow: { w: 1.15, h: 1.05, hp: 10 },
      pig: { w: 0.95, h: 0.85, hp: 10 },
      sheep: { w: 0.95, h: 0.95, hp: 8 },
      chicken: { w: 0.55, h: 0.65, hp: 4 },
      zombie: { w: 0.68, h: 1.8, hp: 20 },
      skeleton: { w: 0.65, h: 1.85, hp: 18 },
      creeper: { w: 0.65, h: 1.65, hp: 16 },
      spider: { w: 1.15, h: 0.68, hp: 14 },
      enderman: { w: 0.68, h: 2.65, hp: 36 },
    };
    const s = stats[type];
    this.mobs.push({
      id: this.nextMobId++,
      type,
      x,
      y,
      vx: 0,
      vy: 0,
      w: s.w,
      h: s.h,
      hp: s.hp,
      maxHp: s.hp,
      facing: Math.random() > 0.5 ? 1 : -1,
      aiTimer: 1 + Math.random() * 2,
      walkPhase: 0,
      hurtTimer: 0,
      attackCooldown: 0,
      fuseTimer: 0,
      onGround: false,
    });
  }

  private trySpawnMob() {
    if (this.mobs.length >= 16) return;
    const isNight = this.timeOfDay > 0.52 && this.timeOfDay < 0.93;
    const dir = Math.random() > 0.5 ? 1 : -1;
    const tx = Math.max(4, Math.min(WORLD_WIDTH - 5, Math.floor(this.px + dir * (16 + Math.random() * 14))));
    const sy = getSurfaceY(tx, this.seed);
    if (sy >= SEA_LEVEL) return; // don't spawn in ocean
    const groundTile = this.getTile(tx, sy);
    if (!TILE_DEFS[groundTile as Tile]?.solid) return;

    if (isNight && this.mode === 'survival') {
      const r = Math.random();
      const type: MobType = r < 0.36 ? 'zombie' : r < 0.62 ? 'skeleton' : r < 0.80 ? 'creeper' : r < 0.93 ? 'spider' : 'enderman';
      this.spawnMob(type, tx + 0.5, sy);
    } else if (!isNight) {
      const types: MobType[] = ['cow', 'pig', 'sheep', 'chicken'];
      this.spawnMob(types[Math.floor(Math.random() * types.length)], tx + 0.5, sy);
    }
  }

  private updateMobs(dt: number) {
    const isNight = this.timeOfDay > 0.52 && this.timeOfDay < 0.93;
    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const m = this.mobs[i];
      if (Math.abs(m.x - this.camX) > 65) {
        this.mobs.splice(i, 1);
        continue;
      }

      if (m.hurtTimer > 0) m.hurtTimer -= dt;
      if (m.attackCooldown > 0) m.attackCooldown -= dt;

      const hostile = m.type === 'zombie' || m.type === 'skeleton' || m.type === 'creeper' || m.type === 'spider' || (m.type === 'enderman' && m.angry);
      const distP = Math.hypot(this.px - m.x, this.py - m.y);

      // Zombies & Skeletons burn in daylight!
      if ((m.type === 'zombie' || m.type === 'skeleton') && !isNight && this.screen === 'playing') {
        const light = this.getLightAt(Math.floor(m.x), Math.floor(m.y - 1));
        if (light >= 12 && m.hurtTimer <= 0) {
          m.hp -= 2;
          m.hurtTimer = 0.8;
          this.spawnParticles(m.x, m.y - m.h * 0.6, '#ff8811', 3);
          if (m.hp <= 0) {
            this.mobs.splice(i, 1);
            continue;
          }
        }
      }

      if (hostile && this.screen === 'playing' && this.mode === 'survival' && distP < 18) {
        const dir = this.px >= m.x ? 1 : -1;
        m.facing = dir;

        if (m.type === 'skeleton' && distP < 12 && distP > 4) {
          m.vx *= 0.85;
          if (m.attackCooldown <= 0) {
            m.attackCooldown = 2.0;
            const dx = this.px - m.x;
            const dy = this.py - 1.1 - (m.y - 1.3);
            const len = Math.max(0.01, Math.hypot(dx, dy));
            this.projectiles.push({
              x: m.x,
              y: m.y - 1.3,
              vx: (dx / len) * 14,
              vy: (dy / len) * 14 - 1.8,
              fromPlayer: false,
              damage: 3,
              life: 3.0,
            });
            soundEngine.playBow();
          }
        } else if (m.type === 'creeper') {
          if (distP < 2.6) {
            if (m.fuseTimer === 0) soundEngine.playHiss();
            m.fuseTimer += dt;
            m.vx *= 0.7;
            if (m.fuseTimer >= 1.25) {
              this.mobs.splice(i, 1);
              this.explode(m.x, m.y - 0.6, 3.3);
              continue;
            }
          } else {
            m.fuseTimer = Math.max(0, m.fuseTimer - dt);
            m.vx = dir * 2.4;
          }
        } else {
          const spd = m.type === 'spider' ? 3.5 : m.type === 'enderman' ? 4.4 : 2.3;
          m.vx = dir * spd;
          if (distP < 1.3 && Math.abs(this.py - m.y) < 1.4 && m.attackCooldown <= 0) {
            this.damagePlayer(m.type === 'enderman' ? 6 : 3, dir);
            m.attackCooldown = 1.1;
          }
        }
      } else {
        m.aiTimer -= dt;
        if (m.aiTimer <= 0) {
          m.aiTimer = 1.5 + Math.random() * 3.0;
          const act = Math.random();
          if (act < 0.35) m.vx = 0;
          else if (act < 0.68) {
            m.facing = 1;
            m.vx = 1.4;
          } else {
            m.facing = -1;
            m.vx = -1.4;
          }
        }
      }

      // Gravity
      m.vy += (m.type === 'chicken' ? GRAVITY * 0.45 : GRAVITY) * dt;
      m.vy = Math.min(18, m.vy);

      // Jump over 1-block wall
      const aheadTx = Math.floor(m.x + m.facing * (m.w * 0.6 + 0.15));
      if (m.onGround && Math.abs(m.vx) > 0.3 && this.isSolid(aheadTx, Math.floor(m.y - 0.5)) && !this.isSolid(aheadTx, Math.floor(m.y - 1.5))) {
        m.vy = -8.6;
        m.onGround = false;
      }

      // Move X
      m.x += m.vx * dt;
      const rx = Math.floor(m.x + (m.vx >= 0 ? m.w / 2 : -m.w / 2));
      if (this.isSolid(rx, Math.floor(m.y - 0.4))) {
        m.x -= m.vx * dt;
        m.vx = -m.vx * 0.4;
      }
      m.x = Math.max(1, Math.min(WORLD_WIDTH - 2, m.x));

      // Move Y
      m.y += m.vy * dt;
      m.onGround = false;
      const by = Math.floor(m.y);
      if (m.vy >= 0 && (this.isSolid(Math.floor(m.x - m.w * 0.35), by) || this.isSolid(Math.floor(m.x + m.w * 0.35), by))) {
        m.y = by;
        m.vy = 0;
        m.onGround = true;
      }

      if (Math.abs(m.vx) > 0.2 && m.onGround) m.walkPhase += dt * 7;
    }
  }

  private updateDrops(dt: number) {
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.age += dt;
      d.bob += dt * 4;
      if (d.age > 120) {
        this.drops.splice(i, 1);
        continue;
      }

      d.vy += GRAVITY * 0.65 * dt;
      d.vy = Math.min(12, d.vy);
      d.x += d.vx * dt;
      d.vx *= 0.88;
      if (this.isSolid(Math.floor(d.x), Math.floor(d.y))) d.vx = 0;
      d.y += d.vy * dt;
      if (this.isSolid(Math.floor(d.x), Math.floor(d.y + 0.2))) {
        d.y = Math.floor(d.y + 0.2) - 0.2;
        d.vy = 0;
      }

      // Magnetize to player
      const dist = Math.hypot(this.px - d.x, this.py - 0.9 - d.y);
      if (d.age > 0.35 && dist < 2.2) {
        d.x += (this.px - d.x) * dt * 10;
        d.y += (this.py - 0.9 - d.y) * dt * 10;
        if (dist < 0.75) {
          const left = this.addItem(d.id, d.count, d.durability);
          if (left === 0) {
            soundEngine.playPop();
            this.drops.splice(i, 1);
            this.emitHud();
          } else {
            d.count = left;
          }
        }
      }
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.vy += GRAVITY * 0.45 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0 || this.isSolid(Math.floor(p.x), Math.floor(p.y))) {
        this.projectiles.splice(i, 1);
        continue;
      }
      if (p.fromPlayer) {
        let hit = false;
        for (const m of [...this.mobs]) {
          if (Math.abs(p.x - m.x) < m.w * 0.65 && p.y >= m.y - m.h && p.y <= m.y) {
            this.damageMob(m, p.damage, p.vx >= 0 ? 1 : -1);
            hit = true;
            break;
          }
        }
        if (hit) this.projectiles.splice(i, 1);
      } else if (Math.abs(p.x - this.px) < 0.5 && p.y >= this.py - PLAYER_HEIGHT && p.y <= this.py) {
        this.damagePlayer(p.damage, p.vx >= 0 ? 1 : -1);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateTnts(dt: number) {
    for (let i = this.tnts.length - 1; i >= 0; i--) {
      const t = this.tnts[i];
      t.fuse -= dt;
      t.vy += GRAVITY * 0.65 * dt;
      t.x += t.vx * dt;
      t.vx *= 0.92;
      t.y += t.vy * dt;
      if (this.isSolid(Math.floor(t.x), Math.floor(t.y + 0.45))) {
        t.y = Math.floor(t.y + 0.45) - 0.45;
        t.vy = 0;
      }
      if (t.fuse <= 0) {
        this.tnts.splice(i, 1);
        this.explode(t.x, t.y, 4.2);
      }
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  // --- LIGHTING BFS ---
  private computeLighting(xStart: number, yStart: number, xEnd: number, yEnd: number) {
    const pad = this.lightPad;
    const x0 = Math.max(0, xStart - pad);
    const y0 = Math.max(0, yStart - pad);
    const x1 = Math.min(WORLD_WIDTH - 1, xEnd + pad);
    const y1 = Math.min(WORLD_HEIGHT - 1, yEnd + pad);
    const w = x1 - x0 + 1;
    const h = y1 - y0 + 1;

    this.lightX0 = x0;
    this.lightY0 = y0;
    this.lightW = w;
    this.lightH = h;
    if (this.skyLight.length !== w * h) {
      this.skyLight = new Uint8Array(w * h);
      this.blockLight = new Uint8Array(w * h);
    } else {
      this.skyLight.fill(0);
      this.blockLight.fill(0);
    }

    const skyQ: number[] = [];
    const blkQ: number[] = [];

    // Sky light straight down columns from top of viewport or open sky above
    for (let lx = 0; lx < w; lx++) {
      const tx = x0 + lx;
      let level = 15;
      // Check if blocked above y0
      const sy = getSurfaceY(tx, this.seed);
      if (y0 > sy + 1) {
        level = 0;
        for (let ty = Math.max(0, y0 - 8); ty < y0; ty++) {
          const def = TILE_DEFS[this.getTile(tx, ty) as Tile];
          if (!def?.opaque) {
            level = 0;
          }
        }
      }
      for (let ly = 0; ly < h; ly++) {
        const ty = y0 + ly;
        const tid = this.getTile(tx, ty);
        const def = TILE_DEFS[tid as Tile];
        const idx = ly * w + lx;
        if (def?.opaque) {
          level = 0;
        } else if (level > 0) {
          level = Math.max(0, level - (def?.lightPass ? def.lightPass - 1 : 0));
          this.skyLight[idx] = level;
          if (level > 1) skyQ.push(idx);
        }
        if (def?.light && def.light > 0) {
          this.blockLight[idx] = def.light;
          blkQ.push(idx);
        }
      }
    }

    const dirs = [-1, 1, -w, w];
    const spread = (arr: Uint8Array, q: number[]) => {
      let head = 0;
      while (head < q.length) {
        const idx = q[head++];
        const val = arr[idx];
        if (val <= 1) continue;
        const lx = idx % w;
        const ly = (idx - lx) / w;
        for (let d = 0; d < 4; d++) {
          const nIdx = idx + dirs[d];
          if (d === 0 && lx === 0) continue;
          if (d === 1 && lx === w - 1) continue;
          if (d === 2 && ly === 0) continue;
          if (d === 3 && ly === h - 1) continue;
          const ntx = x0 + (nIdx % w);
          const nty = y0 + Math.floor(nIdx / w);
          const def = TILE_DEFS[this.getTile(ntx, nty) as Tile];
          const cost = def?.opaque ? 3 : def?.lightPass ?? 1;
          const nextVal = val - cost;
          if (nextVal > arr[nIdx]) {
            arr[nIdx] = nextVal;
            if (!def?.opaque && nextVal > 1) q.push(nIdx);
          }
        }
      }
    };

    spread(this.skyLight, skyQ);
    spread(this.blockLight, blkQ);
    this.lightDirty = false;
  }

  // --- COORDINATE HELPERS ---
  private worldToScreen(wx: number, wy: number) {
    const ts = TILE_SIZE * this.zoom;
    return {
      sx: (wx - this.camX) * ts + this.viewW / 2,
      sy: (wy - this.camY) * ts + this.viewH / 2,
    };
  }

  private screenToWorld(sx: number, sy: number) {
    const ts = TILE_SIZE * this.zoom;
    return {
      x: (sx - this.viewW / 2) / ts + this.camX,
      y: (sy - this.viewH / 2) / ts + this.camY,
    };
  }

  // --- RENDERING ---
  private render() {
    const ctx = this.ctx;
    const w = this.viewW;
    const h = this.viewH;
    const ts = TILE_SIZE * this.zoom;

    // 1. Sky gradient based on time of day
    const sky = this.getSkyBrightness();
    const isSunset = (this.timeOfDay > 0.42 && this.timeOfDay < 0.56) || this.timeOfDay > 0.91 || this.timeOfDay < 0.09;
    const topR = Math.round(12 + (120 - 12) * sky);
    const topG = Math.round(16 + (167 - 16) * sky);
    const topB = Math.round(38 + (255 - 38) * sky);
    const botR = Math.round(18 + (isSunset ? 235 - 18 : 194 - 18) * (isSunset ? Math.max(0.45, sky) : sky));
    const botG = Math.round(20 + (isSunset ? 132 - 20 : 220 - 20) * (isSunset ? Math.max(0.35, sky) : sky));
    const botB = Math.round(42 + (isSunset ? 74 - 42 : 255 - 42) * sky);

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, `rgb(${topR},${topG},${topB})`);
    grad.addColorStop(1, `rgb(${botR},${botG},${botB})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Underground backdrop when camera goes below sea level
    const horizonSy = this.worldToScreen(this.camX, SEA_LEVEL + 4).sy;
    if (horizonSy < h) {
      ctx.fillStyle = '#0e0e14';
      ctx.fillRect(0, Math.max(0, horizonSy), w, h - Math.max(0, horizonSy));
    }

    // 2. Stars at night
    if (sky < 0.72) {
      const starAlpha = Math.min(1, (0.72 - sky) * 1.8);
      ctx.fillStyle = `rgba(255,255,255,${starAlpha.toFixed(2)})`;
      for (let i = 0; i < 65; i++) {
        const sx = ((i * 197 + Math.floor(this.camX * -0.4)) % w + w) % w;
        const sy = (i * 89) % Math.max(120, Math.floor(h * 0.58));
        ctx.fillRect(sx, sy, i % 5 === 0 ? 3 : 2, i % 5 === 0 ? 3 : 2);
      }
    }

    // 3. Minecraft Square Sun & Moon
    const sunAngle = (this.timeOfDay - 0.0) * Math.PI * 2;
    const sunX = w * 0.5 - Math.cos(sunAngle) * w * 0.42;
    const sunY = h * 0.62 - Math.sin(sunAngle) * h * 0.48;
    if (sunY < h * 0.78) {
      ctx.fillStyle = '#fff5ad';
      ctx.fillRect(sunX - 28, sunY - 28, 56, 56);
      ctx.fillStyle = '#fffbe0';
      ctx.fillRect(sunX - 20, sunY - 20, 40, 40);
    }
    const moonX = w * 0.5 + Math.cos(sunAngle) * w * 0.42;
    const moonY = h * 0.62 + Math.sin(sunAngle) * h * 0.48;
    if (moonY < h * 0.78) {
      ctx.fillStyle = '#e8ecf2';
      ctx.fillRect(moonX - 20, moonY - 20, 40, 40);
      ctx.fillStyle = '#c4ccd6';
      ctx.fillRect(moonX - 12, moonY - 8, 8, 8);
      ctx.fillRect(moonX + 4, moonY + 4, 8, 8);
    }

    // 4. Drifting blocky Minecraft clouds
    ctx.fillStyle = `rgba(255,255,255,${(0.28 + sky * 0.55).toFixed(2)})`;
    const cloudOffset = (performance.now() * 0.009 + this.camX * 2.2);
    for (let i = 0; i < 9; i++) {
      const cw = 90 + (i % 3) * 55;
      const cx = (((i * 290 - cloudOffset) % (w + 320)) + w + 320) % (w + 320) - 160;
      const cy = 44 + (i % 4) * 32;
      ctx.fillRect(Math.round(cx), Math.round(cy), cw, 16);
      ctx.fillRect(Math.round(cx + 16), Math.round(cy - 10), cw * 0.6, 10);
    }

    // Compute visible tile bounds
    const halfCols = Math.ceil(w / (2 * ts)) + 2;
    const halfRows = Math.ceil(h / (2 * ts)) + 2;
    const xStart = Math.max(0, Math.floor(this.camX) - halfCols);
    const xEnd = Math.min(WORLD_WIDTH - 1, Math.floor(this.camX) + halfCols);
    const yStart = Math.max(0, Math.floor(this.camY) - halfRows);
    const yEnd = Math.min(WORLD_HEIGHT - 1, Math.floor(this.camY) + halfRows);

    if (this.lightDirty || xStart < this.lightX0 || xEnd >= this.lightX0 + this.lightW || yStart < this.lightY0 || yEnd >= this.lightY0 + this.lightH) {
      this.computeLighting(xStart, yStart, xEnd, yEnd);
    }

    ctx.imageSmoothingEnabled = false;
    const drawSize = Math.ceil(ts) + 0.5;

    // 5. Render Background Walls + Foreground Tiles + Lighting
    const flicker = Math.sin(performance.now() * 0.011) * 0.03;
    for (let ty = yStart; ty <= yEnd; ty++) {
      const sy = Math.floor((ty - this.camY) * ts + h / 2);
      for (let tx = xStart; tx <= xEnd; tx++) {
        const sx = Math.floor((tx - this.camX) * ts + w / 2);
        const tid = this.getTile(tx, ty);
        const bgId = this.getBg(tx, ty);
        const def = TILE_DEFS[tid as Tile];

        // Light level
        const lv = this.getLightAt(tx, ty);
        const brightness = Math.min(1, Math.max(0.06, lv / 15 + (lv >= 12 ? flicker : 0)));

        // Background layer (no hitboxes): opaque walls/logs get a depth shadow, transparent flora/leaves stay crisp against sky
        if (bgId > 0 && (!def || !def.opaque)) {
          const bSprite = getSprite(bgId);
          if (bSprite) {
            const bgDef = TILE_DEFS[bgId as Tile];
            const isNature = this.isNatureBgTile(bgId);
            if (bgDef?.opaque) {
              ctx.drawImage(bSprite, sx, sy, drawSize, drawSize);
              const shade = isNature
                ? 0.2 + (1 - brightness) * 0.74
                : 0.48 + (1 - brightness) * 0.46;
              ctx.fillStyle = `rgba(0,0,0,${Math.min(0.95, shade).toFixed(2)})`;
              ctx.fillRect(sx, sy, drawSize, drawSize);
            } else {
              ctx.globalAlpha = Math.min(0.95, Math.max(0.22, brightness * (isNature ? 0.9 : 0.72)));
              ctx.drawImage(bSprite, sx, sy, drawSize, drawSize);
              ctx.globalAlpha = 1;
            }
          }
        }

        // Foreground tile
        if (tid > 0) {
          const sp = getSprite(tid);
          if (sp) {
            ctx.drawImage(sp, sx, sy, drawSize, drawSize);
          }
          // Torch animated flame spark
          if (tid === Tile.TORCH) {
            const fy = Math.sin(performance.now() * 0.015 + tx) * 1.5;
            ctx.fillStyle = 'rgba(255, 200, 70, 0.25)';
            ctx.beginPath();
            ctx.arc(sx + ts * 0.5, sy + ts * 0.25 + fy, ts * 0.55, 0, Math.PI * 2);
            ctx.fill();
          }
          // Apply Minecraft darkness overlay (unlit solid/cave tint)
          if (tid !== Tile.LAVA && tid !== Tile.GLOWSTONE && tid !== Tile.JACK_O_LANTERN && tid !== Tile.TORCH) {
            const dark = 1 - brightness;
            if (dark > 0.03) {
              ctx.fillStyle = `rgba(0,0,0,${Math.min(0.94, dark * 0.96).toFixed(2)})`;
              ctx.fillRect(sx, sy, drawSize, drawSize);
            }
          }
        } else if (bgId === 0) {
          // Subtle darkness in caves without background wall? Keep sky crisp!
        }

        // Mining cracks overlay
        if (this.mineProgress > 0 && tx === this.mineTx && ty === this.mineTy) {
          const stage = Math.min(9, Math.floor(this.mineProgress * 10));
          ctx.drawImage(getCrackSprite(stage), sx, sy, drawSize, drawSize);
        }
      }
    }

    // 6. World Border walls at X = -5000 and X = +5000!
    this.renderWorldBorder(ctx, 0, ts);
    this.renderWorldBorder(ctx, WORLD_WIDTH, ts);

    // 7. Dropped items
    for (const d of this.drops) {
      const sp = getSprite(d.id);
      if (!sp) continue;
      const p = this.worldToScreen(d.x, d.y + Math.sin(d.bob) * 0.12 - 0.15);
      const sz = ts * 0.52;
      ctx.drawImage(sp, Math.round(p.sx - sz / 2), Math.round(p.sy - sz / 2), sz, sz);
    }

    // 8. Primed TNT
    for (const t of this.tnts) {
      const p = this.worldToScreen(t.x, t.y);
      const flash = Math.floor(t.fuse * 10) % 2 === 0;
      const sp = getSprite(Tile.TNT);
      if (sp) ctx.drawImage(sp, p.sx - ts / 2, p.sy - ts / 2, ts, ts);
      if (flash) {
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.fillRect(p.sx - ts / 2, p.sy - ts / 2, ts, ts);
      }
    }

    // 9. Mobs
    for (const m of this.mobs) this.renderMob(ctx, m, ts);

    // 9.5 Remote Players (Multiplayer)
    for (const rp of this.remotePlayers.values()) {
      this.renderRemotePlayer(ctx, rp, ts);
    }

    // 10. Player (Steve with armor & held item)
    if (this.screen === 'playing') {
      this.renderPlayer(ctx, ts);
    }

    // 11. Projectiles (Arrows)
    for (const pr of this.projectiles) {
      const p = this.worldToScreen(pr.x, pr.y);
      const angle = Math.atan2(pr.vy, pr.vx);
      ctx.save();
      ctx.translate(p.sx, p.sy);
      ctx.rotate(angle);
      ctx.fillStyle = '#8c653a';
      ctx.fillRect(-10, -1.5, 18, 3);
      ctx.fillStyle = '#d1d1d1';
      ctx.fillRect(6, -3, 5, 6);
      ctx.fillStyle = '#f0f0f0';
      ctx.fillRect(-12, -3, 4, 6);
      ctx.restore();
    }

    // 12. Particles
    for (const pt of this.particles) {
      const p = this.worldToScreen(pt.x, pt.y);
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(p.sx - pt.size / 2, p.sy - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    // 13. Target Block Highlight + Placement Ghost
    if (this.screen === 'playing' && this.modal === 'none' && this.inReach(this.targetTx, this.targetTy)) {
      const p = this.worldToScreen(this.targetTx, this.targetTy);
      const held = this.inventory[this.selectedSlot];
      if (this.wallMode) {
        ctx.strokeStyle = 'rgba(255, 224, 90, 0.9)';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(Math.floor(p.sx) + 1, Math.floor(p.sy) + 1, ts - 2, ts - 2);
        ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
        ctx.lineWidth = 2;
        ctx.strokeRect(Math.floor(p.sx) + 1, Math.floor(p.sy) + 1, ts - 2, ts - 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.floor(p.sx) + 3, Math.floor(p.sy) + 3, ts - 6, ts - 6);
      }

      // Faint preview when holding placeable block over empty space
      if (held && isPlaceableTile(held.id) && this.getTile(this.targetTx, this.targetTy) === Tile.AIR && !this.wallMode) {
        const sp = getSprite(held.id);
        if (sp) {
          ctx.globalAlpha = this.rightHoldActive ? 0.5 : 0.28;
          ctx.drawImage(sp, Math.floor(p.sx), Math.floor(p.sy), ts, ts);
          ctx.globalAlpha = 1;
        }
      }

      // Subtle hold indicator while transitioning from tap (bg) to hold (fg)
      if (this.rightHoldActive && !this.rightHoldPlacedFg) {
        const pct = Math.min(1, this.rightHoldTimer / this.rightHoldThreshold);
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(Math.floor(p.sx) + 3, Math.floor(p.sy) + ts - 6, ts - 6, 4);
        ctx.fillStyle = '#ffe84a';
        ctx.fillRect(Math.floor(p.sx) + 3, Math.floor(p.sy) + ts - 6, (ts - 6) * pct, 4);
      }
    }

    // 14. Underwater blue tint / Hurt red flash
    if (this.screen === 'playing' && this.getTile(Math.floor(this.px), Math.floor(this.py - 1.45)) === Tile.WATER) {
      ctx.fillStyle = 'rgba(30, 80, 195, 0.28)';
      ctx.fillRect(0, 0, w, h);
    }
    if (this.hurtFlash > 0) {
      ctx.fillStyle = `rgba(210, 30, 30, ${(this.hurtFlash * 1.1).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  private renderWorldBorder(ctx: CanvasRenderingContext2D, txEdge: number, ts: number) {
    const p = this.worldToScreen(txEdge, 0);
    if (p.sx < -40 || p.sx > this.viewW + 40) return;
    const shift = (performance.now() * 0.04) % 24;
    ctx.fillStyle = 'rgba(40, 155, 255, 0.22)';
    ctx.fillRect(p.sx - 6, 0, 12, this.viewH);
    ctx.fillStyle = 'rgba(85, 200, 255, 0.72)';
    for (let y = -24 + shift; y < this.viewH; y += 24) {
      ctx.fillRect(p.sx - 2, y, 4, 12);
    }
  }

  private renderPlayer(ctx: CanvasRenderingContext2D, ts: number) {
    const p = this.worldToScreen(this.px, this.py);
    const sx = Math.round(p.sx);
    const sy = Math.round(p.sy);
    const u = ts / 16; // 1 pixel unit relative to 16px block
    const swing = Math.sin(this.walkPhase) * 0.55;
    const armSwing = this.swingTimer > 0 ? -Math.sin((this.swingTimer / 0.22) * Math.PI) * 1.45 : -swing;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(this.facing, 1);

    const flash = this.hurtFlash > 0;
    const legsColor = this.armorSlots.leggings ? ITEM_DEFS[this.armorSlots.leggings.id as Item]?.armorColor ?? '#3b3fa6' : '#3b3fa6';
    const bootColor = this.armorSlots.boots ? ITEM_DEFS[this.armorSlots.boots.id as Item]?.armorColor ?? '#4a4a4a' : '#4a4a4a';
    const chestColor = this.armorSlots.chestplate ? ITEM_DEFS[this.armorSlots.chestplate.id as Item]?.armorColor ?? '#00a8a8' : '#00a8a8';
    const helmColor = this.armorSlots.helmet ? ITEM_DEFS[this.armorSlots.helmet.id as Item]?.armorColor : undefined;

    const tint = (c: string) => (flash ? '#e83b3b' : c);

    // Back leg
    ctx.save();
    ctx.translate(0, -12 * u);
    ctx.rotate(-swing);
    ctx.fillStyle = tint(legsColor);
    ctx.fillRect(-2 * u, 0, 4 * u, 9.5 * u);
    ctx.fillStyle = tint(bootColor);
    ctx.fillRect(-2 * u, 9.5 * u, 4 * u, 2.5 * u);
    ctx.restore();

    // Front leg
    ctx.save();
    ctx.translate(0, -12 * u);
    ctx.rotate(swing);
    ctx.fillStyle = tint(legsColor);
    ctx.fillRect(-2 * u, 0, 4 * u, 9.5 * u);
    ctx.fillStyle = tint(bootColor);
    ctx.fillRect(-2 * u, 9.5 * u, 4 * u, 2.5 * u);
    ctx.restore();

    // Torso
    ctx.fillStyle = tint(chestColor);
    ctx.fillRect(-2.6 * u, -22 * u, 5.2 * u, 10.5 * u);

    // Head
    ctx.fillStyle = tint('#e6b38a');
    ctx.fillRect(-4 * u, -30 * u, 8 * u, 8 * u);
    // Hair
    ctx.fillStyle = tint('#4d331d');
    ctx.fillRect(-4 * u, -30 * u, 8 * u, 2.4 * u);
    ctx.fillRect(-4 * u, -28 * u, 2.5 * u, 3 * u);
    // Eye (facing right)
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(1 * u, -26 * u, 2.5 * u, 1.4 * u);
    ctx.fillStyle = '#3b2482';
    ctx.fillRect(2 * u, -26 * u, 1.4 * u, 1.4 * u);
    // Helmet
    if (helmColor) {
      ctx.fillStyle = tint(helmColor);
      ctx.fillRect(-4.5 * u, -31 * u, 9 * u, 3.8 * u);
      ctx.fillRect(-4.5 * u, -28 * u, 2.5 * u, 4.5 * u);
    }

    // Front Arm + Held Item
    ctx.save();
    ctx.translate(0, -21 * u);
    ctx.rotate(armSwing);
    ctx.fillStyle = tint(chestColor);
    ctx.fillRect(-2 * u, 0, 4 * u, 4.5 * u);
    ctx.fillStyle = tint('#e6b38a');
    ctx.fillRect(-2 * u, 4.5 * u, 4 * u, 6.5 * u);

    const held = this.inventory[this.selectedSlot];
    if (held) {
      const sp = getSprite(held.id);
      if (sp) {
        if (held.id >= 200) {
          ctx.drawImage(sp, 0.5 * u, 2.5 * u, 11 * u, 11 * u);
        } else {
          ctx.drawImage(sp, 0.5 * u, 5 * u, 7.5 * u, 7.5 * u);
        }
      }
    }
    ctx.restore();

    ctx.restore();
  }

  private renderRemotePlayer(ctx: CanvasRenderingContext2D, rp: RemotePlayer, ts: number) {
    const p = this.worldToScreen(rp.x, rp.y);
    if (p.sx < -80 || p.sx > this.viewW + 80 || p.sy < -100 || p.sy > this.viewH + 100) return;
    const sx = Math.round(p.sx);
    const sy = Math.round(p.sy);
    const u = ts / 16;
    const swing = Math.sin(rp.walkPhase) * 0.55;
    const armSwing = rp.swinging ? -1.1 : -swing;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(rp.facing, 1);

    const legsColor = rp.armor.leggings ? ITEM_DEFS[rp.armor.leggings as Item]?.armorColor ?? '#3b3fa6' : '#3b3fa6';
    const bootColor = rp.armor.boots ? ITEM_DEFS[rp.armor.boots as Item]?.armorColor ?? '#4a4a4a' : '#4a4a4a';
    const chestColor = rp.armor.chestplate ? ITEM_DEFS[rp.armor.chestplate as Item]?.armorColor ?? '#00a8a8' : '#00a8a8';
    const helmColor = rp.armor.helmet ? ITEM_DEFS[rp.armor.helmet as Item]?.armorColor : undefined;

    ctx.save();
    ctx.translate(0, -12 * u);
    ctx.rotate(-swing);
    ctx.fillStyle = legsColor;
    ctx.fillRect(-2 * u, 0, 4 * u, 9.5 * u);
    ctx.fillStyle = bootColor;
    ctx.fillRect(-2 * u, 9.5 * u, 4 * u, 2.5 * u);
    ctx.restore();

    ctx.save();
    ctx.translate(0, -12 * u);
    ctx.rotate(swing);
    ctx.fillStyle = legsColor;
    ctx.fillRect(-2 * u, 0, 4 * u, 9.5 * u);
    ctx.fillStyle = bootColor;
    ctx.fillRect(-2 * u, 9.5 * u, 4 * u, 2.5 * u);
    ctx.restore();

    ctx.fillStyle = chestColor;
    ctx.fillRect(-2.6 * u, -22 * u, 5.2 * u, 10.5 * u);

    ctx.fillStyle = '#e6b38a';
    ctx.fillRect(-4 * u, -30 * u, 8 * u, 8 * u);
    ctx.fillStyle = '#4d331d';
    ctx.fillRect(-4 * u, -30 * u, 8 * u, 2.4 * u);
    ctx.fillRect(-4 * u, -28 * u, 2.5 * u, 3 * u);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(1 * u, -26 * u, 2.5 * u, 1.4 * u);
    ctx.fillStyle = '#3b2482';
    ctx.fillRect(2 * u, -26 * u, 1.4 * u, 1.4 * u);
    if (helmColor) {
      ctx.fillStyle = helmColor;
      ctx.fillRect(-4.5 * u, -31 * u, 9 * u, 3.8 * u);
      ctx.fillRect(-4.5 * u, -28 * u, 2.5 * u, 4.5 * u);
    }

    ctx.save();
    ctx.translate(0, -21 * u);
    ctx.rotate(armSwing);
    ctx.fillStyle = chestColor;
    ctx.fillRect(-2 * u, 0, 4 * u, 4.5 * u);
    ctx.fillStyle = '#e6b38a';
    ctx.fillRect(-2 * u, 4.5 * u, 4 * u, 6.5 * u);
    if (rp.heldId > 0) {
      const sp = getSprite(rp.heldId);
      if (sp) {
        if (rp.heldId >= 200) ctx.drawImage(sp, 0.5 * u, 2.5 * u, 11 * u, 11 * u);
        else ctx.drawImage(sp, 0.5 * u, 5 * u, 7.5 * u, 7.5 * u);
      }
    }
    ctx.restore();
    ctx.restore();

    // Crisp floating nametag above remote player
    ctx.save();
    ctx.font = '600 12px "JetBrains Mono", monospace';
    const textW = ctx.measureText(rp.name).width;
    const tagY = Math.round(sy - 36 * u);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.56)';
    ctx.fillRect(Math.round(sx - textW / 2 - 5), tagY - 12, Math.round(textW + 10), 17);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(rp.name, Math.round(sx), tagY);
    ctx.restore();
  }

  private renderMob(ctx: CanvasRenderingContext2D, m: Mob, ts: number) {
    const p = this.worldToScreen(m.x, m.y);
    const sx = Math.round(p.sx);
    const sy = Math.round(p.sy);
    const u = ts / 16;
    const light = this.getLightAt(Math.floor(m.x), Math.floor(m.y - 0.5));
    const bright = Math.max(0.22, Math.min(1, light / 14));
    const flash = m.hurtTimer > 0;
    const creeperFlash = m.type === 'creeper' && m.fuseTimer > 0 && Math.floor(m.fuseTimer * 12) % 2 === 0;
    const swing = Math.sin(m.walkPhase) * 0.45;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(m.facing, 1);
    if (creeperFlash) ctx.scale(1.08, 1.08);
    ctx.globalAlpha = 1;

    const c = (col: string) => (flash ? '#ff4444' : creeperFlash ? '#ffffff' : col);

    if (m.type === 'cow') {
      ctx.fillStyle = c('#3b2a1e'); ctx.fillRect(-7 * u, -6 * u, 3 * u, 6 * u); ctx.fillRect(4 * u, -6 * u, 3 * u, 6 * u);
      ctx.fillStyle = c('#4a3425'); ctx.fillRect(-8 * u, -14 * u, 15 * u, 8 * u);
      ctx.fillStyle = c('#e8e4dc'); ctx.fillRect(-4 * u, -12 * u, 5 * u, 4 * u); ctx.fillRect(2 * u, -10 * u, 3 * u, 3 * u);
      ctx.fillStyle = c('#4a3425'); ctx.fillRect(5 * u, -17 * u, 6 * u, 6 * u);
      ctx.fillStyle = c('#d6c6b2'); ctx.fillRect(6 * u, -19 * u, 2 * u, 2 * u);
      ctx.fillStyle = '#000'; ctx.fillRect(9 * u, -15 * u, 1.5 * u, 1.5 * u);
    } else if (m.type === 'pig') {
      ctx.fillStyle = c('#e6989b'); ctx.fillRect(-6 * u, -4 * u, 2.5 * u, 4 * u); ctx.fillRect(3.5 * u, -4 * u, 2.5 * u, 4 * u);
      ctx.fillStyle = c('#f2a7aa'); ctx.fillRect(-7 * u, -11 * u, 13 * u, 7 * u);
      ctx.fillRect(4 * u, -13 * u, 6 * u, 6 * u);
      ctx.fillStyle = c('#d97a7e'); ctx.fillRect(9.5 * u, -10 * u, 2 * u, 2.5 * u);
      ctx.fillStyle = '#000'; ctx.fillRect(8 * u, -11.5 * u, 1.2 * u, 1.2 * u);
    } else if (m.type === 'sheep') {
      ctx.fillStyle = c('#d6c0ad'); ctx.fillRect(-5 * u, -5 * u, 2.5 * u, 5 * u); ctx.fillRect(2.5 * u, -5 * u, 2.5 * u, 5 * u);
      ctx.fillStyle = c(m.sheared ? '#d9c5b2' : '#f0f0f0'); ctx.fillRect(-7 * u, -13 * u, 13 * u, 8 * u);
      ctx.fillStyle = c('#d6c0ad'); ctx.fillRect(4 * u, -14 * u, 5 * u, 5 * u);
      ctx.fillStyle = '#000'; ctx.fillRect(7.5 * u, -12.5 * u, 1.2 * u, 1.2 * u);
    } else if (m.type === 'chicken') {
      ctx.fillStyle = c('#e0b826'); ctx.fillRect(-1 * u, -3 * u, 2 * u, 3 * u);
      ctx.fillStyle = c('#ffffff'); ctx.fillRect(-4 * u, -8 * u, 7 * u, 5 * u);
      ctx.fillRect(1 * u, -11 * u, 4 * u, 4 * u);
      ctx.fillStyle = c('#d9a821'); ctx.fillRect(5 * u, -9.5 * u, 2 * u, 1.5 * u);
      ctx.fillStyle = c('#c92828'); ctx.fillRect(4 * u, -8 * u, 1.5 * u, 2 * u);
    } else if (m.type === 'zombie') {
      ctx.save(); ctx.translate(0, -11 * u); ctx.rotate(swing); ctx.fillStyle = c('#3b408c'); ctx.fillRect(-2 * u, 0, 4 * u, 11 * u); ctx.restore();
      ctx.save(); ctx.translate(0, -11 * u); ctx.rotate(-swing); ctx.fillStyle = c('#3b408c'); ctx.fillRect(-2 * u, 0, 4 * u, 11 * u); ctx.restore();
      ctx.fillStyle = c('#009e9e'); ctx.fillRect(-2.5 * u, -21 * u, 5 * u, 10 * u);
      ctx.fillStyle = c('#4c7d3b'); ctx.fillRect(-4 * u, -29 * u, 8 * u, 8 * u);
      ctx.fillRect(1 * u, -20 * u, 8 * u, 3.2 * u);
      ctx.fillStyle = '#171717'; ctx.fillRect(1.5 * u, -25.5 * u, 2 * u, 1.5 * u);
    } else if (m.type === 'skeleton') {
      ctx.fillStyle = c('#dedede');
      ctx.fillRect(-2 * u, -12 * u, 2.2 * u, 12 * u);
      ctx.fillRect(-1.8 * u, -22 * u, 3.6 * u, 10 * u);
      ctx.fillRect(-3.5 * u, -30 * u, 7 * u, 8 * u);
      ctx.fillStyle = '#262626'; ctx.fillRect(1 * u, -26.5 * u, 2 * u, 2 * u); ctx.fillRect(0, -23.5 * u, 3 * u, 1 * u);
      ctx.fillStyle = '#78552d'; ctx.fillRect(3 * u, -23 * u, 2 * u, 8 * u);
    } else if (m.type === 'creeper') {
      ctx.fillStyle = c('#3ea633');
      ctx.fillRect(-3 * u, -6 * u, 3 * u, 6 * u); ctx.fillRect(1 * u, -6 * u, 3 * u, 6 * u);
      ctx.fillStyle = c('#4bbd3e');
      ctx.fillRect(-3.5 * u, -19 * u, 7 * u, 13 * u);
      ctx.fillRect(-4 * u, -27 * u, 8 * u, 8 * u);
      ctx.fillStyle = '#141414';
      ctx.fillRect(0.5 * u, -24.5 * u, 2 * u, 2 * u);
      ctx.fillRect(1.5 * u, -22 * u, 2.5 * u, 2 * u);
    } else if (m.type === 'spider') {
      ctx.fillStyle = c('#1f1a1a');
      ctx.fillRect(-8 * u, -8 * u, 14 * u, 6 * u);
      ctx.fillRect(5 * u, -7 * u, 5 * u, 4 * u);
      ctx.strokeStyle = c('#141010'); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-4 * u, -4 * u); ctx.lineTo(-9 * u, 0); ctx.moveTo(2 * u, -4 * u); ctx.lineTo(8 * u, 0); ctx.stroke();
      ctx.fillStyle = '#e31e1e'; ctx.fillRect(8 * u, -6 * u, 2 * u, 1.5 * u);
    } else if (m.type === 'enderman') {
      ctx.fillStyle = c('#141414');
      ctx.fillRect(-2 * u, -22 * u, 2.2 * u, 22 * u);
      ctx.fillRect(-2.5 * u, -34 * u, 5 * u, 12 * u);
      ctx.fillRect(-3.8 * u, -42 * u, 7.6 * u, 8 * u);
      ctx.fillStyle = '#d94bff'; ctx.fillRect(1 * u, -38 * u, 2.5 * u, 1.5 * u);
    }

    // Subtle dark cave tint on mobs
    if (bright < 0.85 && !flash && !creeperFlash) {
      ctx.fillStyle = `rgba(0,0,0,${((1 - bright) * 0.72).toFixed(2)})`;
      ctx.fillRect(-10 * u, -44 * u, 24 * u, 44 * u);
    }
    ctx.restore();
  }

  private emitHud() {
    const tx = Math.floor(this.px);
    const ty = Math.floor(this.py);
    const biome = getBiomeAt(tx, this.seed);
    const held = this.inventory[this.selectedSlot];
    const furnace = this.openFurnaceKey ? this.furnaces.get(this.openFurnaceKey) ?? null : null;
    const chest = this.openChestKey ? this.chests.get(this.openChestKey) ?? null : null;

    this.onHudUpdate({
      screen: this.screen,
      mode: this.mode,
      modal: this.modal,
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      hunger: Math.ceil(this.hunger),
      maxHunger: this.maxHunger,
      oxygen: Math.ceil(this.oxygen),
      maxOxygen: this.maxOxygen,
      armor: this.getDefense(),
      xp: this.xp,
      xpLevel: this.xpLevel,
      xpToNext: this.getXpToNext(),
      selectedSlot: this.selectedSlot,
      hotbar: this.inventory.slice(0, 9),
      inventory: [...this.inventory],
      armorSlots: { ...this.armorSlots },
      openFurnaceKey: this.openFurnaceKey,
      openFurnace: furnace ? { ...furnace } : null,
      openChestKey: this.openChestKey,
      openChest: chest ? [...chest] : null,
      wallMode: this.wallMode,
      showDebug: this.showDebug,
      muted: soundEngine.muted,
      flying: this.flying,
      seed: this.seed,
      playerX: tx - SPAWN_TX,
      playerY: 128 - ty,
      spawnX: this.spawnTx - SPAWN_TX,
      spawnY: 128 - this.spawnTy,
      biome,
      biomeName: BIOME_NAMES[biome],
      timeOfDay: this.timeOfDay,
      dayCount: this.dayCount,
      fps: this.fps,
      lightAtPlayer: this.getLightAt(tx, Math.max(0, ty - 1)),
      chunkIdx: Math.floor(tx / CHUNK_WIDTH),
      toast: this.toast,
      heldName: held ? getName(held.id) : '',
      heldNameTimer: this.heldNameTimer,
      mobCount: this.mobs.length,
      isNight: this.timeOfDay > 0.52 && this.timeOfDay < 0.93,
      saveStatus: this.saveStatus,
      isMultiplayer: this.isMultiplayer,
      serverName: this.serverName,
      onlineCount: this.onlineCount,
      maxPlayers: this.maxPlayers,
      playerName: this.playerName,
      chatMessages: this.chatMessages,
    });
  }
}
