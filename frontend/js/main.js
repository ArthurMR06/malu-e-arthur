import { createPhase1 } from './phase1.js';
import { createPhase2 } from './phase2.js';
import { createPhase3 } from './phase3.js';
import { createPhase4 } from './phase4.js';
import { createPhase5 } from './phase5.js';
import { setSceneAudio, setMasterVolume, changeMasterVolume, toggleMute, getAudioSettings } from './audio.js';

(() => {
  'use strict';

  const SAVE_KEY = 'ourPinkWorld.save.v1';
  const screens = {
    home: document.getElementById('home-screen'),
    phases: document.getElementById('phase-screen'),
    phase1: document.getElementById('phase1-screen'),
    phase2: document.getElementById('phase2-screen'),
    phase3: document.getElementById('phase3-screen'),
    phase4: document.getElementById('phase4-screen'),
    phase5: document.getElementById('phase5-screen'),
    credits: document.getElementById('credits-screen')
  };

  const menuButtons = [...document.querySelectorAll('.menu-button')];
  const phaseButtons = [...document.querySelectorAll('.phase-option')];
  const dialogOverlay = document.getElementById('dialog-overlay');
  const dialogTitle = document.getElementById('dialog-title');
  const dialogMessage = document.getElementById('dialog-message');
  const transitionCurtain = document.getElementById('transition-curtain');
  const toast = document.getElementById('toast');

  let selectedMenuIndex = 0;
  let selectedPhaseIndex = 0;
  let currentScreen = 'home';
  let dialogReturnFocus = null;
  let toastTimer = null;

  const phase1 = createPhase1({
    onBack: ({ completed } = {}) => {
      if (completed) {
        markPhaseCompleted(1);
        showToast('Fase 1 concluída! Vocês agora são amigos! ♡');
      }
      showScreen('phases');
      saveGame(false);
    },
    onSave: () => saveGame(false)
  });

  const phase2 = createPhase2({
    onBack: ({ completed } = {}) => {
      if (completed) markPhaseCompleted(2);
      showScreen('phases');
      saveGame(false);
    },
    onSave: () => saveGame(false),
    onComplete: () => {
      markPhaseCompleted(2);
      saveGame(false);
      showToast('Fase 2 concluída! Vocês agora são melhores amigos! 💚');
    }
  });

  const phase3 = createPhase3({
    onBack: ({ completed } = {}) => {
      if (completed) markPhaseCompleted(3);
      showScreen('phases');
      saveGame(false);
    },
    onSave: () => saveGame(false),
    onComplete: () => {
      markPhaseCompleted(3);
      saveGame(false);
      showToast('Fase 3 concluída. ♡');
    }
  });

  const phase4 = createPhase4({
    onBack: ({ completed } = {}) => {
      if (completed) markPhaseCompleted(4);
      showScreen('phases');
      saveGame(false);
    },
    onSave: () => saveGame(false),
    onComplete: () => {
      markPhaseCompleted(4);
      saveGame(false);
      showToast('Fase 4 concluída! Vocês ganharam a pelúcia do palhaço! 🎪');
    }
  });

  const phase5 = createPhase5({
    onBack: ({ completed } = {}) => {
      if (completed) markPhaseCompleted(5);
      showScreen('phases');
      saveGame(false);
    },
    onSave: () => saveGame(false),
    onComplete: () => {
      markPhaseCompleted(5);
      saveGame(false);
      showToast('Vocês agora são um casal! ❤️');
    }
  });

  function readSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || data.version !== 1) return null;
      return data;
    } catch (error) {
      console.warn('Não foi possível ler o salvamento:', error);
      return null;
    }
  }

  function saveGame(showMessage = true) {
    const saveData = {
      version: 1,
      currentScreen: ['phases', 'phase1', 'phase2', 'phase3', 'phase4', 'phase5'].includes(currentScreen) ? currentScreen : 'home',
      selectedMenuIndex,
      selectedPhaseIndex,
      phase1: phase1.getSaveData(),
      phase2: phase2.getSaveData(),
      phase3: phase3.getSaveData(),
      phase4: phase4.getSaveData(),
      phase5: phase5.getSaveData(),
      savedAt: new Date().toISOString()
    };

    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
      if (showMessage) showToast('Joguinho salvo neste aparelho! ♡');
      return true;
    } catch (error) {
      console.error('Falha ao salvar:', error);
      if (showMessage) {
        showDialog('Ops, um probleminha!', 'Não consegui salvar neste navegador. Verifique se o armazenamento do site está permitido.');
      }
      return false;
    }
  }

  function restoreSave() {
    const data = readSave();
    if (!data) return;
    selectedMenuIndex = Number.isInteger(data.selectedMenuIndex)
      ? Math.max(0, Math.min(menuButtons.length - 1, data.selectedMenuIndex)) : 0;
    selectedPhaseIndex = Number.isInteger(data.selectedPhaseIndex)
      ? Math.max(0, Math.min(phaseButtons.length - 1, data.selectedPhaseIndex)) : 0;
    updateMenuSelection();
    updatePhaseSelection();
    if (data.currentScreen === 'phases') showScreen('phases');
    if (data.currentScreen === 'phase1') {
      showScreen('phase1');
      phase1.start();
    }
    if (data.currentScreen === 'phase2') {
      showScreen('phase2');
      phase2.start();
    }
    if (data.currentScreen === 'phase3') {
      showScreen('phase3');
      phase3.start();
    }
    if (data.currentScreen === 'phase4') {
      showScreen('phase4');
      phase4.start();
    }
    if (data.currentScreen === 'phase5') {
      showScreen('phase5');
      phase5.start();
    }
    refreshPhaseCards();
  }

  function markPhaseCompleted(number) {
    const button = phaseButtons.find((item) => Number(item.dataset.phase) === number);
    const subtitle = button?.querySelector('small');
    if (subtitle) subtitle.textContent = 'Concluída · jogar novamente ↶';
    button?.classList.add('is-completed');
  }

  function refreshPhaseCards() {
    if (phase1.isCompleted()) markPhaseCompleted(1);
    if (phase2.isCompleted()) markPhaseCompleted(2);
    if (phase3.isCompleted()) markPhaseCompleted(3);
    if (phase4.isCompleted()) markPhaseCompleted(4);
    if (phase5.isCompleted()) markPhaseCompleted(5);
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2300);
  }

  function showDialog(title, message, returnFocus = document.activeElement) {
    dialogReturnFocus = returnFocus;
    dialogTitle.textContent = title;
    dialogMessage.textContent = message;
    dialogOverlay.hidden = false;
    document.getElementById('dialog-confirm').focus();
  }

  function closeDialog() {
    dialogOverlay.hidden = true;
    if (dialogReturnFocus && typeof dialogReturnFocus.focus === 'function') dialogReturnFocus.focus();
  }

  function showScreen(name) {
    Object.entries(screens).forEach(([screenName, element]) => {
      const active = screenName === name;
      element.hidden = !active;
      element.classList.toggle('is-active', active);
    });
    if (name !== 'phase1') phase1.stop();
    if (name !== 'phase2') phase2.stop();
    if (name !== 'phase3') phase3.stop();
    if (name !== 'phase4') phase4.stop();
    if (name !== 'phase5') phase5.stop();
    currentScreen = name;
    setSceneAudio(name);
  }

  function updateMenuSelection() {
    menuButtons.forEach((button, index) => {
      const selected = index === selectedMenuIndex;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-current', selected ? 'true' : 'false');
    });
  }

  function updatePhaseSelection() {
    // Retorno da Fase 1: tratado no capture da raiz para funcionar também
  // sobre a introdução, o quebra-cabeça e a cutscene, inclusive em toque móvel.
  document.addEventListener('click', (event) => {
    const backButton = event.target?.closest?.('#phase1-back');
    if (!backButton || currentScreen !== 'phase1') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    phase1.stop();
    if (phase1.isCompleted()) markPhaseCompleted(1);
    showScreen('phases');
    saveGame(false);
    updatePhaseSelection();
    requestAnimationFrame(() => document.getElementById('phase-title')?.focus?.());
  }, true);

  phaseButtons.forEach((button, index) => {
      const selected = index === selectedPhaseIndex;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-current', selected ? 'true' : 'false');
    });
  }

  function startGame() {
    transitionCurtain.classList.remove('is-running');
    void transitionCurtain.offsetWidth;
    transitionCurtain.classList.add('is-running');
    window.setTimeout(() => {
      showScreen('phases');
      saveGame(false);
      document.getElementById('phase-title').focus?.();
    }, 480);
  }

  function openPhaseOne() {
    // Ao selecionar uma fase já concluída, começa uma nova partida dela.
    if (phase1.isCompleted()) phase1.reset();
    showScreen('phase1');
    phase1.start();
    saveGame(false);
  }

  function openPhaseTwo() {
    if (phase2.isCompleted()) phase2.reset();
    showScreen('phase2');
    phase2.start();
    saveGame(false);
  }

  function openPhaseThree() {
    if (phase3.isCompleted()) phase3.reset();
    showScreen('phase3');
    phase3.start();
    saveGame(false);
  }

  function openPhaseFour() {
    if (phase4.isCompleted()) phase4.reset();
    showScreen('phase4');
    phase4.start();
    saveGame(false);
  }

  function openPhaseFive() {
    if (phase5.isCompleted() || phase5.isFailed()) phase5.reset();
    showScreen('phase5');
    phase5.start();
    saveGame(false);
  }

  function handleMenuAction(action) {
    switch (action) {
      case 'start': startGame(); break;
      case 'save': saveGame(true); break;
      case 'credits': showScreen('credits'); break;
      default: break;
    }
  }

  menuButtons.forEach((button, index) => {
    button.addEventListener('pointerenter', () => {
      selectedMenuIndex = index;
      updateMenuSelection();
    });
    button.addEventListener('focus', () => {
      selectedMenuIndex = index;
      updateMenuSelection();
    });
    button.addEventListener('click', () => {
      selectedMenuIndex = index;
      updateMenuSelection();
      handleMenuAction(button.dataset.action);
    });
  });

  phaseButtons.forEach((button, index) => {
    button.addEventListener('click', () => {
      selectedPhaseIndex = index;
      updatePhaseSelection();
      if (Number(button.dataset.phase) === 1) {
        openPhaseOne();
      } else if (Number(button.dataset.phase) === 2) {
        openPhaseTwo();
      } else if (Number(button.dataset.phase) === 3) {
        openPhaseThree();
      } else if (Number(button.dataset.phase) === 4) {
        openPhaseFour();
      } else if (Number(button.dataset.phase) === 5) {
        openPhaseFive();
      } else {
        const phaseName = button.querySelector('.phase-name').textContent;
        showDialog(
          'Essa história está chegando! ♡',
          `A fase ${index + 1} — ${phaseName} — ainda está sendo preparada. As duas primeiras aventuras já estão disponíveis!`,
          button
        );
      }
      saveGame(false);
    });
  });

  document.getElementById('back-home').addEventListener('click', () => {
    showScreen('home');
    saveGame(false);
    menuButtons[selectedMenuIndex].focus();
  });
  document.getElementById('back-from-credits').addEventListener('click', () => {
    showScreen('home');
    menuButtons[selectedMenuIndex].focus();
  });
  document.getElementById('dialog-confirm').addEventListener('click', closeDialog);
  dialogOverlay.addEventListener('click', (event) => {
    if (event.target === dialogOverlay) closeDialog();
  });

  document.addEventListener('keydown', (event) => {
    if (!dialogOverlay.hidden) {
      if (event.key === 'Escape' || event.key === 'Enter') {
        event.preventDefault();
        closeDialog();
      }
      return;
    }

    if (currentScreen === 'home') {
      if (event.key === 'ArrowDown' || event.key.toLowerCase() === 's') {
        event.preventDefault();
        selectedMenuIndex = (selectedMenuIndex + 1) % menuButtons.length;
        updateMenuSelection();
        menuButtons[selectedMenuIndex].focus();
      } else if (event.key === 'ArrowUp' || event.key.toLowerCase() === 'w') {
        event.preventDefault();
        selectedMenuIndex = (selectedMenuIndex - 1 + menuButtons.length) % menuButtons.length;
        updateMenuSelection();
        menuButtons[selectedMenuIndex].focus();
      } else if (event.key === 'Enter' || event.key === ' ') {
        const focusedIndex = menuButtons.indexOf(document.activeElement);
        if (focusedIndex >= 0) {
          event.preventDefault();
          handleMenuAction(menuButtons[focusedIndex].dataset.action);
        }
      }
    }

    if (currentScreen === 'phases' && (event.key === 'Escape' || event.key === 'Backspace')) {
      event.preventDefault();
      showScreen('home');
      menuButtons[selectedMenuIndex].focus();
    }
  });

  // Controles globais de música: mute, volume +/-, e slider.
  const audioPanelToggle = document.getElementById('audio-panel-toggle');
  const audioPanel = document.getElementById('audio-panel');
  const audioMuteButton = document.getElementById('audio-mute');
  const audioVolumeDown = document.getElementById('audio-volume-down');
  const audioVolumeUp = document.getElementById('audio-volume-up');
  const audioVolumeSlider = document.getElementById('audio-volume');
  const audioVolumeValue = document.getElementById('audio-volume-value');

  window.addEventListener('opw-audio-error', (event) => {
    const message = event.detail?.message;
    if (message) showToast('Não consegui carregar a música. Confira os arquivos da pasta assets/sons/musicas.');
  });

  function refreshAudioControls() {
    const settings = getAudioSettings();
    const percent = Math.round(settings.volume * 100);
    audioVolumeSlider.value = String(percent);
    audioVolumeValue.textContent = `${percent}%`;
    audioMuteButton.textContent = settings.muted ? '🔇' : '🔊';
    audioMuteButton.setAttribute('aria-label', settings.muted ? 'Ativar música' : 'Mutar música');
    audioMuteButton.setAttribute('aria-pressed', String(settings.muted));
  }

  audioPanelToggle?.addEventListener('click', () => {
    const open = audioPanel.hidden;
    audioPanel.hidden = !open;
    audioPanelToggle.setAttribute('aria-expanded', String(open));
  });

  audioMuteButton?.addEventListener('click', () => {
    toggleMute();
    refreshAudioControls();
  });

  audioVolumeSlider?.addEventListener('input', () => {
    setMasterVolume(Number(audioVolumeSlider.value) / 100);
    refreshAudioControls();
  });

  audioVolumeDown?.addEventListener('click', () => {
    changeMasterVolume(-0.10);
    refreshAudioControls();
  });

  audioVolumeUp?.addEventListener('click', () => {
    changeMasterVolume(0.10);
    refreshAudioControls();
  });

  // Instalação da versão PWA em Android/desktop; no iPhone, o Safari usa Adicionar à Tela de Início.
  const installAppButton = document.getElementById('install-app-button');
  let pendingInstallPrompt = null;

  const isStandaloneApp = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
  const isDesktopWrapper = window.location.protocol === 'ourpinkworld:';
  if (installAppButton && (isStandaloneApp || isDesktopWrapper)) installAppButton.hidden = true;

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    pendingInstallPrompt = event;
    if (installAppButton) {
      installAppButton.hidden = false;
      installAppButton.textContent = 'Instalar aplicativo ♡';
    }
  });

  installAppButton?.addEventListener('click', async () => {
    if (pendingInstallPrompt) {
      pendingInstallPrompt.prompt();
      const choice = await pendingInstallPrompt.userChoice;
      pendingInstallPrompt = null;
      if (choice?.outcome === 'accepted') installAppButton.hidden = true;
      return;
    }

    const ua = navigator.userAgent || '';
    const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (isIOS) {
      showDialog('Instalar no iPhone ♡', 'Abra este jogo no Safari, toque em Compartilhar, escolha “Adicionar à Tela de Início” e, se aparecer, ative “Abrir como App”. Depois toque em Adicionar.');
    } else {
      showDialog('Instalar Our Pink World ♡', 'No Android, abra o jogo pelo Chrome, toque no menu ⋮ e escolha “Instalar app” ou “Adicionar à tela inicial”. Em computadores compatíveis, use o ícone de instalação na barra de endereço.');
    }
  });

  window.addEventListener('appinstalled', () => {
    if (installAppButton) installAppButton.hidden = true;
    showToast('Our Pink World foi instalado neste dispositivo! ♡');
  });

  if ('serviceWorker' in navigator && /^https?:$/.test(window.location.protocol)) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./service-worker.js', { scope: './' }).catch((error) => {
        console.warn('Não foi possível registrar o modo offline:', error);
      });
    }, { once: true });
  }

  setSceneAudio('home');
  refreshAudioControls();
  restoreSave();
  refreshPhaseCards();
  updateMenuSelection();
  updatePhaseSelection();
})();
