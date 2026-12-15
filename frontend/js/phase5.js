import { loadCharacterSprite, drawCharacterFrame } from './sprites.js';

const $ = (id) => document.getElementById(id);
const WORLD = { width: 960, height: 540 };
const SAVE_KEY = 'ourPinkWorld.phase5.v2';
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

const HOTSPOTS = {
  // Pontos de interação posicionados na área caminhável, em frente aos objetos.
  bookshelf: { x: 118, y: 228, radius: 42 },
  tv: { x: 54, y: 300, radius: 48 },
  sofa: { x: 390, y: 282, radius: 46 },
  coffeeTable: { x: 282, y: 354, radius: 42 },
  lamp: { x: 390, y: 238, radius: 40 },
  fridge: { x: 770, y: 229, radius: 48 },
  wine: { x: 700, y: 224, radius: 44 },
  arthur: { x: 420, y: 365, radius: 68 },
  diningTable: { x: 800, y: 394, radius: 48 },
  flowers: { x: 800, y: 418, radius: 42 },
  plant: { x: 887, y: 278, radius: 38 },
  photo: { x: 236, y: 432, radius: 42 },
  door: { x: 480, y: 488, radius: 42 }
};

// Colisores estreitos, alinhados ao pé/base dos móveis. A parte superior da
// imagem é parede; o limite de piso em canMoveTo impede atravessar essa parede.
const SOLIDS = [
  { x: 68, y: 190, w: 104, h: 38 },       // base da estante esquerda
  { x: 158, y: 230, w: 210, h: 55 },     // sofá
  { x: 207, y: 292, w: 147, h: 55 },     // mesa de centro
  { x: 434, y: 169, w: 305, h: 43 },     // bancada/armários da cozinha
  { x: 735, y: 177, w: 78, h: 45 },      // geladeira
  { x: 711, y: 307, w: 188, h: 73 },     // mesa de jantar e cadeiras
  { x: 120, y: 449, w: 174, h: 35 },     // aparador inferior
  { x: 704, y: 445, w: 120, h: 37 },     // estante inferior
  { x: 836, y: 452, w: 68, h: 27 },      // puff inferior direito
  { x: 0, y: 486, w: 402, h: 54 },       // parede inferior esquerda
  { x: 558, y: 486, w: 402, h: 54 }     // parede inferior direita (porta livre)
];

