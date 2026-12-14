const WIDTH = 960;
const HEIGHT = 540;
const SAVE_KEY = 'ourPinkWorld.phase3.v2';
const ASSET = (name) => new URL(`../assets/personagens/${name}`, import.meta.url).href;
const $ = (id) => document.getElementById(id);

const ASSETS = {
  maluConfronto: ASSET('fase3-malu-confronto-sombra-masculina.png'),
  arthurConfronto: ASSET('fase3-arthur-confronto-sombra-feminina.png'),
  maluFrente: ASSET('fase3-malu-frente.png'),
  arthurFrente: ASSET('fase3-arthur-frente.png'),
  colo: ASSET('fase3-malu-no-colo-de-arthur.png'),
  beijoBanco: ASSET('fase3-beijo-no-banco.png')
};

const SHOP = { x: 455, y: 438, radius: 92 };
const ARTHUR = { x: 842, y: 440, radius: 105 };
const MOVE_SPEED = 190;

export function createPhase3({ onBack = () => {}, onSave = () => {}, onComplete = () => {} } = {}) {
  const canvas = $('phase3-canvas');
  const ctx = canvas.getContext('2d');
  const completion = $('phase3-complete');
  const screen = $('phase3-screen');
  const objective = $('phase3-objective');
  const shotCount = $('phase3-shot-count');
  const interactButton = $('phase3-interact');
  const controls = $('phase3-controls');
  const shopModal = $('phase3-shop-modal');
  const shopStatus = $('phase3-shop-status');
  const buyButton = $('phase3-buy');
  const shotButton = $('phase3-shot');
  const toast = $('phase3-toast');
  const images = {};
  const keys = new Set();
  const touchDirections = new Set();

  function freshState() {
    return {
      version: 2,
      completed: false,
      stage: 'intro',
      stageElapsed: 0,
      drinkPurchased: false,
      shots: 0,
      player: { x: 92, y: 438 }
    };
  }

  function readState() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (!saved || saved.version !== 2) return freshState();
      const clean = freshState();
      clean.completed = Boolean(saved.completed);
      clean.stage = ['intro', 'introFade', 'mission', 'approach', 'comfort', 'kiss', 'fade'].includes(saved.stage)
        ? saved.stage : 'intro';
      clean.stageElapsed = Math.max(0, Number(saved.stageElapsed) || 0);
      clean.drinkPurchased = Boolean(saved.drinkPurchased);
      clean.shots = Math.max(0, Math.min(4, Number(saved.shots) || 0));
      clean.player = {
        x: Math.max(40, Math.min(920, Number(saved.player?.x) || 92)),
        y: Math.max(365, Math.min(495, Number(saved.player?.y) || 438))
      };
      return clean;
    } catch (error) {
      console.warn('Não foi possível recuperar o progresso da Fase 3:', error);
      return freshState();
    }
  }

  let state = readState();
  let running = false;
  let rafId = 0;
  let previousTime = 0;
  let rainOffset = 0;
  let walkTime = 0;
  let moving = false;
  let toastTimer = 0;
  let shopOpen = false;
  let drinkAnim = 0;
  let approachOrigin = null;
  let introProgressAtStart = state.stageElapsed;

  function getSaveData() {
    return {
      version: 2,
      completed: state.completed,
      stage: state.stage,
      stageElapsed: state.stageElapsed,
      drinkPurchased: state.drinkPurchased,
      shots: state.shots,
      player: { ...state.player }
    };
  }

  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(getSaveData()));
      onSave(getSaveData());
      return true;
    } catch (error) {
      console.error('Não foi possível salvar a Fase 3:', error);
      return false;
    }
  }

  function updateInterface() {
    const isMission = state.stage === 'mission';
    screen.classList.toggle('is-mission', isMission);
    controls.hidden = !isMission;
    objective.hidden = !isMission;
    shotCount.textContent = state.drinkPurchased ? `${state.shots}/4 doses` : 'Bebida: não comprada';
    if (!state.drinkPurchased) {
      objective.textContent = 'MISSÃO: encontre a vendinha, compre uma bebida e tome 4 doses antes de procurar Arthur.';
      interactButton.textContent = 'INTERAGIR';
    } else if (state.shots < 4) {
      objective.textContent = `MISSÃO: tome as 4 doses na vendinha (${state.shots}/4) e depois vá até Arthur na praça.`;
      interactButton.textContent = 'INTERAGIR';
    } else {
      objective.textContent = 'MISSÃO: encontre Arthur no banco da praça.';
      interactButton.textContent = 'FALAR COM ARTHUR';
    }
    if (shopOpen) {
      shopModal.hidden = false;
      buyButton.hidden = state.drinkPurchased;
      shotButton.hidden = !state.drinkPurchased || state.shots >= 4;
      shotButton.textContent = `Tomar shot · ${state.shots}/4`;
      shopStatus.textContent = !state.drinkPurchased
        ? 'Uma bebida para acompanhar o caminho até a praça.'
        : state.shots < 4
          ? `Você já tomou ${state.shots} de 4 shots. Tome todos aqui antes de sair.`
          : 'Pronto. Você já pode ir até Arthur no banco da praça.';
    } else {
      shopModal.hidden = true;
    }
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2400);
  }

  function start() {
    stop();
    completion.hidden = !state.completed;
    if (state.completed) {
      drawBlack();
      updateInterface();
      return;
    }
    if (state.stage === 'approach') {
      approachOrigin = { malu: { ...state.player }, arthur: { x: ARTHUR.x, y: ARTHUR.y } };
    }
    introProgressAtStart = state.stageElapsed;
    updateInterface();
    previousTime = 0;
    running = true;
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    previousTime = 0;
    keys.clear();
    touchDirections.clear();
  }

  function reset() {
    state = freshState();
    shopOpen = false;
    approachOrigin = null;
    save();
    completion.hidden = true;
    updateInterface();
    drawBlack();
  }

  function replay() {
    reset();
    start();
  }

  function goBack() {
    save();
    stop();
    shopOpen = false;
    shopModal.hidden = true;
    onBack({ completed: state.completed, phase: 3 });
  }

  function finish() {
    if (state.completed) return;
    state.completed = true;
    state.stage = 'fade';
    state.stageElapsed = 4;
    save();
    stop();
    drawBlack();
    completion.hidden = false;
    controls.hidden = true;
    objective.hidden = true;
    onComplete(getSaveData());
  }

  function enterStage(stage) {
    state.stage = stage;
    state.stageElapsed = 0;
    if (stage === 'mission') updateInterface();
    if (stage === 'approach') {
      approachOrigin = { malu: { ...state.player }, arthur: { x: ARTHUR.x, y: ARTHUR.y } };
      updateInterface();
    }
    save();
  }

  function loop(timestamp) {
    if (!running) return;
    const delta = previousTime ? Math.min((timestamp - previousTime) / 1000, 0.05) : 0;
    previousTime = timestamp;
    rainOffset = (rainOffset + delta * 255) % 640;

    if (state.stage === 'mission') updateMission(delta);
    else if (state.stage === 'intro' || state.stage === 'introFade' || state.stage === 'approach' || state.stage === 'comfort' || state.stage === 'kiss' || state.stage === 'fade') {
      state.stageElapsed += delta;
      if (state.stage === 'intro' && state.stageElapsed >= 9.5) enterStage('introFade');
      else if (state.stage === 'introFade' && state.stageElapsed >= 1.25) enterStage('mission');
      else if (state.stage === 'approach' && state.stageElapsed >= 4.2) enterStage('comfort');
      else if (state.stage === 'comfort' && state.stageElapsed >= 8.5) enterStage('kiss');
      else if (state.stage === 'kiss' && state.stageElapsed >= 4.2) enterStage('fade');
      else if (state.stage === 'fade' && state.stageElapsed >= 4.5) { finish(); return; }
    }

    if (drinkAnim > 0) drinkAnim = Math.max(0, drinkAnim - delta);
    drawScene();
    rafId = requestAnimationFrame(loop);
  }

  function updateMission(delta) {
    const dx = (keys.has('ArrowRight') || keys.has('d') || touchDirections.has('right') ? 1 : 0)
      - (keys.has('ArrowLeft') || keys.has('a') || touchDirections.has('left') ? 1 : 0);
    const dy = (keys.has('ArrowDown') || keys.has('s') || touchDirections.has('down') ? 1 : 0)
      - (keys.has('ArrowUp') || keys.has('w') || touchDirections.has('up') ? 1 : 0);
    const length = Math.hypot(dx, dy);
    moving = length > 0;
    if (shopOpen) { moving = false; return; }
    if (moving) {
      const run = keys.has('Shift') || touchDirections.has('run');
      const speed = MOVE_SPEED * (run ? 1.38 : 1);
      state.player.x = clamp(state.player.x + (dx / length) * speed * delta, 42, 920);
      state.player.y = clamp(state.player.y + (dy / length) * speed * delta, 365, 495);
      walkTime += delta * (run ? 15 : 10);
    }
  }

  function interact() {
    if (state.completed || state.stage !== 'mission' || shopOpen) return;
    const shopDistance = distance(state.player, SHOP);
    const arthurDistance = distance(state.player, ARTHUR);

    if (shopDistance <= SHOP.radius) {
      shopOpen = true;
      updateInterface();
      return;
    }
    if (arthurDistance <= ARTHUR.radius) {
      if (!state.drinkPurchased) {
        showToast('Passe primeiro na vendinha e compre uma bebida.');
      } else if (state.shots < 4) {
        showToast(`Ainda faltam ${4 - state.shots} shots. Volte à vendinha para terminar.`);
      } else {
        enterStage('approach');
      }
      return;
    }
    showToast('Explore o caminho: a vendinha fica no meio do trajeto.');
  }

  function buyDrink() {
    if (state.stage !== 'mission' || !shopOpen || state.drinkPurchased) return;
    state.drinkPurchased = true;
    save();
    updateInterface();
    showToast('Bebida comprada! Tome os 4 shots aqui na vendinha.');
  }

  function takeShot() {
    if (state.stage !== 'mission' || !shopOpen || !state.drinkPurchased || state.shots >= 4) return;
    state.shots += 1;
    drinkAnim = 0.75;
    save();
    updateInterface();
    if (state.shots === 4) showToast('Você tomou os quatro shots. Agora vá até Arthur.');
  }

  function closeShop() {
    shopOpen = false;
    updateInterface();
  }

  function drawScene() {
    if (state.stage === 'intro') drawSplitConfrontation();
    else if (state.stage === 'introFade') drawIntroTransition();
    else if (state.stage === 'mission') drawMissionWorld();
    else if (state.stage === 'approach') drawApproach();
    else if (state.stage === 'comfort') drawComfort();
    else if (state.stage === 'kiss') drawKiss();
    else if (state.stage === 'fade') drawFinalFade();
  }

  function drawBlack() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    rect(0, 0, WIDTH, HEIGHT, '#03040a');
  }

  // Abertura em tela dividida: duas casas, dois conflitos no mesmo instante.
  function drawSplitConfrontation() {
    drawHousePanel(0, 480, 'malu');
    drawHousePanel(480, 480, 'arthur');
    const t = state.stageElapsed;
    const drift = Math.sin(t * 2.6) * 3;
    drawImage('maluConfronto', 25 + drift, 74, 430, 420);
    drawImage('arthurConfronto', 505 - drift, 74, 430, 420);
    rect(477, 0, 6, HEIGHT, '#74758b');
    rect(479, 0, 2, HEIGHT, '#c2a6b8');
    label('CASA DE MALU', 24, 34, '#e6d5df', 10);
    label('CASA DE ARTHUR', 504, 34, '#e6d5df', 10);
    drawRain(0.22);
    vignette(0.36);
  }

  function drawHousePanel(x, width, kind) {
    const wall = kind === 'malu' ? '#3a2b44' : '#263247';
    const trim = kind === 'malu' ? '#79516b' : '#526078';
    const floor = kind === 'malu' ? '#4a3548' : '#374052';
    rect(x, 0, width, HEIGHT, wall);
    rect(x + 12, 48, width - 24, 292, kind === 'malu' ? '#594052' : '#39435b');
    // janela com chuva do lado de fora
    rect(x + 42, 80, 132, 132, '#141c31');
    rect(x + 42, 80, 132, 7, trim);
    rect(x + 42, 205, 132, 7, trim);
    rect(x + 104, 80, 7, 132, trim);
    for (let i = 0; i < 12; i += 1) rect(x + 48 + i * 10, 88 + (i * 17) % 104, 2, 12, 'rgba(173,196,220,.45)');
    // parede, quadros e móveis baixos dão identidade diferente a cada casa.
    rect(x + 220, 98, 110, 68, kind === 'malu' ? '#8a607e' : '#53617a');
    rect(x + 228, 106, 94, 52, kind === 'malu' ? '#c18aa6' : '#77859d');
    rect(x + 205, 275, 220, 46, kind === 'malu' ? '#70506c' : '#49536b');
    rect(x + 218, 252, 194, 26, kind === 'malu' ? '#9a718c' : '#67748a');
    rect(x + 12, 340, width - 24, 8, trim);
    rect(x, 348, width, 192, floor);
    for (let y = 372; y < HEIGHT; y += 34) {
      rect(x, y, width, 2, 'rgba(12,12,23,.28)');
      for (let bx = x + 34; bx < x + width; bx += 112) rect(bx, y - 15, 2, 17, 'rgba(12,12,23,.22)');
    }
    rect(x + 20, 456, 174, 42, 'rgba(10,12,22,.28)');
  }

  function drawIntroTransition() {
    const progress = clamp(state.stageElapsed / 1.25, 0, 1);
    drawSplitConfrontation();
    ctx.fillStyle = `rgba(2,3,10,${progress})`;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  function drawMissionWorld() {
    drawTownParkBackground();
    drawShop();
    drawBench(510, 205, 420, 190);
    // Arthur espera próximo ao banco; Malu percorre o caminho contínuo entre os pontos.
    drawCharacter('arthurFrente', ARTHUR.x, ARTHUR.y, 55, 116, Math.sin(walkTime * 0.65) * 1.2);
    drawCharacter('maluFrente', state.player.x, state.player.y, 62, 116, moving ? Math.abs(Math.sin(walkTime)) * 3 : Math.sin(walkTime * 1.1) * 1.1);
    if (drinkAnim > 0) drawDrinkEffect(state.player.x, state.player.y - 128, drinkAnim);
    drawRain(0.54);
    vignette(0.22);
    // Indicadores discretos de proximidade, sem personagens saltando de posição.
    if (distance(state.player, SHOP) < 128 && !state.drinkPurchased) drawMarker(SHOP.x, SHOP.y - 130, '♡');
    if (distance(state.player, ARTHUR) < 145) drawMarker(ARTHUR.x, ARTHUR.y - 135, '…');
  }

  function drawTownParkBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    sky.addColorStop(0, '#11182b'); sky.addColorStop(0.56, '#20283a'); sky.addColorStop(1, '#252838');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, WIDTH, HEIGHT);
    // Silhuetas de casas e janelas ao fundo.
    for (let i = 0; i < 8; i += 1) {
      const x = i * 128 - 14;
      const h = 110 + (i % 3) * 32;
      rect(x, 178 - h / 3, 112, h + 62, i % 2 ? '#1a2234' : '#202439');
      for (let wx = x + 14; wx < x + 100; wx += 30) {
        rect(wx, 206 + (i % 2) * 8, 10, 15, 'rgba(201,174,166,.30)');
      }
    }
    // Linha de árvores e área verde da praça à direita.
    rect(0, 310, WIDTH, 16, '#17251f');
    for (let i = 0; i < 9; i += 1) {
      const x = i * 118 + 18;
      rect(x + 24, 156, 16, 185, '#19251f');
      circle(x + 31, 154 + (i % 3) * 13, 57 + (i % 2) * 10, i % 2 ? '#15251f' : '#182920');
    }
    rect(0, 326, WIDTH, 214, '#303343');
    rect(0, 326, WIDTH, 5, '#414555');
    // Caminho de pedra molhado.
    rect(0, 368, WIDTH, 172, '#3a3b4b');
    for (let y = 380; y < 540; y += 38) {
      rect(0, y, WIDTH, 2, 'rgba(15,18,30,.30)');
      for (let x = (y % 3) * 42; x < WIDTH; x += 105) rect(x, y - 15, 2, 17, 'rgba(15,18,30,.24)');
    }
    for (let i = 0; i < 20; i += 1) {
      ctx.fillStyle = 'rgba(146,171,197,.20)';
      ctx.beginPath(); ctx.ellipse((i * 73 + 18) % WIDTH, 456 + (i % 4) * 19, 15 + (i % 3) * 8, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    }
    drawStreetLamp(115, 170);
  }

  function drawShop() {
    // Vendinha compacta, com fachada de madeira e toldo rosa.
    rect(357, 220, 206, 156, '#523c49');
    rect(365, 230, 190, 142, '#9b6b75');
    rect(374, 241, 170, 112, '#d0a0a7');
    rect(368, 207, 184, 28, '#382d3e');
    rect(359, 198, 202, 14, '#d17f9e');
    for (let i = 0; i < 7; i += 1) rect(364 + i * 28, 212, 16, 25, i % 2 ? '#f0b4c9' : '#9f5577');
    // Vitrine iluminada.
    rect(387, 254, 94, 73, '#544459');
    rect(394, 261, 80, 59, '#f1c3c7');
    rect(399, 267, 70, 3, '#fff0e7');
    // Garrafas coloridas na vitrine.
    drawBottle(405, 279, '#80b98c'); drawBottle(427, 276, '#dca86d'); drawBottle(449, 281, '#a9b6d7');
    rect(494, 252, 42, 120, '#5a394a');
    rect(501, 260, 28, 106, '#a66b7c');
    rect(520, 322, 4, 4, '#f7d88e');
    label('VENDINHA', 460, 192, '#f5dce5', 10, 'center');
    rect(380, 372, 160, 5, '#d18ea5');
  }

  function drawBottle(x, y, color) {
    rect(x + 5, y, 7, 6, '#f1d8c4');
    rect(x + 2, y + 6, 13, 7, color);
    rect(x, y + 13, 17, 25, color);
    rect(x + 3, y + 17, 3, 16, 'rgba(255,255,255,.35)');
    rect(x + 2, y + 37, 13, 3, '#6c5363');
  }

  function drawBench(x, y, w, h) {
    rect(x + 18, y + 7, w - 36, 20, '#815c65');
    rect(x + 18, y + 33, w - 36, 18, '#815c65');
    rect(x + 18, y + 57, w - 36, 17, '#815c65');
    rect(x + 12, y + 4, w - 24, 4, '#c08b8d');
    rect(x + 12, y + 30, w - 24, 4, '#c08b8d');
    rect(x + 12, y + 54, w - 24, 4, '#c08b8d');
    rect(x + 30, y + 76, 10, h - 77, '#302b3c');
    rect(x + w - 40, y + 76, 10, h - 77, '#302b3c');
    rect(x + 2, y + 4, 10, h - 5, '#302b3c');
    rect(x + w - 12, y + 4, 10, h - 5, '#302b3c');
  }

  function drawApproach() {
    drawTownParkBackground();
    drawBench(510, 205, 420, 190);
    const p = easeInOut(clamp(state.stageElapsed / 3.15, 0, 1));
    const startM = approachOrigin?.malu || state.player;
    const startA = approachOrigin?.arthur || ARTHUR;
    const maluX = lerp(startM.x, 665, p);
    const maluY = lerp(startM.y, 438, p);
    const arthurX = lerp(startA.x, 775, p);
    const arthurY = lerp(startA.y, 438, p);
    const bob = Math.sin(state.stageElapsed * 10) * (1 - p) * 2.5;
    drawCharacter('maluFrente', maluX, maluY, 62, 116, bob);
    drawCharacter('arthurFrente', arthurX, arthurY, 55, 116, -bob * 0.7);
    // A imagem conjunta entra progressivamente no mesmo espaço, sem corte seco.
    const join = easeInOut(clamp((state.stageElapsed - 2.45) / 1.45, 0, 1));
    if (join > 0) drawImageAlpha('colo', 500, 42, 435, 422, join, 0, -Math.sin(state.stageElapsed * 1.8) * 1.2);
    drawRain(0.88);
    vignette(0.28);
  }

  function drawComfort() {
    drawParkClose();
    const breathing = Math.sin(state.stageElapsed * 1.45) * 1.5;
    drawImage('colo', 500, 42 + breathing, 435, 422);
    drawTears(state.stageElapsed, 500, 42, 435, 422);
    drawRain(0.92);
    vignette(0.27);
  }

  function drawKiss() {
    drawParkClose();
    const transition = easeInOut(clamp(state.stageElapsed / 1.8, 0, 1));
    const breath = Math.sin(state.stageElapsed * 1.4) * 1.1;
    // Sobreposição gradual de duas poses no mesmo enquadramento: a troca não teletransporta o casal.
    drawImageAlpha('colo', 500, 42 + breath, 435, 422, 1 - transition, 0, 0);
    drawImageAlpha('beijoBanco', 475, 64 + breath, 512, 345, transition, 0, 0);
    drawRain(0.70);
    vignette(0.30);
  }

  function drawFinalFade() {
    drawParkClose();
    drawImage('beijoBanco', 475, 64, 512, 345);
    drawRain(0.38);
    const alpha = easeInOut(clamp(state.stageElapsed / 4.5, 0, 1));
    rect(0, 0, WIDTH, HEIGHT, `rgba(2,3,8,${alpha})`);
  }

  function drawParkClose() {
    const g = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    g.addColorStop(0, '#10172a'); g.addColorStop(0.5, '#1a2334'); g.addColorStop(1, '#252839');
    ctx.fillStyle = g; ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = 'rgba(198,207,224,.13)';
    ctx.beginPath(); ctx.arc(748, 106, 51, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 8; i += 1) {
      const x = i * 140 - 32;
      rect(x + 32, 183, 17, 260, '#111b27');
      circle(x + 40, 155 + (i % 3) * 17, 70, i % 2 ? '#111c29' : '#152130');
    }
    rect(0, 365, WIDTH, 175, '#282b3c');
    rect(0, 365, WIDTH, 4, '#414456');
    for (let i = 0; i < 20; i += 1) {
      ctx.fillStyle = 'rgba(141,167,194,.17)';
      ctx.beginPath(); ctx.ellipse((i * 61 + 12) % WIDTH, 444 + (i % 5) * 18, 20 + (i % 3) * 8, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    }
    drawStreetLamp(132, 160);
  }

  function drawCharacter(key, feetX, feetY, width, height, bob = 0) {
    ctx.fillStyle = 'rgba(2,4,11,.28)';
    ctx.beginPath(); ctx.ellipse(feetX, feetY - 1, width * 0.34, 6, 0, 0, Math.PI * 2); ctx.fill();
    drawImage(key, feetX - width / 2, feetY - height + bob, width, height);
  }

  function drawDrinkEffect(x, y, remaining) {
    const p = 1 - remaining / 0.75;
    const lift = Math.sin(p * Math.PI) * 23;
    ctx.globalAlpha = Math.sin(p * Math.PI);
    drawBottle(x - 7, y - lift, '#d98ca9');
    label('GLUP!', x + 22, y - 22 - lift, '#f6dce8', 10, 'left');
    ctx.globalAlpha = 1;
  }

  function drawTears(t, x, y, w, h) {
    const drops = [
      { fx: 0.445, fy: 0.62, phase: 0.2 },
      { fx: 0.485, fy: 0.65, phase: 1.1 },
      { fx: 0.515, fy: 0.64, phase: 2.2 }
    ];
    drops.forEach((drop) => {
      const cycle = (t * 0.72 + drop.phase) % 1;
      const dy = cycle * 18;
      ctx.fillStyle = `rgba(184,215,239,${0.82 * (1 - cycle * 0.35)})`;
      rect(x + w * drop.fx, y + h * drop.fy + dy, 3, 8, ctx.fillStyle);
      rect(x + w * drop.fx - 1, y + h * drop.fy + dy + 6, 5, 2, ctx.fillStyle);
    });
  }

  function drawRain(amount = 1) {
    ctx.save();
    ctx.strokeStyle = `rgba(175,195,221,${0.38 * amount})`;
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 150; i += 1) {
      const x = (i * 67 + (i % 7) * 13) % WIDTH;
      const y = (i * 37 + rainOffset * (0.56 + (i % 5) * 0.12)) % HEIGHT;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 16); ctx.stroke();
    }
    ctx.restore();
  }

  function drawStreetLamp(x, y) {
    rect(x, y, 5, 215, '#20263a');
    rect(x - 14, y - 8, 34, 9, '#343c51');
    ctx.fillStyle = 'rgba(225,213,190,.12)';
    ctx.beginPath(); ctx.arc(x + 3, y + 4, 76, 0, Math.PI * 2); ctx.fill();
    rect(x - 3, y - 20, 12, 13, '#e4d6bb');
  }

  function drawMarker(x, y, textValue) {
    ctx.fillStyle = 'rgba(18,20,34,.70)';
    rect(x - 17, y - 18, 34, 25, 'rgba(18,20,34,.70)');
    label(textValue, x, y + 1, '#f6dce8', 13, 'center');
  }

  function drawImage(key, x, y, width, height) {
    const image = images[key];
    if (!image || !image.complete || !image.naturalWidth) return;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, x, y, width, height);
  }

  function drawImageAlpha(key, x, y, width, height, alpha = 1, extraX = 0, extraY = 0) {
    const image = images[key];
    if (!image || !image.complete || !image.naturalWidth || alpha <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, x + extraX, y + extraY, width, height);
    ctx.restore();
  }

  function rect(x, y, width, height, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }

  function circle(x, y, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
  }

  function label(textValue, x, y, color, size = 10, align = 'left') {
    ctx.save();
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px "Courier New", monospace`;
    ctx.textAlign = align;
    ctx.shadowColor = 'rgba(0,0,0,.45)';
    ctx.shadowBlur = 3;
    ctx.fillText(textValue, x, y);
    ctx.restore();
  }

  function vignette(alpha = 0.3) {
    const g = ctx.createRadialGradient(480, 270, 150, 480, 270, 620);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${alpha})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  function easeInOut(value) {
    const t = clamp(value, 0, 1);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  // Teclado: setas/WASD, Shift para correr e E/Espaço para interagir.
  window.addEventListener('keydown', (event) => {
    if ($('phase3-screen').hidden) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Backspace'].includes(event.key)) event.preventDefault();
    if (event.key === 'Escape' || event.key === 'Backspace') {
      if (shopOpen) closeShop();
      else goBack();
      return;
    }
    keys.add(key);
    if (key === 'e' || event.key === ' ') interact();
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    keys.delete(key);
  });
  window.addEventListener('blur', () => { keys.clear(); touchDirections.clear(); });

  document.querySelectorAll('#phase3-controls [data-dir]').forEach((button) => {
    const direction = button.dataset.dir;
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      touchDirections.add(direction);
      button.setPointerCapture?.(event.pointerId);
    });
    const release = (event) => { event.preventDefault(); touchDirections.delete(direction); };
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', () => touchDirections.delete(direction));
  });
  $('phase3-run').addEventListener('pointerdown', (event) => { event.preventDefault(); touchDirections.add('run'); $('phase3-run').setPointerCapture?.(event.pointerId); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((name) => $('phase3-run').addEventListener(name, () => touchDirections.delete('run')));
  interactButton.addEventListener('click', interact);
  buyButton.addEventListener('click', buyDrink);
  shotButton.addEventListener('click', takeShot);
  $('phase3-shop-close').addEventListener('click', closeShop);
  $('phase3-back').addEventListener('click', goBack);
  $('phase3-save').addEventListener('click', () => showToast(save() ? 'Fase 3 salva neste aparelho.' : 'Não foi possível salvar agora.'));
  $('phase3-back-complete').addEventListener('click', goBack);
  $('phase3-replay').addEventListener('click', replay);

  Object.entries(ASSETS).forEach(([key, src]) => {
    const image = new Image();
    image.onload = () => { images[key] = image; if (running) drawScene(); };
    image.onerror = () => console.error(`Não foi possível carregar o recurso da Fase 3: ${src}`);
    image.src = src;
  });

  updateInterface();
  drawBlack();

  return {
    start,
    stop,
    save,
    getSaveData,
    reset,
    replay,
    isCompleted: () => state.completed
  };
}
