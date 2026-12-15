import { loadCharacterSprite, drawCharacterFrame } from './sprites.js';

const WORLD = Object.freeze({ width: 960, height: 540 });
const TOTAL_PIECES = 6;
const SAVE_KEY = 'ourPinkWorld.phase1.v2';
const PLAYER_RADIUS = 10;
const ROUTE = [
  { x: 330, y: 135 }, // sala
  { x: 350, y: 215 }, // porta entre sala e cozinha
  { x: 475, y: 215 }, // entrada da cozinha
  { x: 820, y: 215 }, // canto da cozinha
  { x: 650, y: 215 }, // porta para o ateliê
  { x: 650, y: 360 }  // ateliê
];
const HIDE_SPOT = { x: 465, y: 365 };
const WALLS = [
  { x: 398, y: 40, w: 16, h: 130 },
  { x: 398, y: 246, w: 16, h: 84 },
  { x: 398, y: 400, w: 16, h: 100 },
  { x: 40, y: 270, w: 117, h: 16 },
  { x: 262, y: 270, w: 320, h: 16 },
  { x: 692, y: 270, w: 228, h: 16 }
];
const FURNITURE = [
  // Colisores pequenos junto à base dos móveis: o personagem encosta no móvel,
  // mas não fica preso por uma caixa invisível do tamanho inteiro do desenho.
  { x: 104, y: 149, w: 130, h: 12 }, // base do sofá
  { x: 262, y: 199, w: 64, h: 9 },   // base da mesa de centro
  { x: 552, y: 166, w: 88, h: 12 },  // pernas da mesa da cozinha
  { x: 682, y: 112, w: 181, h: 12 }, // base dos armários/bancada
  { x: 445, y: 153, w: 47, h: 13 },  // base da geladeira
  { x: 91, y: 422, w: 143, h: 13 },  // base da cama
  { x: 294, y: 400, w: 48, h: 10 },  // pés do guarda-roupa
  { x: 769, y: 351, w: 113, h: 10 }, // base da estante
  { x: 514, y: 447, w: 99, h: 10 },  // pés da mesa de artesanato
  { x: 352, y: 107, w: 18, h: 10 },  // vaso da planta da sala
  { x: 862, y: 198, w: 17, h: 10 },  // vaso da planta da cozinha
  { x: 878, y: 478, w: 17, h: 10 },  // vaso do ateliê
  { x: 352, y: 190, w: 18, h: 9 },   // base da luminária
  { x: 361, y: 465, w: 15, h: 8 }   // brinquedo no quarto
];

const $ = (id) => document.getElementById(id);

