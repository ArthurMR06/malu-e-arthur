import { loadCharacterSprite, drawCharacterFrame } from './sprites.js';

const WORLD = Object.freeze({ width: 960, height: 540 });
const TOTAL_PIECES = 6;
const SAVE_KEY = 'ourPinkWorld.phase1.v1';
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
  { x: 92, y: 91, w: 154, h: 74 },       // sofá
  { x: 250, y: 177, w: 88, h: 45 },      // mesa de centro
  { x: 540, y: 124, w: 112, h: 64 },     // mesa cozinha
  { x: 670, y: 70, w: 205, h: 42 },      // bancada
  { x: 80, y: 332, w: 165, h: 104 },     // cama
  { x: 285, y: 335, w: 66, h: 72 },      // guarda-roupa
  { x: 760, y: 310, w: 132, h: 48 },     // estante
  { x: 505, y: 405, w: 118, h: 46 }      // mesa de artesanato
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
      puzzleSolved: false
    };
    if (!saved || saved.version !== 1) return fresh;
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
      return parsed && parsed.version === 1 ? parsed : null;
    } catch (error) {
      console.warn('Não foi possível recuperar o progresso da Fase 1:', error);
      return null;
    }
  }

  function getSaveData() {
    return {
      version: 1,
      chases: state.chases,
      collected: [...state.collected],
      drops: state.drops.map(({ id, x, y }) => ({ id, x, y })),
      completed: state.completed,
      puzzleSolved: state.puzzleSolved,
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
    intro.hidden = false;
    puzzleOverlay.hidden = true;
    cutsceneOverlay.hidden = true;
    if (state.completed) {
      intro.hidden = true;
      cutsceneOverlay.hidden = false;
      cutsceneStep = cutsceneLines.length - 1;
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
    const radius = 17;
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
    drawDrops();
    if (state.arthur.visible && arthurImage) {
      if (!state.arthur.running) {
        state.arthur.direction = directionFromVector(state.player.x - state.arthur.x, state.player.y - state.arthur.y);
      }
      drawCharacterFrame(ctx, arthurImage, state.arthur.x - 36, state.arthur.y - 120, {
        direction: state.arthur.direction,
        variation: state.arthur.frame,
        scale: 0.5
      });
      if (!state.arthur.running) drawSpeechBubble(state.arthur.x, state.arthur.y - 117);
    }
    if (maluImage) {
      drawCharacterFrame(ctx, maluImage, state.player.x - 36, state.player.y - 120, {
        direction: state.player.direction,
        variation: state.player.frame,
        scale: 0.5
      });
    }
    drawVignette();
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
    drawSofa(92, 91); drawCoffeeTable(250, 177);
    drawPlant(345, 76); drawWallFrame(278, 58, '♡');
    drawLamp(350, 150);

    // Cozinha: armários, bancada, mesa e geladeira.
    drawCounter(670, 70, 205, 42); drawFridge(440, 75);
    drawKitchenTable(540, 124); drawPlant(855, 170);
    drawWallFrame(750, 52, '♡');

    // Quarto: cama, guarda-roupa, tapete e bichinho.
    drawRug(72, 438, 260, 45, '#f4c0d4', '#fff0e6');
    drawBed(80, 332); drawWardrobe(285, 335); drawToy(350, 440);
    drawWallFrame(270, 302, '★');

    // Ateliê: estante e mesa de artesanato.
    drawBookshelf(760, 310); drawCraftTable(505, 405); drawPlant(870, 450);
    drawWallFrame(450, 302, '♡');

    // Placas discretas dos cômodos.
    label('SALA', 52, 60, '#a66b70', 11);
    label('COZINHA', 430, 60, '#a66b70', 11);
    label('QUARTINHO', 52, 316, '#a66b70', 10);
    label('ATELIÊ', 430, 316, '#a66b70', 11);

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
    px(x - 4, y + 12, 162, 60, '#8f526d');
    px(x, y + 7, 154, 58, '#d77fa3');
    px(x + 8, y, 138, 48, '#f0a7c1');
    px(x + 13, y + 8, 55, 35, '#f8d0df'); px(x + 82, y + 8, 55, 35, '#f8d0df');
    px(x + 73, y + 8, 5, 38, '#bf6e91');
    px(x + 10, y + 58, 10, 10, '#a75c77'); px(x + 138, y + 58, 10, 10, '#a75c77');
  }

  function drawCoffeeTable(x, y) {
    px(x + 5, y + 30, 78, 8, '#9a6170');
    px(x, y, 88, 31, '#bd7c69'); px(x + 4, y + 4, 80, 22, '#f2c6a0');
    px(x + 36, y + 8, 16, 12, '#e98eae'); px(x + 40, y + 10, 8, 8, '#fff4ee');
  }

  function drawPlant(x, y) {
    px(x + 8, y + 22, 18, 16, '#bc7184'); px(x + 5, y + 20, 24, 5, '#e8a1ad');
    px(x + 10, y + 7, 6, 15, '#639c78'); px(x + 17, y, 7, 22, '#79ae80');
    px(x + 1, y + 8, 15, 7, '#7bb484'); px(x + 16, y + 10, 15, 8, '#92bf8d');
    px(x + 11, y + 10, 5, 5, '#ef9bb9');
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
    px(x, y + h - 5, w, 12, '#9f6370'); px(x, y, w, h, '#e1a2a4');
    px(x + 5, y + 5, w - 10, h - 10, '#f9d9d0');
    for (let i = 0; i < 5; i += 1) {
      px(x + 10 + i * 38, y + 10, 30, 3, '#cf8c96');
      px(x + 10 + i * 38, y + 18, 30, 12, '#f1c0c8');
    }
  }

  function drawFridge(x, y) {
    px(x, y, 56, 92, '#9a6876'); px(x + 4, y + 4, 48, 84, '#fff2eb');
    px(x + 7, y + 9, 42, 32, '#d3e9e8'); px(x + 7, y + 45, 42, 39, '#f7e3dc');
    px(x + 42, y + 18, 3, 14, '#ad8290'); px(x + 42, y + 55, 3, 18, '#ad8290');
    px(x + 16, y + 16, 13, 8, '#e98eb1');
  }

  function drawKitchenTable(x, y) {
    px(x + 9, y + 42, 94, 9, '#a66a72'); px(x + 12, y + 7, 8, 48, '#a66a72'); px(x + 92, y + 7, 8, 48, '#a66a72');
    px(x, y, 112, 42, '#c88478'); px(x + 5, y + 5, 102, 32, '#f0cfb1');
    px(x + 45, y + 10, 20, 17, '#e98bae'); px(x + 51, y + 14, 8, 8, '#fff0e8');
  }

  function drawBed(x, y) {
    px(x, y + 12, 165, 96, '#8d566a'); px(x + 5, y + 5, 155, 92, '#d68ba6');
    px(x + 12, y + 12, 141, 75, '#fff0e8'); px(x + 18, y + 15, 55, 24, '#f3bdd1');
    px(x + 81, y + 15, 61, 24, '#f3bdd1'); px(x + 13, y + 48, 139, 36, '#e98fb2');
    px(x + 77, y + 48, 10, 36, '#f7c7d9');
  }

  function drawWardrobe(x, y) {
    px(x, y, 66, 72, '#98616e'); px(x + 4, y + 4, 58, 64, '#d99a91');
    px(x + 32, y + 5, 3, 61, '#a96e78'); px(x + 25, y + 31, 4, 4, '#f5d49b'); px(x + 39, y + 31, 4, 4, '#f5d49b');
  }

  function drawToy(x, y) {
    px(x + 5, y + 12, 25, 24, '#e9a1bf'); px(x + 9, y + 4, 17, 13, '#f6c9d9');
    px(x + 10, y + 12, 4, 4, '#70465b'); px(x + 21, y + 12, 4, 4, '#70465b');
    px(x + 14, y + 22, 7, 3, '#b65d82');
  }

  function drawBookshelf(x, y) {
    px(x, y + 5, 132, 43, '#976274'); px(x + 4, y, 124, 42, '#d69b86');
    px(x + 5, y + 18, 122, 5, '#a66a70');
    const colors = ['#e78bac', '#8cabb2', '#e6c17d', '#b77fa1', '#9bb987', '#d77b8d'];
    for (let i = 0; i < 6; i += 1) px(x + 11 + i * 18, y + 4 + (i % 2) * 3, 12, 14, colors[i]);
    for (let i = 0; i < 5; i += 1) px(x + 13 + i * 21, y + 25, 14, 14, colors[(i + 2) % colors.length]);
  }

  function drawCraftTable(x, y) {
    px(x + 6, y + 36, 108, 10, '#986174'); px(x, y, 118, 37, '#d29a88');
    px(x + 5, y + 5, 108, 25, '#f4d4bd');
    px(x + 19, y + 10, 24, 15, '#e58eb0'); px(x + 61, y + 9, 28, 18, '#9dbbc0');
    px(x + 93, y + 11, 10, 12, '#f0c66f');
  }

  function drawFlower(x, y, color) {
    px(x + 4, y, 5, 5, color); px(x, y + 4, 5, 5, color); px(x + 8, y + 4, 5, 5, color);
    px(x + 4, y + 8, 5, 5, color); px(x + 4, y + 4, 5, 5, '#f8da8e');
  }

  function drawDrops() {
    for (const drop of state.drops) {
      if (drop.collected) continue;
      const pulse = Math.sin(elapsed * 5 + drop.id) * 3;
      px(drop.x - 15, drop.y - 9 + pulse, 30, 23, '#9b526f');
      px(drop.x - 13, drop.y - 13 + pulse, 26, 23, '#ffe7a7');
      px(drop.x - 10, drop.y - 10 + pulse, 20, 17, '#e68bad');
      ctx.fillStyle = '#fff8f0'; ctx.font = 'bold 13px Trebuchet MS'; ctx.textAlign = 'center';
      ctx.fillText('✦', drop.x, drop.y + 3 + pulse);
    }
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
    { speaker: 'MALU', text: 'HAHAHAHA! Você estava me espionando esse tempo todo, Arthur?' },
    { speaker: 'ARTHUR', text: 'Eu só queria falar com você... mas fiquei com vergonha.' },
    { speaker: 'MALU', text: 'Então não precisa mais fugir! A gente pode conversar e brincar junto.' },
    { speaker: 'NARRADOR', text: 'Os dois começam a rir. A timidez vira uma amizade que vai ficar guardada para sempre.' },
    { speaker: 'OUR PINK WORLD', text: 'Parabéns, vocês agora são melhores amigos! ♡' }
  ];

  function showCutsceneStep() {
    const step = cutsceneLines[cutsceneStep];
    cutsceneKicker.textContent = step.speaker;
    cutsceneText.textContent = step.text;
    cutsceneAdvance.textContent = cutsceneStep === cutsceneLines.length - 1 ? 'Voltar às fases ♡' : 'Continuar';
    $('cutscene-duo').hidden = false;
  }

  function advanceCutscene() {
    if (cutsceneStep < cutsceneLines.length - 1) {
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
      intro.hidden = true;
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
      } else if (event.key === 'Escape' && puzzleOverlay.hidden && cutsceneOverlay.hidden) {
        saveProgress();
        stop();
        if (typeof onBack === 'function') onBack({ completed: state.completed, phase: 1 });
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
