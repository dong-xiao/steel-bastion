(() => {
  'use strict';

  // ---------------------------------------------------------------------------
  // Constants & layout
  // ---------------------------------------------------------------------------
  const canvas = document.getElementById('game');
  if (!canvas) throw new Error('Game canvas missing');
  const ctx = canvas.getContext('2d');
  const VIEW_W = 960;
  const VIEW_H = 636;

  const FIELD_X = 32;
  const FIELD_Y = 18;
  const WORLD = 600;
  const UNIT = 20;
  const COLS = 30;
  const ROWS = 30;
  const TANK_SIZE = 34;
  const HALF = TANK_SIZE / 2;

  const T = { EMPTY: 0, BRICK: 1, STEEL: 2, WATER: 3, FOREST: 4, ICE: 5 };
  const MAP_CHARS = { '.': T.EMPTY, '#': T.BRICK, '@': T.STEEL, '~': T.WATER, 'T': T.FOREST, '=': T.ICE };

  const DIRS = {
    up: { x: 0, y: -1, angle: 0 },
    right: { x: 1, y: 0, angle: Math.PI / 2 },
    down: { x: 0, y: 1, angle: Math.PI },
    left: { x: -1, y: 0, angle: -Math.PI / 2 },
  };
  const DIR_ORDER = ['up', 'right', 'down', 'left'];
  const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };

  const BASE = { x: 280, y: 560, w: 40, h: 40, cx: 300, cy: 580 };
  const PLAYER_SPAWNS = [
    { x: 180, y: 580, dir: 'up' },
    { x: 420, y: 580, dir: 'up' },
  ];
  const ENEMY_SPAWNS = [
    { x: 60, y: 20 },
    { x: 300, y: 20 },
    { x: 540, y: 20 },
  ];
  const BASE_WALL_CELLS = [];
  for (const r of [26, 27]) for (let c = 12; c <= 17; c++) BASE_WALL_CELLS.push([r, c]);
  for (const r of [28, 29]) for (const c of [12, 13, 16, 17]) BASE_WALL_CELLS.push([r, c]);

  const PALETTE = {
    bg: '#080d17',
    panel: '#0b1424',
    panel2: '#0f1c31',
    line: '#22334e',
    lineBright: '#314969',
    text: '#e8f0ff',
    muted: '#8ea3c2',
    dim: '#596d8a',
    amber: '#fbbf24',
    gold: '#ffe7a3',
    amberDeep: '#b7791f',
    cyan: '#5eead4',
    cyanDeep: '#1f7f75',
    rose: '#fb7185',
    violet: '#c4b5fd',
    p1: '#f6c453',
    p1Dark: '#8f5c10',
    p1Light: '#fff0bd',
    p2: '#63d98b',
    p2Dark: '#1f7a42',
    p2Light: '#c9f7d8',
  };

  const FONT_MONO = '"Courier New", ui-monospace, SFMono-Regular, Menlo, monospace';
  const FONT_DISPLAY = 'Impact, "Arial Black", "Haettenschweiler", "Franklin Gothic Bold", sans-serif';

  const TITLE_PANEL = { x: 112, y: 72, w: 736, h: 480 };
  const TITLE_RECTS = {
    one: { x: 300, y: 350, w: 360, h: 54 },
    two: { x: 300, y: 414, w: 360, h: 44 },
  };
  const TITLE_SCENE_RECTS = [0, 1, 2, 3].map((i) => ({
    x: 136 + i * 174,
    y: 272,
    w: 166,
    h: 64,
  }));

  const ENEMY_TYPES = {
    basic: { name: 'Raider', color: '#9dabbd', dark: '#4c5a6d', light: '#e5edf7', speed: 42, hp: 1, score: 100, bulletSpeed: 112, fireDelay: [1.45, 2.35] },
    fast: { name: 'Dart', color: '#43c6f2', dark: '#1b6b8a', light: '#c9f4ff', speed: 70, hp: 1, score: 200, bulletSpeed: 138, fireDelay: [1.2, 1.95] },
    power: { name: 'Striker', color: '#ffb347', dark: '#9c5a12', light: '#ffe4b8', speed: 50, hp: 1, score: 300, bulletSpeed: 184, fireDelay: [0.62, 1.05] },
    armor: { name: 'Juggernaut', color: '#e2615c', dark: '#7f2b2d', light: '#ffc9c4', speed: 40, hp: 4, score: 400, bulletSpeed: 132, fireDelay: [1.1, 1.8] },
  };

  const DEFAULT_TUNING = {
    enemySpeed: 1,
    enemyBulletSpeed: 1,
    enemyFireDelay: 1,
    armorHp: 4,
    chaseChance: 0.24,
  };

  const POWERUPS = {
    star: { name: 'POWER STAR', short: 'STAR', color: '#ffd166', glow: 'rgba(255,209,102,0.35)' },
    helmet: { name: 'SHIELD', short: 'SHIELD', color: '#5eead4', glow: 'rgba(94,234,212,0.32)' },
    grenade: { name: 'GRENADE', short: 'GRENADE', color: '#fb7185', glow: 'rgba(251,113,133,0.32)' },
    clock: { name: 'TIME FREEZE', short: 'FREEZE', color: '#c4b5fd', glow: 'rgba(196,181,253,0.32)' },
    shovel: { name: 'FORTIFY', short: 'FORTIFY', color: '#f4a261', glow: 'rgba(244,162,97,0.32)' },
    repair: { name: 'REPAIR', short: 'REPAIR', color: '#7dd3fc', glow: 'rgba(125,211,252,0.32)' },
    tank: { name: 'EXTRA TANK', short: 'EXTRA TANK', color: '#63d98b', glow: 'rgba(99,217,139,0.32)' },
  };
  const POWERUP_ORDER = ['star', 'helmet', 'grenade', 'repair', 'clock', 'shovel', 'tank'];
  const DEFAULT_BONUS_INDEXES = [3, 10, 17];
  const STARTING_LIVES = 4;
  const SPAWN_SHIELD_SECONDS = 3.2;
  const HELMET_SECONDS = 12;
  const COMBO_WINDOW = 3.2;
  const COMBO_MAX = 5;
  const CORNER_ASSIST_STEP = 2.2;
  const LANE = UNIT * 2; // 40px tank lanes (two 20px map cells)

  const LEVELS = [
    {
      name: 'Outer Brickworks',
      tagline: 'Easy · Brick maze',
      map: [
        '...............',
        '.#.###.#.###.#.',
        '.#.#.....#.#.#.',
        '...#.###.#...#.',
        '###.#.#.#.#.###',
        '....#...#.#....',
        '.#.#####.#.#.#.',
        '.#.......#...#.',
        '.#.##.###.###..',
        '...#...#...#...',
        '.###.#.#.#.#.#.',
        '.....#.#.#...#.',
        '.#####.#.###.#.',
        '.###.......#...',
        '...............',
      ],
      enemies: { basic: 15, fast: 5 },
      bonusIndexes: [2, 5, 8, 10, 13, 15, 17],
      spawnInterval: 3.0,
      maxActive1p: 2,
      maxActive2p: 3,
      tuning: { enemySpeed: 0.72, enemyBulletSpeed: 0.78, enemyFireDelay: 2.1, armorHp: 2, chaseChance: 0.06 },
    },
    {
      name: 'Flooded Crossing',
      tagline: 'Normal · River channels',
      map: [
        '...............',
        '.###.#####.###.',
        '.#...#~~~#...#.',
        '.#.@.#~~~#.@.#.',
        '.#...#~~~#...#.',
        '.###.#####.###.',
        '.....#...#.....',
        '.###.#.@.#.###.',
        '...#.......#...',
        '.#.###.#.###.#.',
        '.#.....#.....#.',
        '.###.##.##.###.',
        '...#.#...#.#...',
        '...#.#.#.#.#...',
        '...............',
      ],
      enemies: { basic: 11, fast: 5, power: 2, armor: 2 },
      bonusIndexes: [3, 7, 10, 14, 17],
      spawnInterval: 2.6,
      maxActive1p: 3,
      maxActive2p: 4,
      tuning: { enemySpeed: 0.82, enemyBulletSpeed: 0.86, enemyFireDelay: 1.8, armorHp: 2, chaseChance: 0.11 },
    },
    {
      name: 'Iron Foundry',
      tagline: 'Hard · Steel corridors',
      map: [
        '...............',
        '.@#.###.###.#@.',
        '.@#.#.....#.#@.',
        '....#.@#@.#....',
        '.##...#.#...##.',
        '.##.#.#.#.#.##.',
        '....#.....#....',
        '.###.#####.###.',
        '.#.....#.....#.',
        '.#.@@.#.#.@@.#.',
        '...#..#.#..#...',
        '.#.##.#.#.##.#.',
        '.#...#...#...#.',
        '.....#...#.....',
        '...............',
      ],
      enemies: { basic: 7, fast: 5, power: 4, armor: 4 },
      bonusIndexes: [3, 8, 13, 17],
      spawnInterval: 2.25,
      maxActive1p: 3,
      maxActive2p: 5,
      tuning: { enemySpeed: 0.9, enemyBulletSpeed: 0.92, enemyFireDelay: 1.55, armorHp: 3, chaseChance: 0.16 },
    },
    {
      name: 'Frostline Ridge',
      tagline: 'Brutal · Ice & forest',
      map: [
        '...............',
        '.#=#.#####.=#.#',
        '.#=#.#TTT#.=#.#',
        '.....#T=T#.....',
        '.###.#TTT#.###.',
        '.#.....=.....#.',
        '.#.###===###.#.',
        '...#..T=T..#...',
        '.#..##TTT##..#.',
        '.#..#.....#..#.',
        '.###.#.#.#.###.',
        '.....#...#.....',
        '.##.##...##.##.',
        '.....#...#.....',
        '...............',
      ],
      enemies: { basic: 4, fast: 6, power: 5, armor: 5 },
      bonusIndexes: [3, 10, 17],
      spawnInterval: 2.0,
      maxActive1p: 4,
      maxActive2p: 6,
      tuning: { enemySpeed: 0.98, enemyBulletSpeed: 0.98, enemyFireDelay: 1.3, armorHp: 4, chaseChance: 0.22 },
    },
  ];

  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------
  const G = {
    state: 'title',
    mode: 1,
    lastMode: 1,
    titleStage: 0,
    startStage: 0,
    stageIndex: 0,
    scores: [0, 0],
    lives: [STARTING_LIVES, STARTING_LIVES],
    players: [],
    enemies: [],
    markers: [],
    bullets: [],
    powerups: [],
    particles: [],
    rings: [],
    floaters: [],
    grid: null,
    baseAlive: true,
    spawnQueue: [],
    spawnTimer: 0,
    spawnInterval: 2.1,
    maxActive: 4,
    tuning: { ...DEFAULT_TUNING },
    freezeTimer: 0,
    shovelTimer: 0,
    introTimer: 0,
    clearTimer: 0,
    time: 0,
    shake: 0,
    gameOverReason: '',
    newHighScore: false,
    highScore: 0,
    muted: false,
    powerDropIndex: 0,
    terrainDirty: true,
    strategyOpen: false,
  };

  const keys = new Set();
  const heldDirs = [[], []];
  const touch = { dir: null, fire: false };

  const reduceMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false;

  // Offscreen terrain layers (static bricks/steel/ice/water base + forest canopy)
  const terrainCanvas = document.createElement('canvas');
  terrainCanvas.width = WORLD;
  terrainCanvas.height = WORLD;
  const tctx = terrainCanvas.getContext('2d');
  const forestCanvas = document.createElement('canvas');
  forestCanvas.width = WORLD;
  forestCanvas.height = WORLD;
  const fctx = forestCanvas.getContext('2d');

  // ---------------------------------------------------------------------------
  // Small helpers
  // ---------------------------------------------------------------------------
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const choose = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const pad = (n, len) => String(Math.max(0, Math.floor(n))).padStart(len, '0');
  const formatScore = (n) => pad(n, 6);
  const isPlayingState = () => G.state === 'playing';

  function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function tileAt(x, y) {
    const c = Math.floor(x / UNIT);
    const r = Math.floor(y / UNIT);
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS || !G.grid) return T.STEEL;
    return G.grid[r][c];
  }

  function isSolidCell(cell) {
    return cell === T.BRICK || cell === T.STEEL || cell === T.WATER;
  }

  function roundRectPath(c, x, y, w, h, r) {
    const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  function fillRR(c, x, y, w, h, r, fill) {
    roundRectPath(c, x, y, w, h, r);
    c.fillStyle = fill;
    c.fill();
  }

  function strokeRR(c, x, y, w, h, r, stroke, lineWidth = 1) {
    roundRectPath(c, x, y, w, h, r);
    c.strokeStyle = stroke;
    c.lineWidth = lineWidth;
    c.stroke();
  }

  function circle(c, x, y, r, fill) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
  }

  function line(c, x1, y1, x2, y2, color, width = 1) {
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }

  function drawText(c, str, x, y, size, color, opts = {}) {
    const { weight = 700, align = 'left', font = 'mono', baseline = 'alphabetic', tracking = 0, alpha = 1, stroke = null, lineWidth = 2 } = opts;
    c.save();
    c.globalAlpha *= alpha;
    c.font = `${weight} ${size}px ${font === 'display' ? FONT_DISPLAY : FONT_MONO}`;
    c.textAlign = align;
    c.textBaseline = baseline;
    if ('letterSpacing' in c) c.letterSpacing = `${tracking}px`;
    if (stroke) {
      c.lineWidth = lineWidth;
      c.strokeStyle = stroke;
      c.lineJoin = 'round';
      c.strokeText(str, x, y);
    }
    c.fillStyle = color;
    c.fillText(str, x, y);
    c.restore();
  }

  function drawSpaced(c, str, x, y, size, color, spacing = 2, weight = 700) {
    // letterSpacing is supported in current browsers; fall back gracefully if not.
    drawText(c, str, x, y, size, color, { tracking: spacing, weight });
  }

  function starPath(c, x, y, outer, inner, points = 5, rot = -Math.PI / 2) {
    c.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = rot + (i * Math.PI) / points;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
  }

  function drawStar(c, x, y, r, color, filled = true) {
    starPath(c, x, y, r, r * 0.46);
    if (filled) {
      c.fillStyle = color;
      c.fill();
    } else {
      c.strokeStyle = color;
      c.lineWidth = 1.4;
      c.stroke();
    }
  }

  function drawMiniTank(c, x, y, color, scale = 1) {
    c.save();
    c.translate(x, y);
    c.fillStyle = color;
    c.fillRect(-5 * scale, -5.5 * scale, 3 * scale, 11 * scale);
    c.fillRect(2 * scale, -5.5 * scale, 3 * scale, 11 * scale);
    c.fillRect(-3 * scale, -4 * scale, 6 * scale, 8 * scale);
    c.fillRect(-1 * scale, -8 * scale, 2 * scale, 7 * scale);
    c.restore();
  }

  // ---------------------------------------------------------------------------
  // Audio — tiny synthesized arcade SFX (no assets, no network)
  // ---------------------------------------------------------------------------
  let audioCtx = null;
  let masterGain = null;

  function ensureAudio() {
    if (audioCtx) {
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = G.muted ? 0 : 0.22;
      masterGain.connect(audioCtx.destination);
    } catch (_err) {
      audioCtx = null;
      masterGain = null;
    }
  }

  function soundTone({ freq = 440, end = freq, dur = 0.1, type = 'square', vol = 0.3, delay = 0 }) {
    if (G.muted || !audioCtx || !masterGain) return;
    try {
      const t = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), t);
      if (end !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + dur);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    } catch (_err) { /* audio is decorative */ }
  }

  function soundNoise({ dur = 0.2, vol = 0.3, freq = 700, delay = 0, q = 0.8 }) {
    if (G.muted || !audioCtx || !masterGain) return;
    try {
      const frameCount = Math.max(1, Math.floor(audioCtx.sampleRate * dur));
      const buffer = audioCtx.createBuffer(1, frameCount, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frameCount; i++) data[i] = Math.random() * 2 - 1;
      const src = audioCtx.createBufferSource();
      src.buffer = buffer;
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = freq;
      filter.Q.value = q;
      const gain = audioCtx.createGain();
      const t = audioCtx.currentTime + delay;
      gain.gain.setValueAtTime(Math.max(0.0002, vol), t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);
      src.start(t);
    } catch (_err) { /* audio is decorative */ }
  }

  const sfx = {
    shoot() { soundTone({ freq: 650, end: 230, dur: 0.085, type: 'square', vol: 0.2 }); },
    enemyShoot() { soundTone({ freq: 250, end: 140, dur: 0.11, type: 'sawtooth', vol: 0.1 }); },
    brick() { soundNoise({ dur: 0.08, vol: 0.2, freq: 650 }); },
    steel() { soundTone({ freq: 1500, end: 900, dur: 0.055, type: 'triangle', vol: 0.12 }); },
    hit() { soundNoise({ dur: 0.09, vol: 0.22, freq: 1500 }); },
    explode(big = false) {
      soundNoise({ dur: big ? 0.36 : 0.22, vol: big ? 0.38 : 0.26, freq: big ? 520 : 760 });
      soundTone({ freq: big ? 110 : 150, end: 42, dur: big ? 0.44 : 0.24, type: 'sine', vol: 0.32 });
    },
    powerup() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => soundTone({ freq: f, dur: 0.11, type: 'square', vol: 0.15, delay: i * 0.065 })); },
    drop() { soundTone({ freq: 880, end: 1320, dur: 0.14, type: 'triangle', vol: 0.16 }); },
    spawn() { soundTone({ freq: 210, end: 420, dur: 0.075, type: 'square', vol: 0.07 }); },
    stageClear() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => soundTone({ freq: f, dur: 0.16, type: 'square', vol: 0.14, delay: i * 0.12 })); },
    gameOver() { [392, 329.6, 261.6, 196].forEach((f, i) => soundTone({ freq: f, dur: 0.24, type: 'sawtooth', vol: 0.15, delay: i * 0.16 })); },
    victory() { [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => soundTone({ freq: f, dur: 0.19, type: 'square', vol: 0.14, delay: i * 0.13 })); },
    shield() { soundTone({ freq: 420, end: 860, dur: 0.18, type: 'sine', vol: 0.18 }); },
    life() { [392, 523.25, 659.25].forEach((f, i) => soundTone({ freq: f, dur: 0.12, type: 'triangle', vol: 0.16, delay: i * 0.08 })); },
    pause() { soundTone({ freq: 330, end: 220, dur: 0.09, type: 'square', vol: 0.1 }); },
    tick() { soundTone({ freq: 620, end: 780, dur: 0.055, type: 'triangle', vol: 0.11 }); },
    combo() { soundTone({ freq: 880, end: 1320, dur: 0.09, type: 'triangle', vol: 0.12 }); },
  };

  // ---------------------------------------------------------------------------
  // Level construction
  // ---------------------------------------------------------------------------
  function compileLevel(map) {
    const grid = Array.from({ length: ROWS }, () => new Array(COLS).fill(T.EMPTY));
    for (let r = 0; r < 15; r++) {
      const row = map[r] || '';
      for (let c = 0; c < 15; c++) {
        const type = MAP_CHARS[row[c]] ?? T.EMPTY;
        for (let dr = 0; dr < 2; dr++) {
          for (let dc = 0; dc < 2; dc++) grid[r * 2 + dr][c * 2 + dc] = type;
        }
      }
    }
    // Guaranteed clear enemy entrance lanes (big tiles 1, 7, 13 across the top two rows)
    for (const bc of [1, 7, 13]) {
      for (let r = 0; r < 4; r++) {
        for (const c of [bc * 2, bc * 2 + 1]) grid[r][c] = T.EMPTY;
      }
    }
    // Clear the base footprint, then build its protective brick ring.
    for (let r = 28; r <= 29; r++) for (let c = 14; c <= 15; c++) grid[r][c] = T.EMPTY;
    for (const [r, c] of BASE_WALL_CELLS) grid[r][c] = T.BRICK;
    // Clear player spawn nooks (big tiles 4 and 10, bottom two rows)
    for (const bc of [4, 10]) {
      for (let r = 26; r <= 29; r++) {
        for (const c of [bc * 2, bc * 2 + 1]) grid[r][c] = T.EMPTY;
      }
    }
    return grid;
  }

  function makeEnemyQueue(level) {
    const remaining = {};
    for (const [type, count] of Object.entries(level.enemies)) {
      if (count > 0) remaining[type] = count;
    }
    const total = Object.values(remaining).reduce((sum, count) => sum + count, 0);
    const types = ['basic', 'fast', 'power', 'armor'];
    const bonusIndexes = new Set(level.bonusIndexes || DEFAULT_BONUS_INDEXES);
    // Tougher classes are introduced partway into a sector; within each tier,
    // weight shifts from basic/fast early to power/armor late.
    const startAt = {
      basic: 0,
      fast: Math.max(2, Math.floor(total * 0.12)),
      power: Math.floor(total * 0.4),
      armor: Math.floor(total * 0.48),
    };
    const queue = [];
    for (let i = 0; i < total; i++) {
      const progress = total > 1 ? i / (total - 1) : 0;
      let choices = [];
      for (const type of types) {
        if (!remaining[type] || i < (startAt[type] || 0)) continue;
        let weight;
        if (type === 'basic') weight = 1.55 - progress * 0.95;
        else if (type === 'fast') weight = 0.55 + progress * 0.35;
        else if (type === 'power') weight = 0.3 + progress * 1.1;
        else weight = 0.18 + progress * 1.2;
        choices.push({ type, weight });
      }
      if (!choices.length) {
        for (const type of types) if (remaining[type]) choices.push({ type, weight: 1 });
      }
      const sum = choices.reduce((acc, c) => acc + c.weight, 0);
      let r = Math.random() * sum;
      let pick = choices[choices.length - 1].type;
      for (const c of choices) {
        r -= c.weight;
        if (r <= 0) { pick = c.type; break; }
      }
      remaining[pick] -= 1;
      queue.push({ type: pick, isBonus: bonusIndexes.has(i) });
    }
    return queue;
  }

  function makePlayer(index) {
    const sp = PLAYER_SPAWNS[index];
    return {
      isPlayer: true,
      index,
      team: 'player',
      x: sp.x,
      y: sp.y,
      dir: 'up',
      lastDir: 'up',
      size: TANK_SIZE,
      speed: 60,
      alive: true,
      star: 0,
      cooldown: 0,
      invincible: SPAWN_SHIELD_SECONDS,
      shieldTimer: 0,
      respawnTimer: 0,
      hitFlash: 0,
      tread: 0,
      moving: false,
      iceCoast: 0,
      combo: 0,
      comboTimer: 0,
    };
  }

  function playerStats(p) {
    const lv = clamp(p.star || 0, 0, 3);
    return {
      bulletSpeed: [190, 250, 285, 325][lv],
      maxBullets: lv >= 2 ? 2 : 1,
      cooldown: [0.38, 0.3, 0.25, 0.2][lv],
      power: lv >= 3,
    };
  }

  // ---------------------------------------------------------------------------
  // Game flow
  // ---------------------------------------------------------------------------
  function loadHighScore() {
    try {
      const raw = window.localStorage.getItem('steelBastionHigh');
      const n = raw ? parseInt(raw, 10) : 0;
      G.highScore = Number.isFinite(n) && n > 0 ? n : 0;
      G.muted = window.localStorage.getItem('steelBastionMuted') === '1';
    } catch (_err) {
      G.highScore = 0;
      G.muted = false;
    }
  }

  function saveHighScore() {
    const best = Math.max(G.highScore, G.scores[0] || 0, G.scores[1] || 0);
    if (best > G.highScore) G.newHighScore = true;
    G.highScore = best;
    try {
      window.localStorage.setItem('steelBastionHigh', String(G.highScore));
      window.localStorage.setItem('steelBastionMuted', G.muted ? '1' : '0');
    } catch (_err) { /* storage unavailable */ }
  }

  function updateLiveHighScore() {
    const best = Math.max(G.highScore, G.scores[0] || 0, G.scores[1] || 0);
    if (best > G.highScore) G.highScore = best;
  }

  function loadLevel(index) {
    const level = LEVELS[index];
    G.stageIndex = index;
    G.grid = compileLevel(level.map);
    G.terrainDirty = true;
    G.baseAlive = true;
    G.freezeTimer = 0;
    G.shovelTimer = 0;
    G.enemies = [];
    G.markers = [];
    G.bullets = [];
    G.powerups = [];
    G.particles = [];
    G.rings = [];
    G.floaters = [];
    G.spawnQueue = makeEnemyQueue(level);
    G.spawnInterval = level.spawnInterval;
    G.spawnTimer = 0.85;
    G.tuning = { ...DEFAULT_TUNING, ...(level.tuning || {}) };
    G.maxActive = G.mode === 2
      ? (level.maxActive2p ?? 6)
      : (level.maxActive1p ?? 4);
    G.gameOverReason = '';
    for (const p of G.players) {
      p.x = PLAYER_SPAWNS[p.index].x;
      p.y = PLAYER_SPAWNS[p.index].y;
      p.dir = 'up';
      p.lastDir = 'up';
      p.cooldown = 0;
      p.hitFlash = 0;
      p.tread = 0;
      p.moving = false;
      p.iceCoast = 0;
      p.combo = 0;
      p.comboTimer = 0;
      if (G.lives[p.index] > 0) {
        p.alive = true;
        p.invincible = SPAWN_SHIELD_SECONDS;
        p.shieldTimer = 0;
        p.respawnTimer = 0;
      } else {
        p.alive = false;
        p.invincible = 0;
        p.shieldTimer = 0;
        p.respawnTimer = 0;
      }
    }
  }

  function startGame(mode, startStage = G.titleStage) {
    G.mode = mode === 2 ? 2 : 1;
    G.lastMode = G.mode;
    const chosen = clamp(Math.floor(Number(startStage) || 0), 0, LEVELS.length - 1);
    G.startStage = chosen;
    G.titleStage = chosen;
    G.scores = [0, 0];
    G.lives = [STARTING_LIVES, STARTING_LIVES];
    G.newHighScore = false;
    G.powerDropIndex = 0;
    G.players = Array.from({ length: G.mode }, (_, i) => makePlayer(i));
    G.time = 0;
    G.shake = 0;
    loadLevel(chosen);
    G.state = 'stageIntro';
    G.introTimer = 1.75;
    clearInputs();
    sfx.spawn();
    updateButtons();
  }

  function stageClear() {
    if (G.state !== 'playing') return;
    G.state = 'stageClear';
    G.clearTimer = 2.1;
    for (let i = 0; i < G.mode; i++) {
      if (G.lives[i] > 0) G.scores[i] += 500;
    }
    addFloater('+500 SECTOR BONUS', 300, 286, PALETTE.gold, 18, 1.5);
    sfx.stageClear();
    updateLiveHighScore();
    saveHighScore();
    updateButtons();
  }

  function advanceAfterClear() {
    if (G.stageIndex + 1 < LEVELS.length) {
      loadLevel(G.stageIndex + 1);
      G.state = 'stageIntro';
      G.introTimer = 1.7;
      updateButtons();
    } else {
      G.state = 'victory';
      updateLiveHighScore();
      saveHighScore();
      sfx.victory();
      updateButtons();
    }
  }

  function triggerGameOver(reason) {
    if (G.state === 'gameover' || G.state === 'victory') return;
    if (G.state !== 'playing') return;
    G.state = 'gameover';
    G.gameOverReason = reason;
    updateLiveHighScore();
    saveHighScore();
    sfx.gameOver();
    updateButtons();
  }

  function togglePause() {
    if (G.state === 'playing') {
      G.state = 'paused';
      sfx.pause();
      clearInputs();
      updateButtons();
    } else if (G.state === 'paused') {
      G.state = 'playing';
      sfx.pause();
      updateButtons();
    }
  }

  function toggleMute() {
    G.muted = !G.muted;
    ensureAudio();
    if (masterGain && audioCtx) masterGain.gain.value = G.muted ? 0 : 0.22;
    try {
      window.localStorage.setItem('steelBastionMuted', G.muted ? '1' : '0');
    } catch (_err) { /* ignore */ }
    updateButtons();
  }

  function setTitleStage(index) {
    if (G.state !== 'title') return;
    const next = ((Math.floor(Number(index) || 0) % LEVELS.length) + LEVELS.length) % LEVELS.length;
    if (next === G.titleStage) return;
    G.titleStage = next;
    G.stageIndex = next;
    G.grid = compileLevel(LEVELS[next].map);
    G.baseAlive = true;
    G.terrainDirty = true;
    G.enemies = [];
    G.markers = [];
    G.bullets = [];
    G.powerups = [];
    G.particles = [];
    G.rings = [];
    G.floaters = [];
    sfx.tick();
  }

  function returnToTitle() {
    if (G.state === 'title') return;
    saveHighScore();
    G.state = 'title';
    G.mode = 1;
    G.scores = [0, 0];
    G.lives = [STARTING_LIVES, STARTING_LIVES];
    G.players = [];
    G.enemies = [];
    G.markers = [];
    G.bullets = [];
    G.powerups = [];
    G.particles = [];
    G.rings = [];
    G.floaters = [];
    G.spawnQueue = [];
    G.spawnTimer = 0;
    G.freezeTimer = 0;
    G.shovelTimer = 0;
    G.introTimer = 0;
    G.clearTimer = 0;
    G.shake = 0;
    G.gameOverReason = '';
    G.newHighScore = false;
    G.stageIndex = G.titleStage;
    G.baseAlive = true;
    G.grid = compileLevel(LEVELS[G.titleStage].map);
    G.terrainDirty = true;
    clearInputs();
    sfx.pause();
    updateButtons();
  }

  // ---------------------------------------------------------------------------
  // Strategy guide (modal HTML dialog; freezes the action while open)
  // ---------------------------------------------------------------------------
  function openStrategy() {
    if (!strategyDialog || strategyDialog.open) return;
    if (G.state === 'playing' || G.state === 'paused') clearInputs();
    G.strategyOpen = true;
    if (typeof strategyDialog.showModal === 'function') {
      strategyDialog.showModal();
    } else {
      strategyDialog.setAttribute('open', '');
    }
    updateButtons();
  }

  function closeStrategy() {
    if (!strategyDialog) return;
    G.strategyOpen = false;
    if (strategyDialog.open) {
      if (typeof strategyDialog.close === 'function') strategyDialog.close();
      else strategyDialog.removeAttribute('open');
    }
    updateButtons();
  }

  function toggleStrategy() {
    if (G.strategyOpen) closeStrategy();
    else openStrategy();
  }

  // ---------------------------------------------------------------------------
  // Input
  // ---------------------------------------------------------------------------
  const KEY_TO_DIR = {
    0: { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' },
    1: { KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' },
  };

  const GAME_KEYS = new Set([
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyF',
    'KeyP', 'KeyM', 'KeyT', 'KeyH', 'Escape', 'Enter', 'Digit1', 'Digit2', 'Numpad1', 'Numpad2',
  ]);

  function clearInputs() {
    keys.clear();
    heldDirs[0].length = 0;
    heldDirs[1].length = 0;
    touch.dir = null;
    touch.fire = false;
    document.querySelectorAll('.tbtn.pressed').forEach((el) => el.classList.remove('pressed'));
  }

  function onKeyDown(e) {
    const code = e.code;
    if (GAME_KEYS.has(code)) e.preventDefault();
    ensureAudio();
    if (e.repeat) return;

    // The strategy dialog owns the keyboard while it is open.
    if (G.strategyOpen) {
      if (code === 'KeyH' || code === 'Escape') closeStrategy();
      return;
    }

    keys.add(code);

    for (let pi = 0; pi < 2; pi++) {
      const dir = KEY_TO_DIR[pi][code];
      if (dir) {
        const arr = heldDirs[pi];
        const idx = arr.indexOf(code);
        if (idx >= 0) arr.splice(idx, 1);
        arr.push(code);
      }
    }

    // System keys
    if (code === 'KeyH') { openStrategy(); return; }
    if (code === 'KeyM') { toggleMute(); return; }
    if (code === 'KeyT') { returnToTitle(); return; }
    if (code === 'KeyP' || code === 'Escape') { togglePause(); return; }

    // Title scene picker: ← / → (or A / D) cycles the starting sector.
    if (G.state === 'title' && (code === 'ArrowLeft' || code === 'KeyA' || code === 'ArrowRight' || code === 'KeyD')) {
      const delta = code === 'ArrowLeft' || code === 'KeyA' ? -1 : 1;
      setTitleStage(G.titleStage + delta);
      return;
    }

    const onMenu = G.state === 'title' || G.state === 'gameover' || G.state === 'victory';
    if (onMenu) {
      if (code === 'Digit2' || code === 'Numpad2') { startGame(2, G.titleStage); return; }
      if (code === 'Digit1' || code === 'Numpad1') { startGame(1, G.titleStage); return; }
      if (code === 'Enter' || code === 'Space') {
        if (G.state === 'title') startGame(1, G.titleStage);
        else startGame(G.lastMode, G.startStage);
        e.preventDefault();
        return;
      }
    }
  }

  function onKeyUp(e) {
    const code = e.code;
    keys.delete(code);
    for (let pi = 0; pi < 2; pi++) {
      const arr = heldDirs[pi];
      const idx = arr.indexOf(code);
      if (idx >= 0) arr.splice(idx, 1);
    }
  }

  function heldDirection(index) {
    const arr = heldDirs[index];
    if (!arr.length) return null;
    const mapping = KEY_TO_DIR[index];
    return mapping[arr[arr.length - 1]] || null;
  }

  function canvasPoint(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * VIEW_W,
      y: ((e.clientY - r.top) / r.height) * VIEW_H,
    };
  }

  function pointInRect(x, y, r) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  function onCanvasPointerDown(e) {
    ensureAudio();
    e.preventDefault();
    const p = canvasPoint(e);
    if (G.state === 'title') {
      for (let i = 0; i < TITLE_SCENE_RECTS.length; i++) {
        if (pointInRect(p.x, p.y, TITLE_SCENE_RECTS[i])) {
          setTitleStage(i);
          return;
        }
      }
      if (pointInRect(p.x, p.y, TITLE_RECTS.two)) startGame(2, G.titleStage);
      else startGame(1, G.titleStage);
    } else if (G.state === 'gameover' || G.state === 'victory') {
      startGame(G.lastMode, G.startStage);
    }
  }

  // ---------------------------------------------------------------------------
  // Collision / movement
  // ---------------------------------------------------------------------------
  function allTanks() {
    const arr = [];
    for (const p of G.players) if (p.alive) arr.push(p);
    for (const e of G.enemies) if (e.alive) arr.push(e);
    return arr;
  }

  function canOccupy(tank, nx, ny) {
    const h = tank.size / 2;
    if (nx - h < 0 || ny - h < 0 || nx + h > WORLD || ny + h > WORLD) return false;
    if (rectsOverlap(nx - h, ny - h, tank.size, tank.size, BASE.x, BASE.y, BASE.w, BASE.h)) return false;

    const c0 = Math.floor((nx - h) / UNIT);
    const c1 = Math.floor((nx + h - 0.001) / UNIT);
    const r0 = Math.floor((ny - h) / UNIT);
    const r1 = Math.floor((ny + h - 0.001) / UNIT);
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (isSolidCell(G.grid[r][c])) return false;
      }
    }

    for (const other of allTanks()) {
      if (other === tank) continue;
      const oh = other.size / 2;
      if (rectsOverlap(nx - h + 0.01, ny - h + 0.01, tank.size - 0.02, tank.size - 0.02, other.x - oh, other.y - oh, other.size, other.size)) {
        return false;
      }
    }
    return true;
  }

  function tryMove(tank, dir, distance) {
    tank.dir = dir;
    const v = DIRS[dir];
    const nx = tank.x + v.x * distance;
    const ny = tank.y + v.y * distance;
    if (canOccupy(tank, nx, ny)) {
      tank.x = nx;
      tank.y = ny;
      tank.moving = true;
      tank.tread = (tank.tread || 0) + distance * 0.42;
      return true;
    }
    // Player quality-of-life: when a corridor mouth is slightly off-line,
    // steer into the nearest lane automatically instead of requiring a pixel
    // perfect half-step adjustment.
    if (tank.team === 'player' && laneAssist(tank, dir, distance)) return true;
    return false;
  }

  function laneAssist(tank, dir, distance) {
    const horizontal = dir === 'left' || dir === 'right';
    const perp = horizontal ? tank.y : tank.x;
    const center = Math.round((perp - LANE / 2) / LANE) * LANE + LANE / 2;
    const diff = center - perp;
    if (Math.abs(diff) < 0.01) return false;
    const step = Math.sign(diff) * Math.min(Math.abs(diff), CORNER_ASSIST_STEP);
    const v = DIRS[dir];
    // Try sliding into line and advancing in the same tick; if the facing
    // wall still blocks us, just slide toward the lane so the next press fits.
    const nx = tank.x + v.x * distance + (horizontal ? 0 : step);
    const ny = tank.y + v.y * distance + (horizontal ? step : 0);
    if (canOccupy(tank, nx, ny)) {
      tank.x = nx;
      tank.y = ny;
      tank.moving = true;
      tank.tread = (tank.tread || 0) + distance * 0.42;
      return true;
    }
    const sx = tank.x + (horizontal ? 0 : step);
    const sy = tank.y + (horizontal ? step : 0);
    if (canOccupy(tank, sx, sy)) {
      tank.x = sx;
      tank.y = sy;
    }
    return false;
  }

  // ---------------------------------------------------------------------------
  // FX
  // ---------------------------------------------------------------------------
  function spawnSpark(x, y, color = '#fff3c4', count = 5, speed = 90) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = rand(speed * 0.25, speed);
      const life = rand(0.16, 0.36);
      G.particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life,
        maxLife: life,
        size: rand(1.4, 2.8),
        color,
        kind: 'spark',
        gravity: 0,
      });
    }
  }

  function spawnExplosion(x, y, size = 26, big = false) {
    const ringLife = big ? 0.48 : 0.34;
    G.rings.push({ x, y, r0: 3, r1: size * (big ? 2.1 : 1.55), life: ringLife, maxLife: ringLife, color: big ? '#ffd166' : '#ffb347', width: big ? 3.2 : 2.4 });
    G.rings.push({ x, y, r0: 2, r1: size * (big ? 1.35 : 1.05), life: ringLife * 0.8, maxLife: ringLife * 0.8, color: '#fff3c4', width: 2 });

    const colors = ['#fff3c4', '#ffd166', '#ffb703', '#fb8500', '#ef476f', '#c2410c'];
    const n = big ? 30 : 14;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = rand(45, big ? 260 : 165);
      const life = rand(0.3, big ? 0.85 : 0.58);
      G.particles.push({
        x: x + rand(-3, 3),
        y: y + rand(-3, 3),
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life,
        maxLife: life,
        size: rand(2, big ? 5.5 : 4),
        color: choose(colors),
        kind: 'spark',
        gravity: 40,
      });
    }
    const smokes = big ? 7 : 3;
    for (let i = 0; i < smokes; i++) {
      const life = rand(0.5, 0.95);
      G.particles.push({
        x: x + rand(-8, 8),
        y: y + rand(-8, 8),
        vx: rand(-14, 14),
        vy: rand(-28, -8),
        life,
        maxLife: life,
        size: rand(6, big ? 15 : 10),
        color: 'rgba(72, 84, 102, 0.55)',
        kind: 'smoke',
        gravity: 0,
      });
    }
    G.shake = Math.max(G.shake, big ? 11 : 4.5);
  }

  function spawnDebris(x, y, color, count = 7) {
    for (let i = 0; i < count; i++) {
      const a = rand(-Math.PI, 0);
      const s = rand(35, 135);
      const life = rand(0.28, 0.55);
      G.particles.push({
        x: x + rand(-8, 8),
        y: y + rand(-8, 8),
        vx: Math.cos(a) * s * 0.55,
        vy: Math.sin(a) * s,
        life,
        maxLife: life,
        size: rand(2.5, 5),
        color: choose(color),
        kind: 'debris',
        gravity: 280,
      });
    }
  }

  function addFloater(text, x, y, color = PALETTE.gold, size = 12, life = 0.9) {
    G.floaters.push({ text, x: clamp(x, 70, WORLD - 70), y, color, size, life, maxLife: life });
  }

  function updateEffects(dt) {
    G.shake = Math.max(0, G.shake - dt * 28);
    for (const p of G.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.gravity || 0) * dt;
      p.vx *= 1 - Math.min(1, dt * 1.8);
      p.vy *= 1 - Math.min(1, dt * 1.2);
      p.life -= dt;
    }
    G.particles = G.particles.filter((p) => p.life > 0);
    for (const r of G.rings) r.life -= dt;
    G.rings = G.rings.filter((r) => r.life > 0);
    for (const f of G.floaters) {
      f.y -= 25 * dt;
      f.life -= dt;
    }
    G.floaters = G.floaters.filter((f) => f.life > 0);
  }

  // ---------------------------------------------------------------------------
  // Bullets & combat
  // ---------------------------------------------------------------------------
  function spawnBullet(tank, speed, radius, power) {
    const v = DIRS[tank.dir];
    const offset = tank.size / 2 + 3;
    const bullet = {
      x: tank.x + v.x * offset,
      y: tank.y + v.y * offset,
      dir: tank.dir,
      speed,
      radius,
      power,
      team: tank.team,
      owner: tank,
      dead: false,
    };
    G.bullets.push(bullet);
    const mx = tank.x + v.x * (tank.size / 2 + 1);
    const my = tank.y + v.y * (tank.size / 2 + 1);
    for (let i = 0; i < 3; i++) {
      G.particles.push({
        x: mx + rand(-2, 2),
        y: my + rand(-2, 2),
        vx: v.x * rand(30, 100) + rand(-25, 25),
        vy: v.y * rand(30, 100) + rand(-25, 25),
        life: 0.11,
        maxLife: 0.11,
        size: rand(1.5, 3),
        color: power ? '#fff3c4' : '#ffd166',
        kind: 'spark',
        gravity: 0,
      });
    }
  }

  function tryPlayerFire(p) {
    if (!p.alive || p.cooldown > 0) return;
    const stats = playerStats(p);
    const active = G.bullets.filter((b) => !b.dead && b.team === 'player' && b.owner === p).length;
    if (active >= stats.maxBullets) return;
    spawnBullet(p, stats.bulletSpeed, stats.power ? 4 : 3.2, stats.power);
    p.cooldown = stats.cooldown;
    sfx.shoot();
  }

  function enemyFire(e) {
    if (G.bullets.some((b) => !b.dead && b.owner === e)) {
      e.fireTimer = 0.14;
      return;
    }
    spawnBullet(e, e.bulletSpeed, e.type === 'power' ? 3.8 : 3.1, false);
    e.fireTimer = rand(e.fireDelay[0], e.fireDelay[1]);
    sfx.enemyShoot();
  }

  function killEnemy(e, byPlayer) {
    if (!e.alive) return;
    e.alive = false;
    const cfg = ENEMY_TYPES[e.type];
    let gained = cfg.score;
    let multiplier = 1;
    if (byPlayer) {
      byPlayer.combo = (byPlayer.combo || 0) + 1;
      byPlayer.comboTimer = COMBO_WINDOW;
      multiplier = Math.min(byPlayer.combo, COMBO_MAX);
      gained = cfg.score * multiplier;
      G.scores[byPlayer.index] += gained;
      updateLiveHighScore();
    }
    const comboCallouts = ['', '', 'DOUBLE KILL', 'TRIPLE KILL', 'QUAD KILL', 'RAMPAGE!'];
    addFloater(`+${gained}`, e.x, e.y - 12, multiplier >= 2 ? PALETTE.cyan : PALETTE.gold, multiplier >= 2 ? 15 : 13, 0.9);
    if (byPlayer && multiplier >= 2) {
      addFloater(comboCallouts[multiplier], e.x, e.y - 32, PALETTE.cyan, 11 + multiplier, 1.15);
      sfx.combo();
    }
    spawnExplosion(e.x, e.y, 24, false);
    sfx.explode(false);
    if (e.isBonus) dropPowerup(e.x, e.y);
  }

  function damageEnemy(e, bullet) {
    if (!e.alive) return;
    e.hp -= 1;
    e.hitFlash = 0.11;
    if (e.hp <= 0) {
      killEnemy(e, bullet.owner);
    } else {
      sfx.hit();
      spawnSpark(bullet.x, bullet.y, '#fff3c4', 6, 110);
    }
  }

  function checkPlayersOut() {
    const allOut = G.players.every((p) => !p.alive && !(G.lives[p.index] > 0 && p.respawnTimer > 0));
    if (allOut) triggerGameOver('tanks');
  }

  function hitPlayer(p) {
    if (!p.alive) return;
    if (p.invincible > 0 || p.shieldTimer > 0) {
      spawnSpark(p.x, p.y, PALETTE.cyan, 8, 140);
      sfx.steel();
      return;
    }
    p.alive = false;
    p.star = 0;
    p.shieldTimer = 0;
    p.cooldown = 0;
    p.iceCoast = 0;
    p.moving = false;
    p.hitFlash = 0;
    p.combo = 0;
    p.comboTimer = 0;
    G.lives[p.index] = Math.max(0, G.lives[p.index] - 1);
    spawnExplosion(p.x, p.y, 26, true);
    sfx.explode(true);
    if (G.lives[p.index] > 0) p.respawnTimer = 1.25;
    else p.respawnTimer = 0;
    checkPlayersOut();
  }

  function hitBase() {
    if (!G.baseAlive) return;
    G.baseAlive = false;
    spawnExplosion(BASE.cx, BASE.cy, 36, true);
    spawnExplosion(BASE.cx - 12, BASE.cy + 8, 22, false);
    spawnExplosion(BASE.cx + 12, BASE.cy - 6, 22, false);
    sfx.explode(true);
    G.shake = 15;
    triggerGameOver('base');
  }

  function bulletRectOverlap(b, x, y, w, h) {
    const r = b.radius;
    return rectsOverlap(b.x - r, b.y - r, r * 2, r * 2, x, y, w, h);
  }

  function bulletCollide(b) {
    if (b.dead) return;
    if (b.x < 0 || b.x > WORLD || b.y < 0 || b.y > WORLD) {
      b.dead = true;
      spawnSpark(clamp(b.x, 2, WORLD - 2), clamp(b.y, 2, WORLD - 2), '#ffe7a3', 3, 60);
      return;
    }

    // The eagle's base can be destroyed by any stray shell.
    if (rectsOverlap(b.x - b.radius, b.y - b.radius, b.radius * 2, b.radius * 2, BASE.x, BASE.y, BASE.w, BASE.h)) {
      b.dead = true;
      hitBase();
      return;
    }

    const c = Math.floor(b.x / UNIT);
    const r = Math.floor(b.y / UNIT);
    const cell = G.grid[r][c];
    if (cell === T.BRICK) {
      G.grid[r][c] = T.EMPTY;
      G.terrainDirty = true;
      b.dead = true;
      sfx.brick();
      spawnSpark(b.x, b.y, '#e6a273', 6, 120);
      spawnDebris(b.x, b.y, ['#b35c38', '#8f3f29', '#d98a61'], 5);
      return;
    }
    if (cell === T.STEEL) {
      if (b.power) {
        G.grid[r][c] = T.EMPTY;
        G.terrainDirty = true;
        sfx.explode(false);
        spawnExplosion(b.x, b.y, 15, false);
      } else {
        sfx.steel();
        spawnSpark(b.x, b.y, '#e8f2ff', 5, 95);
      }
      b.dead = true;
      return;
    }

    if (b.team === 'player') {
      for (const e of G.enemies) {
        if (!e.alive) continue;
        if (bulletRectOverlap(b, e.x - HALF, e.y - HALF, TANK_SIZE, TANK_SIZE)) {
          b.dead = true;
          damageEnemy(e, b);
          return;
        }
      }
    } else {
      for (const p of G.players) {
        if (!p.alive) continue;
        if (bulletRectOverlap(b, p.x - HALF, p.y - HALF, TANK_SIZE, TANK_SIZE)) {
          b.dead = true;
          hitPlayer(p);
          return;
        }
      }
    }
  }

  function updateBullets(dt) {
    for (const b of G.bullets) {
      if (b.dead) continue;
      const v = DIRS[b.dir];
      const distance = b.speed * dt;
      const steps = Math.max(1, Math.ceil(distance / 6));
      const step = distance / steps;
      for (let i = 0; i < steps && !b.dead; i++) {
        b.x += v.x * step;
        b.y += v.y * step;
        bulletCollide(b);
      }
    }

    // Player and enemy shells can cancel each other mid-air.
    for (let i = 0; i < G.bullets.length; i++) {
      const a = G.bullets[i];
      if (a.dead) continue;
      for (let j = i + 1; j < G.bullets.length; j++) {
        const b = G.bullets[j];
        if (b.dead || a.team === b.team) continue;
        if (rectsOverlap(a.x - a.radius, a.y - a.radius, a.radius * 2, a.radius * 2, b.x - b.radius, b.y - b.radius, b.radius * 2, b.radius * 2)) {
          a.dead = true;
          b.dead = true;
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;
          spawnSpark(mx, my, '#fff3c4', 8, 125);
          sfx.steel();
          break;
        }
      }
    }
    G.bullets = G.bullets.filter((b) => !b.dead);
    G.enemies = G.enemies.filter((e) => e.alive);
  }

  // ---------------------------------------------------------------------------
  // Power-ups
  // ---------------------------------------------------------------------------
  function powerupSpotValid(x, y) {
    if (x < 24 || x > WORLD - 24 || y < 24 || y > WORLD - 24) return false;
    if (rectsOverlap(x - 16, y - 16, 32, 32, BASE.x - 6, BASE.y - 6, BASE.w + 12, BASE.h + 12)) return false;
    for (const ox of [-13, 0, 13]) {
      for (const oy of [-13, 0, 13]) {
        if (isSolidCell(tileAt(x + ox, y + oy))) return false;
      }
    }
    return true;
  }

  function findPowerupSpot(preferX, preferY) {
    if (powerupSpotValid(preferX, preferY)) return { x: preferX, y: preferY };
    const candidates = [];
    for (let r = 2; r < ROWS - 1; r++) {
      for (let c = 2; c < COLS - 1; c++) {
        const x = c * UNIT + UNIT / 2;
        const y = r * UNIT + UNIT / 2;
        if (powerupSpotValid(x, y)) {
          const d = Math.hypot(x - preferX, y - preferY);
          candidates.push({ x, y, d });
        }
      }
    }
    if (!candidates.length) return { x: clamp(preferX, 30, WORLD - 30), y: clamp(preferY, 30, WORLD - 30) };
    candidates.sort((a, b) => a.d - b.d);
    const pick = candidates[Math.floor(Math.random() * Math.min(10, candidates.length))];
    return { x: pick.x, y: pick.y };
  }

  function dropPowerup(x, y) {
    const type = POWERUP_ORDER[G.powerDropIndex % POWERUP_ORDER.length];
    G.powerDropIndex += 1;
    const spot = findPowerupSpot(x, y);
    if (G.powerups.length) {
      for (const old of G.powerups) spawnSpark(old.x, old.y, POWERUPS[old.type].color, 6, 80);
    }
    G.powerups = [{ type, x: spot.x, y: spot.y, life: 22, pulse: 0 }];
    sfx.drop();
    addFloater(POWERUPS[type].name, spot.x, spot.y - 24, POWERUPS[type].color, 11, 1.1);
  }

  function fortifyBase() {
    G.shovelTimer = 12;
    for (const [r, c] of BASE_WALL_CELLS) G.grid[r][c] = T.STEEL;
    G.terrainDirty = true;
    for (let i = 0; i < 10; i++) {
      G.particles.push({
        x: BASE.cx + rand(-30, 30),
        y: BASE.cy + rand(-28, 22),
        vx: rand(-25, 25),
        vy: rand(-50, -10),
        life: rand(0.3, 0.7),
        maxLife: 0.7,
        size: rand(1.5, 3),
        color: '#ffe7a3',
        kind: 'spark',
        gravity: 0,
      });
    }
    sfx.shield();
  }

  function expireFortify() {
    for (const [r, c] of BASE_WALL_CELLS) {
      if (G.grid[r][c] === T.STEEL) G.grid[r][c] = T.BRICK;
    }
    G.terrainDirty = true;
  }

  function takePowerup(p, pu) {
    const def = POWERUPS[pu.type];
    sfx.powerup();
    G.rings.push({ x: p.x, y: p.y, r0: 5, r1: 46, life: 0.45, maxLife: 0.45, color: def.color, width: 2.4 });
    spawnSpark(p.x, p.y, def.color, 12, 150);
    if (pu.type === 'star') {
      p.star = Math.min(3, (p.star || 0) + 1);
      addFloater(p.star >= 3 ? 'MAX CANNON!' : `STAR UP! LV${p.star}`, p.x, p.y - 26, def.color, 13, 1.1);
    } else if (pu.type === 'helmet') {
      p.shieldTimer = Math.max(p.shieldTimer || 0, HELMET_SECONDS);
      addFloater(`SHIELD ${HELMET_SECONDS}s`, p.x, p.y - 26, def.color, 13, 1.1);
    } else if (pu.type === 'grenade') {
      addFloater('GRENADE!', 300, 300, def.color, 20, 1.1);
      const targets = G.enemies.slice();
      for (const e of targets) if (e.alive) killEnemy(e, p);
      G.shake = Math.max(G.shake, 12);
      sfx.explode(true);
    } else if (pu.type === 'clock') {
      G.freezeTimer = Math.max(G.freezeTimer || 0, 8);
      addFloater('TIME FREEZE 8s', p.x, p.y - 26, def.color, 13, 1.1);
    } else if (pu.type === 'shovel') {
      fortifyBase();
      addFloater('FORTIFY 12s', p.x, p.y - 26, def.color, 13, 1.1);
    } else if (pu.type === 'repair') {
      let repaired = 0;
      for (const [r, c] of BASE_WALL_CELLS) {
        if (G.grid[r][c] === T.EMPTY) {
          G.grid[r][c] = T.BRICK;
          repaired += 1;
        }
      }
      G.terrainDirty = true;
      G.rings.push({ x: BASE.cx, y: BASE.cy, r0: 10, r1: 58, life: 0.5, maxLife: 0.5, color: def.color, width: 2.4 });
      addFloater(repaired > 0 ? 'WALL REPAIRED' : 'WALL INTACT', p.x, p.y - 26, def.color, 13, 1.1);
      spawnSpark(BASE.cx, BASE.cy, def.color, 10, 110);
    } else if (pu.type === 'tank') {
      G.lives[p.index] = Math.min(9, G.lives[p.index] + 1);
      addFloater('EXTRA TANK', p.x, p.y - 26, def.color, 13, 1.1);
      sfx.life();
    }
  }

  function updatePowerups(dt) {
    if (!G.powerups.length) return;
    const remaining = [];
    for (const pu of G.powerups) {
      pu.life -= dt;
      pu.pulse += dt;
      let taken = false;
      for (const p of G.players) {
        if (!p.alive) continue;
        if (rectsOverlap(p.x - HALF, p.y - HALF, TANK_SIZE, TANK_SIZE, pu.x - 15, pu.y - 15, 30, 30)) {
          takePowerup(p, pu);
          taken = true;
          break;
        }
      }
      if (!taken) {
        if (pu.life > 0) remaining.push(pu);
        else spawnSpark(pu.x, pu.y, POWERUPS[pu.type].color, 5, 70);
      }
    }
    G.powerups = remaining;
  }

  // ---------------------------------------------------------------------------
  // Spawning
  // ---------------------------------------------------------------------------
  function remainingEnemies() {
    return G.spawnQueue.length + G.markers.length + G.enemies.length;
  }

  function canPlaceSpawn(x, y, ignoreMarker = null) {
    // Check no tank or other marker is occupying the spawn point.
    for (const t of allTanks()) {
      if (rectsOverlap(x - 22, y - 22, 44, 44, t.x - HALF, t.y - HALF, TANK_SIZE, TANK_SIZE)) return false;
    }
    for (const m of G.markers) {
      if (m === ignoreMarker) continue;
      if (Math.abs(m.x - x) < 34 && Math.abs(m.y - y) < 34) return false;
    }
    const dummy = { x, y, size: TANK_SIZE, team: 'enemy' };
    return canOccupy(dummy, x, y);
  }

  function pickEnemySpawn() {
    const order = [0, 1, 2];
    shuffle(order);
    for (const i of order) {
      const sp = ENEMY_SPAWNS[i];
      if (canPlaceSpawn(sp.x, sp.y)) return sp;
    }
    return null;
  }

  function createEnemy(marker) {
    const cfg = ENEMY_TYPES[marker.type];
    const tuning = G.tuning || DEFAULT_TUNING;
    const hp = marker.type === 'armor'
      ? clamp(Math.round(tuning.armorHp || cfg.hp), 1, cfg.hp)
      : cfg.hp;
    const fireDelay = [
      cfg.fireDelay[0] * tuning.enemyFireDelay,
      cfg.fireDelay[1] * tuning.enemyFireDelay,
    ];
    return {
      isPlayer: false,
      team: 'enemy',
      type: marker.type,
      x: marker.x,
      y: marker.y,
      dir: 'down',
      size: TANK_SIZE,
      speed: cfg.speed * tuning.enemySpeed,
      hp,
      maxHp: hp,
      bulletSpeed: cfg.bulletSpeed * tuning.enemyBulletSpeed,
      fireDelay,
      alive: true,
      hitFlash: 0,
      fireTimer: rand(0.9, 1.8) * Math.max(1, tuning.enemyFireDelay),
      aiTimer: rand(0.25, 0.7) * (0.8 + tuning.enemyFireDelay * 0.2),
      blockedTime: 0,
      tread: 0,
      moving: false,
      isBonus: marker.isBonus,
    };
  }

  function updateSpawns(dt) {
    if (G.freezeTimer > 0) return;

    for (const m of G.markers) {
      m.timer -= dt;
      if (m.timer <= 0) {
        if (canPlaceSpawn(m.x, m.y, m)) {
          G.enemies.push(createEnemy(m));
          m.spawned = true;
        } else {
          m.timer = 0.08;
        }
      }
    }
    G.markers = G.markers.filter((m) => !m.spawned);

    G.spawnTimer -= dt;
    if (G.spawnQueue.length && G.enemies.length + G.markers.length < G.maxActive && G.spawnTimer <= 0) {
      const spot = pickEnemySpawn();
      if (spot) {
        const item = G.spawnQueue.shift();
        G.markers.push({ x: spot.x, y: spot.y, type: item.type, isBonus: item.isBonus, timer: 0.9, spawned: false });
        G.spawnTimer = G.spawnInterval * rand(0.82, 1.2);
        sfx.spawn();
      } else {
        G.spawnTimer = 0.18;
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Enemy AI
  // ---------------------------------------------------------------------------
  function nearestPlayer(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const p of G.players) {
      if (!p.alive) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  function chooseEnemyDir(e, force = false) {
    const valid = [];
    for (const d of DIR_ORDER) {
      const v = DIRS[d];
      if (canOccupy(e, e.x + v.x * 10, e.y + v.y * 10)) valid.push(d);
    }
    if (!valid.length) {
      e.aiTimer = 0.35;
      return;
    }

    const player = nearestPlayer(e.x, e.y);
    const baseChase = G.tuning && typeof G.tuning.chaseChance === 'number' ? G.tuning.chaseChance : 0.24;
    const chaseChance = clamp(baseChase + (G.mode === 2 ? 0.08 : 0), 0, 0.6);
    let target = { x: BASE.cx, y: BASE.cy };
    if (player && Math.random() < chaseChance) target = { x: player.x, y: player.y };

    const dx = target.x - e.x;
    const dy = target.y - e.y;
    let best = e.dir;
    let bestScore = -Infinity;
    for (const d of valid) {
      let score = Math.random() * 0.8;
      if (d === 'down') score += dy > 10 ? 1.0 : -0.3;
      if (d === 'up') score += dy < -10 ? 0.6 : -0.65;
      if (d === 'left') score += dx < -10 ? 0.9 : -0.25;
      if (d === 'right') score += dx > 10 ? 0.9 : -0.25;
      if (d === e.dir) score += e.moving ? 0.32 : 0.16;
      if (d === OPP[e.dir]) score -= 0.38;
      if (d === 'down' && Math.abs(e.x - BASE.cx) < 26) score += 0.62;
      if (force && d === OPP[e.dir]) score -= 0.3;
      if (score > bestScore) { bestScore = score; best = d; }
    }
    e.dir = best;
    e.aiTimer = rand(0.55, 1.45);
  }

  function updateEnemies(dt) {
    for (const e of G.enemies) {
      if (!e.alive) continue;
      e.moving = false;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (G.freezeTimer > 0) continue;

      e.fireTimer -= dt;
      if (e.fireTimer <= 0) enemyFire(e);

      const v = DIRS[e.dir];
      const freeAhead = canOccupy(e, e.x + v.x * 4, e.y + v.y * 4);
      if (!freeAhead) {
        e.blockedTime += dt;
        if (e.fireTimer > 0.18) e.fireTimer = 0.18 + Math.random() * 0.12;
        if (e.blockedTime > 1.05) {
          chooseEnemyDir(e, true);
          e.blockedTime = 0;
        }
      } else {
        e.blockedTime = 0;
        const ice = tileAt(e.x, e.y) === T.ICE;
        tryMove(e, e.dir, e.speed * (ice ? 1.16 : 1) * dt);
        e.aiTimer -= dt;
        if (e.aiTimer <= 0) chooseEnemyDir(e, false);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Player update
  // ---------------------------------------------------------------------------
  function tryRespawn(p) {
    const sp = PLAYER_SPAWNS[p.index];
    const dummy = { x: sp.x, y: sp.y, size: TANK_SIZE, team: 'player' };
    if (!canOccupy(dummy, sp.x, sp.y)) {
      p.respawnTimer = 0.25;
      return;
    }
    p.x = sp.x;
    p.y = sp.y;
    p.dir = 'up';
    p.lastDir = 'up';
    p.alive = true;
    p.star = 0;
    p.invincible = SPAWN_SHIELD_SECONDS;
    p.shieldTimer = 0;
    p.cooldown = 0;
    p.hitFlash = 0;
    p.iceCoast = 0;
    p.moving = false;
    p.tread = 0;
    p.combo = 0;
    p.comboTimer = 0;
    sfx.spawn();
  }

  function updatePlayers(dt) {
    for (const p of G.players) {
      if (!p.alive) {
        if (G.lives[p.index] > 0 && p.respawnTimer > 0) {
          p.respawnTimer -= dt;
          if (p.respawnTimer <= 0) {
            p.respawnTimer = 0;
            tryRespawn(p);
          }
        }
        continue;
      }
      p.cooldown = Math.max(0, p.cooldown - dt);
      p.invincible = Math.max(0, p.invincible - dt);
      p.shieldTimer = Math.max(0, p.shieldTimer - dt);
      p.hitFlash = Math.max(0, p.hitFlash - dt);
      if (p.comboTimer > 0) {
        p.comboTimer -= dt;
        if (p.comboTimer <= 0) {
          p.comboTimer = 0;
          p.combo = 0;
        }
      }
      p.moving = false;

      let dir = null;
      if (p.index === 0) dir = touch.dir || heldDirection(0);
      else dir = heldDirection(1);

      const onIce = tileAt(p.x, p.y) === T.ICE;
      if (dir) {
        p.iceCoast = onIce ? 0.19 : 0;
        p.lastDir = dir;
        tryMove(p, dir, p.speed * (onIce ? 1.16 : 1) * dt);
      } else if (onIce && p.iceCoast > 0) {
        p.iceCoast -= dt;
        tryMove(p, p.lastDir, p.speed * 0.58 * dt);
      } else {
        p.iceCoast = 0;
      }

      const fireHeld = p.index === 0 ? keys.has('Space') || touch.fire : keys.has('KeyF');
      if (fireHeld) tryPlayerFire(p);
    }
  }

  function updatePlaying(dt) {
    if (G.freezeTimer > 0) G.freezeTimer = Math.max(0, G.freezeTimer - dt);
    if (G.shovelTimer > 0) {
      G.shovelTimer -= dt;
      if (G.shovelTimer <= 0) {
        G.shovelTimer = 0;
        expireFortify();
      }
    }
    updatePlayers(dt);
    if (G.state !== 'playing') return;
    updateEnemies(dt);
    if (G.state !== 'playing') return;
    updateBullets(dt);
    if (G.state !== 'playing') return;
    updatePowerups(dt);
    updateSpawns(dt);
    if (G.state === 'playing' && G.baseAlive && G.spawnQueue.length === 0 && G.markers.length === 0 && G.enemies.length === 0) {
      stageClear();
    }
  }

  // ---------------------------------------------------------------------------
  // Tick
  // ---------------------------------------------------------------------------
  function update(dt) {
    G.time += dt;
    // Reading the strategy guide pauses the simulation without touching the
    // current state, so closing it resumes exactly where the player left off.
    if (G.strategyOpen) return;
    updateEffects(dt);

    if (G.state === 'playing') {
      updatePlaying(dt);
    } else if (G.state === 'stageIntro') {
      G.introTimer -= dt;
      if (G.introTimer <= 0) {
        G.state = 'playing';
        G.introTimer = 0;
        updateButtons();
      }
    } else if (G.state === 'stageClear') {
      G.clearTimer -= dt;
      if (G.clearTimer <= 0) advanceAfterClear();
    }
  }

  // ---------------------------------------------------------------------------
  // Terrain drawing (static cache + animated water + forest canopy overlay)
  // ---------------------------------------------------------------------------
  function drawBrickCell(c, x, y) {
    c.fillStyle = '#9b4a30';
    c.fillRect(x, y, 20, 20);
    c.fillStyle = '#c26a45';
    c.fillRect(x + 1, y + 1, 18, 2);
    c.fillStyle = '#6a2d1f';
    for (let row = 0; row < 4; row++) {
      c.fillRect(x, y + row * 5 + 4, 20, 1);
      const off = row % 2 === 0 ? 9 : 4;
      c.fillRect(x + off, y + row * 5, 1, 4);
      c.fillRect(x + off + 10, y + row * 5, 1, 4);
    }
    c.fillStyle = 'rgba(255, 214, 170, 0.18)';
    c.fillRect(x + 2, y + 6, 6, 1);
  }

  function drawSteelCell(c, x, y) {
    c.fillStyle = '#75889f';
    c.fillRect(x, y, 20, 20);
    c.fillStyle = '#4d6078';
    c.fillRect(x, y + 18, 20, 2);
    c.fillRect(x + 18, y, 2, 20);
    c.fillStyle = '#c3d3e6';
    c.fillRect(x, y, 20, 2);
    c.fillRect(x, y, 2, 20);
    c.fillStyle = '#8e9fb4';
    c.fillRect(x + 4, y + 4, 12, 12);
    c.fillStyle = '#b5c6d9';
    c.fillRect(x + 5, y + 5, 10, 2);
    c.fillStyle = '#e6f0fa';
    for (const [dx, dy] of [[4, 4], [14, 4], [4, 14], [14, 14]]) c.fillRect(x + dx, y + dy, 2, 2);
    c.strokeStyle = 'rgba(30, 44, 62, 0.5)';
    c.lineWidth = 1;
    c.strokeRect(x + 4.5, y + 4.5, 11, 11);
  }

  function drawIceCell(c, x, y) {
    c.fillStyle = '#9dcee2';
    c.fillRect(x, y, 20, 20);
    c.fillStyle = 'rgba(35, 91, 119, 0.28)';
    c.fillRect(x, y + 16, 20, 4);
    c.fillRect(x + 16, y, 4, 20);
    c.strokeStyle = 'rgba(240, 253, 255, 0.72)';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(x + 3, y + 15);
    c.lineTo(x + 13, y + 4);
    c.moveTo(x + 9, y + 18);
    c.lineTo(x + 18, y + 9);
    c.stroke();
    c.fillStyle = 'rgba(226, 248, 255, 0.55)';
    c.fillRect(x + 2, y + 2, 5, 1);
  }

  function drawWaterBase(c, x, y) {
    c.fillStyle = '#0f3857';
    c.fillRect(x, y, 20, 20);
    c.fillStyle = 'rgba(8, 28, 46, 0.55)';
    c.fillRect(x, y + 18, 20, 2);
    c.fillStyle = 'rgba(80, 175, 228, 0.13)';
    c.fillRect(x + 1, y + 1, 18, 7);
  }

  function drawForestCell(c, x, y, r, col) {
    // Deterministic variation per unit cell.
    const seed = ((r * 73856093) ^ (col * 19349663)) >>> 0;
    const p1 = (seed % 7) / 7;
    const p2 = ((seed >> 3) % 5) / 5;
    c.fillStyle = 'rgba(15, 50, 36, 0.96)';
    c.fillRect(x, y, 20, 20);
    const patches = [
      [x + 6 + p1 * 3, y + 7 + p2 * 2, 8.5, '#1c5a3f'],
      [x + 14, y + 12 + p1 * 2, 7.5, '#246b49'],
      [x + 7, y + 15, 7, '#2b7953'],
    ];
    for (const [cx, cy, rad, colr] of patches) circle(c, cx, cy, rad, colr);
    circle(c, x + 8 + p2 * 4, y + 6 + p1 * 2, 4.2, '#3c9466');
    circle(c, x + 13 - p2 * 2, y + 11, 3.4, '#4aa375');
    c.fillStyle = 'rgba(196, 246, 207, 0.23)';
    c.fillRect(x + 7 + p1 * 4, y + 5, 3, 1.4);
    c.fillRect(x + 14, y + 12, 2, 1);
  }

  function rebuildTerrainCache() {
    tctx.clearRect(0, 0, WORLD, WORLD);
    fctx.clearRect(0, 0, WORLD, WORLD);
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cell = G.grid[r][c];
        const x = c * UNIT;
        const y = r * UNIT;
        if (cell === T.BRICK) drawBrickCell(tctx, x, y);
        else if (cell === T.STEEL) drawSteelCell(tctx, x, y);
        else if (cell === T.ICE) drawIceCell(tctx, x, y);
        else if (cell === T.WATER) drawWaterBase(tctx, x, y);
        else if (cell === T.FOREST) drawForestCell(fctx, x, y, r, c);
      }
    }
    G.terrainDirty = false;
  }

  function drawWaterWaves(c) {
    if (!G.grid) return;
    const t = G.time;
    for (let r = 0; r < ROWS; r++) {
      for (let col = 0; col < COLS; col++) {
        if (G.grid[r][col] !== T.WATER) continue;
        const x = col * UNIT;
        const y = r * UNIT;
        for (let k = 0; k < 3; k++) {
          c.beginPath();
          for (let px = 0; px <= 20; px += 4) {
            const wy = y + 5 + k * 6 + Math.sin((x + px) * 0.1 + t * 2.2 + k * 1.4) * 1.7;
            if (px === 0) c.moveTo(x + px, wy);
            else c.lineTo(x + px, wy);
          }
          c.strokeStyle = k === 1 ? 'rgba(125, 211, 252, 0.62)' : 'rgba(61, 156, 214, 0.62)';
          c.lineWidth = 1.35;
          c.stroke();
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Base / eagle
  // ---------------------------------------------------------------------------
  function drawBase(c) {
    if (!G.baseAlive) {
      fillRR(c, BASE.x, BASE.y, BASE.w, BASE.h, 4, 'rgba(28, 34, 47, 0.9)');
      c.fillStyle = 'rgba(8, 11, 18, 0.7)';
      c.fillRect(BASE.x + 4, BASE.y + 8, 10, 8);
      c.fillRect(BASE.x + 22, BASE.y + 4, 12, 9);
      c.fillRect(BASE.x + 14, BASE.y + 22, 14, 9);
      c.fillStyle = 'rgba(66, 77, 95, 0.85)';
      c.fillRect(BASE.x + 7, BASE.y + 12, 8, 6);
      c.fillRect(BASE.x + 24, BASE.y + 23, 9, 6);
      c.strokeStyle = 'rgba(126, 140, 163, 0.55)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(BASE.x + 8, BASE.y + 34);
      c.lineTo(BASE.x + 20, BASE.y + 18);
      c.lineTo(BASE.x + 31, BASE.y + 36);
      c.stroke();
      return;
    }

    fillRR(c, BASE.x, BASE.y, BASE.w, BASE.h, 4, '#182a41');
    strokeRR(c, BASE.x + 0.5, BASE.y + 0.5, BASE.w - 1, BASE.h - 1, 4, '#3f5f84', 1.5);
    c.fillStyle = 'rgba(68, 107, 148, 0.35)';
    c.fillRect(BASE.x + 4, BASE.y + 4, 32, 32);

    c.save();
    c.translate(BASE.cx, BASE.cy + 1);
    c.lineJoin = 'round';
    // Shield disc
    circle(c, 0, 0, 17, 'rgba(8, 18, 31, 0.82)');
    circle(c, 0, 0, 17, 'rgba(251, 191, 36, 0.08)');
    c.strokeStyle = 'rgba(251, 191, 36, 0.42)';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(0, 0, 16, 0, Math.PI * 2);
    c.stroke();

    // Eagle wings
    const wingL = () => {
      c.beginPath();
      c.moveTo(-5, -2);
      c.lineTo(-18, -9);
      c.lineTo(-15, -2);
      c.lineTo(-20, 2);
      c.lineTo(-13, 3);
      c.lineTo(-16, 9);
      c.lineTo(-5, 6);
      c.closePath();
    };
    const wingR = () => {
      c.beginPath();
      c.moveTo(5, -2);
      c.lineTo(18, -9);
      c.lineTo(15, -2);
      c.lineTo(20, 2);
      c.lineTo(13, 3);
      c.lineTo(16, 9);
      c.lineTo(5, 6);
      c.closePath();
    };
    // Shadow
    c.save();
    c.translate(0.7, 1.2);
    c.fillStyle = 'rgba(0, 0, 0, 0.45)';
    wingL(); c.fill();
    wingR(); c.fill();
    c.restore();
    wingL(); c.fillStyle = '#e8b44b'; c.fill();
    wingR(); c.fillStyle = '#e8b44b'; c.fill();
    wingL(); c.strokeStyle = '#6b400d'; c.lineWidth = 1.4; c.stroke();
    wingR(); c.strokeStyle = '#6b400d'; c.lineWidth = 1.4; c.stroke();
    // Wing highlights
    c.strokeStyle = '#fff0bd';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(-14, -6); c.lineTo(-7, -2);
    c.moveTo(14, -6); c.lineTo(7, -2);
    c.stroke();

    // Body
    c.beginPath();
    c.ellipse(0, 3, 6.2, 10.5, 0, 0, Math.PI * 2);
    c.fillStyle = '#f7d98a';
    c.fill();
    c.strokeStyle = '#6b400d';
    c.lineWidth = 1.4;
    c.stroke();

    // Tail feathers
    c.beginPath();
    c.moveTo(-5, 10);
    c.lineTo(0, 17);
    c.lineTo(5, 10);
    c.closePath();
    c.fillStyle = '#e8b44b';
    c.fill();
    c.stroke();

    // Head
    circle(c, 0, -8, 5.2, '#fff3c4');
    c.strokeStyle = '#6b400d';
    c.lineWidth = 1.3;
    c.beginPath();
    c.arc(0, -8, 5.2, 0, Math.PI * 2);
    c.stroke();
    // Beak
    c.beginPath();
    c.moveTo(3.8, -8.5);
    c.lineTo(8, -6.6);
    c.lineTo(3.6, -5.2);
    c.closePath();
    c.fillStyle = '#f2a33a';
    c.fill();
    c.strokeStyle = '#6b400d';
    c.lineWidth = 1;
    c.stroke();
    // Eye
    circle(c, 2, -9.2, 1.25, '#1a1208');
    c.fillStyle = '#fff';
    c.fillRect(1.6, -9.8, 0.8, 0.8);
    // Chest shield
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(4.2, 2.2);
    c.lineTo(4.2, 6);
    c.lineTo(0, 9.4);
    c.lineTo(-4.2, 6);
    c.lineTo(-4.2, 2.2);
    c.closePath();
    c.fillStyle = '#c98224';
    c.fill();
    c.strokeStyle = '#6b400d';
    c.lineWidth = 1;
    c.stroke();
    drawStar(c, 0, 4.5, 2.7, '#fff3c4');
    c.restore();

    if (G.shovelTimer > 0) {
      c.save();
      c.globalAlpha = 0.55 + 0.25 * Math.sin(G.time * 7);
      strokeRR(c, BASE.x - 2, BASE.y - 2, BASE.w + 4, BASE.h + 4, 5, PALETTE.cyan, 2);
      c.restore();
    }
  }

  // ---------------------------------------------------------------------------
  // Tank / projectile / pickup drawing
  // ---------------------------------------------------------------------------
  function drawTankSprite(t) {
    const isPlayer = t.team === 'player';
    let color, dark, light;
    if (isPlayer) {
      if (t.index === 0) { color = PALETTE.p1; dark = PALETTE.p1Dark; light = PALETTE.p1Light; }
      else { color = PALETTE.p2; dark = PALETTE.p2Dark; light = PALETTE.p2Light; }
    } else {
      const cfg = ENEMY_TYPES[t.type];
      color = cfg.color; dark = cfg.dark; light = cfg.light;
    }
    const h = t.size / 2;

    // Soft shadow
    c_ellipse(t.x + 1.5, t.y + 2.5, h * 1.02, h * 0.92, 'rgba(0, 0, 0, 0.34)');

    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(DIRS[t.dir].angle);

    // Treads
    ctx.fillStyle = '#141c28';
    fillRR(ctx, -h, -h + 3, 7, t.size - 6, 2, '#141c28');
    fillRR(ctx, h - 7, -h + 3, 7, t.size - 6, 2, '#141c28');
    ctx.fillStyle = '#3c4d63';
    const treadOffset = ((t.tread || 0) % 6 + 6) % 6;
    for (let y = -h + 4; y < h - 4; y += 6) {
      const yy = y + (t.moving ? treadOffset * 0.4 : 0);
      if (yy > h - 5) continue;
      ctx.fillRect(-h + 1.2, yy, 4.6, 1.6);
      ctx.fillRect(h - 5.8, yy, 4.6, 1.6);
    }

    // Barrel (drawn behind turret but over hull edge)
    ctx.fillStyle = '#111924';
    ctx.fillRect(-3.2, -h - 1.5, 6.4, 15);
    ctx.fillStyle = light;
    ctx.fillRect(-1.8, -h - 1, 3.6, 14);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(-1.8, -h - 1, 3.6, 2);

    // Hull
    fillRR(ctx, -h + 5, -h + 4, t.size - 10, t.size - 8, 3, dark);
    fillRR(ctx, -h + 6, -h + 5, t.size - 12, t.size - 10, 2.5, color);
    // Hull highlight + shade
    ctx.fillStyle = light;
    ctx.globalAlpha = 0.75;
    ctx.fillRect(-h + 8, -h + 6.5, t.size - 16, 2);
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = dark;
    ctx.fillRect(-h + 8, h - 10, t.size - 16, 3);
    ctx.globalAlpha = 1;

    // Turret
    circle(ctx, 0, 0.5, 7.2, dark);
    circle(ctx, 0, 0.5, 5.6, color);
    circle(ctx, -1.4, -1.2, 2.2, 'rgba(255,255,255,0.45)');
    ctx.strokeStyle = 'rgba(0,0,0,0.26)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0.5, 7, 0, Math.PI * 2);
    ctx.stroke();
    // Hatches / bolts on hull corners
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(-h + 8, h - h - 13, 2, 2);
    ctx.fillRect(h - 10, h - h - 13, 2, 2);

    if (isPlayer) {
      // Star pips on the hull for upgrade level
      const lv = t.star || 0;
      if (lv > 0) {
        for (let i = 0; i < lv; i++) {
          const sx = -6 + i * 6;
          drawStar(ctx, sx, h - 8, 2.4, '#3a2406');
          drawStar(ctx, sx, h - 8, 1.75, '#fff3c4');
        }
      }
    }

    ctx.restore();

    // Hit flash overlay
    if ((t.hitFlash || 0) > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(t.hitFlash * 8, 0, 0.9);
      fillRR(ctx, t.x - h, t.y - h, t.size, t.size, 5, '#ffffff');
      ctx.restore();
    }

    // Bonus enemy: flashing outline (classic red/white cue)
    if (!isPlayer && t.isBonus) {
      const glow = Math.floor(G.time * 9) % 2 === 0;
      ctx.save();
      ctx.strokeStyle = glow ? '#ff5d5d' : '#fff7e6';
      ctx.lineWidth = glow ? 2.2 : 1.5;
      roundRectPath(ctx, t.x - h - 2, t.y - h - 2, t.size + 4, t.size + 4, 6);
      ctx.stroke();
      ctx.restore();
    }

    // Frozen enemy
    if (!isPlayer && G.freezeTimer > 0) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      fillRR(ctx, t.x - h, t.y - h, t.size, t.size, 5, 'rgba(160, 226, 255, 0.5)');
      ctx.strokeStyle = 'rgba(224, 248, 255, 0.85)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let k = 0; k < 3; k++) {
        const a = k * Math.PI / 3;
        ctx.moveTo(t.x - Math.cos(a) * 9, t.y - Math.sin(a) * 9);
        ctx.lineTo(t.x + Math.cos(a) * 9, t.y + Math.sin(a) * 9);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Shield rings
    if (isPlayer) {
      const inv = (t.invincible || 0) > 0;
      const sh = (t.shieldTimer || 0) > 0;
      if (sh || (inv && Math.floor(G.time * 18) % 2 === 0)) {
        ctx.save();
        ctx.strokeStyle = sh ? PALETTE.cyan : 'rgba(94, 234, 212, 0.7)';
        ctx.lineWidth = sh ? 2.4 : 1.6;
        ctx.globalAlpha = sh ? 0.9 : 0.75;
        ctx.beginPath();
        ctx.arc(t.x, t.y, h + 5, 0, Math.PI * 2);
        ctx.stroke();
        if (sh) {
          ctx.globalAlpha = 0.45 + 0.25 * Math.sin(G.time * 8);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(t.x, t.y, h + 8.5, G.time * 1.8, G.time * 1.8 + Math.PI * 0.64);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(t.x, t.y, h + 8.5, G.time * 1.8 + Math.PI, G.time * 1.8 + Math.PI * 1.64);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Armor health pips
    if (!isPlayer && t.maxHp > 1) {
      const pips = t.maxHp;
      const totalW = pips * 5 - 1;
      const px = t.x - totalW / 2;
      const py = t.y - h - 8;
      for (let i = 0; i < pips; i++) {
        ctx.fillStyle = i < t.hp ? '#ffd166' : 'rgba(55, 41, 41, 0.85)';
        ctx.fillRect(px + i * 5, py, 4, 2.5);
      }
    }
  }

  function c_ellipse(x, y, rx, ry, fill) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function drawSpawnMarker(x, y, color = PALETTE.cyan, label = null) {
    const pulse = 0.5 + 0.5 * Math.sin(G.time * 14);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(G.time * 2.6);
    ctx.globalAlpha = 0.55 + pulse * 0.45;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    const r = 11 + pulse * 3;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      ctx.moveTo(Math.cos(a) * (r - 7), Math.sin(a) * (r - 7));
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.stroke();
    starPath(ctx, 0, 0, 5.5, 2.4, 4, 0);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
    if (label) {
      drawText(ctx, label, x, y + 5, 10, '#06101a', { align: 'center', weight: 900, baseline: 'middle' });
    }
  }

  function drawBullets() {
    for (const b of G.bullets) {
      const v = DIRS[b.dir];
      ctx.save();
      // trail
      const grad = ctx.createLinearGradient(b.x - v.x * 14, b.y - v.y * 14, b.x, b.y);
      grad.addColorStop(0, 'rgba(255, 190, 80, 0)');
      grad.addColorStop(1, b.team === 'player' ? 'rgba(255, 231, 163, 0.85)' : 'rgba(255, 120, 100, 0.8)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = b.radius * 1.3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x - v.x * 15, b.y - v.y * 15);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      circle(ctx, b.x, b.y, b.radius + 1.4, b.power ? 'rgba(255, 182, 72, 0.55)' : 'rgba(0, 0, 0, 0.3)');
      circle(ctx, b.x, b.y, b.radius, b.team === 'player' ? (b.power ? '#ffd166' : '#ffe7a3') : '#ffb199');
      circle(ctx, b.x - 0.8, b.y - 0.8, Math.max(1.1, b.radius * 0.42), '#ffffff');
      ctx.restore();
    }
  }

  function drawSpawnStars() {
    for (const p of G.players) {
      if (!p.alive && G.lives[p.index] > 0 && p.respawnTimer > 0) {
        const col = p.index === 0 ? PALETTE.p1 : PALETTE.p2;
        drawSpawnMarker(PLAYER_SPAWNS[p.index].x, PLAYER_SPAWNS[p.index].y, col);
      }
    }
    for (const m of G.markers) {
      drawSpawnMarker(m.x, m.y, m.isBonus ? '#ff7b7b' : PALETTE.cyan);
    }
  }

  function drawPowerups() {
    for (const pu of G.powerups) {
      const def = POWERUPS[pu.type];
      const blink = pu.life < 4 && Math.floor(G.time * 10) % 2 === 0;
      if (blink) continue;
      ctx.save();
      ctx.translate(pu.x, pu.y);
      ctx.shadowColor = def.color;
      ctx.shadowBlur = 14 + 4 * Math.sin(G.time * 5);
      fillRR(ctx, -15, -15, 30, 30, 6, 'rgba(7, 13, 23, 0.94)');
      ctx.shadowBlur = 0;
      strokeRR(ctx, -15, -15, 30, 30, 6, def.color, 2);
      fillRR(ctx, -12, -12, 24, 24, 4, 'rgba(22, 39, 62, 0.9)');
      drawPowerupGlyph(ctx, pu.type, def.color);
      ctx.restore();
    }
  }

  function drawPowerupGlyph(c, type, color) {
    c.save();
    c.lineJoin = 'round';
    c.lineCap = 'round';
    if (type === 'star') {
      drawStar(c, 0, 0.8, 9.5, color);
      drawStar(c, 0, 0.8, 5, '#fff7df');
      circle(c, -2.5, -1.5, 1.8, 'rgba(255,255,255,0.45)');
    } else if (type === 'helmet') {
      c.beginPath();
      c.arc(0, 1, 9.5, Math.PI, 0);
      c.lineTo(9.5, 7);
      c.lineTo(-9.5, 7);
      c.closePath();
      c.fillStyle = color;
      c.fill();
      c.fillStyle = '#0c2030';
      c.fillRect(-6.5, 1.5, 13, 2.6);
      c.strokeStyle = '#eafffb';
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(0, 1, 5.5, Math.PI * 1.1, Math.PI * 1.9);
      c.stroke();
    } else if (type === 'grenade') {
      circle(c, 0, 3, 8, color);
      c.fillStyle = '#6d1f2c';
      c.fillRect(-3.2, -7, 6.4, 3.4);
      c.strokeStyle = color;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(5, -5, 4, Math.PI * 0.1, Math.PI * 1.25);
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.4)';
      c.beginPath();
      c.arc(-2.5, 0.5, 2.4, 0, Math.PI * 2);
      c.fill();
    } else if (type === 'clock') {
      circle(c, 0, 0, 10, '#241f42');
      c.strokeStyle = color;
      c.lineWidth = 2.2;
      c.beginPath();
      c.arc(0, 0, 9.4, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = '#f4f0ff';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(0, -5.2);
      c.lineTo(0, 0);
      c.lineTo(4.4, 2.4);
      c.stroke();
      c.fillStyle = color;
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2;
        c.fillRect(Math.cos(a) * 7.2 - 0.9, Math.sin(a) * 7.2 - 0.9, 1.8, 1.8);
      }
    } else if (type === 'shovel') {
      c.strokeStyle = color;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(4, -9);
      c.lineTo(-2, 1);
      c.stroke();
      c.beginPath();
      c.arc(7, -8, 3, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(-5, -1);
      c.lineTo(1, 1);
      c.lineTo(1, 8);
      c.lineTo(-3, 10);
      c.lineTo(-8, 6);
      c.closePath();
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.35)';
      c.beginPath();
      c.moveTo(-5, 1);
      c.lineTo(-2, 2);
      c.lineTo(-2, 7);
      c.lineTo(-4, 7);
      c.closePath();
      c.fill();
    } else if (type === 'repair') {
      c.strokeStyle = color;
      c.lineWidth = 3.4;
      c.beginPath();
      c.moveTo(-6.6, 6.6);
      c.lineTo(2.4, -2.4);
      c.stroke();
      c.beginPath();
      c.arc(5.2, -5.2, 4.4, 0.25, Math.PI * 1.55);
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.65)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(-5.2, 6.8);
      c.lineTo(1.4, 0.2);
      c.stroke();
    } else if (type === 'tank') {
      drawMiniTank(c, 0, 2, color, 1.05);
      c.fillStyle = '#fff3c4';
      c.beginPath();
      c.arc(7, -7, 4, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#163323';
      c.fillRect(6, -10.5, 2, 7);
      c.fillRect(3.5, -8, 7, 2);
    }
    c.restore();
  }

  function drawParticles() {
    for (const p of G.particles) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      if (p.kind === 'smoke') {
        circle(ctx, p.x, p.y, p.size * (1.4 - a * 0.5), p.color);
      } else {
        ctx.fillStyle = p.color;
        const s = p.size * (p.kind === 'debris' ? 1 : a * 0.7 + 0.3);
        ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
      }
      ctx.restore();
    }
    for (const ring of G.rings) {
      const a = clamp(ring.life / ring.maxLife, 0, 1);
      const r = ring.r0 + (ring.r1 - ring.r0) * (1 - a * a);
      ctx.save();
      ctx.globalAlpha = a * 0.9;
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = ring.width * a + 0.6;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const f of G.floaters) {
      const a = clamp(f.life / f.maxLife, 0, 1);
      drawText(ctx, f.text, f.x, f.y, f.size, f.color, {
        align: 'center',
        weight: 900,
        alpha: Math.min(1, a * 1.6),
        stroke: 'rgba(5, 9, 16, 0.85)',
        lineWidth: 3,
        tracking: 0.4,
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Field rendering
  // ---------------------------------------------------------------------------
  function drawFieldTerrain() {
    if (!G.grid) return;
    if (G.terrainDirty) rebuildTerrainCache();
    ctx.drawImage(terrainCanvas, 0, 0);
    drawWaterWaves(ctx);
  }

  function drawTitlePreviewTanks() {
    drawTankSprite({ x: 180, y: 580, dir: 'up', size: TANK_SIZE, team: 'player', index: 0, star: 2, tread: 0, moving: false, invincible: 0, shieldTimer: 0, hitFlash: 0 });
    drawTankSprite({ x: 420, y: 580, dir: 'up', size: TANK_SIZE, team: 'player', index: 1, star: 1, tread: 0, moving: false, invincible: 0, shieldTimer: 0, hitFlash: 0 });
    drawTankSprite({ x: 60, y: 64, dir: 'down', size: TANK_SIZE, team: 'enemy', type: 'basic', tread: 0, moving: false, hitFlash: 0, isBonus: false, hp: 1, maxHp: 1 });
    drawTankSprite({ x: 300, y: 64, dir: 'down', size: TANK_SIZE, team: 'enemy', type: 'power', tread: 0, moving: false, hitFlash: 0, isBonus: true, hp: 1, maxHp: 1 });
    drawTankSprite({ x: 540, y: 64, dir: 'down', size: TANK_SIZE, team: 'enemy', type: 'armor', tread: 0, moving: false, hitFlash: 0, isBonus: false, hp: 4, maxHp: 4 });
  }

  function drawField() {
    // Outer bezel
    ctx.save();
    fillRR(ctx, FIELD_X - 7, FIELD_Y - 7, WORLD + 14, WORLD + 14, 12, '#08101c');
    strokeRR(ctx, FIELD_X - 6.5, FIELD_Y - 6.5, WORLD + 13, WORLD + 13, 12, '#253a57', 1.5);
    strokeRR(ctx, FIELD_X - 2.5, FIELD_Y - 2.5, WORLD + 5, WORLD + 5, 8, 'rgba(6, 9, 15, 0.8)', 2);

    ctx.save();
    ctx.beginPath();
    ctx.rect(FIELD_X, FIELD_Y, WORLD, WORLD);
    ctx.clip();
    ctx.translate(FIELD_X, FIELD_Y);

    // Battlefield floor
    const grad = ctx.createLinearGradient(0, 0, 0, WORLD);
    grad.addColorStop(0, '#101d2e');
    grad.addColorStop(1, '#0b1524');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD, WORLD);
    // Subtle 40px grid
    ctx.strokeStyle = 'rgba(160, 195, 235, 0.055)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= WORLD; x += 40) { ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, WORLD); ctx.stroke(); }
    for (let y = 0; y <= WORLD; y += 40) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(WORLD, y + 0.5); ctx.stroke(); }

    drawFieldTerrain();
    drawBase(ctx);

    if (G.state === 'title') {
      drawTitlePreviewTanks();
    } else {
      drawSpawnStars();
      for (const p of G.players) if (p.alive) drawTankSprite(p);
      for (const e of G.enemies) if (e.alive) drawTankSprite(e);
      drawBullets();
    }

    // Forest canopy hides tanks and shells passing beneath it.
    ctx.drawImage(forestCanvas, 0, 0);

    if (G.state !== 'title') drawPowerups();
    if (G.state !== 'title') drawParticles();

    // Inner edge shadow for cabinet depth
    const edge = ctx.createLinearGradient(0, 0, 0, 24);
    edge.addColorStop(0, 'rgba(0, 0, 0, 0.35)');
    edge.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, WORLD, 24);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.26)';
    ctx.fillRect(0, WORLD - 10, WORLD, 10);

    // Freeze / fortify corner tags
    ctx.restore();

    // Corner accents on bezel
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.7;
    const bx = FIELD_X - 7;
    const by = FIELD_Y - 7;
    const bw = WORLD + 14;
    const bh = WORLD + 14;
    ctx.beginPath();
    ctx.moveTo(bx + 1, by + 16); ctx.lineTo(bx + 1, by + 4); ctx.lineTo(bx + 16, by + 1);
    ctx.moveTo(bx + bw - 1, by + 16); ctx.lineTo(bx + bw - 1, by + 4); ctx.lineTo(bx + bw - 16, by + 1);
    ctx.moveTo(bx + 1, by + bh - 16); ctx.lineTo(bx + 1, by + bh - 4); ctx.lineTo(bx + 16, by + bh - 1);
    ctx.moveTo(bx + bw - 1, by + bh - 16); ctx.lineTo(bx + bw - 1, by + bh - 4); ctx.lineTo(bx + bw - 16, by + bh - 1);
    ctx.stroke();
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // HUD rendering
  // ---------------------------------------------------------------------------
  const HUD = { x: 664, y: 18, w: 264, h: 600 };

  function placeholderPlayer(index) {
    return { index, star: 0, shieldTimer: 0, invincible: 0, alive: true };
  }

  function drawMiniStarRow(x, y, level, color) {
    for (let i = 0; i < 3; i++) {
      drawStar(ctx, x + i * 12, y, 4.4, i < level ? color : 'rgba(85, 105, 132, 0.65)', i < level);
    }
  }

  function drawPlayerCard(p, x, y, w, h, compact) {
    fillRR(ctx, x, y, w, h, 8, 'rgba(13, 26, 45, 0.92)');
    strokeRR(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 8, '#223650', 1);
    const accent = p.index === 0 ? PALETTE.p1 : PALETTE.p2;
    fillRR(ctx, x, y + 10, 3, h - 20, 2, accent);
    const tx = x + (compact ? 11 : 15);
    const lives = G.lives[p.index] || 0;
    const eliminated = lives <= 0 && !p.alive;

    drawText(ctx, `P${p.index + 1}`, tx, y + (compact ? 22 : 26), compact ? 12 : 15, accent, { weight: 800, tracking: 1.2 });
    if (!compact) drawText(ctx, p.index === 0 ? 'PLAYER ONE' : 'PLAYER TWO', x + w - 14, y + 25, 8, PALETTE.muted, { align: 'right', tracking: 1.2 });

    drawText(ctx, 'SCORE', tx, y + (compact ? 40 : 48), compact ? 8 : 9, PALETTE.dim, { tracking: 1.5, weight: 700 });
    drawText(ctx, formatScore(G.scores[p.index] || 0), tx, y + (compact ? 65 : 84), compact ? 24 : 35, eliminated ? PALETTE.muted : PALETTE.text, { weight: 800, font: 'display', tracking: 1 });

    // Lives
    const livesY = y + (compact ? 85 : 111);
    drawText(ctx, 'TANKS', tx, livesY, compact ? 7.5 : 9, PALETTE.dim, { tracking: 1.2 });
    const iconX = tx + (compact ? 36 : 47);
    if (lives <= 0) {
      drawText(ctx, 'NONE', iconX, livesY, compact ? 8 : 9, PALETTE.rose, { weight: 800, tracking: 0.8 });
    } else {
      const visible = Math.min(lives, compact ? 4 : 5);
      for (let i = 0; i < visible; i++) drawMiniTank(ctx, iconX + 6 + i * (compact ? 12 : 14), livesY - 3.5, accent, compact ? 0.78 : 0.9);
      if (lives > visible) drawText(ctx, `×${lives}`, iconX + visible * (compact ? 12 : 14) + 2, livesY + 1, compact ? 8 : 10, accent, { weight: 800 });
    }

    // Cannon level
    const pwrY = y + (compact ? 105 : 133);
    drawText(ctx, 'PWR', tx, pwrY, compact ? 7.5 : 9, PALETTE.dim, { tracking: 1.2 });
    drawMiniStarRow(tx + (compact ? 30 : 40), pwrY - 3.5, p.star || 0, accent);

    // Kill-streak multiplier
    const comboCount = Math.min(p.combo || 0, COMBO_MAX);
    if (comboCount >= 2 && (p.comboTimer || 0) > 0) {
      const bx = x + w - (compact ? 11 : 14);
      drawText(ctx, compact ? `×${comboCount}` : `COMBO ×${comboCount}`, bx, pwrY, compact ? 9 : 10, PALETTE.cyan, { align: 'right', weight: 800, tracking: 0.5 });
      const barW = compact ? 22 : 48;
      const barX = bx - barW;
      const barY = pwrY + (compact ? 4 : 4.5);
      ctx.fillStyle = 'rgba(94, 234, 212, 0.18)';
      ctx.fillRect(barX, barY, barW, 2);
      ctx.fillStyle = PALETTE.cyan;
      ctx.fillRect(barX, barY, barW * clamp((p.comboTimer || 0) / COMBO_WINDOW, 0, 1), 2);
    }

    // Status line
    const statusY = y + h - (compact ? 10 : 11);
    let status = '';
    let statusColor = PALETTE.dim;
    if (eliminated) { status = 'ELIMINATED'; statusColor = PALETTE.rose; }
    else if ((p.shieldTimer || 0) > 0) { status = `SHIELD ${Math.ceil(p.shieldTimer)}s`; statusColor = PALETTE.cyan; }
    else if ((p.invincible || 0) > 0 && p.alive) { status = 'SPAWN SHIELD'; statusColor = PALETTE.muted; }
    else if (!p.alive && p.respawnTimer > 0) { status = `RESPAWN ${Math.max(0, p.respawnTimer).toFixed(1)}s`; statusColor = PALETTE.amber; }
    else if (p.alive && G.mode === 2) { status = 'IN THE FIGHT'; statusColor = PALETTE.dim; }
    if (status) drawText(ctx, status, tx, statusY, compact ? 7.5 : 8.5, statusColor, { weight: 700, tracking: 0.9 });
  }

  function drawPill(x, y, text, color) {
    const w = text.length * 6.3 + 12;
    fillRR(ctx, x, y, w, 16, 8, 'rgba(9, 20, 34, 0.9)');
    strokeRR(ctx, x + 0.5, y + 0.5, w - 1, 15, 7.5, color, 1);
    drawText(ctx, text, x + w / 2, y + 8, 8.5, color, { align: 'center', baseline: 'middle', weight: 800, tracking: 0.5 });
    return w;
  }

  function drawHostilesPanel(x, y, w, h) {
    fillRR(ctx, x, y, w, h, 8, 'rgba(13, 26, 45, 0.92)');
    strokeRR(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 8, '#223650', 1);
    const left = x + 14;
    drawText(ctx, 'HOSTILES', left, y + 22, 9.5, PALETTE.muted, { tracking: 2, weight: 800 });
    const remaining = G.state === 'title' ? 20 : remainingEnemies();
    drawText(ctx, pad(remaining, 2), left, y + 54, 30, remaining > 0 ? PALETTE.amber : PALETTE.cyan, { weight: 900, font: 'display', tracking: 1.5 });
    drawText(ctx, '/ 20', left + 50, y + 53, 12, PALETTE.dim, { weight: 700 });
    drawText(ctx, 'TO CLEAR', x + w - 14, y + 53, 8, PALETTE.dim, { align: 'right', tracking: 1.1 });

    // 20 tank pips (5 columns x 4 rows)
    const cols = 5;
    const rows = 4;
    const cellW = 28;
    const rowH = h > 178 ? 19 : 17;
    const gridX = x + (w - cols * cellW) / 2 + cellW / 2;
    const gridTop = y + (h > 178 ? 74 : 65);
    for (let i = 0; i < 20; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const px = gridX + col * cellW;
      const py = gridTop + row * rowH;
      const alive = i < remaining;
      drawMiniTank(ctx, px, py, alive ? (i % 5 === 4 ? PALETTE.gold : PALETTE.amber) : 'rgba(55, 78, 107, 0.62)', 0.9);
    }

    // Field effect pills
    const pillY = y + h - 25;
    let px = left;
    if (G.freezeTimer > 0) px += drawPill(px, pillY, `FREEZE ${Math.ceil(G.freezeTimer)}s`, PALETTE.violet) + 6;
    if (G.shovelTimer > 0) px += drawPill(px, pillY, `FORTIFY ${Math.ceil(G.shovelTimer)}s`, PALETTE.amber) + 6;
    if (G.freezeTimer <= 0 && G.shovelTimer <= 0) {
      drawText(ctx, G.state === 'paused' ? 'PAUSED' : 'NO FIELD EFFECTS', left, pillY + 10, 8.5, PALETTE.dim, { tracking: 1.1 });
    }
  }

  function drawHUD() {
    const { x, y, w, h } = HUD;
    ctx.save();
    fillRR(ctx, x - 6, y - 7, w + 12, h + 14, 12, '#08101c');
    strokeRR(ctx, x - 5.5, y - 6.5, w + 11, h + 13, 12, '#253a57', 1.5);
    fillRR(ctx, x, y, w, h, 9, '#0b1424');
    strokeRR(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 9, 'rgba(34, 53, 80, 0.9)', 1);

    const hx = x + 18;
    const hw = w - 36;

    // Stage header
    drawText(ctx, 'SECTOR', hx, y + 32, 9.5, PALETTE.muted, { tracking: 2.2, weight: 800 });
    drawText(ctx, pad(G.stageIndex + 1, 2), hx, y + 68, 37, PALETTE.gold, { weight: 900, font: 'display', tracking: 1.6 });
    drawText(ctx, `/ ${pad(LEVELS.length, 2)}`, hx + 61, y + 66, 13, PALETTE.dim, { weight: 700 });

    // Sector pips on right
    for (let i = 0; i < LEVELS.length; i++) {
      const px = x + w - 22 - (LEVELS.length - 1 - i) * 12;
      const active = i <= G.stageIndex;
      fillRR(ctx, px - 4, y + 24, 8, 8, 2, active ? (i === G.stageIndex ? PALETTE.amber : PALETTE.amberDeep) : '#263750');
    }
    drawText(ctx, (LEVELS[G.stageIndex]?.name || '').toUpperCase(), hx, y + 89, 11, PALETTE.text, { weight: 700, tracking: 0.7 });
    line(ctx, hx, y + 100, hx + hw, y + 100, 'rgba(56, 82, 118, 0.72)', 1);

    // Player cards
    const cardsY = y + 112;
    const cardH = G.mode === 1 ? 158 : 166;
    if (G.mode === 1) {
      const p = G.players[0] || placeholderPlayer(0);
      drawPlayerCard(p, hx, cardsY, hw, cardH, false);
    } else {
      const gap = 8;
      const cw = (hw - gap) / 2;
      for (let i = 0; i < 2; i++) {
        const p = G.players[i] || placeholderPlayer(i);
        drawPlayerCard(p, hx + i * (cw + gap), cardsY, cw, cardH, true);
      }
    }

    // Hostiles
    const hostilesY = cardsY + cardH + 10;
    const hostilesH = G.mode === 1 ? 184 : 172;
    drawHostilesPanel(hx, hostilesY, hw, hostilesH);

    // Footer inside HUD
    const footY = hostilesY + hostilesH + 21;
    drawText(ctx, 'HIGH SCORE', hx, footY, 9, PALETTE.muted, { tracking: 2, weight: 800 });
    const best = Math.max(G.highScore || 0, G.scores[0] || 0, G.scores[1] || 0);
    drawText(ctx, formatScore(best), hx + hw, footY + 1, 13, PALETTE.gold, { align: 'right', weight: 800, tracking: 1.2 });
    line(ctx, hx, footY + 12, hx + hw, footY + 12, 'rgba(56, 82, 118, 0.5)', 1);

    const tipY = footY + 29;
    drawText(ctx, 'MOVE', hx, tipY, 8, PALETTE.dim, { tracking: 1.2 });
    drawText(ctx, 'ARROWS / WASD', hx + 44, tipY, 9, PALETTE.muted);
    drawText(ctx, 'FIRE', hx, tipY + 16, 8, PALETTE.dim, { tracking: 1.2 });
    drawText(ctx, 'SPACE / F', hx + 44, tipY + 16, 9, PALETTE.muted);
    drawText(ctx, 'P PAUSE · T TITLE · H STRATEGY · M SOUND', hx, tipY + 32, 8.2, PALETTE.dim, { tracking: 0.4 });
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // Overlays (title / intros / end screens)
  // ---------------------------------------------------------------------------
  function drawKeyCap(text, x, y, color, width = null, light = false) {
    const w = width || (text.length * 7.2 + 14);
    if (light) {
      fillRR(ctx, x, y, w, 20, 4, 'rgba(255, 248, 222, 0.88)');
      strokeRR(ctx, x + 0.5, y + 0.5, w - 1, 19, 4, 'rgba(93, 52, 7, 0.55)', 1);
    } else {
      fillRR(ctx, x, y, w, 20, 4, 'rgba(9, 18, 32, 0.8)');
      strokeRR(ctx, x + 0.5, y + 0.5, w - 1, 19, 4, color, 1);
    }
    drawText(ctx, text, x + w / 2, y + 10.5, 9.5, light ? '#3d2404' : color, { align: 'center', baseline: 'middle', weight: 800, tracking: 0.8 });
    return w;
  }

  function drawOverlayTitle() {
    ctx.save();
    ctx.fillStyle = 'rgba(4, 8, 15, 0.78)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Vignette
    const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 140, VIEW_W / 2, VIEW_H / 2, 620);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    const P = TITLE_PANEL;
    fillRR(ctx, P.x, P.y, P.w, P.h, 20, 'rgba(9, 17, 31, 0.95)');
    strokeRR(ctx, P.x + 0.5, P.y + 0.5, P.w - 1, P.h - 1, 20, '#35506f', 1.5);
    strokeRR(ctx, P.x + 7.5, P.y + 7.5, P.w - 15, P.h - 15, 14, 'rgba(251, 191, 36, 0.16)', 1);

    // corner brackets
    ctx.strokeStyle = PALETTE.amber;
    ctx.lineWidth = 2.4;
    ctx.globalAlpha = 0.9;
    const cx0 = P.x + 16, cy0 = P.y + 16, cx1 = P.x + P.w - 16, cy1 = P.y + P.h - 16;
    ctx.beginPath();
    ctx.moveTo(cx0, cy0 + 22); ctx.lineTo(cx0, cy0); ctx.lineTo(cx0 + 22, cy0);
    ctx.moveTo(cx1, cy0 + 22); ctx.lineTo(cx1, cy0); ctx.lineTo(cx1 - 22, cy0);
    ctx.moveTo(cx0, cy1 - 22); ctx.lineTo(cx0, cy1); ctx.lineTo(cx0 + 22, cy1);
    ctx.moveTo(cx1, cy1 - 22); ctx.lineTo(cx1, cy1); ctx.lineTo(cx1 - 22, cy1);
    ctx.stroke();
    ctx.globalAlpha = 1;

    const cx = VIEW_W / 2;
    drawText(ctx, 'ARCADE DEFENSE  //  1–2 PLAYERS', cx, P.y + 38, 10.5, PALETTE.cyan, { align: 'center', tracking: 3, weight: 800 });
    drawText(ctx, 'STEEL BASTION', cx, P.y + 104, 62, PALETTE.gold, {
      align: 'center', weight: 900, font: 'display', tracking: 3,
      stroke: '#7a3f09', lineWidth: 7,
    });
    drawText(ctx, 'STEEL BASTION', cx, P.y + 104, 62, PALETTE.gold, { align: 'center', weight: 900, font: 'display', tracking: 3 });
    drawText(ctx, 'A top-down tank battle inspired by the 8-bit arcade classic', cx, P.y + 130, 12.5, PALETTE.muted, { align: 'center', tracking: 0.5 });

    // High score badge
    const hsText = `HIGH SCORE  ${formatScore(G.highScore)}`;
    const hsW = 204;
    fillRR(ctx, cx - hsW / 2, P.y + 144, hsW, 24, 12, 'rgba(8, 19, 33, 0.92)');
    strokeRR(ctx, cx - hsW / 2 + 0.5, P.y + 144.5, hsW - 1, 23, 11.5, 'rgba(251, 191, 36, 0.35)', 1);
    drawStar(ctx, cx - hsW / 2 + 16, P.y + 156, 4.2, PALETTE.amber);
    drawText(ctx, hsText, cx + 4, P.y + 160, 10.5, PALETTE.gold, { align: 'center', tracking: 1.3, weight: 800 });
    drawStar(ctx, cx + hsW / 2 - 16, P.y + 156, 4.2, PALETTE.amber);

    // Starting sector picker
    drawText(ctx, 'CHOOSE STARTING SECTOR   ·   ← / →', cx, P.y + 190, 9, PALETTE.cyan, { align: 'center', tracking: 2.2, weight: 800 });
    for (let i = 0; i < TITLE_SCENE_RECTS.length; i++) {
      const r = TITLE_SCENE_RECTS[i];
      const selected = G.titleStage === i;
      const lvl = LEVELS[i];
      fillRR(ctx, r.x, r.y, r.w, r.h, 9, selected ? 'rgba(251, 191, 36, 0.14)' : 'rgba(10, 21, 37, 0.92)');
      strokeRR(ctx, r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1, 9, selected ? 'rgba(251, 191, 36, 0.95)' : '#2a405d', selected ? 1.8 : 1);
      if (selected) fillRR(ctx, r.x, r.y + 8, 3, r.h - 16, 2, PALETTE.amber);
      drawText(ctx, pad(i + 1, 2), r.x + 14, r.y + 25, 20, selected ? PALETTE.gold : PALETTE.muted, { weight: 900, font: 'display', tracking: 1 });
      drawStar(ctx, r.x + r.w - 17, r.y + 17, 4.4, selected ? PALETTE.amber : 'rgba(96, 116, 146, 0.65)', selected);
      drawText(ctx, (lvl.name || '').toUpperCase(), r.x + 13, r.y + 44, 8.4, selected ? PALETTE.text : '#c4d3e8', { weight: 800, tracking: 0.4 });
      drawText(ctx, (lvl.tagline || '').toUpperCase(), r.x + 13, r.y + 57, 7, selected ? PALETTE.amber : '#6e84a2', { weight: 700, tracking: 0.8 });
    }

    // Menu buttons (canvas hit targets share TITLE_RECTS)
    const one = TITLE_RECTS.one;
    fillRR(ctx, one.x, one.y, one.w, one.h, 9, 'rgba(251, 191, 36, 0.95)');
    strokeRR(ctx, one.x + 1, one.y + 1, one.w - 2, one.h - 2, 8, '#fff0bd', 1.4);
    drawText(ctx, '1 PLAYER', cx, one.y + one.h / 2 + 1, 22, '#221504', { align: 'center', baseline: 'middle', weight: 900, font: 'display', tracking: 1.5 });
    drawKeyCap('ENTER', one.x + one.w - 72, one.y + 16, '#4c3008', 58, true);

    const two = TITLE_RECTS.two;
    fillRR(ctx, two.x, two.y, two.w, two.h, 9, 'rgba(13, 34, 42, 0.9)');
    strokeRR(ctx, two.x + 0.5, two.y + 0.5, two.w - 1, two.h - 1, 8, 'rgba(94, 234, 212, 0.72)', 1.4);
    drawText(ctx, '2 PLAYERS — CO-OP', cx, two.y + two.h / 2 + 1, 17, PALETTE.cyan, { align: 'center', baseline: 'middle', weight: 800, tracking: 1.1 });
    drawKeyCap('2', two.x + two.w - 38, two.y + 12, PALETTE.cyan, 24);

    drawText(ctx, 'Defend the eagle. Clear 20 hostiles per sector. Survive through Sector 04.', cx, P.y + 408, 10.5, PALETTE.muted, { align: 'center', tracking: 0.4 });
    drawText(ctx, '← / → PICK SECTOR  ·  ARROWS + SPACE  ·  WASD + F  ·  H STRATEGY  ·  P PAUSE  ·  T TITLE  ·  M SOUND', cx, P.y + 429, 8.4, PALETTE.dim, { align: 'center', tracking: 0.7 });
    drawText(ctx, '7 POWER-UPS   ·   BRICK / STEEL / WATER / ICE / FOREST   ·   NO ASSETS, NO NETWORK', cx, P.y + 449, 8.5, 'rgba(111, 137, 171, 0.9)', { align: 'center', tracking: 1.1 });
    ctx.restore();
  }

  function drawFieldBanner(title, sub, kicker, accent = PALETTE.gold) {
    // Dim the battlefield only; HUD stays readable.
    ctx.save();
    ctx.beginPath();
    ctx.rect(FIELD_X, FIELD_Y, WORLD, WORLD);
    ctx.clip();
    ctx.fillStyle = 'rgba(4, 8, 15, 0.62)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const px = 136;
    const py = 230;
    const pw = 480;
    const ph = 170;
    fillRR(ctx, px, py, pw, ph, 14, 'rgba(9, 17, 31, 0.96)');
    strokeRR(ctx, px + 0.5, py + 0.5, pw - 1, ph - 1, 14, '#365473', 1.5);
    strokeRR(ctx, px + 6.5, py + 6.5, pw - 13, ph - 13, 10, 'rgba(251, 191, 36, 0.22)', 1);
    const cx = FIELD_X + WORLD / 2;
    drawText(ctx, kicker, cx, py + 38, 9.5, PALETTE.muted, { align: 'center', tracking: 2.8, weight: 800 });
    drawText(ctx, title, cx, py + 88, 41, accent, { align: 'center', weight: 900, font: 'display', tracking: 2, stroke: 'rgba(42, 24, 4, 0.8)', lineWidth: 4 });
    drawText(ctx, title, cx, py + 88, 41, accent, { align: 'center', weight: 900, font: 'display', tracking: 2 });
    drawText(ctx, sub, cx, py + 121, 12, PALETTE.text, { align: 'center', tracking: 0.4 });
    const dots = '◆ ◆ ◆';
    drawText(ctx, dots, cx, py + 146, 8.5, PALETTE.amberDeep, { align: 'center', tracking: 3 });
    ctx.restore();
  }

  function drawOverlayPaused() {
    ctx.save();
    ctx.fillStyle = 'rgba(4, 8, 15, 0.72)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const pw = 370, ph = 150;
    const px = (VIEW_W - pw) / 2, py = (VIEW_H - ph) / 2;
    fillRR(ctx, px, py, pw, ph, 14, 'rgba(9, 17, 31, 0.97)');
    strokeRR(ctx, px + 0.5, py + 0.5, pw - 1, ph - 1, 14, '#365473', 1.5);
    drawText(ctx, 'PAUSED', VIEW_W / 2, py + 68, 38, PALETTE.gold, { align: 'center', weight: 900, font: 'display', tracking: 3 });
    drawText(ctx, 'P / ESC RESUME   ·   H STRATEGY   ·   T TITLE', VIEW_W / 2, py + 105, 10, PALETTE.muted, { align: 'center', tracking: 1.8 });
    ctx.restore();
  }

  function drawScoreSummary(x, y, w) {
    const rows = G.mode === 1 ? 1 : 2;
    for (let i = 0; i < rows; i++) {
      const accent = i === 0 ? PALETTE.p1 : PALETTE.p2;
      const yy = y + i * 46;
      fillRR(ctx, x, yy, w, 38, 7, 'rgba(13, 26, 45, 0.86)');
      strokeRR(ctx, x + 0.5, yy + 0.5, w - 1, 37, 7, '#243a57', 1);
      drawText(ctx, `P${i + 1}`, x + 14, yy + 24, 11, accent, { weight: 800, tracking: 1.1 });
      drawText(ctx, `TANKS ×${G.lives[i]}`, x + w - 14, yy + 24, 9.5, PALETTE.muted, { align: 'right', tracking: 0.7 });
      drawText(ctx, formatScore(G.scores[i] || 0), x + w / 2 + 16, yy + 26, 23, PALETTE.text, { align: 'center', weight: 800, font: 'display', tracking: 1.3 });
    }
    return rows * 46;
  }

  function drawOverlayEnd(kind) {
    const victory = kind === 'victory';
    ctx.save();
    ctx.fillStyle = 'rgba(4, 8, 15, 0.8)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 150, VIEW_W / 2, VIEW_H / 2, 640);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    const pw = 520, ph = 410;
    const px = (VIEW_W - pw) / 2, py = (VIEW_H - ph) / 2;
    fillRR(ctx, px, py, pw, ph, 16, 'rgba(9, 17, 31, 0.97)');
    strokeRR(ctx, px + 0.5, py + 0.5, pw - 1, ph - 1, 16, victory ? 'rgba(94, 234, 212, 0.55)' : 'rgba(251, 113, 133, 0.55)', 1.6);
    strokeRR(ctx, px + 7.5, py + 7.5, pw - 15, ph - 15, 11, victory ? 'rgba(94, 234, 212, 0.12)' : 'rgba(251, 113, 133, 0.12)', 1);
    const cx = VIEW_W / 2;
    const accent = victory ? PALETTE.cyan : PALETTE.rose;

    drawText(ctx, victory ? 'ALL SECTORS SECURED' : 'MISSION FAILED', cx, py + 40, 10, accent, { align: 'center', tracking: 2.8, weight: 800 });
    drawText(ctx, victory ? 'MISSION COMPLETE' : 'GAME OVER', cx, py + 90, 42, victory ? PALETTE.gold : PALETTE.rose, {
      align: 'center', weight: 900, font: 'display', tracking: 2, stroke: victory ? 'rgba(70, 44, 6, 0.9)' : 'rgba(64, 12, 22, 0.9)', lineWidth: 5,
    });
    drawText(ctx, victory ? 'MISSION COMPLETE' : 'GAME OVER', cx, py + 90, 42, victory ? PALETTE.gold : PALETTE.rose, { align: 'center', weight: 900, font: 'display', tracking: 2 });

    let reason = '';
    if (victory) reason = G.mode === 2 ? 'The eagle held. Both commanders brought the perimeter home.' : 'The eagle held. The outer sectors are quiet again.';
    else if (G.gameOverReason === 'base') reason = 'The eagle has fallen. The brickwork could not hold.';
    else reason = 'All tanks lost. The siege rolls on.';
    drawText(ctx, reason, cx, py + 122, 11.5, PALETTE.muted, { align: 'center', tracking: 0.3 });

    const summaryY = py + 148;
    drawScoreSummary(px + 60, summaryY, pw - 120);

    const hsY = summaryY + (G.mode === 1 ? 58 : 104);
    drawText(ctx, 'HIGH SCORE', px + 60, hsY, 9, PALETTE.muted, { tracking: 2, weight: 800 });
    drawText(ctx, formatScore(Math.max(G.highScore, G.scores[0], G.scores[1])), px + pw - 60, hsY + 1, 17, PALETTE.gold, { align: 'right', weight: 800, font: 'display', tracking: 1.4 });
    if (G.newHighScore) {
      drawText(ctx, '★ NEW HIGH SCORE ★', cx, hsY + 27, 10.5, PALETTE.gold, { align: 'center', tracking: 1.8, weight: 800 });
    }

    fillRR(ctx, cx - 162, py + ph - 76, 324, 42, 9, victory ? 'rgba(20, 64, 60, 0.75)' : 'rgba(52, 22, 32, 0.8)');
    strokeRR(ctx, cx - 161.5, py + ph - 75.5, 323, 41, 9, accent, 1.2);
    drawText(ctx, `ENTER / TAP TO PLAY AGAIN`, cx, py + ph - 50, 11.5, PALETTE.text, { align: 'center', weight: 800, tracking: 1.3 });
    drawText(ctx, '1 → SOLO   ·   2 → CO-OP   ·   T → TITLE', cx, py + ph - 21, 8.5, PALETTE.dim, { align: 'center', tracking: 1.4 });
    ctx.restore();
  }

  function drawOverlay() {
    if (G.state === 'title') drawOverlayTitle();
    else if (G.state === 'stageIntro') {
      const lvl = LEVELS[G.stageIndex];
      drawFieldBanner(`SECTOR ${pad(G.stageIndex + 1, 2)}`, `${lvl.name}  ·  20 hostiles incoming`, 'GET READY — DEFEND THE EAGLE', PALETTE.gold);
    } else if (G.state === 'stageClear') {
      const last = G.stageIndex + 1 >= LEVELS.length;
      drawFieldBanner(last ? 'FINAL SECTOR CLEAR' : 'SECTOR CLEAR', `+500 bonus  ·  ${last ? 'the siege is nearly broken' : 'advance to the next sector'}`, 'OUTSTANDING', PALETTE.cyan);
    } else if (G.state === 'paused') drawOverlayPaused();
    else if (G.state === 'gameover') drawOverlayEnd('gameover');
    else if (G.state === 'victory') drawOverlayEnd('victory');
  }

  // ---------------------------------------------------------------------------
  // Master render
  // ---------------------------------------------------------------------------
  function drawBackdrop() {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, '#09111e');
    g.addColorStop(0.55, '#070c15');
    g.addColorStop(1, '#05090f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // faint dotted texture
    ctx.fillStyle = 'rgba(160, 195, 235, 0.035)';
    for (let y = 12; y < VIEW_H; y += 24) {
      for (let x = 12; x < VIEW_W; x += 24) ctx.fillRect(x, y, 1, 1);
    }
  }

  function render() {
    drawBackdrop();
    const shakeX = G.shake > 0 && !reduceMotion ? (Math.random() * 2 - 1) * G.shake * 0.45 : 0;
    const shakeY = G.shake > 0 && !reduceMotion ? (Math.random() * 2 - 1) * G.shake * 0.45 : 0;
    ctx.save();
    ctx.translate(shakeX, shakeY);
    drawField();
    drawHUD();
    ctx.restore();
    drawOverlay();
  }

  // ---------------------------------------------------------------------------
  // DOM buttons / touch controls
  // ---------------------------------------------------------------------------
  const btnStart1 = document.querySelector('[data-action="start1"]');
  const btnStart2 = document.querySelector('[data-action="start2"]');
  const btnPause = document.querySelector('[data-action="pause"]');
  const btnMute = document.querySelector('[data-action="mute"]');
  const btnTitle = document.querySelector('[data-action="title"]');
  const btnStrategy = document.querySelector('[data-action="strategy"]');
  const strategyDialog = document.getElementById('strategyDialog');
  const touchControls = document.querySelector('.touch-controls');

  function updateButtons() {
    const onMenu = G.state === 'title' || G.state === 'gameover' || G.state === 'victory';
    if (btnStart1) btnStart1.disabled = !onMenu;
    if (btnStart2) btnStart2.disabled = !onMenu;
    if (btnPause) {
      btnPause.disabled = !(G.state === 'playing' || G.state === 'paused');
      btnPause.setAttribute('aria-pressed', String(G.state === 'paused'));
      const label = btnPause.querySelector('.btn-label');
      if (label) label.textContent = G.state === 'paused' ? 'Resume' : 'Pause';
    }
    if (btnMute) {
      btnMute.setAttribute('aria-pressed', String(G.muted));
      const label = btnMute.querySelector('.btn-label');
      if (label) label.textContent = G.muted ? 'Sound: Off' : 'Sound: On';
    }
    if (btnTitle) btnTitle.disabled = G.state === 'title';
    if (btnStrategy) btnStrategy.setAttribute('aria-pressed', String(G.strategyOpen));
    if (touchControls) {
      touchControls.classList.toggle('is-idle', !['playing', 'stageIntro', 'stageClear'].includes(G.state));
    }
  }

  function bindControls() {
    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', () => clearInputs());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        clearInputs();
        if (G.state === 'playing' && !G.strategyOpen) togglePause();
      }
    });

    canvas.addEventListener('pointerdown', onCanvasPointerDown, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    if (btnStart1) btnStart1.addEventListener('click', () => { ensureAudio(); startGame(1, G.titleStage); });
    if (btnStart2) btnStart2.addEventListener('click', () => { ensureAudio(); startGame(2, G.titleStage); });
    if (btnPause) btnPause.addEventListener('click', () => { ensureAudio(); togglePause(); });
    if (btnMute) btnMute.addEventListener('click', () => { ensureAudio(); toggleMute(); });
    if (btnTitle) btnTitle.addEventListener('click', () => { ensureAudio(); returnToTitle(); });
    if (btnStrategy) btnStrategy.addEventListener('click', () => { ensureAudio(); toggleStrategy(); });
    if (strategyDialog) {
      strategyDialog.addEventListener('close', () => { G.strategyOpen = false; updateButtons(); });
      strategyDialog.addEventListener('cancel', (e) => { e.preventDefault(); closeStrategy(); });
      strategyDialog.addEventListener('click', (e) => { if (e.target === strategyDialog) closeStrategy(); });
      strategyDialog.querySelectorAll('[data-close-strategy]').forEach((el) => {
        el.addEventListener('click', (e) => { e.preventDefault(); closeStrategy(); });
      });
    }

    // Touch D-pad
    document.querySelectorAll('[data-dir]').forEach((btn) => {
      const dir = btn.dataset.dir;
      const press = (e) => {
        e.preventDefault();
        ensureAudio();
        touch.dir = dir;
        btn.classList.add('pressed');
      };
      const release = (e) => {
        if (e) e.preventDefault();
        if (touch.dir === dir) touch.dir = null;
        btn.classList.remove('pressed');
      };
      btn.addEventListener('pointerdown', press, { passive: false });
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('pointerleave', release);
      btn.addEventListener('lostpointercapture', release);
    });

    document.querySelectorAll('[data-touch-fire]').forEach((btn) => {
      const press = (e) => {
        e.preventDefault();
        ensureAudio();
        touch.fire = true;
        btn.classList.add('pressed');
      };
      const release = (e) => {
        if (e) e.preventDefault();
        touch.fire = false;
        btn.classList.remove('pressed');
      };
      btn.addEventListener('pointerdown', press, { passive: false });
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('pointerleave', release);
      btn.addEventListener('lostpointercapture', release);
    });
  }

  // ---------------------------------------------------------------------------
  // Boot
  // ---------------------------------------------------------------------------
  function init() {
    loadHighScore();
    // Title scene previews the currently selected starting sector behind the menu.
    G.mode = 1;
    G.titleStage = 0;
    G.startStage = 0;
    G.stageIndex = G.titleStage;
    G.players = [];
    G.grid = compileLevel(LEVELS[G.titleStage].map);
    G.baseAlive = true;
    G.terrainDirty = true;
    G.scores = [0, 0];
    G.lives = [STARTING_LIVES, STARTING_LIVES];
    G.state = 'title';
    bindControls();
    updateButtons();
    saveHighScore();

    // Fixed 60 Hz simulation: rendering can run at 60/120/144/240 Hz while the
    // game world advances at the same real-time pace on every machine.
    const STEP = 1 / 60;
    let last = performance.now();
    let accumulator = 0;
    function frame(now) {
      const elapsed = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      accumulator += elapsed;
      let steps = 0;
      while (accumulator >= STEP && steps < 6) {
        update(STEP);
        accumulator -= STEP;
        steps += 1;
      }
      if (accumulator > STEP * 2) accumulator = STEP;
      render();
      window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }

  // Expose a small read-only-ish debug handle for automated smoke checks.
  window.__steelBastion = {
    state: () => G.state,
    snapshot: () => ({
      state: G.state, mode: G.mode, stage: G.stageIndex + 1,
      startStage: G.startStage + 1, titleStage: G.titleStage + 1,
      scores: [...G.scores], lives: [...G.lives],
      enemies: G.enemies.length, markers: G.markers.length, pending: G.spawnQueue.length,
      players: G.players.map((p) => ({ x: p.x, y: p.y, dir: p.dir, alive: p.alive, star: p.star, shield: p.shieldTimer, combo: p.combo || 0, comboTimer: p.comboTimer || 0 })),
      bullets: G.bullets.length, powerups: G.powerups.length, baseAlive: G.baseAlive,
      freeze: G.freezeTimer, fortify: G.shovelTimer, highScore: G.highScore,
      tuning: { ...G.tuning }, maxActive: G.maxActive,
      bonusPending: G.spawnQueue.filter((item) => item.isBonus).length,
      baseWalls: G.grid ? BASE_WALL_CELLS.reduce((n, [r, c]) => n + (G.grid[r][c] === T.BRICK || G.grid[r][c] === T.STEEL ? 1 : 0), 0) : 0,
      strategyOpen: G.strategyOpen,
      queue: G.spawnQueue.map((item) => item.type),
    }),
    start: (mode = 1, stage = G.titleStage) => startGame(mode, stage),
    selectStage: (index) => setTitleStage(index),
    title: () => returnToTitle(),
    skipIntro: () => { if (G.state === 'stageIntro') { G.state = 'playing'; updateButtons(); } },
    winStage: () => { if (G.state === 'playing') { G.spawnQueue = []; G.markers = []; G.enemies = []; stageClear(); } },
    damageBase: () => hitBase(),
    // Deterministic checks for QA: never triggered by normal gameplay.
    grantPowerup: (type) => { const p = G.players[0]; if (p) takePowerup(p, { type }); },
    spawnEnemyAt: (type = 'basic', x = 300, y = 210, isBonus = false) => {
      const e = createEnemy({ x, y, type, isBonus });
      e.aiTimer = 8; e.fireTimer = 8;
      G.enemies.push(e);
      return { x: e.x, y: e.y, type: e.type, speed: e.speed, hp: e.hp, bulletSpeed: e.bulletSpeed, fireDelay: e.fireDelay };
    },
    defeatFirstEnemy: () => {
      const e = G.enemies.find((item) => item.alive);
      if (!e) return null;
      const before = G.scores[0];
      killEnemy(e, G.players[0]);
      return { type: e.type, isBonus: e.isBonus, gained: G.scores[0] - before, powerups: G.powerups.length };
    },
    hurtPlayer: () => {
      const p = G.players[0];
      if (!p || !p.alive) return null;
      p.invincible = 0; p.shieldTimer = 0;
      hitPlayer(p);
      return { lives: G.lives[0], alive: p.alive, state: G.state };
    },
    breakBaseWall: () => {
      for (const [r, c] of BASE_WALL_CELLS) {
        if (G.grid[r][c] === T.BRICK) {
          G.grid[r][c] = T.EMPTY;
          G.terrainDirty = true;
          return true;
        }
      }
      return false;
    },
  };

  init();
})();
