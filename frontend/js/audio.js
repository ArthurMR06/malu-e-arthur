// Controlador global de áudio do Our Pink World.
// As trilhas são carregadas sob demanda e podem começar após o primeiro gesto
// do usuário, respeitando as políticas de autoplay de Chrome, Safari e Codespaces.
const MUSIC = {
  ambiente: new URL('../assets/sons/musicas/ambiente.mp3', import.meta.url).href,
  fase1: new URL('../assets/sons/musicas/fase1.mp3', import.meta.url).href,
  fase2: new URL('../assets/sons/musicas/fase2.mp3', import.meta.url).href,
  fase4: new URL('../assets/sons/musicas/fase4.mp3', import.meta.url).href,
  fase5: new URL('../assets/sons/musicas/fase5.mp3', import.meta.url).href
};

// Compensação de volume entre as faixas originais.
const TRACK_GAIN = {
  ambiente: 0.34,
  fase1: 0.87,
  fase2: 0.54,
  fase4: 0.87,
  fase5: 1.00
};

const SCREEN_TRACK = {
  home: 'ambiente',
  phases: 'ambiente',
  credits: 'ambiente',
  phase1: 'fase1',
  phase2: 'fase2',
  phase3: null, // A Fase 3 usa o áudio original do vídeo.
  phase4: 'fase4',
  phase5: 'fase5'
};

const STORAGE_KEY = 'ourPinkWorld.audio.v2';
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function readSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    return {
      volume: clamp(Number(saved?.volume ?? 0.70), 0, 1),
      muted: Boolean(saved?.muted ?? false)
    };
  } catch {
    return { volume: 0.70, muted: false };
  }
}

const settings = readSettings();
const backgroundAudio = new Audio();
backgroundAudio.loop = true;
backgroundAudio.preload = 'none';
backgroundAudio.autoplay = false;

let currentTrack = null;
let currentScreen = 'home';
let cutsceneVideo = null;
let lastAudioError = null;
const CUTSCENE_GAIN = 0.62;

function persistSettings() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (error) {
    console.warn('Não foi possível salvar as preferências de áudio:', error);
  }
}

function emitAudioError(message) {
  lastAudioError = message;
  console.warn('[Our Pink World - áudio]', message);
  window.dispatchEvent(new CustomEvent('opw-audio-error', { detail: { message } }));
}

function applyAudioSettings() {
  const gain = currentTrack ? (TRACK_GAIN[currentTrack] ?? 1) : 1;
  backgroundAudio.volume = clamp(settings.volume * gain, 0, 1);
  backgroundAudio.muted = settings.muted;

  if (cutsceneVideo) {
    cutsceneVideo.volume = clamp(settings.volume * CUTSCENE_GAIN, 0, 1);
    cutsceneVideo.muted = settings.muted;
  }
}

async function attemptBackgroundPlayback() {
  if (!currentTrack || currentScreen === 'phase3') return false;
  if (settings.muted || settings.volume <= 0) return false;

  try {
    applyAudioSettings();
    await backgroundAudio.play();
    lastAudioError = null;
    return true;
  } catch (error) {
    // NotAllowedError é esperado antes do primeiro toque/clique no navegador.
    if (error?.name !== 'NotAllowedError') {
      emitAudioError(`Não foi possível reproduzir ${currentTrack}: ${error?.message || error}`);
    }
    return false;
  }
}

function startBackgroundTrack(trackName) {
  const url = MUSIC[trackName];
  if (!url) {
    emitAudioError(`Trilha não encontrada: ${trackName}`);
    return;
  }

  if (currentTrack !== trackName || backgroundAudio.src !== url) {
    backgroundAudio.pause();
    currentTrack = trackName;
    backgroundAudio.src = url;
    backgroundAudio.currentTime = 0;
    backgroundAudio.load();
  }

  applyAudioSettings();
  // A tentativa é feita imediatamente; se o navegador bloquear, os eventos
  // globais de interação abaixo repetem a tentativa durante um gesto do usuário.
  attemptBackgroundPlayback();
}

export function setSceneAudio(screenName) {
  currentScreen = screenName;

  if (screenName === 'phase3') {
    backgroundAudio.pause();
    cutsceneVideo = document.getElementById('phase3-video');
    applyAudioSettings();
    return;
  }

  cutsceneVideo = null;
  const trackName = SCREEN_TRACK[screenName] ?? 'ambiente';
  startBackgroundTrack(trackName);
}

export function setMasterVolume(value) {
  settings.volume = clamp(Number(value), 0, 1);
  persistSettings();
  applyAudioSettings();
  if (settings.volume > 0 && !settings.muted && backgroundAudio.paused) {
    attemptBackgroundPlayback();
  }
  return getAudioSettings();
}

export function changeMasterVolume(delta) {
  return setMasterVolume(settings.volume + Number(delta || 0));
}

export function toggleMute() {
  settings.muted = !settings.muted;
  persistSettings();
  applyAudioSettings();
  if (!settings.muted && backgroundAudio.paused) attemptBackgroundPlayback();
  return settings.muted;
}

export function getAudioSettings() {
  return { volume: settings.volume, muted: settings.muted, track: currentTrack, error: lastAudioError };
}

// Chamado por qualquer gesto real: botão, toque, teclado ou controle de volume.
export function unlockAudioAfterGesture() {
  if (currentScreen === 'phase3') {
    if (cutsceneVideo && cutsceneVideo.paused && !cutsceneVideo.ended) {
      // Não inicia o vídeo sozinho; apenas aplica o volume/mudo atualizado.
      applyAudioSettings();
    }
    return;
  }
  if (currentTrack && backgroundAudio.paused && !settings.muted && settings.volume > 0) {
    attemptBackgroundPlayback();
  }
}

backgroundAudio.addEventListener('error', () => {
  const code = backgroundAudio.error?.code;
  const reason = ({
    1: 'carregamento interrompido',
    2: 'falha de rede',
    3: 'arquivo de áudio inválido ou não suportado',
    4: 'arquivo não encontrado ou formato não suportado'
  })[code] || 'erro desconhecido';
  emitAudioError(`${reason}: ${backgroundAudio.currentSrc || backgroundAudio.src}`);
});

// Navegadores móveis podem bloquear autoplay; tentamos novamente em todos os
// tipos comuns de interação, inclusive em navegadores dentro do Codespaces.
document.addEventListener('pointerdown', unlockAudioAfterGesture, true);
document.addEventListener('touchstart', unlockAudioAfterGesture, { capture: true, passive: true });
document.addEventListener('click', unlockAudioAfterGesture, true);
document.addEventListener('keydown', unlockAudioAfterGesture, true);
document.addEventListener('input', unlockAudioAfterGesture, true);
