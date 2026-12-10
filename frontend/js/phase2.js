import { loadCharacterSprite } from './sprites.js';

const WIDTH = 960;
const HEIGHT = 540;
const SAVE_KEY = 'ourPinkWorld.phase2.v1';
const $ = (id) => document.getElementById(id);

const QUIZ = [
  {
    title: 'Quem descobriu nosso primeiro beijo?',
    answers: ['Tia Shirley', 'Um amigo nosso', 'Ninguém percebeu'],
    correct: 0,
    feedback: 'Isso mesmo! Foi a Tia Shirley! ♡'
  },
  {
    title: 'Qual é a nossa cor favorita?',
    answers: ['Rosa', 'Verde', 'Azul'],
    correct: 1,
    feedback: 'Verde! Nossa cor favorita. 💚'
  },
  {
    title: 'Quantas vezes eu te pedi em namoro?',
    answers: ['Duas vezes', 'Quatro vezes', 'Dez vezes'],
    correct: 1,
    feedback: 'Quatro vezes! E eu não desisti, hein? ♡'
  },
  {
    title: 'Quem é a pessoa que mais te ama no mundo?',
    answers: ['Eu', 'EU!!', 'Eu, sem dúvidas 💚'],
    correct: [0, 1, 2],
    feedback: 'Todas estão certas. A resposta é sempre EU! 💚'
  }
];

const NO_REACTIONS = [
  'Arthur: Poxa... vou perguntar de novo então. 🥺',
  'Arthur: Ainda tenho esperança! 💗',
  'Arthur: Tá difícil, hein? Estou ficando nervoso! 😳',
  'Arthur: Quatro vezes... agora só falta o sim? 💚'
];

