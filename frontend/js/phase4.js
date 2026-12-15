const W = 960;
const H = 540;
const SAVE_KEY = 'ourPinkWorld.phase4.v1';
const ASSET = (name) => new URL(`../assets/${name}`, import.meta.url).href;
const $ = (id) => document.getElementById(id);

const GAME_INFO = {
  memoria: { title: 'Jogo da memória', description: 'Encontre os cinco pares de figuras do circo.' },
  boca: { title: 'Boca do palhaço', description: 'Acerte a bolinha na faixa verde. Você tem 10 chances e precisa de 3 acertos.' },
  termo: { title: 'Termo do circo', description: 'Descubra a palavra de cinco letras em até seis tentativas.' },
  velha: { title: 'Jogo da velha', description: 'Faça uma linha com três X antes do palhaço.' },
  forca: { title: 'Jogo da força', description: 'Acerte o centro verde para marcar 999+ e tocar o sino.' }
};

const MEMORY_ART = {
  palhaco: ASSET('minigames/memoria-palhaco.png'),
  malabarista: ASSET('minigames/memoria-malabarista.png'),
  elefante: ASSET('minigames/memoria-elefante.png'),
  leao: ASSET('minigames/memoria-leao.png'),
  bola: ASSET('minigames/memoria-bola.png')
};

const VALID_WORDS = new Set((`
ABRIR ABRIL ACIMA AGORA ALADO ALBUM ALMAS AMADA AMADO AMIGA AMIGO AMORA ANEIS ANIMO ANTES APITO AREIA ATLAS AULAS AVISO BAILE BANCO BARRA BASTA BEIJO BELAS BELOS BICHO BOLAS BRISA BROTO CABRA CACAU CAIXA CALMA CAMPO CANTO CARAS CARTA CARRO CASAS CEDRO CENAS CENTO CHAMA CHAVE CHEIO CHORO CHUVA CINCO CIRCO CLARO CLIMA COBRE COISA COLAR CONTA CORAL CORDA CORES CORPO COURO CRAVO CRISE CUIDA CULPA CURSO DANCA DANCO DEITA DENTE DESTA DOIDA DOIDO DORES DORME DOSES DUNAS ELITE ENTRA ERROS ESTAR ETAPA EXATO FALAR FALHA FALTA FASES FATOR FELIZ FESTA FICAR FICOU FILHO FIRME FLOCO FLORA FOICE FOLHA FORCA FORTE FOSSE FOTOS FRUTA FUNDO GENTE GIRAR GLOBO GOSTO GRATO GRUPO HOMEM HORAS IDEIA IGUAL ILHAS IMITA IRMAO JOGAR JOGOS JOVEM LACOS LAGOA LARGO LATAS LEITE LENTO LETRA LIGAR LINDA LINDO LIVRO LUGAR LUZES MACIO MAGIA MAIOR MALAS MANGA MANHA MARCA MARCO MARIA MEDOS MELAO MENOS MENTE MESMA MESMO METRO MINHA MODAS MODOS MOLHO MONTE MORRO MUITO MUNDO MUSAS MUSGO NATAL NAVIO NEGRO NENEM NINHO NOITE NORTE NUVEM OBRAS OLHAR ONTEM ORDEM OSSOS OUVIR PALCO PALHA PAPEL PARES PARTE PASSE PEDRA PEIXE PENSA PERTO PESCA PIANO PINTA PISTA PLANO PLUMA POMAR PONTO PORTA PRATA PRECO PRIMO PROSA QUASE QUEDA QUERO RAZAO REAIS REINO RISOS RITMO ROCHA RODAS ROLHA ROUPA SABER SABOR SALTO SAMBA SANTO SAUDE SELVA SENHA SINAL SORTE SUAVE SUBIR SONHO TANTO TECLA TEMPO TENDA TERMO TIGRE TINTA TIRAR TODOS TOMAR TOQUE TORRE TRAMA TREVO TROCA TROCO TUBOS TURMA UNICA UNICO USADO VAGAS VALOR VELHA VELHO VENTO VERDE VERSO VESTE VIDAS VINHO VISTA VIVER VIVOS ZEBRA VIOLA PULGA PIZZA
`).toUpperCase().split(/\s+/).filter((word) => /^[A-Z]{5}$/.test(word)));

function shuffle(list) {
  const result = [...list];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function normalizeWord(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z]/g, '');
}