export function createPhase1({ onBack, onSave } = {}) {
  const canvas = $('phase1-canvas');
  const ctx = canvas.getContext('2d');
  const intro = $('phase1-intro');
  const puzzleOverlay = $('puzzle-overlay');
  const cutsceneOverlay = $('phase1-cutscene');
  const controls = $('phase1-controls');
  const hint = $('phase1-hint');
  const counter = $('phase1-counter');
  const toast = $('phase1-toast');
  const puzzleBoard = $('puzzle-board');
  const puzzleTray = $('puzzle-tray');
  const puzzleConfirm = $('puzzle-confirm');
  const cutsceneText = $('cutscene-text');
  const cutsceneAdvance = $('cutscene-advance');
  const replayButton = $('phase1-replay');
  const cutsceneKicker = $('cutscene-kicker');

  let maluImage = null;
  let arthurImage = null;
  let animationFrame = 0;
  let previousTime = 0;
  let elapsed = 0;
  let running = false;
  let active = false;
  let selectedPuzzlePiece = null;
  let toastTimeout = null;
  let cutsceneStep = 0;
  let savedState = readState();
  const keys = new Set();
  const touchDirections = new Set();

  const state = createInitialState(savedState);

  function createInitialState(saved) {
    const fresh = {
      player: { x: 145, y: 245, direction: 'direita', frame: 0 },
      arthur: { x: ROUTE[0].x, y: ROUTE[0].y, direction: 'frente', frame: 0, routeIndex: 0, target: null, running: false, visible: true },
      chases: 0,
      drops: [],
      collected: [],
      completed: false,
      puzzleSolved: false,
      started: false
    };
    if (!saved || saved.version !== 2) return fresh;
    fresh.chases = clampNumber(saved.chases, 0, TOTAL_PIECES, 0);
    fresh.collected = Array.isArray(saved.collected)
      ? [...new Set(saved.collected.filter((n) => Number.isInteger(n) && n >= 0 && n < TOTAL_PIECES))]
      : [];
    fresh.drops = Array.isArray(saved.drops)
      ? saved.drops.filter((drop) => Number.isInteger(drop.id) && drop.id >= 0 && drop.id < TOTAL_PIECES)
          .map((drop) => ({ id: drop.id, x: clampNumber(drop.x, 45, 915, 145), y: clampNumber(drop.y, 45, 495, 215), collected: fresh.collected.includes(drop.id) }))
      : [];
    fresh.completed = Boolean(saved.completed);
    fresh.puzzleSolved = Boolean(saved.puzzleSolved);
    fresh.started = Boolean(saved.started || saved.chases > 0 || (Array.isArray(saved.collected) && saved.collected.length > 0) || saved.puzzleSolved || saved.completed);
    if (saved.player && typeof saved.player === 'object') {
      fresh.player.x = clampNumber(saved.player.x, 65, 895, fresh.player.x);
      fresh.player.y = clampNumber(saved.player.y, 65, 475, fresh.player.y);
      fresh.player.direction = ['frente', 'costas', 'esquerda', 'direita'].includes(saved.player.direction)
        ? saved.player.direction : 'direita';
    }
    if (fresh.completed) {
      fresh.chases = TOTAL_PIECES;
      fresh.collected = Array.from({ length: TOTAL_PIECES }, (_, i) => i);
      fresh.puzzleSolved = true;
      fresh.arthur.visible = false;
      fresh.drops = [];
    } else if (fresh.puzzleSolved) {
      fresh.chases = TOTAL_PIECES;
      fresh.collected = Array.from({ length: TOTAL_PIECES }, (_, i) => i);
      fresh.arthur.visible = false;
      fresh.drops = [];
    } else if (saved.arthur && typeof saved.arthur === 'object') {
      fresh.arthur.x = clampNumber(saved.arthur.x, 65, 895, fresh.arthur.x);
      fresh.arthur.y = clampNumber(saved.arthur.y, 65, 475, fresh.arthur.y);
      fresh.arthur.visible = saved.arthur.visible !== false && fresh.chases < TOTAL_PIECES;
      fresh.arthur.running = Boolean(saved.arthur.running && saved.arthur.target);
      fresh.arthur.target = fresh.arthur.running ? {
        x: clampNumber(saved.arthur.target.x, 65, 895, fresh.arthur.x),
        y: clampNumber(saved.arthur.target.y, 65, 475, fresh.arthur.y)
      } : null;
      fresh.arthur.routeIndex = clampNumber(saved.arthur.routeIndex, 0, TOTAL_PIECES - 1, fresh.chases);
    } else {
      const nextIndex = Math.min(fresh.chases, ROUTE.length - 1);
      fresh.arthur.x = ROUTE[nextIndex].x;
      fresh.arthur.y = ROUTE[nextIndex].y;
      fresh.arthur.routeIndex = nextIndex;
      fresh.arthur.visible = fresh.chases < TOTAL_PIECES;
    }
    return fresh;
  }

  function clampNumber(value, min, max, fallback) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(min, Math.min(max, number)) : fallback;
  }

  function readState() {
    try {
      const parsed = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      return parsed && parsed.version === 2 ? parsed : null;
    } catch (error) {
      console.warn('Não foi possível recuperar o progresso da Fase 1:', error);
      return null;
    }
  }

  function getSaveData() {
    return {
      version: 2,
      chases: state.chases,
      collected: [...state.collected],
      drops: state.drops.map(({ id, x, y }) => ({ id, x, y })),
      completed: state.completed,
      puzzleSolved: state.puzzleSolved,
      started: state.started,
      player: { x: state.player.x, y: state.player.y, direction: state.player.direction },
      arthur: {
        x: state.arthur.x,
        y: state.arthur.y,
        visible: state.arthur.visible,
        running: state.arthur.running,
        routeIndex: state.arthur.routeIndex,
        target: state.arthur.target ? { ...state.arthur.target } : null
      }
    };
  }

  function saveProgress(showToast = false) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(getSaveData()));
      if (typeof onSave === 'function') onSave(getSaveData());
      if (showToast) showMessage('Progresso salvo neste aparelho! ♡');
      return true;
    } catch (error) {
      console.error('Não foi possível salvar a Fase 1:', error);
      if (showToast) showMessage('Não consegui salvar. Confira o armazenamento do navegador.');
      return false;
    }
  }

  function setHint(message) {
    hint.textContent = message;
  }

  function showMessage(message) {
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => toast.classList.remove('is-visible'), 2200);
  }

  function updateCounter() {
    counter.textContent = `${state.collected.length}/${TOTAL_PIECES} PEÇAS`;
  }

  function start() {
    active = true;
    intro.hidden = state.started;
    puzzleOverlay.hidden = true;
    cutsceneOverlay.hidden = true;
    replayButton.hidden = true;
    if (state.completed) {
      intro.hidden = true;
      cutsceneOverlay.hidden = false;
      cutsceneStep = cutsceneLines.length;
      showCutsceneStep();
    } else if (state.puzzleSolved) {
      intro.hidden = true;
      cutsceneOverlay.hidden = false;
      cutsceneStep = 0;
      showCutsceneStep();
    } else if (state.collected.length === TOTAL_PIECES) {
      intro.hidden = true;
      window.setTimeout(openPuzzle, 0);
    }
    setHint(state.completed
      ? 'Esta lembrança já foi concluída. Você pode voltar às fases quando quiser. ♡'
      : 'Explore a casa e descubra por onde Arthur está espiando.');
    updateCounter();
    if (!running) draw();
    running = true;
    previousTime = 0;
    animationFrame = requestAnimationFrame(loop);
  }

  function stop() {
    active = false;
    running = false;
    cancelAnimationFrame(animationFrame);
    keys.clear();
    touchDirections.clear();
  }

  function loop(timestamp) {
    if (!running) return;
    const delta = previousTime ? Math.min((timestamp - previousTime) / 1000, 0.04) : 0;
    previousTime = timestamp;
    elapsed += delta;
    update(delta);
    draw();
    animationFrame = requestAnimationFrame(loop);
  }

  function directionFromVector(dx, dy) {
    if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'esquerda' : 'direita';
    return dy < 0 ? 'costas' : 'frente';
  }

  function isBlocked(x, y) {
    const radius = PLAYER_RADIUS;
    if (x < 48 + radius || x > 912 - radius || y < 46 + radius || y > 492 - radius) return true;
    const colliders = [...WALLS, ...FURNITURE];
    return colliders.some((rect) =>
      x + radius > rect.x && x - radius < rect.x + rect.w &&
      y + radius > rect.y && y - radius < rect.y + rect.h
    );
  }

  function update(delta) {
    if (!active || intro.hidden === false || !puzzleOverlay.hidden || !cutsceneOverlay.hidden) return;
    let dx = 0;
    let dy = 0;
    if (keys.has('ArrowLeft') || keys.has('a') || touchDirections.has('left')) dx -= 1;
    if (keys.has('ArrowRight') || keys.has('d') || touchDirections.has('right')) dx += 1;
    if (keys.has('ArrowUp') || keys.has('w') || touchDirections.has('up')) dy -= 1;
    if (keys.has('ArrowDown') || keys.has('s') || touchDirections.has('down')) dy += 1;

    if (dx || dy) {
      const length = Math.hypot(dx, dy);
      dx /= length;
      dy /= length;
      const speed = (keys.has('Shift') || touchDirections.has('run')) ? 225 : 165;
      const nextX = state.player.x + dx * speed * delta;
      const nextY = state.player.y + dy * speed * delta;
      if (!isBlocked(nextX, state.player.y)) state.player.x = nextX;
      if (!isBlocked(state.player.x, nextY)) state.player.y = nextY;
      state.player.direction = directionFromVector(dx, dy);
      state.player.frame = Math.floor(elapsed * 10) % 3;
    } else {
      state.player.frame = 0;
    }

    updateArthur(delta);
    updateCounter();
  }

  function updateArthur(delta) {
    const arthur = state.arthur;
    if (!arthur.visible) return;
    if (arthur.running && arthur.target) {
      const dx = arthur.target.x - arthur.x;
      const dy = arthur.target.y - arthur.y;
      const distance = Math.hypot(dx, dy);
      arthur.direction = directionFromVector(dx, dy);
      arthur.frame = Math.floor(elapsed * 13) % 3;
      const step = 260 * delta;
      if (distance <= step + 2) {
        arthur.x = arthur.target.x;
        arthur.y = arthur.target.y;
        arthur.running = false;
        arthur.target = null;
        arthur.frame = 0;
        if (state.chases >= TOTAL_PIECES) {
          arthur.visible = false;
          setHint('Ele se escondeu... mas deixou lembranças pelo caminho!');
        } else {
          setHint('Arthur parou novamente. Chegue perto para ver para onde ele vai correr!');
        }
      } else {
        arthur.x += (dx / distance) * step;
        arthur.y += (dy / distance) * step;
      }
      return;
    }

    if (state.chases < TOTAL_PIECES) {
      const distance = Math.hypot(state.player.x - arthur.x, state.player.y - arthur.y);
      if (distance < 76) triggerChase();
    }
  }

  function triggerChase() {
    const arthur = state.arthur;
    if (!arthur.visible || arthur.running || state.chases >= TOTAL_PIECES) return;
    const drop = { id: state.chases, x: arthur.x, y: arthur.y, collected: false };
    state.drops.push(drop);
    state.chases += 1;
    const next = state.chases < TOTAL_PIECES ? ROUTE[state.chases] : HIDE_SPOT;
    arthur.target = { x: next.x, y: next.y };
    arthur.running = true;
    setHint(`Arthur saiu correndo! Ele deixou alguma coisa para trás. ${state.chases} de ${TOTAL_PIECES} perseguições.`);
    saveProgress();
  }

  function handleInteract() {
    if (!active || !intro.hidden || !puzzleOverlay.hidden || !cutsceneOverlay.hidden) return;
    const available = state.drops
      .filter((drop) => !drop.collected)
      .map((drop) => ({ drop, distance: Math.hypot(state.player.x - drop.x, state.player.y - drop.y) }))
      .filter((entry) => entry.distance < 58)
      .sort((a, b) => a.distance - b.distance)[0];

    if (available) {
      available.drop.collected = true;
      if (!state.collected.includes(available.drop.id)) state.collected.push(available.drop.id);
      state.collected.sort((a, b) => a - b);
      updateCounter();
      saveProgress();
      if (state.collected.length === TOTAL_PIECES) {
        setHint('Você encontrou todas as peças! Hora de descobrir o segredo.');
        window.setTimeout(openPuzzle, 450);
      } else {
        setHint('Pedacinho encontrado! Continue procurando os outros.');
        showMessage(`Peça ${state.collected.length} de ${TOTAL_PIECES} encontrada! 🧩`);
      }
      return;
    }

    const distance = Math.hypot(state.player.x - state.arthur.x, state.player.y - state.arthur.y);
    if (state.arthur.visible && !state.arthur.running && distance < 100) {
      triggerChase();
      return;
    }
    showMessage('Chegue pertinho do que brilha e toque em INTERAGIR!');
  }

  function draw() {
    ctx.clearRect(0, 0, WORLD.width, WORLD.height);
    drawHouse();
    drawWorldEntities();
    drawVignette();
  }

  // Objetos, brilhos e personagens são desenhados pela posição dos pés.
  // Isso cria profundidade: Malu pode passar atrás da cama e à frente do tapete, por exemplo.
  function drawWorldEntities() {
    const entities = [
      { depth: 114, draw: () => drawPlant(345, 76) },
      { depth: 124, draw: () => drawCounter(670, 70, 205, 42) },
      { depth: 159, draw: () => drawSofa(92, 91) },
      { depth: 167, draw: () => drawFridge(440, 75) },
      { depth: 175, draw: () => drawKitchenTable(540, 124) },
      { depth: 200, draw: () => drawLamp(350, 150) },
      { depth: 208, draw: () => drawCoffeeTable(250, 177) },
      { depth: 208, draw: () => drawPlant(855, 170) },
      { depth: 358, draw: () => drawBookshelf(760, 310) },
      { depth: 407, draw: () => drawWardrobe(285, 335) },
      { depth: 440, draw: () => drawBed(80, 332) },
      { depth: 451, draw: () => drawCraftTable(505, 405) },
      { depth: 476, draw: () => drawToy(350, 440) },
      { depth: 488, draw: () => drawPlant(870, 450) }
    ];

    for (const drop of state.drops) {
      if (!drop.collected) entities.push({ depth: drop.y + 14, draw: () => drawDrop(drop) });
    }

    if (state.arthur.visible && arthurImage) {
      entities.push({ depth: state.arthur.y, draw: () => {
        if (!state.arthur.running) {
          state.arthur.direction = directionFromVector(state.player.x - state.arthur.x, state.player.y - state.arthur.y);
        }
        drawActorShadow(state.arthur.x, state.arthur.y);
        drawCharacterFrame(ctx, arthurImage, state.arthur.x - 36, state.arthur.y - 120, {
          direction: state.arthur.direction, variation: state.arthur.frame, scale: 0.5
        });
        if (!state.arthur.running) drawSpeechBubble(state.arthur.x, state.arthur.y - 117);
      }});
    }

    if (maluImage) {
      entities.push({ depth: state.player.y, draw: () => {
        drawActorShadow(state.player.x, state.player.y);
        drawCharacterFrame(ctx, maluImage, state.player.x - 36, state.player.y - 120, {
          direction: state.player.direction, variation: state.player.frame, scale: 0.5
        });
      }});
    }

    entities.sort((a, b) => a.depth - b.depth);
    entities.forEach((entity) => entity.draw());
  }

  function drawActorShadow(x, y) {
    ctx.fillStyle = 'rgba(93, 54, 72, 0.24)';
    ctx.beginPath();
    ctx.ellipse(x, y - 2, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function px(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function line(x1, y1, x2, y2, color, width = 2) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function label(text, x, y, color = '#94566e', size = 12) {
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px Trebuchet MS, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(text, x, y);
  }

  function drawHouse() {
    // Exterior em tom de madeira rosada.
    px(0, 0, 960, 540, '#9d6476');
    px(18, 18, 924, 504, '#724b58');
    px(28, 28, 904, 484, '#d6a77d');
    px(34, 34, 892, 472, '#e9c69d');

    // Piso de tábuas em quatro cômodos.
    drawWoodFloor(42, 42, 356, 228, '#dcae88', '#c98d79');
    drawCheckerFloor(414, 42, 504, 228);
    drawWoodFloor(42, 286, 356, 212, '#e2b994', '#c88d79');
    drawWoodFloor(414, 286, 504, 212, '#dcb18e', '#c98c7b');

    // Rodapés e paredes internas, preservando as passagens.
    WALLS.forEach((wall) => {
      px(wall.x - 3, wall.y + wall.h - 3, wall.w + 6, 7, '#8b5967');
      px(wall.x, wall.y, wall.w, wall.h, '#f6dfd0');
      px(wall.x + 4, wall.y + 3, wall.w - 8, wall.h - 5, '#d9959b');
      line(wall.x + 5, wall.y + 4, wall.x + wall.w - 5, wall.y + 4, '#fff0df', 2);
    });

    // Moldura externa e janelas.
    px(28, 28, 904, 8, '#9c5f6d'); px(28, 28, 8, 484, '#9c5f6d');
    px(924, 28, 8, 484, '#9c5f6d'); px(28, 504, 904, 8, '#9c5f6d');
    drawWindow(145, 35, 90, 12); drawWindow(705, 35, 90, 12);
    drawWindow(35, 360, 10, 70); drawWindow(915, 360, 10, 70);

    // Sala: sofá, mesinha, tapete e plantas.
    drawRug(70, 170, 250, 76, '#f7c3d6', '#fff0e6');

    // Cozinha: armários, bancada, mesa e geladeira.

    // Quarto: cama, guarda-roupa, tapete e bichinho.
    drawRug(72, 438, 260, 45, '#f4c0d4', '#fff0e6');

    // Ateliê: estante e mesa de artesanato.

    // Pequenos detalhes no chão.
    drawFlower(55, 245, '#ef8bb7'); drawFlower(370, 245, '#f1a4c4');
    drawFlower(430, 485, '#f39cbd'); drawFlower(900, 485, '#f1a4c4');
  }

  function drawWoodFloor(x, y, w, h, a, b) {
    px(x, y, w, h, a);
    for (let row = 0; row < h; row += 28) {
      const offset = ((row / 28) % 2) * 24;
      line(x, y + row, x + w, y + row, '#b98170', 2);
      for (let col = -offset; col < w; col += 96) {
        line(x + col, y + row, x + col, y + Math.min(row + 28, h), b, 1);
      }
      px(x + offset + 10, y + row + 8, 3, 3, '#f1d3b0');
    }
  }

  function drawCheckerFloor(x, y, w, h) {
    const size = 28;
    for (let row = 0; row < h / size; row += 1) {
      for (let col = 0; col < w / size; col += 1) {
        px(x + col * size, y + row * size, size, size,
          (row + col) % 2 ? '#f4d9cf' : '#e8b6c5');
      }
    }
  }

  function drawWindow(x, y, w, h) {
    px(x - 3, y - 3, w + 6, h + 6, '#9b6472');
    px(x, y, w, h, '#9ccbd0');
    px(x + 4, y + 3, w - 8, h - 6, '#c8e4db');
    if (w > h) px(x + w / 2 - 2, y, 4, h, '#fff0df');
    else px(x, y + h / 2 - 2, w, 4, '#fff0df');
    px(x - 7, y - 4, 8, h + 8, '#d77f9c'); px(x + w - 1, y - 4, 8, h + 8, '#d77f9c');
  }

  function drawRug(x, y, w, h, main, trim) {
    px(x, y, w, h, '#b96f87'); px(x + 4, y + 4, w - 8, h - 8, main);
    for (let xx = x + 10; xx < x + w - 8; xx += 22) px(xx, y + 7, 3, h - 14, trim);
    line(x + 8, y + 8, x + w - 8, y + 8, trim, 2);
  }

  function drawSofa(x, y) {
    // Sofá de dois lugares com braços, almofadas, pesponto e pés aparentes.
    px(x + 8, y + 58, 138, 13, '#7b4a60');
    px(x + 15, y + 62, 12, 8, '#694153'); px(x + 125, y + 62, 12, 8, '#694153');
    px(x - 4, y + 13, 162, 53, '#8f526d');
    px(x, y + 8, 154, 54, '#c86f93');
    px(x + 7, y + 2, 140, 48, '#ed9fbc');
    px(x + 12, y + 8, 59, 36, '#f9d6e2'); px(x + 83, y + 8, 59, 36, '#f9d6e2');
    px(x + 72, y + 7, 7, 39, '#bd6b8e');
    px(x + 4, y + 1, 13, 50, '#d980a2'); px(x + 137, y + 1, 13, 50, '#d980a2');
    px(x + 19, y + 12, 30, 3, '#fff1f5'); px(x + 91, y + 12, 30, 3, '#fff1f5');
    px(x + 27, y + 20, 10, 7, '#f3abc4'); px(x + 99, y + 20, 10, 7, '#f3abc4');
    px(x + 75, y + 16, 3, 18, '#a95679');
  }

  function drawCoffeeTable(x, y) {
    px(x + 9, y + 28, 72, 10, '#8b5864');
    px(x + 12, y + 26, 7, 13, '#a66b66'); px(x + 70, y + 26, 7, 13, '#a66b66');
    px(x + 2, y + 3, 84, 28, '#9b5b62');
    px(x, y, 88, 27, '#c98770'); px(x + 4, y + 4, 80, 18, '#f3d0ae');
    line(x + 9, y + 8, x + 77, y + 8, '#fff0d9', 2);
    px(x + 18, y + 12, 12, 7, '#d89a78'); px(x + 55, y + 10, 17, 9, '#d89a78');
    // revista e xícara sobre a mesa
    px(x + 34, y + 9, 17, 11, '#e98eae'); px(x + 37, y + 12, 11, 5, '#fff4ee');
    px(x + 65, y + 10, 8, 6, '#fff7ed'); px(x + 73, y + 11, 4, 4, '#fff7ed');
  }

  function drawPlant(x, y) {
    // Folhas em camadas e vaso facetado com borda clara.
    px(x + 8, y + 31, 18, 10, 'rgba(99,65,78,.20)');
    px(x + 8, y + 23, 19, 15, '#9d5d78'); px(x + 5, y + 21, 25, 6, '#e7a0b5');
    px(x + 8, y + 25, 19, 3, '#f4c2cd');
    px(x + 13, y + 11, 5, 13, '#4f896b'); px(x + 20, y + 7, 6, 18, '#568f70');
    px(x + 1, y + 10, 17, 8, '#83b982'); px(x + 17, y + 12, 17, 8, '#a1c98c');
    px(x + 8, y + 2, 13, 9, '#6da978'); px(x + 19, y, 10, 12, '#78b581');
    px(x + 12, y + 12, 5, 5, '#f3a0bb'); px(x + 18, y + 15, 4, 4, '#f6d59a');
  }

  function drawWallFrame(x, y, symbol) {
    px(x, y, 35, 28, '#9c6174'); px(x + 3, y + 3, 29, 22, '#fff0df');
    px(x + 6, y + 6, 23, 16, '#f4c3d5');
    ctx.fillStyle = '#c35e87'; ctx.font = 'bold 17px Georgia'; ctx.textAlign = 'center'; ctx.fillText(symbol, x + 17, y + 20);
  }

  function drawLamp(x, y) {
    px(x + 9, y + 32, 7, 18, '#9a6571'); px(x + 2, y + 47, 21, 4, '#9a6571');
    px(x, y, 25, 22, '#f4ca8d'); px(x + 5, y + 5, 15, 13, '#fff1c2');
    px(x + 9, y + 8, 7, 7, '#ffe7a3');
  }

  function drawCounter(x, y, w, h) {
    px(x + 4, y + h + 2, w - 2, 8, '#835363');
    px(x, y + h - 5, w, 15, '#9e6371'); px(x, y + 5, w, h - 3, '#d98e9e');
    px(x + 3, y, w - 6, 10, '#a86278'); px(x + 7, y + 2, w - 14, 5, '#fff0df');
    for (let i = 0; i < 5; i += 1) {
      const cx = x + 10 + i * 38;
      px(cx, y + 12, 31, 25, '#f6d7ce'); px(cx + 2, y + 14, 27, 20, '#f0c4c5');
      px(cx + 13, y + 19, 5, 3, '#a86677'); px(cx + 5, y + 38, 22, 3, '#b87580');
    }
    px(x + 18, y - 1, 26, 2, '#fff2e2'); px(x + w - 48, y - 1, 27, 2, '#fff2e2');
  }

  function drawFridge(x, y) {
    px(x + 7, y + 87, 45, 8, 'rgba(81,53,66,.23)');
    px(x, y, 56, 91, '#966477'); px(x + 3, y + 3, 50, 85, '#fff7ef');
    px(x + 7, y + 8, 42, 33, '#c6e2df'); px(x + 9, y + 10, 38, 28, '#d9efea');
    px(x + 7, y + 44, 42, 40, '#f5e2d8'); px(x + 9, y + 47, 38, 34, '#fff0e8');
    px(x + 42, y + 17, 4, 15, '#a77a87'); px(x + 42, y + 55, 4, 18, '#a77a87');
    px(x + 15, y + 15, 13, 8, '#e98eb1'); px(x + 29, y + 17, 6, 5, '#f5d48c');
    px(x + 6, y + 42, 44, 3, '#c8a0a0');
  }

  function drawKitchenTable(x, y) {
    // Tampo com borda, quatro pernas e cadeiras pequenas ao redor.
    px(x + 12, y + 48, 92, 9, 'rgba(91,58,66,.22)');
    px(x + 15, y + 29, 8, 29, '#98606a'); px(x + 89, y + 29, 8, 29, '#98606a');
    px(x + 3, y + 32, 19, 24, '#b97584'); px(x + 90, y + 32, 19, 24, '#b97584');
    px(x + 5, y + 28, 16, 5, '#f0c2ce'); px(x + 91, y + 28, 16, 5, '#f0c2ce');
    px(x, y + 2, 112, 39, '#a76670'); px(x + 3, y, 106, 35, '#ce8a79');
    px(x + 7, y + 4, 98, 26, '#f0d5bb'); px(x + 10, y + 7, 92, 3, '#fff0d7');
    px(x + 42, y + 10, 28, 18, '#e98bae'); px(x + 47, y + 13, 18, 12, '#fff0e8');
    px(x + 51, y + 16, 9, 6, '#efc6a2');
  }

  function drawBed(x, y) {
    px(x + 8, y + 94, 150, 13, 'rgba(91,55,70,.22)');
    px(x - 2, y + 6, 169, 98, '#8d566a'); px(x + 4, y + 1, 157, 97, '#c77e98');
    px(x + 10, y + 8, 145, 82, '#fff0e8');
    px(x + 15, y + 12, 59, 25, '#f6c5d6'); px(x + 84, y + 12, 62, 25, '#f6c5d6');
    px(x + 20, y + 15, 45, 3, '#fff7f2'); px(x + 90, y + 15, 46, 3, '#fff7f2');
    px(x + 12, y + 45, 141, 40, '#e98fb2'); px(x + 78, y + 45, 9, 40, '#f8c9da');
    px(x + 15, y + 88, 14, 10, '#8a5364'); px(x + 144, y + 88, 14, 10, '#8a5364');
    px(x + 68, y + 51, 21, 17, '#fff0df'); px(x + 75, y + 55, 8, 8, '#e98fb2');
  }

  function drawWardrobe(x, y) {
    px(x + 5, y + 67, 57, 9, 'rgba(91,55,70,.23)');
    px(x - 2, y + 3, 70, 72, '#845466'); px(x, y, 66, 69, '#b97782');
    px(x + 4, y + 5, 28, 58, '#e8b4a8'); px(x + 34, y + 5, 28, 58, '#e8b4a8');
    px(x + 7, y + 8, 22, 52, '#f2c9b9'); px(x + 37, y + 8, 22, 52, '#f2c9b9');
    px(x + 31, y + 5, 4, 59, '#995f70');
    px(x + 25, y + 32, 4, 5, '#f5d49b'); px(x + 38, y + 32, 4, 5, '#f5d49b');
    px(x + 9, y + 2, 47, 3, '#f7dbca');
  }

  function drawToy(x, y) {
    px(x + 5, y + 12, 25, 24, '#e9a1bf'); px(x + 9, y + 4, 17, 13, '#f6c9d9');
    px(x + 10, y + 12, 4, 4, '#70465b'); px(x + 21, y + 12, 4, 4, '#70465b');
    px(x + 14, y + 22, 7, 3, '#b65d82');
  }

  function drawBookshelf(x, y) {
    px(x + 5, y + 42, 123, 12, 'rgba(91,55,70,.22)');
    px(x - 2, y + 5, 136, 47, '#845363'); px(x, y, 132, 46, '#b87879');
    px(x + 5, y + 4, 122, 37, '#e6b49b');
    px(x + 5, y + 19, 122, 5, '#9c5d66'); px(x + 5, y + 37, 122, 5, '#9c5d66');
    const colors = ['#e78bac', '#8cabb2', '#e6c17d', '#b77fa1', '#9bb987', '#d77b8d'];
    const heights = [13, 16, 11, 15, 12, 14];
    for (let i = 0; i < 6; i += 1) {
      px(x + 11 + i * 18, y + 5 + (i % 2) * 2, 12, heights[i], colors[i]);
      px(x + 13 + i * 18, y + 7 + (i % 2) * 2, 3, heights[i] - 4, '#fff0d9');
    }
    for (let i = 0; i < 5; i += 1) px(x + 13 + i * 21, y + 25, 14, 11, colors[(i + 2) % colors.length]);
    px(x + 9, y + 43, 114, 3, '#f1d2b5');
  }

  function drawCraftTable(x, y) {
    px(x + 8, y + 39, 104, 12, 'rgba(91,55,70,.22)');
    px(x + 10, y + 27, 8, 26, '#8a5964'); px(x + 98, y + 27, 8, 26, '#8a5964');
    px(x + 2, y + 5, 114, 36, '#9d6574'); px(x, y, 118, 35, '#d39a88');
    px(x + 5, y + 4, 108, 25, '#f4d8c2'); px(x + 8, y + 6, 102, 3, '#fff4e5');
    px(x + 16, y + 10, 27, 15, '#e58eb0'); px(x + 20, y + 13, 19, 9, '#f7bfd1');
    px(x + 57, y + 8, 30, 18, '#9dbbc0'); px(x + 61, y + 11, 22, 12, '#e5f1e7');
    px(x + 94, y + 9, 11, 14, '#f0c66f'); px(x + 97, y + 5, 5, 5, '#fff1bb');
    px(x + 45, y + 16, 7, 7, '#bd6a8b');
  }

  function drawFlower(x, y, color) {
    px(x + 4, y, 5, 5, color); px(x, y + 4, 5, 5, color); px(x + 8, y + 4, 5, 5, color);
    px(x + 4, y + 8, 5, 5, color); px(x + 4, y + 4, 5, 5, '#f8da8e');
  }

  function drawDrop(drop) {
    // Peça de quebra-cabeça real, sem estrela/coração ou moldura decorativa.
    // A cor alterna para que cada objeto caído seja fácil de distinguir no chão.
    const pulse = Math.sin(elapsed * 4.6 + drop.id) * 1.8;
    const x = Math.round(drop.x - 11);
    const y = Math.round(drop.y - 10 + pulse);
    const colors = ['#e879a8', '#80b9b2', '#e5b65f', '#9e8bd0', '#dc8b72', '#8bb879'];
    const color = colors[drop.id % colors.length];
    ctx.fillStyle = 'rgba(75, 45, 61, .22)';
    ctx.beginPath(); ctx.ellipse(drop.x, drop.y + 10, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
    // Contorno pixelado e abas de encaixe.
    px(x + 2, y + 2, 18, 18, '#71465d');
    px(x + 6, y - 2, 10, 5, '#71465d');
    px(x + 8, y - 4, 6, 4, '#71465d');
    px(x + 2, y + 2, 18, 16, color);
    px(x + 6, y - 1, 10, 5, color);
    px(x + 8, y - 3, 6, 3, color);
    px(x + 5, y + 5, 5, 3, 'rgba(255,255,255,.42)');
    px(x + 14, y + 12, 3, 3, 'rgba(83,48,67,.24)');
  }

  function drawSpeechBubble(x, y) {
    px(x - 16, y - 18, 32, 20, '#9b5a76'); px(x - 13, y - 21, 26, 18, '#fff8f2');
    ctx.fillStyle = '#b95783'; ctx.font = 'bold 16px Georgia'; ctx.textAlign = 'center'; ctx.fillText('…', x, y - 7);
  }

  function drawVignette() {
    // Moldura discreta para reforçar a leitura de jogo pixelado.
    px(0, 0, 960, 5, '#754956'); px(0, 535, 960, 5, '#754956');
  }

  function openPuzzle() {
    if (state.collected.length !== TOTAL_PIECES || !puzzleOverlay.hidden) return;
    active = false;
    keys.clear();
    touchDirections.clear();
    selectedPuzzlePiece = null;
    puzzleBoard.innerHTML = '';
    puzzleTray.innerHTML = '';
    puzzleConfirm.hidden = true;
    const orderedPieces = shuffle(Array.from({ length: TOTAL_PIECES }, (_, index) => index));

    for (let slot = 0; slot < TOTAL_PIECES; slot += 1) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'puzzle-slot';
      button.dataset.slot = String(slot);
      button.setAttribute('aria-label', `Espaço ${slot + 1} do quebra-cabeça`);
      button.textContent = '♡';
      button.addEventListener('click', () => placePiece(slot, button));
      puzzleBoard.append(button);
    }

    for (const pieceIndex of orderedPieces) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'puzzle-piece';
      button.dataset.piece = String(pieceIndex);
      button.style.setProperty('--piece-x', `${(pieceIndex % 3) * 50}%`);
      button.style.setProperty('--piece-y', `${Math.floor(pieceIndex / 3) * 100}%`);
      button.setAttribute('aria-label', `Peça do quebra-cabeça ${pieceIndex + 1}`);
      button.addEventListener('click', () => selectPiece(pieceIndex, button));
      puzzleTray.append(button);
    }

    puzzleOverlay.hidden = false;
    setHint('Monte a imagem: escolha uma peça e depois o espaço onde ela encaixa.');
  }

  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  function selectPiece(index, button) {
    if (button.disabled) return;
    puzzleTray.querySelectorAll('.puzzle-piece').forEach((piece) => piece.classList.remove('is-selected'));
    selectedPuzzlePiece = index;
    button.classList.add('is-selected');
  }

  function placePiece(slotIndex, slotButton) {
    if (selectedPuzzlePiece === null || slotButton.dataset.filled === 'true') {
      showMessage('Escolha uma peça primeiro! ♡');
      return;
    }
    if (selectedPuzzlePiece !== slotIndex) {
      showMessage('Hmm... esse pedacinho não encaixa aí. Tente outro espaço!');
      return;
    }
    slotButton.dataset.filled = 'true';
    slotButton.classList.add('is-filled');
    slotButton.style.setProperty('--piece-x', `${(slotIndex % 3) * 50}%`);
    slotButton.style.setProperty('--piece-y', `${Math.floor(slotIndex / 3) * 100}%`);
    slotButton.textContent = '';
    const trayPiece = puzzleTray.querySelector(`[data-piece="${selectedPuzzlePiece}"]`);
    if (trayPiece) trayPiece.disabled = true;
    selectedPuzzlePiece = null;
    puzzleTray.querySelectorAll('.puzzle-piece').forEach((piece) => piece.classList.remove('is-selected'));
    const placed = puzzleBoard.querySelectorAll('[data-filled="true"]').length;
    if (placed === TOTAL_PIECES) {
      puzzleConfirm.hidden = false;
      puzzleConfirm.focus();
    } else {
      showMessage(`${placed} de ${TOTAL_PIECES} partes encaixadas!`);
    }
  }

  function beginCutscene() {
    puzzleOverlay.hidden = true;
    cutsceneOverlay.hidden = false;
    cutsceneStep = 0;
    showCutsceneStep();
  }

  const cutsceneLines = [
    { speaker: 'ARTHUR', text: 'Tu nunca viu naruto não?', mood: 'shy' },
    { speaker: 'MALU', text: 'HAHAHA é sério?', mood: 'laugh' },
    { speaker: 'ARTHUR', text: 'É queria falar com você mas tava com vergonha', mood: 'shy' },
    { speaker: 'MALU', text: 'Tudo bem, meu nome é Malu, prazer!', mood: 'happy' },
    { speaker: 'ARTHUR', text: 'Quer ver anime comigo?', mood: 'hopeful' },
    { speaker: 'MALU', text: 'Quero, esquisito!', mood: 'happy' }
  ];

  function showCutsceneStep() {
    const maluActor = $('cutscene-actor-malu');
    const arthurActor = $('cutscene-actor-arthur');
    const duo = $('cutscene-duo');
    duo.hidden = false;
    duo.classList.remove('is-celebrating');
    maluActor.className = 'cutscene-actor actor-malu';
    arthurActor.className = 'cutscene-actor actor-arthur';
    $('malu-emote').textContent = '';
    $('arthur-emote').textContent = '';

    if (cutsceneStep >= cutsceneLines.length) {
      cutsceneKicker.textContent = 'OUR PINK WORLD';
      cutsceneText.textContent = 'Parabéns, vocês agora são amigos! ♡';
      duo.classList.add('is-celebrating');
      maluActor.classList.add('is-happy');
      arthurActor.classList.add('is-happy');
      $('malu-emote').textContent = '♡';
      $('arthur-emote').textContent = '✦';
      cutsceneAdvance.textContent = 'Voltar às fases ♡';
      replayButton.hidden = false;
      return;
    }

    const step = cutsceneLines[cutsceneStep];
    cutsceneKicker.textContent = step.speaker;
    cutsceneText.textContent = step.text;
    cutsceneAdvance.textContent = 'Continuar';
    replayButton.hidden = true;

    const activeActor = step.speaker === 'MALU' ? maluActor : arthurActor;
    activeActor.classList.add('is-speaking');
    if (step.mood === 'laugh') {
      maluActor.classList.add('is-laughing');
      $('malu-emote').textContent = 'HAHA!';
    } else if (step.mood === 'happy') {
      activeActor.classList.add('is-happy');
      if (step.speaker === 'MALU') $('malu-emote').textContent = '♡';
    } else if (step.mood === 'shy') {
      $('arthur-emote').textContent = '…';
      arthurActor.classList.add('is-shy');
    } else if (step.mood === 'hopeful') {
      $('arthur-emote').textContent = '♪';
      arthurActor.classList.add('is-happy');
    }
  }

  function advanceCutscene() {
    if (cutsceneStep < cutsceneLines.length) {
      cutsceneStep += 1;
      showCutsceneStep();
      return;
    }
    state.completed = true;
    state.puzzleSolved = true;
    saveProgress();
    cutsceneOverlay.hidden = true;
    stop();
    if (typeof onBack === 'function') onBack({ completed: true, phase: 1 });
  }

  function bindControls() {
    controls.querySelectorAll('[data-dir]').forEach((button) => {
      const direction = button.dataset.dir;
      const down = (event) => {
        event.preventDefault();
        touchDirections.add(direction);
        button.classList.add('is-pressed');
        try { button.setPointerCapture(event.pointerId); } catch (_) { /* Sem captura disponível. */ }
      };
      const up = (event) => {
        event.preventDefault();
        touchDirections.delete(direction);
        button.classList.remove('is-pressed');
      };
      button.addEventListener('pointerdown', down);
      button.addEventListener('pointerup', up);
      button.addEventListener('pointercancel', up);
      button.addEventListener('lostpointercapture', up);
      button.addEventListener('contextmenu', (event) => event.preventDefault());
    });
    $('phase1-interact').addEventListener('click', handleInteract);
    $('phase1-run').addEventListener('pointerdown', (event) => {
      event.preventDefault();
      touchDirections.add('run');
      try { $('phase1-run').setPointerCapture(event.pointerId); } catch (_) { /* Sem captura disponível. */ }
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((type) => {
      $('phase1-run').addEventListener(type, () => touchDirections.delete('run'));
    });
    $('phase1-save').addEventListener('click', () => saveProgress(true));
    $('phase1-back').addEventListener('click', () => {
      saveProgress();
      stop();
      if (typeof onBack === 'function') onBack({ completed: state.completed, phase: 1 });
    });
    $('phase1-begin').addEventListener('click', () => {
      state.started = true;
      intro.hidden = true;
      saveProgress();
      setHint('Aproxime-se de Arthur para assustá-lo. Recolha os brilhos com INTERAGIR.');
    });
    $('puzzle-confirm').addEventListener('click', () => {
      state.puzzleSolved = true;
      saveProgress();
      beginCutscene();
    });
    cutsceneAdvance.addEventListener('click', advanceCutscene);
    canvas.addEventListener('pointerdown', (event) => {
      if (!puzzleOverlay.hidden || !cutsceneOverlay.hidden || !intro.hidden) return;
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width * WORLD.width;
      const y = (event.clientY - rect.top) / rect.height * WORLD.height;
      const nearDrop = state.drops.some((drop) => !drop.collected && Math.hypot(x - drop.x, y - drop.y) < 44);
      if (nearDrop) handleInteract();
    });
  }

  function bindKeyboard() {
    window.addEventListener('keydown', (event) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
      if (key === 'e' || event.key === ' ' || event.key === 'Enter') {
        if (!puzzleOverlay.hidden || !cutsceneOverlay.hidden || !intro.hidden) return;
        handleInteract();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        saveProgress();
        stop();
        if (typeof onBack === 'function') onBack({ completed: state.completed, phase: 1 });
        return;
      }
      keys.add(key);
    });
    window.addEventListener('keyup', (event) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      keys.delete(key);
    });
    window.addEventListener('blur', () => { keys.clear(); touchDirections.clear(); });
  }

  async function loadCharacters() {
    try {
      [maluImage, arthurImage] = await Promise.all([
        loadCharacterSprite('maluCrianca'),
        loadCharacterSprite('arthurCrianca')
      ]);
      draw();
    } catch (error) {
      console.error('Erro ao carregar os personagens da Fase 1:', error);
      showMessage('Não foi possível carregar os sprites. Confira a pasta assets/personagens.');
    }
  }

  function resetProgress() {
    state.player = { x: 145, y: 245, direction: 'direita', frame: 0 };
    state.arthur = { x: ROUTE[0].x, y: ROUTE[0].y, direction: 'frente', frame: 0, routeIndex: 0, target: null, running: false, visible: true };
    state.chases = 0;
    state.drops = [];
    state.collected = [];
    state.completed = false;
    state.puzzleSolved = false;
    state.started = false;
    intro.hidden = false;
    puzzleOverlay.hidden = true;
    cutsceneOverlay.hidden = true;
    replayButton.hidden = true;
    cutsceneStep = 0;
    saveProgress();
    updateCounter();
    draw();
  }

  bindControls();
  bindKeyboard();
  loadCharacters();
  updateCounter();

  return {
    start,
    stop,
    save: () => saveProgress(true),
    getSaveData,
    reset: resetProgress,
    isCompleted: () => state.completed
  };
}