export function createPhase2({ onBack = () => {}, onSave = () => {}, onComplete = () => {} } = {}) {
  const canvas = $('phase2-canvas');
  const ctx = canvas.getContext('2d');
  const intro = $('phase2-intro');
  const quizCard = $('phase2-quiz-card');
  const victory = $('phase2-victory');
  const counter = $('phase2-counter');
  const title = $('phase2-question-title');
  const kicker = $('phase2-question-kicker');
  const feedback = $('phase2-feedback');
  const answers = $('phase2-answers');
  const progress = $('phase2-progress-fill');
  const toast = $('phase2-toast');

  let maluImage = null;
  let arthurImage = null;
  let rafId = 0;
  let running = false;
  let previousTime = 0;
  let elapsed = 0;
  let feedbackTimer = 0;
  let toastTimer = 0;
  let state = readState();

  function readState() {
    try {
      const value = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (!value || value.version !== 1) return freshState();
      return {
        version: 1,
        started: Boolean(value.started),
        question: Math.max(0, Math.min(4, Number(value.question) || 0)),
        noClicks: Math.max(0, Math.min(4, Number(value.noClicks) || 0)),
        completed: Boolean(value.completed)
      };
    } catch (error) {
      console.warn('Não foi possível recuperar o progresso da Fase 2:', error);
      return freshState();
    }
  }

  function freshState() {
    return { version: 1, started: false, question: 0, noClicks: 0, completed: false };
  }

  function getSaveData() {
    return { ...state };
  }

  function save(showMessage = false) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(getSaveData()));
      onSave(getSaveData());
      if (showMessage) showToast('Fase 2 salva neste aparelho! ♡');
      return true;
    } catch (error) {
      console.error('Não foi possível salvar a Fase 2:', error);
      if (showMessage) showToast('Não consegui salvar. Verifique o armazenamento do navegador.');
      return false;
    }
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2300);
  }

  function start() {
    intro.hidden = state.started || state.completed;
    quizCard.hidden = !state.started || state.completed;
    victory.hidden = !state.completed;
    if (state.completed) showVictory();
    else if (state.started) renderQuestion();
    updateCounter();
    if (!running) {
      running = true;
      previousTime = 0;
      rafId = requestAnimationFrame(loop);
    }
  }

  function stop() {
    running = false;
    cancelAnimationFrame(rafId);
    clearTimeout(feedbackTimer);
  }

  function loop(timestamp) {
    if (!running) return;
    const delta = previousTime ? Math.min((timestamp - previousTime) / 1000, 0.05) : 0;
    previousTime = timestamp;
    elapsed += delta;
    drawParty();
    rafId = requestAnimationFrame(loop);
  }

  function updateCounter() {
    const current = state.question < 4 ? state.question + 1 : 5;
    counter.textContent = state.completed ? 'CONCLUÍDA ♡' : `PERGUNTA ${current}/5`;
    progress.style.width = `${state.completed ? 100 : state.question / 5 * 100}%`;
  }

  function begin() {
    state.started = true;
    intro.hidden = true;
    quizCard.hidden = false;
    save();
    renderQuestion();
  }

  function renderQuestion() {
    clearTimeout(feedbackTimer);
    feedback.textContent = '';
    answers.innerHTML = '';
    quizCard.hidden = false;
    victory.hidden = true;
    updateCounter();

    if (state.question < QUIZ.length) {
      const item = QUIZ[state.question];
      kicker.textContent = `CONVERSA NA FESTA · PERGUNTA ${state.question + 1}/5`;
      title.textContent = item.title;
      item.answers.forEach((answer, index) => {
        const button = makeAnswerButton(answer);
        button.addEventListener('click', () => answerQuiz(index, button));
        answers.append(button);
      });
      return;
    }

    kicker.textContent = 'ARTHUR ESTÁ CRIANDO CORAGEM · PERGUNTA 5/5';
    title.textContent = 'Quer namorar comigo?';
    const noButton = makeAnswerButton('Não');
    const yesButton = makeAnswerButton('Sim! 💚');
    noButton.classList.add('phase2-no-answer');
    yesButton.classList.add('phase2-yes-answer');
    noButton.disabled = state.noClicks >= 4;
    yesButton.disabled = state.noClicks < 4;
    noButton.addEventListener('click', () => answerNo(noButton, yesButton));
    yesButton.addEventListener('click', acceptProposal);
    answers.append(noButton, yesButton);
    feedback.textContent = state.noClicks === 0
      ? 'Escolha uma resposta... Arthur está muito nervoso!'
      : state.noClicks >= 4
        ? 'Arthur já ouviu quatro nãos. Agora o SIM está liberado! 💚'
        : `Arthur já ouviu ${state.noClicks} ${state.noClicks === 1 ? 'não' : 'nãos'}...`;
  }

  function makeAnswerButton(text) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'phase2-answer';
    button.textContent = text;
    return button;
  }

  function answerQuiz(index, button) {
    if (state.question >= QUIZ.length) return;
    const item = QUIZ[state.question];
    const accepted = Array.isArray(item.correct) ? item.correct.includes(index) : index === item.correct;
    if (!accepted) {
      button.classList.add('is-wrong');
      feedback.textContent = 'Quase! Pense mais um pouquinho... ♡';
      clearTimeout(feedbackTimer);
      feedbackTimer = window.setTimeout(() => button.classList.remove('is-wrong'), 550);
      return;
    }

    answers.querySelectorAll('button').forEach((answerButton) => { answerButton.disabled = true; });
    button.classList.add('is-correct');
    feedback.textContent = item.feedback;
    state.question += 1;
    save();
    updateCounter();
    feedbackTimer = window.setTimeout(renderQuestion, 950);
  }

  function answerNo(noButton, yesButton) {
    if (state.noClicks >= 4) return;
    state.noClicks += 1;
    save();
    feedback.textContent = NO_REACTIONS[state.noClicks - 1];
    noButton.disabled = state.noClicks >= 4;
    yesButton.disabled = state.noClicks < 4;
    if (state.noClicks >= 4) {
      noButton.textContent = 'Não (já foram quatro!)';
      yesButton.classList.add('is-unlocked');
    }
    updateCounter();
  }

  function acceptProposal() {
    if (state.noClicks < 4) return;
    state.completed = true;
    save();
    quizCard.hidden = true;
    showVictory();
    onComplete(getSaveData());
  }

  function showVictory() {
    victory.hidden = false;
    quizCard.hidden = true;
    intro.hidden = true;
    updateCounter();
  }

  function goBack() {
    save();
    stop();
    onBack({ completed: state.completed, phase: 2 });
  }

  function replay() {
    state = freshState();
    save();
    victory.hidden = true;
    intro.hidden = false;
    quizCard.hidden = true;
    start();
  }

  function reset() {
    state = freshState();
    save();
    intro.hidden = false;
    quizCard.hidden = true;
    victory.hidden = true;
    answers.innerHTML = '';
    feedback.textContent = '';
    updateCounter();
  }

  function drawParty() {
    ctx.imageSmoothingEnabled = false;
    drawRoom();
    drawDanceFloor();
    drawPartyDecor();
    drawDjBooth();
    drawDancers();
    drawCouple();
    drawConfetti();
    drawFrame();
  }

  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawRoom() {
    rect(0, 0, WIDTH, HEIGHT, '#f6c5da');
    rect(0, 0, WIDTH, 192, '#f8d8e6');
    // Painéis de madeira pintada e rodapé.
    for (let x = 0; x < WIDTH; x += 96) {
      rect(x + 4, 30, 3, 154, '#eab3ca');
      rect(x + 12, 38, 72, 136, x % 2 ? '#f9dce9' : '#f5cedf');
      rect(x + 12, 38, 72, 5, '#fff0f6');
    }
    rect(0, 184, WIDTH, 14, '#b86f91');
    rect(0, 198, WIDTH, 8, '#f7e3d5');
    // Luzes de festa no teto.
    ctx.strokeStyle = '#b66a8b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.quadraticCurveTo(480, 85, 960, 12); ctx.stroke();
    for (let i = 0; i < 13; i += 1) {
      const x = 28 + i * 75;
      const y = 17 + Math.sin(i / 12 * Math.PI) * 46;
      const colors = ['#ff8dbb', '#ffe28f', '#b6e1a7', '#c9a9ef'];
      const color = colors[i % colors.length];
      rect(x - 4, y - 1, 9, 12, '#9e6682');
      rect(x - 6, y + 7, 13, 10, color);
      rect(x - 3, y + 9, 7, 5, '#fff5e5');
    }
    // Cortinas nas laterais.
    for (const x of [0, 900]) {
      rect(x, 0, 60, 192, '#d97fa8');
      for (let k = 0; k < 4; k += 1) rect(x + 8 + k * 12, 0, 5, 192, '#ec9cbd');
      rect(x, 180, 60, 10, '#a95c82');
    }
  }

  function drawDanceFloor() {
    rect(0, 206, WIDTH, 334, '#c27d9d');
    const tile = 60;
    for (let row = 0; row < 6; row += 1) {
      for (let col = 0; col < 16; col += 1) {
        const shade = (row + col) % 2 === 0 ? '#e9a9c3' : '#d98eaf';
        rect(col * tile, 206 + row * tile, tile - 2, tile - 2, shade);
        rect(col * tile + 4, 210 + row * tile, tile - 10, 2, '#f6c9d9');
      }
    }
    rect(0, 520, WIDTH, 20, '#a95c7e');
    // Faixa central iluminada.
    rect(360, 210, 240, 5, '#ffe5a6');
    rect(360, 514, 240, 5, '#ffe5a6');
  }

  function drawPartyDecor() {
    // Bandeirinhas.
    ctx.strokeStyle = '#b56e8e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(80, 80); ctx.quadraticCurveTo(480, 160, 880, 80); ctx.stroke();
    for (let i = 0; i < 11; i += 1) {
      const x = 95 + i * 76;
      const y = 88 + Math.sin(i / 10 * Math.PI) * 42;
      ctx.fillStyle = ['#f08eb4', '#f7d78d', '#b6d7a8', '#c6a6e4'][i % 4];
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 25, y + 5); ctx.lineTo(x + 11, y + 28); ctx.closePath(); ctx.fill();
      rect(x + 8, y + 5, 4, 7, '#fff4e8');
    }
    drawBalloon(94, 150, '#e984ae', elapsed * 1.7);
    drawBalloon(865, 148, '#c49be5', elapsed * 1.5 + 1);
    drawBalloon(150, 220, '#f6c46f', elapsed * 1.2 + 2);
    drawBalloon(812, 216, '#e98eb5', elapsed * 1.4 + 3);
    // Disco ball.
    const glow = 0.35 + (Math.sin(elapsed * 4) + 1) * 0.12;
    ctx.globalAlpha = glow;
    ctx.fillStyle = '#fff3bb';
    ctx.beginPath(); ctx.arc(482, 112, 66, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    rect(464, 35, 36, 36, '#9e7a9d'); rect(468, 39, 28, 28, '#d7d3ed');
    rect(471, 42, 8, 8, '#fff'); rect(485, 43, 8, 8, '#f5a9ce');
    rect(491, 55, 4, 6, '#fff');
    ctx.strokeStyle = '#f8d99f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(482, 0); ctx.lineTo(482, 35); ctx.stroke();
    // Caixas de som laterais.
    for (const x of [70, 826]) {
      rect(x, 128, 62, 92, '#7c526f'); rect(x + 6, 134, 50, 80, '#49384f');
      for (const y of [148, 183]) {
        ctx.fillStyle = '#d889ae'; ctx.beginPath(); ctx.arc(x + 31, y, 14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#5a405b'; ctx.beginPath(); ctx.arc(x + 31, y, 7, 0, Math.PI * 2); ctx.fill();
        rect(x + 28, y - 2, 6, 4, '#f7d5e2');
      }
    }
  }

  function drawBalloon(x, y, color, phase) {
    const bob = Math.sin(elapsed * 2 + phase) * 4;
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(x, y + bob, 15, 20, -0.16, 0, Math.PI * 2); ctx.fill();
    rect(x - 3, y + 18 + bob, 6, 5, '#a96685');
    ctx.strokeStyle = '#9f6981'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y + 22 + bob); ctx.lineTo(x - 3, y + 65); ctx.stroke();
    rect(x - 7, y - 8 + bob, 4, 5, '#fff0f5');
  }

  function drawDjBooth() {
    rect(365, 156, 230, 45, '#85536f');
    rect(354, 146, 252, 16, '#a96989');
    rect(363, 135, 234, 16, '#f0a9c5');
    rect(376, 151, 208, 4, '#fff0f5');
    rect(408, 163, 144, 31, '#583d5b');
    for (let i = 0; i < 5; i += 1) {
      rect(422 + i * 24, 170, 13, 16, ['#f48eb7', '#b6e1a7', '#d9b1f0', '#f4d48a', '#ef8faf'][i]);
    }
    labelText('PINK PARTY', 480, 128, '#8d4d70', 15);
    // Pequena mesa de doces.
    rect(210, 169, 90, 18, '#a35e7c'); rect(216, 157, 78, 16, '#f4c4d5');
    for (let i = 0; i < 4; i += 1) {
      rect(224 + i * 17, 145 + (i % 2) * 5, 11, 13, ['#e985ad', '#f5d48f', '#b8d7a4', '#c7a2e8'][i]);
      rect(226 + i * 17, 141 + (i % 2) * 5, 7, 5, '#fff4e6');
    }
  }

  function labelText(text, x, y, color, size) {
    ctx.fillStyle = color; ctx.font = `900 ${size}px monospace`; ctx.textAlign = 'center'; ctx.fillText(text, x, y);
  }

  const dancers = [
    { x: 170, y: 310, skin: '#9a5d4a', hair: '#302333', shirt: '#f4a0c0', pants: '#684d70' },
    { x: 260, y: 280, skin: '#e6a780', hair: '#7e4b40', shirt: '#b9d99f', pants: '#7b5b86' },
    { x: 350, y: 315, skin: '#c47c62', hair: '#241f2a', shirt: '#f2d48b', pants: '#8b5277' },
    { x: 610, y: 300, skin: '#e3b18a', hair: '#4d302e', shirt: '#b9a0dc', pants: '#684c72' },
    { x: 700, y: 322, skin: '#91553f', hair: '#26202d', shirt: '#f29abb', pants: '#58516d' },
    { x: 790, y: 285, skin: '#d69572', hair: '#30212b', shirt: '#a8d6aa', pants: '#785a83' },
    { x: 115, y: 385, skin: '#d9a17e', hair: '#5c3b38', shirt: '#d3a4e7', pants: '#634b70' },
    { x: 850, y: 390, skin: '#a96850', hair: '#241f2a', shirt: '#f2cf83', pants: '#75516d' }
  ];

  function drawDancers() {
    dancers.forEach((person, index) => {
      const phase = elapsed * 5 + index * 1.3;
      const bounce = Math.sin(phase) * 5;
      const arm = Math.sin(phase * 1.15) * 10;
      const leg = Math.sin(phase) * 4;
      const x = person.x;
      const y = person.y + bounce;
      // sombra e pernas em passos alternados
      ctx.fillStyle = 'rgba(90,48,75,.22)'; ctx.beginPath(); ctx.ellipse(x, person.y + 35, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
      rect(x - 8, y + 13, 6, 17 + leg, person.pants);
      rect(x + 2, y + 13, 6, 17 - leg, person.pants);
      rect(x - 10, y + 27 + leg, 10, 5, '#fff1f5'); rect(x + 1, y + 27 - leg, 10, 5, '#fff1f5');
      // braços e tronco
      rect(x - 15, y - 13 - arm * .35, 6, 22, person.skin);
      rect(x + 9, y - 13 + arm * .35, 6, 22, person.skin);
      rect(x - 10, y - 16, 20, 30, person.shirt);
      rect(x - 10, y - 16, 20, 4, '#fff0f6');
      // rosto e cabelo
      rect(x - 8, y - 31, 16, 16, person.skin);
      rect(x - 10, y - 34, 20, 8, person.hair);
      rect(x - 11, y - 29, 5, 9, person.hair);
      rect(x + 6, y - 30, 5, 8, person.hair);
      rect(x - 4, y - 24, 2, 2, '#39283a'); rect(x + 4, y - 24, 2, 2, '#39283a');
      // mãos erguidas
      rect(x - 18, y - 15 - arm * .35, 5, 5, person.skin);
      rect(x + 13, y - 15 + arm * .35, 5, 5, person.skin);
    });
  }

  function drawSeatedCharacter(image, cx, baseline, kind) {
    if (!image) return;
    const isMalu = kind === 'malu';
    const shirt = isMalu ? '#29222e' : '#302c3a';
    const pants = isMalu ? '#292b37' : '#3a3345';
    const skin = isMalu ? '#98583f' : '#bd8060';
    const hairOrAccessory = isMalu ? '#d72e85' : '#1d1a22';
    // almofada individual
    rect(cx - 41, baseline + 9, 82, 13, '#a95e83');
    rect(cx - 37, baseline + 4, 74, 12, '#f3bfd4');
    rect(cx - 30, baseline + 7, 60, 4, '#fff0f5');
    // pernas cruzadas, torso e braços em blocos pixelados
    rect(cx - 30, baseline - 12, 25, 12, pants);
    rect(cx + 5, baseline - 12, 25, 12, pants);
    rect(cx - 37, baseline - 4, 30, 10, pants);
    rect(cx + 7, baseline - 4, 30, 10, pants);
    rect(cx - 40, baseline + 2, 14, 5, '#fff1f5');
    rect(cx + 24, baseline + 2, 14, 5, '#fff1f5');
    rect(cx - 21, baseline - 48, 42, 39, shirt);
    rect(cx - 25, baseline - 44, 7, 30, skin);
    rect(cx + 18, baseline - 44, 7, 30, skin);
    rect(cx - 25, baseline - 17, 10, 6, skin);
    rect(cx + 15, baseline - 17, 10, 6, skin);
    // rosto e cabelo recortados da folha original do personagem adulto (frente, quadro central)
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, 144, 0, 144, 126, cx - 36, baseline - 111, 72, 63);
    // detalhes da pose sentada e pequenos gestos
    if (isMalu) {
      rect(cx - 12, baseline - 43, 24, 4, '#d68aab');
    } else {
      rect(cx - 10, baseline - 42, 20, 4, '#777080');
    }
  }

  function drawCouple() {
    // Tapete central onde os dois conversam sentados no chão.
    rect(332, 371, 296, 114, '#ad648d');
    rect(340, 378, 280, 100, '#f4c1d7');
    rect(352, 387, 256, 82, '#f8dce8');
    for (let i = 0; i < 9; i += 1) {
      rect(354 + i * 29, 382, 12, 3, '#fff1f6');
      rect(354 + i * 29, 472, 12, 3, '#fff1f6');
    }
    drawSeatedCharacter(maluImage, 428, 453, 'malu');
    drawSeatedCharacter(arthurImage, 532, 453, 'arthur');
    // bolhas discretas de conversa
    const bob = Math.sin(elapsed * 2.8) * 3;
    rect(382, 330 + bob, 43, 22, '#fff7fb'); rect(378, 335 + bob, 5, 7, '#fff7fb');
    labelText('♪', 403, 347 + bob, '#ce6a96', 17);
    rect(545, 326 - bob, 43, 22, '#fff7fb'); rect(588, 340 - bob, 5, 7, '#fff7fb');
    labelText('♡', 566, 343 - bob, '#d96f9d', 17);
  }

  function drawConfetti() {
    for (let i = 0; i < 34; i += 1) {
      const x = (i * 83 + Math.sin(elapsed * 0.7 + i) * 18) % WIDTH;
      const y = (i * 61 + elapsed * (18 + (i % 4) * 7)) % HEIGHT;
      rect(x, y, 4, 5, ['#fff0a6', '#fff7f9', '#d4f0c1', '#e8b9f4'][i % 4]);
    }
  }

  function drawFrame() {
    rect(0, 0, WIDTH, 5, '#8d526e');
    rect(0, HEIGHT - 5, WIDTH, 5, '#8d526e');
    rect(0, 0, 5, HEIGHT, '#8d526e');
    rect(WIDTH - 5, 0, 5, HEIGHT, '#8d526e');
  }

  window.addEventListener('keydown', (event) => {
    if ($('phase2-screen').hidden) return;
    if (event.key === 'Escape' || event.key === 'Backspace') {
      event.preventDefault();
      goBack();
    }
  });

  $('phase2-begin').addEventListener('click', begin);
  $('phase2-save').addEventListener('click', () => save(true));
  $('phase2-back').addEventListener('click', goBack);
  $('phase2-back-victory').addEventListener('click', goBack);
  $('phase2-replay').addEventListener('click', replay);

  Promise.all([loadCharacterSprite('maluAdulta'), loadCharacterSprite('arthurAdulto')])
    .then(([malu, arthur]) => { maluImage = malu; arthurImage = arthur; drawParty(); })
    .catch((error) => { console.error('Erro ao carregar sprites da Fase 2:', error); });

  drawParty();

  return {
    start,
    stop,
    save: () => save(true),
    getSaveData,
    reset,
    isCompleted: () => state.completed
  };
}