function evaluateGuess(guess, answer) {
  const result = Array(5).fill('absent');
  const remaining = {};
  for (let i = 0; i < 5; i += 1) {
    if (guess[i] === answer[i]) result[i] = 'correct';
    else remaining[answer[i]] = (remaining[answer[i]] || 0) + 1;
  }
  for (let i = 0; i < 5; i += 1) {
    if (result[i] === 'correct') continue;
    if (remaining[guess[i]] > 0) {
      result[i] = 'present';
      remaining[guess[i]] -= 1;
    }
  }
  return result;
}

export function createPhase4({ onBack = () => {}, onSave = () => {}, onComplete = () => {} } = {}) {
  const canvas = $('phase4-canvas');
  const ctx = canvas.getContext('2d');
  const modal = $('phase4-game-modal');
  const modalTitle = $('phase4-game-title');
  const modalDescription = $('phase4-game-description');
  const gameContent = $('phase4-game-content');
  const gameClose = $('phase4-game-close');
  const objective = $('phase4-objective');
  const counter = $('phase4-counter');
  const toast = $('phase4-toast');
  const intro = $('phase4-intro');
  const prize = $('phase4-prize');
  const victory = $('phase4-victory');
  const image = new Image();
  image.src = ASSET('cenarios/circo-noite.png');
  const circusCouple = new Image();
  circusCouple.src = ASSET('personagens/malu-arthur-puxando-circo.png');
  image.addEventListener('load', () => draw());
  circusCouple.addEventListener('load', () => draw());

  const hotspots = {
    memoria: { x: 40, y: 48, w: 220, h: 185 },
    boca: { x: 675, y: 40, w: 260, h: 180 },
    termo: { x: 760, y: 225, w: 190, h: 170 },
    velha: { x: 22, y: 275, w: 205, h: 205 },
    forca: { x: 340, y: 300, w: 250, h: 205 }
  };

  const freshState = () => ({
    version: 1,
    completed: false,
    introSeen: false,
    wins: [],
    gamesPlayed: 0,
    plushClaimed: false
  });

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (!saved || saved.version !== 1) return freshState();
      return {
        ...freshState(),
        completed: Boolean(saved.completed),
        introSeen: Boolean(saved.introSeen),
        wins: Array.isArray(saved.wins) ? [...new Set(saved.wins.filter((name) => Object.hasOwn(GAME_INFO, name)))] : [],
        gamesPlayed: Math.max(0, Number(saved.gamesPlayed) || 0),
        plushClaimed: Boolean(saved.plushClaimed)
      };
    } catch (error) {
      console.warn('Não foi possível ler o progresso da Fase 4:', error);
      return freshState();
    }
  }

  let state = loadState();
  let running = false;
  let rafId = 0;
  let previousTime = 0;
  let elapsed = 0;
  let hoverGame = null;
  let toastTimer = 0;
  let activeGame = null;
  let gameRuntime = null;
  let shotAnimationId = 0;
  let strengthAnimationId = 0;

  function getSaveData() {
    return {
      version: 1,
      completed: state.completed,
      introSeen: state.introSeen,
      wins: [...state.wins],
      gamesPlayed: state.gamesPlayed,
      plushClaimed: state.plushClaimed
    };
  }

  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(getSaveData()));
      onSave(getSaveData());
      return true;
    } catch (error) {
      console.warn('Não foi possível salvar a Fase 4:', error);
      return false;
    }
  }

  function updateInterface() {
    counter.textContent = `${state.wins.length}/2 JOGOS VENCIDOS`;
    objective.textContent = state.wins.length >= 2
      ? 'Você conseguiu! Procure o prêmio especial no centro do circo. ♡'
      : `Ganhe pelo menos 2 jogos em barracas diferentes para conquistar a pelúcia de palhaço. (${state.wins.length}/2)`;
    const prizeOpen = $('phase4-prize-open');
    prizeOpen.hidden = state.wins.length < 2 || state.plushClaimed;
    document.querySelectorAll('[data-phase4-game]').forEach((button) => {
      const name = button.dataset.phase4Game;
      const done = state.wins.includes(name);
      button.classList.toggle('is-won', done);
      button.querySelector('small').textContent = done ? 'VENCIDO ✓' : 'Jogar';
    });
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2300);
  }

  function start() {
    stop();
    intro.hidden = state.introSeen;
    prize.hidden = true;
    victory.hidden = !state.completed;
    updateInterface();
    draw();
    if (state.introSeen && state.wins.length >= 2 && !state.plushClaimed && !state.completed) showPrize();
    if (!state.completed) {
      running = true;
      previousTime = 0;
      rafId = requestAnimationFrame(loop);
    }
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    previousTime = 0;
    clearInterval(shotAnimationId);
    clearInterval(strengthAnimationId);
    shotAnimationId = 0;
    strengthAnimationId = 0;
  }

  function reset() {
    state = freshState();
    closeGame();
    intro.hidden = false;
    prize.hidden = true;
    victory.hidden = true;
    save();
    updateInterface();
    draw();
  }

  function replay() {
    reset();
    start();
  }

  function goBack() {
    save();
    stop();
    closeGame();
    onBack({ phase: 4, completed: state.completed });
  }

  function loop(timestamp) {
    if (!running) return;
    const delta = previousTime ? Math.min((timestamp - previousTime) / 1000, 0.05) : 0;
    previousTime = timestamp;
    elapsed += delta;
    draw();
    rafId = requestAnimationFrame(loop);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    if (image.complete && image.naturalWidth) ctx.drawImage(image, 0, 0, W, H);
    else {
      ctx.fillStyle = '#39204e';
      ctx.fillRect(0, 0, W, H);
    }
    // Pequena animação das luzes e do palhaço central para o show não parecer uma imagem parada.
    const pulse = 0.5 + Math.sin(elapsed * 2.4) * 0.5;
    ctx.save();
    ctx.globalAlpha = 0.1 + pulse * 0.11;
    ctx.fillStyle = '#ffe7a1';
    ctx.beginPath(); ctx.arc(480, 150, 92 + pulse * 10, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.save();
    for (let i = 0; i < 18; i += 1) {
      const px = 375 + ((i * 53 + elapsed * (22 + (i % 4) * 7)) % 210);
      const py = 88 + ((i * 31 + elapsed * (15 + (i % 3) * 5)) % 152);
      ctx.fillStyle = ['#ffd86e', '#ff9fc9', '#c9a4ff', '#fff1c8'][i % 4];
      ctx.globalAlpha = 0.45 + 0.4 * Math.abs(Math.sin(elapsed * 2 + i));
      ctx.fillRect(px, py, 3, 5);
    }
    ctx.restore();
    // Sprite único: Malu puxa Arthur pelo braço até as barracas, no caminho central.
    // A escala e a posição mantêm as barracas laterais livres.
    if (circusCouple.complete && circusCouple.naturalWidth) {
      const bob = Math.sin(elapsed * 2.4) * 1.3;
      ctx.fillStyle = 'rgba(48, 25, 55, .20)';
      ctx.beginPath(); ctx.ellipse(480, 440, 57, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(circusCouple, 430, 206 + bob, 100, 90);
    }
    drawHotspotLabels();
    if (state.wins.length >= 2) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,229,154,.96)';
      ctx.strokeStyle = '#8a3c73'; ctx.lineWidth = 3;
      roundRect(ctx, 355, 242, 250, 54, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#6f315e'; ctx.font = 'bold 17px monospace'; ctx.textAlign = 'center';
      ctx.fillText('PRÊMIO DESBLOQUEADO! ★', 480, 275);
      ctx.restore();
    }
  }

  function drawActor(img, x, y, w, h) {
    if (!img.complete || !img.naturalWidth) return;
    const frameW = img.naturalWidth / 3;
    const frameH = img.naturalHeight / 4;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, frameW, frameH, x, y, w, h);
  }

  function drawHotspotLabels() {
    const names = [
      ['memoria', 'MEMÓRIA'], ['boca', 'BOCA DO PALHAÇO'], ['termo', 'TERMO'],
      ['velha', 'JOGO DA VELHA'], ['forca', 'JOGO DA FORÇA']
    ];
    ctx.save();
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    names.forEach(([key, label]) => {
      const h = hotspots[key];
      const done = state.wins.includes(key);
      const x = h.x + h.w / 2;
      const y = h.y + h.h + 12;
      ctx.fillStyle = 'rgba(54, 24, 68, .88)';
      ctx.strokeStyle = done ? '#a5d58f' : '#f2aacd'; ctx.lineWidth = 2;
      roundRect(ctx, x - 68, y - 13, 136, 24, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = done ? '#d8ffc8' : '#fff0fb';
      ctx.fillText(`${label}${done ? ' ✓' : ''}`, x, y + 3);
    });
    ctx.restore();
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    if (typeof c.roundRect === 'function') c.roundRect(x, y, w, h, r);
    else c.rect(x, y, w, h);
  }

  function openGame(name) {
    if (!Object.hasOwn(GAME_INFO, name)) return;
    if (state.wins.includes(name)) {
      showToast('Você já venceu essa barraca! Experimente outra para conquistar o prêmio.');
      return;
    }
    activeGame = name;
    gameRuntime = {};
    modalTitle.textContent = GAME_INFO[name].title;
    modalDescription.textContent = GAME_INFO[name].description;
    gameContent.innerHTML = '';
    modal.hidden = false;
    if (name === 'memoria') renderMemory();
    if (name === 'boca') renderClownMouth();
    if (name === 'termo') renderTermo();
    if (name === 'velha') renderTicTacToe();
    if (name === 'forca') renderStrength();
  }

  function closeGame() {
    modal.hidden = true;
    activeGame = null;
    gameRuntime = null;
    clearInterval(shotAnimationId);
    clearInterval(strengthAnimationId);
    shotAnimationId = 0;
    strengthAnimationId = 0;
  }

  function renderMemory() {
    const types = ['palhaco', 'malabarista', 'elefante', 'leao', 'bola'];
    const cards = shuffle([...types, ...types]).map((type, index) => ({ id: index, type, flipped: false, matched: false }));
    gameRuntime = { cards, first: null, lock: false, matches: 0 };
    gameContent.innerHTML = `
      <div class="p4-memory-status" id="p4-memory-status">Pares encontrados: 0/5</div>
      <div class="p4-memory-grid" id="p4-memory-grid"></div>
    `;
    const grid = $('p4-memory-grid');
    cards.forEach((card) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'p4-memory-card';
      button.dataset.cardId = String(card.id);
      button.setAttribute('aria-label', 'Carta fechada');
      button.innerHTML = `<span class="p4-card-back">✦</span><img alt="${card.type}" src="${MEMORY_ART[card.type]}" hidden>`;
      button.addEventListener('click', () => flipMemoryCard(card.id));
      grid.append(button);
    });
  }

  function flipMemoryCard(id) {
    const game = gameRuntime;
    if (!game || game.lock) return;
    const card = game.cards.find((item) => item.id === id);
    if (!card || card.matched || card.flipped) return;
    card.flipped = true;
    const button = gameContent.querySelector(`[data-card-id="${id}"]`);
    button.classList.add('is-flipped');
    button.querySelector('.p4-card-back').hidden = true;
    button.querySelector('img').hidden = false;
    button.setAttribute('aria-label', card.type);
    if (game.first === null) {
      game.first = id;
      return;
    }
    const first = game.cards.find((item) => item.id === game.first);
    if (first.type === card.type) {
      first.matched = true; card.matched = true;
      game.matches += 1; game.first = null;
      gameContent.querySelector(`[data-card-id="${first.id}"]`).classList.add('is-matched');
      button.classList.add('is-matched');
      $('p4-memory-status').textContent = `Pares encontrados: ${game.matches}/5`;
      if (game.matches === 5) winGame('memoria', 'Você encontrou todos os pares!');
    } else {
      game.lock = true;
      setTimeout(() => {
        if (gameRuntime !== game) return;
        [first, card].forEach((item) => {
          item.flipped = false;
          const b = gameContent.querySelector(`[data-card-id="${item.id}"]`);
          if (!b) return;
          b.classList.remove('is-flipped');
          b.querySelector('.p4-card-back').hidden = false;
          b.querySelector('img').hidden = true;
          b.setAttribute('aria-label', 'Carta fechada');
        });
        game.first = null;
        game.lock = false;
      }, 720);
    }
  }

  function renderClownMouth() {
    gameRuntime = { attempts: 0, hits: 0, started: performance.now(), marker: 0 };
    gameContent.innerHTML = `
      <div class="p4-clown-layout">
        <div class="p4-clown-target-stage">
          <img class="p4-clown-mouth-art" src="${ASSET('minigames/palhaco-alvo-limpo.png')}" alt="Rosto de palhaço com a boca aberta">
          <span id="p4-clown-ball" class="p4-clown-ball" aria-hidden="true"></span>
          <span id="p4-shot-result" class="p4-shot-result" aria-live="polite" aria-label="Resultado da jogada"></span>
        </div>
        <div class="p4-game-stats"><strong id="p4-mouth-hits">Acertos: 0/3</strong><strong id="p4-mouth-tries">Tentativas: 10</strong><p>Toque em lançar quando o marcador estiver na faixa verde.</p></div>
      </div>
      <div class="p4-timing-track"><span class="p4-green-zone"></span><span class="p4-timing-marker" id="p4-mouth-marker"></span></div>
      <button class="p4-action-button" id="p4-mouth-fire" type="button">Lançar bolinha</button>
      <p class="p4-game-feedback" id="p4-mouth-feedback" aria-live="polite">Acerte 3 vezes para vencer!</p>
    `;
    const marker = $('p4-mouth-marker');
    const started = performance.now();
    shotAnimationId = window.setInterval(() => {
      if (activeGame !== 'boca' || !gameRuntime || gameRuntime.finished) return;
      const p = ((performance.now() - started) / 1300) % 2;
      const pos = p <= 1 ? p : 2 - p;
      marker.style.left = `${pos * 100}%`;
      gameRuntime.marker = pos;
    }, 16);
    $('p4-mouth-fire').addEventListener('click', () => {
      if (activeGame !== 'boca' || gameRuntime.finished) return;
      const game = gameRuntime;
      game.attempts += 1;
      const hit = game.marker >= 0.44 && game.marker <= 0.57;
      if (hit) game.hits += 1;
      const shotBall = $('p4-clown-ball');
      const shotResult = $('p4-shot-result');
      shotBall.classList.remove('is-thrown', 'is-hit', 'is-miss');
      shotResult.classList.remove('is-visible', 'is-hit', 'is-miss');
      void shotBall.offsetWidth;
      shotBall.classList.add('is-thrown', hit ? 'is-hit' : 'is-miss');
      shotResult.textContent = hit ? '✓' : '✕';
      shotResult.classList.add('is-visible', hit ? 'is-hit' : 'is-miss');
      $('p4-mouth-hits').textContent = `Acertos: ${game.hits}/3`;
      $('p4-mouth-tries').textContent = `Tentativas: ${10 - game.attempts}`;
      if (game.hits >= 3) {
        game.finished = true;
        clearInterval(shotAnimationId); shotAnimationId = 0;
        $('p4-mouth-fire').disabled = true;
        $('p4-mouth-feedback').textContent = 'Acertou! A bolinha entrou na boca do palhaço!';
        setTimeout(() => {
          if (activeGame === 'boca' && gameRuntime === game) winGame('boca', 'Você acertou três bolinhas!');
        }, 650);
      } else if (game.attempts >= 10) {
        game.finished = true;
        clearInterval(shotAnimationId); shotAnimationId = 0;
        $('p4-mouth-feedback').textContent = 'As tentativas acabaram. Tente mais uma vez!';
        $('p4-mouth-fire').textContent = 'Tentar novamente';
        $('p4-mouth-fire').onclick = () => openGame('boca');
      } else {
        $('p4-mouth-feedback').textContent = hit ? 'Boa! Acertou a faixa verde!' : 'Quase! Tente acertar o centro verde.';
      }
    });
  }

  function renderTermo() {
    gameRuntime = { answer: 'PALCO', guesses: [], max: 6, finished: false };
    const rows = Array.from({ length: 6 }, (_, row) => `<div class="p4-termo-row" data-row="${row}">${Array.from({ length: 5 }, (_, col) => `<span class="p4-termo-cell" data-cell="${col}"></span>`).join('')}</div>`).join('');
    const keyboard = 'QWERTYUIOPASDFGHJKLZXCVBNM'.split('').map((letter) => `<button type="button" class="p4-key" data-key="${letter}">${letter}</button>`).join('');
    gameContent.innerHTML = `
      <div class="p4-termo-grid">${rows}</div>
      <p class="p4-game-feedback" id="p4-termo-feedback">Dica: é onde o palhaço faz seu show.</p>
      <div class="p4-keyboard">${keyboard}<button type="button" class="p4-key p4-key-wide" data-key="BACK">⌫</button><button type="button" class="p4-key p4-key-enter" data-key="ENTER">ENTER</button></div>
    `;
    gameContent.querySelectorAll('[data-key]').forEach((button) => button.addEventListener('click', () => termoKey(button.dataset.key)));
    gameRuntime.word = '';
    updateTermoCurrentRow();
  }

  function termoKey(key) {
    const game = gameRuntime;
    if (!game || game.finished) return;
    if (key === 'BACK') game.word = game.word.slice(0, -1);
    else if (key === 'ENTER') { submitTermoGuess(); return; }
    else if (game.word.length < 5) game.word += key;
    updateTermoCurrentRow();
  }

  function updateTermoCurrentRow() {
    const game = gameRuntime;
    const row = game.guesses.length;
    if (row > 5) return;
    const node = gameContent.querySelector(`[data-row="${row}"]`);
    if (!node) return;
    [...node.children].forEach((cell, index) => { cell.textContent = game.word[index] || ''; });
  }

  function submitTermoGuess() {
    const game = gameRuntime;
    const guess = normalizeWord(game.word);
    if (guess.length !== 5) {
      $('p4-termo-feedback').textContent = 'Digite uma palavra de cinco letras.';
      return;
    }
    if (!VALID_WORDS.has(guess)) {
      $('p4-termo-feedback').textContent = 'Essa palavra não está na lista. Tente outra palavra de cinco letras.';
      return;
    }
    const rowIndex = game.guesses.length;
    const result = evaluateGuess(guess, game.answer);
    const row = gameContent.querySelector(`[data-row="${rowIndex}"]`);
    [...row.children].forEach((cell, index) => {
      cell.textContent = guess[index];
      cell.classList.add(result[index]);
    });
    game.guesses.push(guess);
    if (guess === game.answer) {
      game.finished = true;
      $('p4-termo-feedback').textContent = 'Você encontrou a palavra: PALCO!';
      winGame('termo', 'Palavra descoberta!');
      return;
    }
    game.word = '';
    if (game.guesses.length >= 6) {
      game.finished = true;
      $('p4-termo-feedback').textContent = 'As seis tentativas acabaram. A palavra era PALCO. Você pode tentar novamente.';
      const retry = document.createElement('button'); retry.className = 'p4-action-button'; retry.textContent = 'Tentar novamente'; retry.onclick = () => openGame('termo'); gameContent.append(retry);
      return;
    }
    $('p4-termo-feedback').textContent = 'Continue! Verde: letra e posição corretas; amarelo: existe em outra posição; cinza: não aparece.';
    updateTermoCurrentRow();
  }

  function renderTicTacToe() {
    gameRuntime = { board: Array(9).fill(''), finished: false, turn: 'player' };
    gameContent.innerHTML = `
      <div class="p4-ttt-wrap"><div class="p4-ttt-board" id="p4-ttt-board">${Array.from({ length: 9 }, (_, i) => `<button type="button" data-cell="${i}" aria-label="Casa ${i + 1}"></button>`).join('')}</div></div>
      <p class="p4-game-feedback" id="p4-ttt-feedback">Você é X. O palhaço joga com O.</p>
      <button class="p4-action-button" id="p4-ttt-retry" type="button" hidden>Jogar novamente</button>
    `;
    gameContent.querySelectorAll('[data-cell]').forEach((button) => button.addEventListener('click', () => playerTttMove(Number(button.dataset.cell))));
  }

  function winningLine(board, player) {
    const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    return lines.some((line) => line.every((index) => board[index] === player));
  }

  function playerTttMove(index) {
    const game = gameRuntime;
    if (!game || game.finished || game.turn !== 'player' || game.board[index]) return;
    game.board[index] = 'X';
    updateTttBoard();
    if (winningLine(game.board, 'X')) { tttFinish('Você venceu o palhaço!'); winGame('velha', 'Três X em linha!'); return; }
    if (game.board.every(Boolean)) { tttFinish('Deu velha! Tente outra partida.'); return; }
    game.turn = 'clown';
    $('p4-ttt-feedback').textContent = 'O palhaço está pensando...';
    setTimeout(() => {
      if (activeGame !== 'velha' || !gameRuntime || gameRuntime !== game || game.finished) return;
      const empty = game.board.map((v, i) => v ? -1 : i).filter((i) => i >= 0);
      if (!empty.length) return;
      const ai = chooseClownMove(game.board, empty);
      game.board[ai] = 'O';
      updateTttBoard();
      if (winningLine(game.board, 'O')) { tttFinish('O palhaço ganhou desta vez.'); return; }
      if (game.board.every(Boolean)) { tttFinish('Deu velha! Tente outra partida.'); return; }
      game.turn = 'player';
      $('p4-ttt-feedback').textContent = 'Sua vez!';
    }, 420);
  }

  function chooseClownMove(board, empty) {
    const canWin = (p) => empty.find((i) => { const b = [...board]; b[i] = p; return winningLine(b, p); });
    const win = canWin('O');
    if (win !== undefined) return win;
    // O palhaço é um adversário amigável: às vezes bloqueia, mas não joga perfeitamente.
    if (Math.random() < 0.55) {
      const block = canWin('X');
      if (block !== undefined) return block;
    }
    return empty[Math.floor(Math.random() * empty.length)];
  }

  function updateTttBoard() {
    const game = gameRuntime;
    game.board.forEach((mark, index) => {
      const button = gameContent.querySelector(`[data-cell="${index}"]`);
      if (button) { button.textContent = mark; button.classList.toggle('is-x', mark === 'X'); button.classList.toggle('is-o', mark === 'O'); }
    });
  }

  function tttFinish(message) {
    const game = gameRuntime;
    game.finished = true;
    $('p4-ttt-feedback').textContent = message;
    $('p4-ttt-retry').hidden = false;
    $('p4-ttt-retry').onclick = () => openGame('velha');
  }

  function renderStrength() {
    gameRuntime = { started: performance.now(), attempts: 0, finished: false, marker: 0 };
    gameContent.innerHTML = `
      <div class="p4-strength-scene" id="p4-strength-scene">
        <div class="p4-strength-performer" id="p4-strength-performer">
          <img src="${ASSET('personagens/malu-forca-base.png')}" alt="Malu segurando a marreta" class="p4-strength-character">
          <span class="p4-strength-hammer" aria-hidden="true"></span>
          <span class="p4-strength-reaction" id="p4-strength-reaction" aria-hidden="true">✕</span>
        </div>
        <div class="p4-strength-machine" id="p4-strength-machine">
          <div class="p4-strength-bell" id="p4-bell" aria-hidden="true"></div>
          <div class="p4-strength-score" id="p4-strength-score">000</div>
          <div class="p4-strength-tower">
            <span class="p4-strength-tower-light"></span>
            <span class="p4-strength-green-zone"></span>
            <span class="p4-strength-meter-marker" id="p4-strength-marker"></span>
          </div>
          <span class="p4-force-ball" id="p4-force-ball" aria-hidden="true"></span>
          <span class="p4-strength-machine-x" id="p4-strength-machine-x" aria-hidden="true">✕</span>
          <span class="p4-strength-base-star" aria-hidden="true">★</span>
        </div>
      </div>
      <div class="p4-strength-gauge-wrap">
        <div class="p4-strength-gauge"><span class="p4-strength-green"></span><span class="p4-strength-marker" id="p4-strength-timing-marker"></span></div>
        <span class="p4-strength-hint">Acerte o centro verde!</span>
      </div>
      <button class="p4-action-button" id="p4-strength-hit" type="button">BATER COM A MARRETA!</button>
      <p class="p4-game-feedback" id="p4-strength-feedback">O marcador não para! Acerte o verde.</p>
    `;
    const marker = $('p4-strength-timing-marker');
    const towerMarker = $('p4-strength-marker');
    const started = performance.now();
    strengthAnimationId = window.setInterval(() => {
      if (activeGame !== 'forca' || !gameRuntime || gameRuntime.finished) return;
      const p = ((performance.now() - started) / 1050) % 2;
      const pos = p <= 1 ? p : 2 - p;
      marker.style.left = `${pos * 100}%`;
      if (towerMarker) towerMarker.style.bottom = `${pos * 100}%`;
      gameRuntime.marker = pos;
    }, 16);

    $('p4-strength-hit').addEventListener('click', () => {
      const game = gameRuntime;
      if (!game || game.finished) return;
      game.attempts += 1;
      const hit = game.marker >= 0.46 && game.marker <= 0.56;
      const scene = $('p4-strength-scene');
      const performer = $('p4-strength-performer');
      const machine = $('p4-strength-machine');
      const hammer = $('p4-strength-performer').querySelector('.p4-strength-hammer');
      scene.classList.remove('is-miss', 'is-success');
      performer.classList.remove('is-miss', 'is-hitting', 'is-celebrating');
      $('p4-strength-reaction').classList.remove('is-visible');
      $('p4-strength-machine-x').classList.remove('is-visible');
      hammer.classList.remove('is-swinging');
      void scene.offsetWidth;
      performer.classList.add('is-hitting');
      hammer.classList.add('is-swinging');

      if (hit) {
        game.finished = true;
        clearInterval(strengthAnimationId); strengthAnimationId = 0;
        scene.classList.add('is-success');
        performer.classList.add('is-celebrating');
        $('p4-strength-score').textContent = '999+';
        $('p4-strength-feedback').textContent = 'A bola subiu e atingiu o sino! DING!';
        $('p4-force-ball').classList.add('is-launched');
        $('p4-bell').classList.add('is-ringing');
        setTimeout(() => {
          if (activeGame === 'forca' && gameRuntime === game) winGame('forca', '999+ pontos! A bola atingiu o sino!');
        }, 1050);
      } else {
        scene.classList.add('is-miss');
        performer.classList.add('is-miss');
        $('p4-strength-reaction').classList.add('is-visible');
        $('p4-strength-machine-x').classList.add('is-visible');
        $('p4-strength-score').textContent = String(Math.max(120, Math.round(720 * (1 - Math.abs(game.marker - 0.51))))).padStart(3, '0');
        $('p4-strength-feedback').textContent = 'Quase! O segredo é acertar bem no verde.';
        setTimeout(() => {
          if (activeGame !== 'forca' || gameRuntime !== game || game.finished) return;
          scene.classList.remove('is-miss');
          performer.classList.remove('is-miss', 'is-hitting');
          $('p4-strength-reaction').classList.remove('is-visible');
          $('p4-strength-machine-x').classList.remove('is-visible');
          hammer.classList.remove('is-swinging');
        }, 780);
      }
    });
  }

  function winGame(name, message) {
    if (name === 'boca') { clearInterval(shotAnimationId); shotAnimationId = 0; }
    if (name === 'forca') { clearInterval(strengthAnimationId); strengthAnimationId = 0; }
    if (!state.wins.includes(name)) {
      state.wins.push(name);
      state.gamesPlayed += 1;
      save();
      updateInterface();
    }
    const status = document.createElement('div');
    status.className = 'p4-win-banner';
    status.innerHTML = `<strong>JOGO VENCIDO! ★</strong><span>${message}</span>`;
    gameContent.append(status);
    gameContent.querySelectorAll('button').forEach((button) => { if (!button.classList.contains('p4-game-close')) button.disabled = true; });
    const close = document.createElement('button');
    close.type = 'button'; close.className = 'p4-action-button';
    close.textContent = state.wins.length >= 2 ? 'Ir buscar o prêmio especial ♡' : 'Voltar ao circo';
    close.addEventListener('click', () => {
      closeGame();
      if (state.wins.length >= 2) showPrize();
      else showToast(`Faltam ${2 - state.wins.length} jogo(s) vencido(s) em barracas diferentes.`);
    });
    gameContent.append(close);
  }

  function showPrize() {
    prize.hidden = false;
    const status = $('phase4-prize-status');
    status.textContent = 'Você venceu dois jogos em barracas diferentes. O palhaço preparou um presente especial para você!';
  }

  function claimPrize() {
    state.plushClaimed = true;
    state.completed = true;
    save();
    stop();
    prize.hidden = true;
    victory.hidden = false;
    onComplete(getSaveData());
  }

  function pointerPosition(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * (W / rect.width), y: (event.clientY - rect.top) * (H / rect.height) };
  }

  function handleCanvasClick(event) {
    const p = pointerPosition(event);
    if (state.wins.length >= 2 && p.x > 695 && p.y > 410) { showPrize(); return; }
    for (const [name, area] of Object.entries(hotspots)) {
      if (p.x >= area.x && p.x <= area.x + area.w && p.y >= area.y && p.y <= area.y + area.h) {
        openGame(name);
        return;
      }
    }
    showToast('Escolha uma barraca para jogar!');
  }

  function startFromIntro() {
    state.introSeen = true;
    intro.hidden = true;
    save();
    if (state.wins.length >= 2 && !state.completed) showPrize();
  }

  canvas.addEventListener('click', handleCanvasClick);
  canvas.addEventListener('pointermove', (event) => {
    const p = pointerPosition(event);
    hoverGame = Object.entries(hotspots).find(([, area]) => p.x >= area.x && p.x <= area.x + area.w && p.y >= area.y && p.y <= area.y + area.h)?.[0] || null;
    canvas.style.cursor = hoverGame ? 'pointer' : 'default';
  });
  gameClose.addEventListener('click', closeGame);
  modal.addEventListener('click', (event) => { if (event.target === modal) closeGame(); });
  $('phase4-begin').addEventListener('click', startFromIntro);
  $('phase4-save').addEventListener('click', () => { save(); showToast('Progresso do circo salvo! ♡'); });
  $('phase4-back').addEventListener('click', goBack);
  $('phase4-back-victory').addEventListener('click', goBack);
  $('phase4-replay').addEventListener('click', replay);
  $('phase4-prize-claim').addEventListener('click', claimPrize);
  $('phase4-prize-open').addEventListener('click', showPrize);
  $('phase4-prize-close').addEventListener('click', () => { prize.hidden = true; });
  document.querySelectorAll('[data-phase4-game]').forEach((button) => button.addEventListener('click', () => openGame(button.dataset.phase4Game)));

  window.addEventListener('keydown', (event) => {
    if (activeGame !== 'termo') return;
    if (event.key === 'Enter') { event.preventDefault(); termoKey('ENTER'); }
    else if (event.key === 'Backspace') { event.preventDefault(); termoKey('BACK'); }
    else if (/^[a-zA-Z]$/.test(event.key)) termoKey(event.key.toUpperCase());
  });

  updateInterface();
  draw();

  return {
    start,
    stop,
    reset,
    replay,
    goBack,
    save,
    getSaveData,
    isCompleted: () => state.completed
  };
}
