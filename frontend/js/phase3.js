const WIDTH = 960;
const HEIGHT = 540;
const SAVE_KEY = 'ourPinkWorld.phase3.v1';
const ASSET = (name) => new URL(`../assets/personagens/${name}`, import.meta.url).href;
const $ = (id) => document.getElementById(id);

const ASSETS = {
  maluConfronto: ASSET('fase3-malu-confronto-sombra-masculina.png'),
  arthurConfronto: ASSET('fase3-arthur-confronto-sombra-feminina.png'),
  maluColo: ASSET('fase3-malu-no-colo-de-arthur.png'),
  beijo: ASSET('fase3-malu-arthur-beijo.png'),
  maluFrente: ASSET('fase3-malu-frente.png'),
  arthurFrente: ASSET('fase3-arthur-frente.png')
};

const SCENES = [
  { name: 'confrontos', duration: 8.5 },
  { name: 'caminhada', duration: 4.8 },
  { name: 'colo', duration: 9.0 },
  { name: 'beijo', duration: 6.0 },
  { name: 'fade', duration: 5.2 }
];

export function createPhase3({ onBack = () => {}, onSave = () => {}, onComplete = () => {} } = {}) {
  const canvas = $('phase3-canvas');
  const ctx = canvas.getContext('2d');
  const completion = $('phase3-complete');
  const images = {};
  let state = readState();
  let running = false;
  let rafId = 0;
  let previousTime = 0;
  let elapsed = 0;
  let rainOffset = 0;

  function freshState() {
    return { version: 1, completed: false };
  }

  function readState() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (!saved || saved.version !== 1) return freshState();
      return { ...freshState(), completed: Boolean(saved.completed) };
    } catch (error) {
      console.warn('Não foi possível recuperar o progresso da Fase 3:', error);
      return freshState();
    }
  }

  function getSaveData() { return { ...state }; }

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

  function start() {
    stop();
    completion.hidden = !state.completed;
    if (state.completed) {
      drawBlack();
      return;
    }
    elapsed = 0;
    previousTime = 0;
    rainOffset = 0;
    running = true;
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    previousTime = 0;
  }

  function reset() {
    state = freshState();
    elapsed = 0;
    save();
    completion.hidden = true;
    drawBlack();
  }

  function replay() {
    reset();
    start();
  }

  function goBack() {
    save();
    stop();
    onBack({ completed: state.completed, phase: 3 });
  }

  function finish() {
    if (state.completed) return;
    state.completed = true;
    save();
    stop();
    drawBlack();
    completion.hidden = false;
    onComplete(getSaveData());
  }

  function loop(timestamp) {
    if (!running) return;
    const delta = previousTime ? Math.min((timestamp - previousTime) / 1000, 0.05) : 0;
    previousTime = timestamp;
    elapsed += delta;
    rainOffset = (rainOffset + delta * 270) % 32;
    drawScene();
    const total = SCENES.reduce((sum, scene) => sum + scene.duration, 0);
    if (elapsed >= total) {
      finish();
      return;
    }
    rafId = requestAnimationFrame(loop);
  }

  function getScene() {
    let time = elapsed;
    for (let i = 0; i < SCENES.length; i += 1) {
      if (time < SCENES[i].duration) {
        return { ...SCENES[i], index: i, time, progress: time / SCENES[i].duration };
      }
      time -= SCENES[i].duration;
    }
    return { ...SCENES[SCENES.length - 1], index: SCENES.length - 1, progress: 1 };
  }

  function drawScene() {
    const scene = getScene();
    if (scene.name === 'confrontos') drawConfrontations(scene);
    else if (scene.name === 'caminhada') drawWalkToBench(scene);
    else if (scene.name === 'colo') drawComfortScene(scene);
    else if (scene.name === 'beijo') drawKissScene(scene);
    else drawFadeScene(scene);
  }

  function drawBlack() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = '#03040a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  function drawConfrontations(scene) {
    drawStreetNight(false);
    // Os dois conflitos ficam visíveis ao mesmo tempo, sem dividir a cutscene em telas separadas.
    const shake = Math.sin(scene.time * 13) * 2.2;
    drawImage('maluConfronto', 45 + shake, 62, 420, 410);
    drawImage('arthurConfronto', 495 - shake, 62, 420, 410);
    drawRain(0.15);
    const flash = Math.pow(Math.max(0, Math.sin(scene.time * 1.15 - 0.8)), 22) * 0.19;
    if (flash > 0.01) {
      ctx.fillStyle = `rgba(192,205,236,${flash})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
    vignette(0.48);
  }

  function drawWalkToBench(scene) {
    drawParkNight();
    drawBench(344, 285, 272, 160);
    const p = easeInOut(scene.progress);
    const maluX = lerp(95, 394, p);
    const arthurX = lerp(770, 514, p);
    const bob = Math.sin(scene.time * 8) * 3;
    drawImage('maluFrente', maluX, 278 + bob, 92, 168);
    drawImage('arthurFrente', arthurX, 297 - bob * 0.6, 76, 148);
    drawRain(0.84);
    vignette(0.28);
  }

  function drawComfortScene(scene) {
    drawParkNight();
    const breathing = Math.sin(scene.time * 1.4) * 2;
    drawImage('maluColo', 222, 24 + breathing, 516, 504);
    drawRain(0.95);
    drawTears(scene.time);
    vignette(0.24);
  }

  function drawKissScene(scene) {
    drawParkNight();
    const breathe = Math.sin(scene.time * 1.2) * 1.6;
    drawImage('beijo', 278, 5 + breathe, 404, 543);
    drawRain(0.64);
    // Um clarão muito discreto separa a silhueta do casal da noite.
    const glow = ctx.createRadialGradient(480, 270, 20, 480, 270, 300);
    glow.addColorStop(0, 'rgba(110,86,132,.16)');
    glow.addColorStop(1, 'rgba(7,9,19,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    vignette(0.28);
  }

  function drawFadeScene(scene) {
    drawParkNight();
    drawImage('beijo', 278, 5, 404, 543);
    drawRain(0.5);
    const alpha = Math.min(1, Math.max(0, scene.progress));
    ctx.fillStyle = `rgba(2,3,8,${alpha})`;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  function drawStreetNight(rain = false) {
    const g = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    g.addColorStop(0, '#101323');
    g.addColorStop(0.58, '#202237');
    g.addColorStop(1, '#11131f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    // prédios distantes
    const buildings = [
      [0, 160, 118, 250], [122, 110, 130, 300], [260, 178, 112, 230],
      [594, 145, 120, 260], [722, 98, 116, 307], [850, 168, 110, 237]
    ];
    buildings.forEach(([x, y, w, h], i) => {
      rect(x, y, w, h, i % 2 ? '#171a2c' : '#1d2033');
      for (let wx = x + 16; wx < x + w - 8; wx += 27) {
        for (let wy = y + 20; wy < y + h - 20; wy += 34) {
          rect(wx, wy, 8, 13, (Math.floor(wx + wy) % 3) ? '#4d465f' : '#8b718a');
        }
      }
    });
    rect(0, 410, WIDTH, 130, '#171a27');
    rect(0, 410, WIDTH, 5, '#38374a');
    // Reflexos no asfalto.
    for (let i = 0; i < 12; i += 1) {
      rect((i * 97 + 22) % WIDTH, 448 + (i % 3) * 25, 38 + (i % 4) * 12, 2, 'rgba(142,125,157,.24)');
    }
    if (rain) drawRain(0.8);
  }

  function drawParkNight() {
    const g = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    g.addColorStop(0, '#0a1020');
    g.addColorStop(0.45, '#151d32');
    g.addColorStop(1, '#202337');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    // Lua encoberta e árvores em silhueta.
    ctx.fillStyle = 'rgba(206,216,232,.13)';
    ctx.beginPath(); ctx.arc(760, 104, 46, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 9; i += 1) {
      const x = i * 124 - 30;
      rect(x + 20, 155, 22, 300, '#111b27');
      ctx.fillStyle = i % 2 ? '#101a29' : '#142031';
      ctx.beginPath();
      ctx.arc(x + 30, 140 + (i % 3) * 22, 84, 0, Math.PI * 2);
      ctx.arc(x - 16, 178, 55, 0, Math.PI * 2);
      ctx.arc(x + 82, 179, 58, 0, Math.PI * 2);
      ctx.fill();
    }
    rect(0, 365, WIDTH, 175, '#25283a');
    rect(0, 365, WIDTH, 4, '#34384c');
    // Caminho molhado com poças e reflexos frios.
    for (let i = 0; i < 14; i += 1) {
      const x = (i * 79 + 23) % WIDTH;
      const y = 438 + (i % 4) * 23;
      ctx.fillStyle = 'rgba(124,150,177,.24)';
      ctx.beginPath(); ctx.ellipse(x, y, 22 + (i % 3) * 9, 3 + (i % 2), 0, 0, Math.PI * 2); ctx.fill();
    }
    drawStreetLamp(130, 155);
  }

  function drawBench(x, y, w, h) {
    const plank = '#59404a';
    const edge = '#9a6a72';
    rect(x + 20, y + 10, w - 40, 22, edge);
    rect(x + 20, y + 38, w - 40, 20, '#79515a');
    rect(x + 20, y + 63, w - 40, 18, '#79515a');
    rect(x + 14, y + 7, w - 28, 5, '#c08b8d');
    rect(x + 14, y + 34, w - 28, 4, '#c08b8d');
    rect(x + 14, y + 59, w - 28, 4, '#c08b8d');
    rect(x + 28, y + 80, 12, h - 82, plank);
    rect(x + w - 40, y + 80, 12, h - 82, plank);
    rect(x + 3, y + 5, 13, h - 7, '#44333f');
    rect(x + w - 16, y + 5, 13, h - 7, '#44333f');
    rect(x + 3, y + 5, 13, 7, '#b47c84');
    rect(x + w - 16, y + 5, 13, 7, '#b47c84');
  }

  function drawStreetLamp(x, y) {
    rect(x, y, 6, 232, '#232638');
    rect(x - 13, y - 8, 32, 9, '#303448');
    ctx.fillStyle = 'rgba(201,207,222,.2)';
    ctx.beginPath(); ctx.arc(x + 3, y + 4, 68, 0, Math.PI * 2); ctx.fill();
    rect(x - 3, y - 20, 12, 13, '#e5d8bd');
  }

  function drawRain(amount = 1) {
    ctx.save();
    ctx.strokeStyle = `rgba(171,190,215,${0.32 * amount})`;
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 125; i += 1) {
      const x = (i * 71 + (i % 5) * 19) % WIDTH;
      const y = (i * 43 + rainOffset * (0.65 + (i % 4) * 0.16)) % HEIGHT;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 15); ctx.stroke();
    }
    ctx.restore();
  }

  function drawTears(t) {
    // Brilhos discretos de lágrimas caindo junto ao rosto de Malu.
    const drops = [
      { x: 442, y: 338, phase: 0.1 }, { x: 468, y: 350, phase: 1.4 },
      { x: 499, y: 370, phase: 2.2 }
    ];
    ctx.fillStyle = 'rgba(186,213,236,.84)';
    drops.forEach((drop) => {
      const y = drop.y + ((t * 28 + drop.phase * 15) % 12);
      ctx.fillRect(drop.x, y, 3, 7);
      ctx.fillRect(drop.x - 1, y + 5, 5, 2);
    });
  }

  function vignette(alpha = 0.3) {
    const g = ctx.createRadialGradient(480, 270, 120, 480, 270, 600);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${alpha})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }

  function drawImage(key, x, y, width, height) {
    const image = images[key];
    if (!image || !image.complete || !image.naturalWidth) return;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, Math.round(x), Math.round(y), Math.round(width), Math.round(height));
  }

  function rect(x, y, width, height, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
  }

  function easeInOut(value) { return value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  $('phase3-back').addEventListener('click', goBack);
  $('phase3-back-complete').addEventListener('click', goBack);
  $('phase3-replay').addEventListener('click', replay);

  window.addEventListener('keydown', (event) => {
    if ($('phase3-screen').hidden) return;
    if (event.key === 'Escape' || event.key === 'Backspace') {
      event.preventDefault();
      goBack();
    }
  });

  Object.entries(ASSETS).forEach(([key, src]) => {
    const img = new Image();
    img.onload = () => { images[key] = img; if (running) drawScene(); };
    img.onerror = () => console.error(`Não foi possível carregar o recurso da Fase 3: ${src}`);
    img.src = src;
  });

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
