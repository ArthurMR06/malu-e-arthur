(() => {
  'use strict';

  const SAVE_KEY = 'ourPinkWorld.save.v1';
  const screens = {
    home: document.getElementById('home-screen'),
    phases: document.getElementById('phase-screen'),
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
      currentScreen: currentScreen === 'phases' ? 'phases' : 'home',
      selectedMenuIndex,
      selectedPhaseIndex,
      savedAt: new Date().toISOString()
    };

    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
      if (showMessage) showToast('Jogo salvo neste aparelho! ♡');
      return true;
    } catch (error) {
      console.error('Falha ao salvar:', error);
      // Um salvamento automático nunca deve interromper a troca de tela.
      if (showMessage) {
        showDialog('Ops, encontramos um problema!', 'Não consegui salvar neste navegador. Verifique se o armazenamento do site está permitido.');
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
    // Ao reabrir, volta à tela em que a pessoa estava: menu ou escolha de fases.
    if (data.currentScreen === 'phases') showScreen('phases');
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
    if (dialogReturnFocus && typeof dialogReturnFocus.focus === 'function') {
      dialogReturnFocus.focus();
    }
  }

  function showScreen(name) {
    Object.entries(screens).forEach(([screenName, element]) => {
      const active = screenName === name;
      element.hidden = !active;
      element.classList.toggle('is-active', active);
    });
    currentScreen = name;
  }

  function updateMenuSelection() {
    menuButtons.forEach((button, index) => {
      const selected = index === selectedMenuIndex;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-current', selected ? 'true' : 'false');
    });
  }

  function updatePhaseSelection() {
    phaseButtons.forEach((button, index) => {
      const selected = index === selectedPhaseIndex;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-current', selected ? 'true' : 'false');
    });
  }

  function startGame() {
    transitionCurtain.classList.remove('is-running');
    // Força o navegador a reiniciar a animação quando o jogador abre o menu novamente.
    void transitionCurtain.offsetWidth;
    transitionCurtain.classList.add('is-running');
    window.setTimeout(() => {
      showScreen('phases');
      saveGame(false);
      document.getElementById('phase-title').focus?.();
    }, 480);
  }

  function handleMenuAction(action) {
    switch (action) {
      case 'start':
        startGame();
        break;
      case 'save':
        saveGame(true);
        break;
      case 'credits':
        showScreen('credits');
        break;
      default:
        break;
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
      const phaseName = button.querySelector('.phase-name').textContent;
      showDialog(
        'Essa história está chegando! ♡',
        `A fase ${index + 1} — ${phaseName} — ainda está sendo preparada. Ela aparecerá aqui assim que ficar pronta!`,
        button
      );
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

  restoreSave();
  updateMenuSelection();
  updatePhaseSelection();
})();