export function createPhase5({ onBack = () => {}, onSave = () => {}, onComplete = () => {} } = {}) {
  const canvas = $('phase5-canvas');
  const ctx = canvas.getContext('2d');
  const intro = $('phase5-intro');
  const beginButton = $('phase5-begin');
  const objective = $('phase5-objective');
  const hint = $('phase5-hint');
  const inventoryItems = $('phase5-inventory-items');
  const interactButton = $('phase5-interact');
  const saveButton = $('phase5-save');
  const backButton = $('phase5-back');
  const vn = $('phase5-vn');
  const speaker = $('phase5-speaker');
  const dialogueText = $('phase5-dialogue-text');
  const choices = $('phase5-choices');
  const choicePrompt = $('phase5-choice-prompt');
  const advanceButton = $('phase5-advance');
  const hearts = $('phase5-hearts');
  const maluPortrait = $('phase5-malu-portrait');
  const arthurPortrait = $('phase5-arthur-portrait');
  const ending = $('phase5-ending');
  const endingCard = ending.querySelector('.phase5-ending-card');
  const endingTitle = $('phase5-ending-title');
  const endingKicker = $('phase5-ending-kicker');
  const endingText = $('phase5-ending-text');
  const kissImage = $('phase5-kiss-image');
  const endingBack = $('phase5-ending-back');
  const replayButton = $('phase5-replay');
  const introBackButton = $('phase5-back-intro');
  const novelBackButton = $('phase5-vn-back');
  const toast = $('phase5-toast');
  const dirButtons = [...document.querySelectorAll('[data-phase5-dir]')];

  let backgroundImage = null;
  let maluSprite = null;
  let arthurSprite = null;
  let running = false;
  let active = false;
  let animationId = 0;
  let previousTime = 0;
  let elapsed = 0;
  let toastTimer = 0;
  let currentHotspot = null;
  let currentStep = 0;
  let conversationCorrect = 0;
  let lastChoiceKind = null;
  const keys = new Set();
  const touchDirections = new Set();

  const freshState = () => ({
    player: { x: 500, y: 420, direction: 'frente', frame: 0 },
    fridgeOpen: false,
    hasGlass: false,
    hasWine: false,
    hasMixedWine: false,
    started: false,
    completed: false,
    failed: false,
    hearts: 2,
    correctChoices: 0,
    choicesMade: 0,
    failureReason: null
  });

  function readSavedState() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (!saved || saved.version !== 2) return null;
      const state = freshState();
      const savedX = clamp(Number(saved.player?.x) || 500, 28, 932);
      const savedY = clamp(Number(saved.player?.y) || 420, 208, 514);
      if (canMoveTo(savedX, savedY)) {
        state.player.x = savedX;
        state.player.y = savedY;
      }
      state.player.direction = ['frente','costas','esquerda','direita'].includes(saved.player?.direction) ? saved.player.direction : 'frente';
      ['fridgeOpen','hasGlass','hasWine','hasMixedWine','started','completed','failed'].forEach((key) => state[key] = Boolean(saved[key]));
      state.hearts = clamp(Number(saved.hearts ?? 2), 0, 5);
      state.correctChoices = clamp(Number(saved.correctChoices ?? 0), 0, 3);
      state.choicesMade = clamp(Number(saved.choicesMade ?? 0), 0, 3);
      state.failureReason = saved.failureReason || null;
      if (state.hasGlass && state.hasWine) state.hasMixedWine = true;
      return state;
    } catch (error) {
      console.warn('Não foi possível carregar o progresso da Fase 5:', error);
      return null;
    }
  }

  let state = readSavedState() || freshState();

  function getSaveData() {
    return {
      version: 2,
      player: { x: state.player.x, y: state.player.y, direction: state.player.direction },
      fridgeOpen: state.fridgeOpen,
      hasGlass: state.hasGlass,
      hasWine: state.hasWine,
      hasMixedWine: state.hasMixedWine,
      started: state.started,
      completed: state.completed,
      failed: state.failed,
      hearts: state.hearts,
      correctChoices: state.correctChoices,
      choicesMade: state.choicesMade,
      failureReason: state.failureReason
    };
  }

  function save(showMessage = false) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(getSaveData()));
      onSave(getSaveData());
      if (showMessage) showToast('Progresso da Fase 5 salvo neste aparelho! ♡');
      return true;
    } catch (error) {
      console.error('Erro ao salvar a Fase 5:', error);
      if (showMessage) showToast('Não foi possível salvar neste navegador.');
      return false;
    }
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2400);
  }

  function updateInventory() {
    const items = [];
    if (state.hasMixedWine) items.push('🍷 Copo com vinho');
    else {
      if (state.hasGlass) items.push('🥛 Copo');
      if (state.hasWine) items.push('🍾 Garrafa de vinho');
    }
    inventoryItems.textContent = items.length ? items.join('　·　') : 'Vazio';
    if (state.hasMixedWine) objective.textContent = 'Leve o copo com vinho até Arthur e converse com ele.';
    else if (state.hasGlass && !state.hasWine) objective.textContent = 'Agora encontre a garrafa de vinho na bancada da cozinha.';
    else if (state.hasWine && !state.hasGlass) objective.textContent = 'Abra a geladeira e pegue um copo.';
    else objective.textContent = 'Explore a casa: pegue um copo na geladeira e a garrafa de vinho na bancada.';
  }

  function setHint(message) { hint.textContent = message; }

  function getNearbyHotspot() {
    const p = state.player;
    const candidates = [
      ['door', HOTSPOTS.door],
      ['fridge', HOTSPOTS.fridge],
      ['wine', HOTSPOTS.wine],
      ['arthur', HOTSPOTS.arthur],
      ['tv', HOTSPOTS.tv],
      ['bookshelf', HOTSPOTS.bookshelf],
      ['sofa', HOTSPOTS.sofa],
      ['coffeeTable', HOTSPOTS.coffeeTable],
      ['lamp', HOTSPOTS.lamp],
      ['diningTable', HOTSPOTS.diningTable],
      ['flowers', HOTSPOTS.flowers],
      ['plant', HOTSPOTS.plant],
      ['photo', HOTSPOTS.photo]
    ];
    let nearest = null;
    let best = Infinity;
    for (const [name, point] of candidates) {
      const d = distance(p, point);
      if (d < point.radius && d < best) { nearest = name; best = d; }
    }
    return nearest;
  }

  function circleHitsRect(x, y, rect, radius = 12) {
    const nearestX = clamp(x, rect.x, rect.x + rect.w);
    const nearestY = clamp(y, rect.y, rect.y + rect.h);
    return Math.hypot(x - nearestX, y - nearestY) < radius;
  }

  function canMoveTo(x, y) {
    // Limites internos da casa: impede atravessar as paredes superior e laterais.
    // A única abertura na parede inferior é a porta central, que pode ser alcançada
    // para interagir e encerrar a noite (mas não atravessada sem escolher sair).
    if (x < 27 || x > 933 || y < 207 || y > 514) return false;
    if (y > 477 && !(x >= 405 && x <= 558 && y <= 506)) return false;
    return !SOLIDS.some((rect) => circleHitsRect(x, y, rect, 10));
  }

  function loadAssets() {
    const load = (src) => new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = src;
    });
    return Promise.all([
      load(new URL('../assets/cenarios/casa-fase5.png', import.meta.url).href),
      loadCharacterSprite('maluAdulta').catch(() => null),
      loadCharacterSprite('arthurAdulto').catch(() => null)
    ]).then(([bg, malu, arthur]) => {
      backgroundImage = bg;
      maluSprite = malu;
      arthurSprite = arthur;
    });
  }

  function drawFridgeOpen() {
    if (!state.fridgeOpen) return;
    ctx.save();
    ctx.fillStyle = '#d8edf0'; ctx.fillRect(733, 69, 59, 133);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeRect(733, 69, 59, 133);
    ctx.fillStyle = '#effbff'; ctx.fillRect(738, 74, 49, 122);
    ctx.fillStyle = '#9bb8c4'; ctx.fillRect(738, 108, 49, 4); ctx.fillRect(738, 148, 49, 4);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(744, 91, 21, 14); ctx.fillRect(770, 92, 11, 14);
    ctx.fillStyle = '#f0bbd2'; ctx.fillRect(745, 161, 22, 25); ctx.fillRect(748, 157, 16, 5);
    ctx.fillStyle = '#fff'; ctx.fillRect(792, 72, 12, 130);
    ctx.fillStyle = '#96aab2'; ctx.fillRect(800, 85, 5, 102);
    ctx.restore();
  }

  function drawWorldItem(x, y, type, glow = false) {
    ctx.save();
    if (glow) {
      const pulse = 0.5 + Math.sin(elapsed * 4) * 0.18;
      ctx.fillStyle = `rgba(255,205,229,${pulse})`;
      ctx.beginPath(); ctx.arc(x, y, 25 + Math.sin(elapsed * 3) * 2, 0, Math.PI * 2); ctx.fill();
    }
    if (type === 'cup') {
      ctx.fillStyle = '#fff2fb'; ctx.fillRect(x-8,y-12,16,19); ctx.fillRect(x-5,y+7,10,3);
      ctx.fillStyle = '#d58eb5'; ctx.fillRect(x-6,y-10,12,3); ctx.fillRect(x-5,y-2,10,2);
      ctx.fillStyle = '#fff'; ctx.fillRect(x-5,y-8,3,10);
    } else if (type === 'wine') {
      ctx.fillStyle = '#4a203d'; ctx.fillRect(x-7,y-11,14,22); ctx.fillRect(x-4,y-17,8,7);
      ctx.fillStyle = '#d6a0bd'; ctx.fillRect(x-3,y-18,6,3); ctx.fillStyle = '#7c1f49'; ctx.fillRect(x-5,y-6,10,11);
      ctx.fillStyle = '#f7d2e4'; ctx.fillRect(x-3,y-4,6,4);
    }
    ctx.restore();
  }

  function drawPrompt(text, x, y) {
    ctx.save();
    ctx.font = 'bold 13px monospace';
    const width = Math.min(270, ctx.measureText(text).width + 26);
    const left = clamp(x - width / 2, 8, WORLD.width - width - 8);
    ctx.fillStyle = '#fff1f7'; ctx.strokeStyle = '#b75f8d'; ctx.lineWidth = 2;
    ctx.fillRect(left, y - 27, width, 23); ctx.strokeRect(left, y - 27, width, 23);
    ctx.fillStyle = '#763b5b'; ctx.textAlign = 'center'; ctx.fillText(text, left + width / 2, y - 11);
    ctx.restore();
  }

  function drawCharacter(image, x, feetY, direction = 'frente', variation = 0) {
    if (!image) {
      ctx.font = '48px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('👩🏾', x, feetY);
      return;
    }
    drawCharacterFrame(ctx, image, x - 40, feetY - 132, { direction, variation, scale: 0.56 });
  }

  function render() {
    ctx.clearRect(0, 0, WORLD.width, WORLD.height);
    ctx.imageSmoothingEnabled = false;
    if (backgroundImage) ctx.drawImage(backgroundImage, 0, 0, WORLD.width, WORLD.height);
    else { ctx.fillStyle = '#5c3b58'; ctx.fillRect(0,0,WORLD.width,WORLD.height); }

    drawFridgeOpen();
    if (!state.hasGlass) drawWorldItem(765, 170, 'cup', currentHotspot === 'fridge' && state.fridgeOpen);
    if (!state.hasWine) drawWorldItem(700, 140, 'wine', currentHotspot === 'wine');

    // Arthur espera ao lado do sofá, visível durante toda a exploração.
    drawCharacter(arthurSprite, 420, 372, 'frente', 0);
    const walkVariation = keys.size || touchDirections.size ? Math.floor(elapsed * 8) % 3 : 0;
    drawCharacter(maluSprite, state.player.x, state.player.y, state.player.direction, walkVariation);

    if (currentHotspot === 'fridge') {
      drawPrompt(state.fridgeOpen ? (state.hasGlass ? 'Geladeira aberta' : 'E · Pegar copo') : 'E · Abrir geladeira', HOTSPOTS.fridge.x, HOTSPOTS.fridge.y - 24);
    } else if (currentHotspot === 'wine') {
      drawPrompt('E · Pegar garrafa de vinho', HOTSPOTS.wine.x, HOTSPOTS.wine.y - 30);
    } else if (currentHotspot === 'arthur') {
      drawPrompt(state.hasMixedWine ? 'E · Entregar vinho a Arthur' : 'Falta preparar o copo com vinho', HOTSPOTS.arthur.x, HOTSPOTS.arthur.y - 100);
    } else if (currentHotspot === 'tv') {
      drawPrompt('E · Examinar a TV', HOTSPOTS.tv.x + 70, HOTSPOTS.tv.y - 8);
    } else if (currentHotspot === 'flowers') {
      drawPrompt('E · Observar as flores', HOTSPOTS.flowers.x, HOTSPOTS.flowers.y - 30);
    } else if (currentHotspot === 'door') {
      drawPrompt('E · Ir embora', HOTSPOTS.door.x, HOTSPOTS.door.y - 24);
    } else if (currentHotspot === 'bookshelf') {
      drawPrompt('E · Ler um livro', HOTSPOTS.bookshelf.x, HOTSPOTS.bookshelf.y - 26);
    } else if (currentHotspot === 'sofa') {
      drawPrompt('E · Examinar o sofá', HOTSPOTS.sofa.x, HOTSPOTS.sofa.y - 28);
    } else if (currentHotspot === 'coffeeTable') {
      drawPrompt('E · Olhar a mesa de centro', HOTSPOTS.coffeeTable.x, HOTSPOTS.coffeeTable.y - 26);
    } else if (currentHotspot === 'lamp') {
      drawPrompt('E · Acender a luminária', HOTSPOTS.lamp.x, HOTSPOTS.lamp.y - 24);
    } else if (currentHotspot === 'diningTable') {
      drawPrompt('E · Examinar a mesa', HOTSPOTS.diningTable.x, HOTSPOTS.diningTable.y - 30);
    } else if (currentHotspot === 'plant') {
      drawPrompt('E · Cuidar da planta', HOTSPOTS.plant.x, HOTSPOTS.plant.y - 24);
    } else if (currentHotspot === 'photo') {
      drawPrompt('E · Ver a fotografia', HOTSPOTS.photo.x, HOTSPOTS.photo.y - 24);
    }

    if (!state.fridgeOpen && !state.hasGlass) {
      ctx.fillStyle = '#fff1f8'; ctx.font = 'bold 12px monospace'; ctx.fillText('✧', 760, 216);
    }
  }

  function update(dt) {
    if (!active || state.completed || state.failed || vn.hidden === false || intro.hidden === false) return;
    const up = keys.has('ArrowUp') || keys.has('w') || touchDirections.has('up');
    const down = keys.has('ArrowDown') || keys.has('s') || touchDirections.has('down');
    const left = keys.has('ArrowLeft') || keys.has('a') || touchDirections.has('left');
    const right = keys.has('ArrowRight') || keys.has('d') || touchDirections.has('right');
    let dx = (right ? 1 : 0) - (left ? 1 : 0);
    let dy = (down ? 1 : 0) - (up ? 1 : 0);
    const moving = dx !== 0 || dy !== 0;
    if (moving) {
      const magnitude = Math.hypot(dx, dy) || 1;
      dx /= magnitude; dy /= magnitude;
      const speed = (keys.has('Shift') ? 215 : 168) * dt;
      const nextX = state.player.x + dx * speed;
      const nextY = state.player.y + dy * speed;
      if (canMoveTo(nextX, state.player.y)) state.player.x = nextX;
      if (canMoveTo(state.player.x, nextY)) state.player.y = nextY;
      if (Math.abs(dx) > Math.abs(dy)) state.player.direction = dx > 0 ? 'direita' : 'esquerda';
      else state.player.direction = dy > 0 ? 'frente' : 'costas';
    }
    currentHotspot = getNearbyHotspot();
    if (currentHotspot === 'fridge') setHint(state.fridgeOpen ? 'A geladeira está aberta. Aperte Interagir para pegar o copo.' : 'Aperte Interagir para abrir a geladeira.');
    else if (currentHotspot === 'wine') setHint('A garrafa está na bancada. Aperte Interagir para pegá-la.');
    else if (currentHotspot === 'arthur') setHint(state.hasMixedWine ? 'Você já pode entregar a bebida a Arthur.' : 'Arthur está esperando, mas primeiro prepare o copo com vinho.');
    else if (currentHotspot === 'tv') setHint('A TV está ligada em uma comédia romântica antiga.');
    else if (currentHotspot === 'flowers') setHint('As flores na mesa foram arrumadas para esta noite.');
    else if (currentHotspot === 'door') setHint('A porta está logo ali. Se decidir ir embora, a noite terminará e a fase será perdida.');
    else if (currentHotspot === 'bookshelf') setHint('Alguns livros que Malu já leu estão organizados na estante.');
    else if (currentHotspot === 'sofa') setHint('O sofá parece confortável. Há uma manta dobrada no braço.');
    else if (currentHotspot === 'coffeeTable') setHint('Um livro e uma xícara ficaram esquecidos na mesa de centro.');
    else if (currentHotspot === 'lamp') setHint('A luminária deixa a sala com uma luz quentinha.');
    else if (currentHotspot === 'diningTable') setHint('A mesa está arrumada para uma noite especial.');
    else if (currentHotspot === 'plant') setHint('A planta parece precisar de um pouquinho de água.');
    else if (currentHotspot === 'photo') setHint('Uma fotografia antiga guarda uma lembrança querida.');
    else setHint('Explore a casa: encontre o copo na geladeira e a garrafa de vinho na bancada.');
  }

  function updateHearts() {
    hearts.textContent = `${'♥ '.repeat(state.hearts)}${'♡ '.repeat(5 - state.hearts)}`.trim();
    hearts.setAttribute('aria-label', `${state.hearts} de 5 corações`);
  }

  function setSpeaker(name) {
    speaker.textContent = name;
    speaker.setAttribute('aria-label', `Balão de fala de ${name}`);
    maluPortrait.classList.toggle('is-speaking', name === 'MALU');
    maluPortrait.classList.toggle('is-listening', name !== 'MALU');
    arthurPortrait.classList.toggle('is-speaking', name === 'ARTHUR');
    arthurPortrait.classList.toggle('is-listening', name !== 'ARTHUR');
  }

  function showLine(name, text) {
    setSpeaker(name);
    dialogueText.classList.remove('is-typing');
    dialogueText.textContent = text;
    void dialogueText.offsetWidth;
    dialogueText.classList.add('is-typing');
    choicePrompt.hidden = true;
    choices.hidden = true;
    choices.innerHTML = '';
    advanceButton.hidden = false;
  }

  const responseRounds = [
    {
      correct: {
        text: 'Eu não aguento mais essa história de ficar.',
        arthur: 'Eu também não, queria que não fosse tão difícil.'
      },
      neutral: {
        text: 'Quer me contar o que está sentindo?',
        arthur: 'É difícil explicar. Só sei que tenho medo de perder o que a gente já tem.'
      },
      wrong: {
        text: 'Acho que é melhor deixar tudo como está.',
        arthur: 'Tudo bem... não quero insistir em algo que talvez você não queira.'
      }
    },
    {
      correct: {
        text: 'Então você tá me pedindo em namoro?',
        arthur: 'Depende, você aceitaria?'
      },
      neutral: {
        text: 'Você também queria que as coisas fossem diferentes?',
        arthur: 'Queria. Só não sei se você imagina o mesmo futuro que eu.'
      },
      wrong: {
        text: 'Não sei se vale a pena tentar agora.',
        arthur: 'Entendo... talvez seja melhor não apressar uma decisão tão importante.'
      }
    },
    {
      correct: {
        text: 'Óbvio que aceitaria, então você quer namorar comigo?',
        arthur: 'Mais que tudo no mundo.'
      },
      neutral: {
        text: 'Eu gosto de você, mas tenho medo de mudar tudo.',
        arthur: 'Eu também tenho medo, mas não queria deixar esse sentimento passar.'
      },
      wrong: {
        text: 'Acho que não quero namorar.',
        arthur: 'Eu precisava ser sincero com você. Não vou te pressionar.'
      }
    }
  ];

  const dialogueFlow = [
    { speaker: 'MALU', text: 'E aí, como você tá?' },
    { speaker: 'ARTHUR', text: 'Você sabe que não muito bem.' },
    { choice: 0 },
    { speaker: 'ARTHUR', responseFor: 0 },
    { choice: 1 },
    { speaker: 'ARTHUR', responseFor: 1 },
    { choice: 2 },
    { speaker: 'ARTHUR', responseFor: 2 }
  ];

  function showChoices(roundIndex) {
    const round = responseRounds[roundIndex];
    setSpeaker('MALU');
    dialogueText.textContent = roundIndex === 0
      ? 'O que Malu responde a Arthur?'
      : roundIndex === 1
        ? 'Como Malu vai responder?'
        : 'O que ela diz agora?';
    choicePrompt.textContent = 'Escolha como Malu vai responder:';
    choicePrompt.hidden = false;
    choices.hidden = false;
    advanceButton.hidden = true;
    choices.innerHTML = '';
    const options = ['correct', 'neutral', 'wrong'].map((kind) => ({
      kind,
      text: round[kind].text,
      mark: '♥'
    }));
    // A ordem varia para não deixar a resposta certa sempre na primeira posição.
    if (roundIndex === 1) options.reverse();
    if (roundIndex === 2) [options[0], options[1]] = [options[1], options[0]];
    options.forEach((option) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'phase5-choice';
      button.innerHTML = `<span class="choice-mark" aria-hidden="true">${option.mark}</span><span></span>`;
      button.querySelector('span:last-child').textContent = option.text;
      button.addEventListener('click', () => chooseResponse(roundIndex, option));
      choices.appendChild(button);
    });
  }

  function chooseResponse(roundIndex, option) {
    state.choicesMade += 1;
    lastChoiceKind = option.kind;
    if (option.kind === 'correct') {
      state.correctChoices += 1;
      conversationCorrect += 1;
      state.hearts = clamp(state.hearts + 1, 0, 5);
      showToast('Arthur parece mais confiante. +1 coração ♡');
    } else if (option.kind === 'wrong') {
      state.hearts = clamp(state.hearts - 1, 0, 5);
      showToast('A conversa ficou um pouco mais difícil. −1 coração');
    } else {
      showToast('A conversa continua, mas o coração ficou igual.');
    }
    updateHearts();
    showLine('MALU', option.text);
    save(false);
    advanceButton.focus?.();
  }

  function startConversation() {
    modeToNovel();
    conversationCorrect = 0;
    lastChoiceKind = null;
    currentStep = 0;
    state.hearts = 2;
    state.correctChoices = 0;
    state.choicesMade = 0;
    updateHearts();
    showFlowStep();
  }

  function modeToNovel() {
    vn.hidden = false;
    intro.hidden = true;
    currentStep = 0;
  }

  function showFlowStep() {
    const step = dialogueFlow[currentStep];
    if (!step) return finishConversation();
    if (Object.prototype.hasOwnProperty.call(step, 'choice')) {
      showChoices(step.choice);
      return;
    }
    if (step.responseFor !== undefined) {
      const response = responseRounds[step.responseFor][lastChoiceKind || 'neutral'];
      showLine('ARTHUR', response.arthur);
      return;
    }
    showLine(step.speaker, step.text);
  }

  function advanceConversation() {
    currentStep += 1;
    if (currentStep >= dialogueFlow.length) {
      if (conversationCorrect === 3 && state.choicesMade === 3) showSuccess();
      else showFailure();
      return;
    }
    showFlowStep();
  }

  function finishConversation() {
    if (conversationCorrect === 3 && state.choicesMade === 3) showSuccess();
    else showFailure();
  }

  function showSuccess() {
    vn.hidden = true;
    ending.hidden = false;
    endingCard.classList.remove('is-failure');
    endingTitle.textContent = 'Vocês agora são um casal! ♡';
    endingKicker.textContent = 'OUR PINK WORLD · FINAL FELIZ';
    endingText.textContent = 'Arthur e Malu finalmente disseram o que sentiam. E agora começa uma nova parte da história de vocês.';
    kissImage.hidden = false;
    state.completed = true;
    state.failed = false;
    save(false);
    onComplete();
  }

  function showFailure(reason = state.failureReason || 'dialogue') {
    vn.hidden = true;
    ending.hidden = false;
    endingCard.classList.add('is-failure');
    endingTitle.textContent = reason === 'left-house' ? 'Malu decidiu ir embora...' : 'Vocês decidiram não namorar...';
    endingKicker.textContent = 'OUR PINK WORLD · FIM DA FASE';
    endingText.textContent = reason === 'left-house'
      ? 'Malu saiu pela porta antes de conversar com Arthur. A noite terminou ali, e o pedido não aconteceu.'
      : 'A conversa não saiu como Malu esperava. Talvez seja melhor tentar novamente e escolher as palavras com carinho.';
    kissImage.hidden = true;
    state.completed = false;
    state.failed = true;
    state.failureReason = reason;
    save(false);
  }

  function interact() {
    if (!active || !intro.hidden || !vn.hidden || !ending.hidden) return;
    currentHotspot = getNearbyHotspot();
    if (!currentHotspot) { showToast('Não há nada para interagir por aqui.'); return; }

    if (currentHotspot === 'fridge') {
      if (!state.fridgeOpen) {
        state.fridgeOpen = true;
        showToast('A geladeira foi aberta. Pegue o copo!');
      } else if (!state.hasGlass) {
        state.hasGlass = true;
        if (state.hasWine) {
          state.hasMixedWine = true;
          showToast('Copo + vinho: você preparou a bebida! ♡');
        } else {
          showToast('Você pegou um copo! 🥛');
        }
      } else {
        showToast('Você já pegou o copo.');
      }
      updateInventory(); save(false); render(); return;
    }
    if (currentHotspot === 'wine') {
      if (!state.hasWine) {
        state.hasWine = true;
        showToast('Você pegou a garrafa de vinho! 🍷');
        if (state.hasGlass) {
          state.hasMixedWine = true;
          showToast('Copo + vinho: você preparou a bebida! ♡');
        }
      } else showToast('Você já pegou a garrafa.');
      updateInventory(); save(false); render(); return;
    }
    if (currentHotspot === 'arthur') {
      if (!state.hasMixedWine) {
        showToast('Primeiro pegue o copo e a garrafa de vinho.');
        return;
      }
      startConversation();
      return;
    }
    if (currentHotspot === 'tv') {
      showToast('A comédia romântica está pausada bem na melhor parte.');
      return;
    }
    if (currentHotspot === 'flowers') {
      showToast('Malu ajeita as flores da mesa e respira fundo. ♡');
      return;
    }
    if (currentHotspot === 'door') {
      state.failureReason = 'left-house';
      save(false);
      showFailure('left-house');
      return;
    }
    const extraMessages = {
      bookshelf: 'Malu passa os dedos pelas lombadas. Um livro antigo chama sua atenção. 📚',
      sofa: 'A manta no sofá ainda está quentinha. Malu sorri ao lembrar de tardes tranquilas. ♡',
      coffeeTable: 'Há uma xícara e um livro sobre a mesa. Malu deixa tudo organizado.',
      lamp: 'Malu ajusta a luminária. A sala fica ainda mais aconchegante. ✨',
      diningTable: 'A mesa está pronta para duas pessoas. Tudo parece no lugar.',
      plant: 'Malu confere a terra do vaso e ajeita as folhas. 🌿',
      photo: 'Malu observa a fotografia por um instante e sente o coração apertar.'
    };
    if (extraMessages[currentHotspot]) {
      showToast(extraMessages[currentHotspot]);
      return;
    }
  }

  function loop(timestamp) {
    if (!running) return;
    if (!previousTime) previousTime = timestamp;
    const dt = Math.min((timestamp - previousTime) / 1000, 0.04);
    previousTime = timestamp;
    elapsed += dt;
    update(dt);
    render();
    animationId = requestAnimationFrame(loop);
  }

  function start() {
    active = true;
    loadAssets();
    vn.hidden = true;
    ending.hidden = true;
    intro.hidden = state.started && !state.completed && !state.failed;
    if (state.completed) { intro.hidden = true; showSuccess(); }
    else if (state.failed) { intro.hidden = true; showFailure(); }
    updateInventory(); updateHearts();
    if (!running) {
      running = true;
      previousTime = 0;
      animationId = requestAnimationFrame(loop);
    }
    render();
  }

  function stop() {
    active = false;
    running = false;
    cancelAnimationFrame(animationId);
    keys.clear(); touchDirections.clear();
  }

  function reset() {
    stop();
    state = freshState();
    currentStep = 0; conversationCorrect = 0; lastChoiceKind = null; currentHotspot = null;
    vn.hidden = true; ending.hidden = true; intro.hidden = false;
    updateInventory(); updateHearts();
    localStorage.removeItem(SAVE_KEY);
  }

  function replay() { reset(); start(); }
  function backToPhases() { stop(); onBack({ completed: state.completed }); }

  beginButton.addEventListener('click', () => {
    state.started = true;
    intro.hidden = true;
    updateInventory();
    setHint('Explore a casa e encontre os dois itens para preparar a bebida.');
    save(false);
  });
  interactButton.addEventListener('click', interact);
  saveButton.addEventListener('click', () => save(true));
  backButton.addEventListener('click', backToPhases);
  introBackButton.addEventListener('click', backToPhases);
  novelBackButton.addEventListener('click', backToPhases);
  endingBack.addEventListener('click', backToPhases);
  replayButton.addEventListener('click', replay);
  advanceButton.addEventListener('click', advanceConversation);

  dirButtons.forEach((button) => {
    const dir = button.dataset.phase5Dir;
    const down = (event) => { event.preventDefault(); touchDirections.add(dir); };
    const up = (event) => { event.preventDefault(); touchDirections.delete(dir); };
    button.addEventListener('pointerdown', down);
    ['pointerup','pointercancel','pointerleave','lostpointercapture'].forEach((name) => button.addEventListener(name, up));
  });

  document.addEventListener('keydown', (event) => {
    if (!active || !intro.hidden || !vn.hidden || !ending.hidden) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','Shift'].includes(key)) {
      keys.add(key); event.preventDefault();
    } else if (key === 'e' || key === 'Enter' || key === ' ') {
      event.preventDefault(); interact();
    }
  });
  document.addEventListener('keyup', (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    keys.delete(key);
  });
  window.addEventListener('blur', () => { keys.clear(); touchDirections.clear(); });

  return {
    start, stop, save, reset, replay, getSaveData,
    isCompleted: () => state.completed,
    isFailed: () => state.failed
  };
}
