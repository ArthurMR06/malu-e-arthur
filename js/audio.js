// Controlador único de áudio do Our Pink World.
// As faixas são carregadas sob demanda para evitar baixar todas de uma vez.
const MUSIC = {
  ambiente: new URL('../assets/sons/musicas/ambiente.mp3', import.meta.url).href,
  fase1: new URL('../assets/sons/musicas/fase1.mp3', import.meta.url).href,
  fase2: new URL('../assets/sons/musicas/fase2.mp3', import.meta.url).href,
  fase4: new URL('../assets/sons/musicas/fase4.mp3', import.meta.url).href,
  fase5: new URL('../assets/sons/musicas/fase5.mp3', import.meta.url).href
};

// Ganhos compensam as diferenças de volume percebidas entre os MP3 enviados.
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

const STORAGE_KEY = 'ourPinkWorld.audio.v1';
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

let currentTrack = null;
let currentScreen = 'home';
let cutsceneVideo = null;
const CUTSCENE_GAIN = 0.62; // Um pouco mais baixo que as trilhas das fases.

function persistSettings() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (error) {
    console.warn('Não foi possível salvar as preferências de áudio:', error);
  }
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

function startBackgroundTrack(trackName) {
  const url = MUSIC[trackName];
  if (!url) return;

  if (currentTrack !== trackName) {
    backgroundAudio.pause();
    currentTrack = trackName;
    backgroundAudio.src = url;
    backgroundAudio.currentTime = 0;
    backgroundAudio.load();
  }

  applyAudioSettings();
  const playback = backgroundAudio.play();
  if (playback && typeof playback.catch === 'function') {
    playback.catch((error) => {
      // O navegador pode bloquear autoplay até o primeiro toque/clique.
      console.info('A música começará após a primeira interação:', error?.name || error);
    });
  }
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
  const trackName = SCREEN_TRACK[screenName] || 'ambiente';
  startBackgroundTrack(trackName);
}

export function setMasterVolume(value) {
  settings.volume = clamp(Number(value), 0, 1);
  persistSettings();
  applyAudioSettings();
  return getAudioSettings();
}

export function changeMasterVolume(delta) {
  return setMasterVolume(settings.volume + Number(delta || 0));
}

export function toggleMute() {
  settings.muted = !settings.muted;
  persistSettings();
  applyAudioSettings();
  return settings.muted;
}

export function getAudioSettings() {
  return { volume: settings.volume, muted: settings.muted };
}

// Retoma a trilha se o navegador tiver bloqueado a reprodução automática.
function unlockAudioAfterGesture() {
  if (currentScreen === 'phase3') return;
  if (currentTrack && backgroundAudio.paused) {
    const playback = backgroundAudio.play();
    if (playback && typeof playback.catch === 'function') playback.catch(() => {});
  }
}

document.addEventListener('pointerdown', unlockAudioAfterGesture, true);
document.addEventListener('keydown', unlockAudioAfterGesture, true);
