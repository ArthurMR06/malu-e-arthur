const $ = (id) => document.getElementById(id);

/**
 * Fase 3 — cutscene em vídeo.
 * O vídeo fornecido pelo jogador é a única experiência da fase.
 * A conclusão é registrada quando a reprodução chega ao fim.
 */
export function createPhase3({ onBack = () => {}, onSave = () => {}, onComplete = () => {} } = {}) {
  const screen = $('phase3-screen');
  const video = $('phase3-video');
  const completion = $('phase3-complete');
  const playFallback = $('phase3-playback-fallback');
  const playButton = $('phase3-play');
  const backButton = $('phase3-back');
  const backCompleteButton = $('phase3-back-complete');
  const replayButton = $('phase3-replay');

  let completed = false;
  let started = false;

  function getSaveData() {
    return { version: 3, completed };
  }

  function reset() {
    completed = false;
    started = false;
    completion.hidden = true;
    playFallback.hidden = true;
    video.pause();
    try { video.currentTime = 0; } catch (_) { /* metadata ainda não carregou */ }
  }

  function showPlaybackFallback() {
    if (!screen.hidden && !completed) playFallback.hidden = false;
  }

  function startPlayback() {
    completion.hidden = true;
    playFallback.hidden = true;
    video.pause();

    const begin = () => {
      try { video.currentTime = 0; } catch (_) { /* o browser ainda pode estar lendo o metadata */ }
      const result = video.play();
      if (result && typeof result.then === 'function') {
        result.then(() => {
          started = true;
          playFallback.hidden = true;
        }).catch((error) => {
          console.warn('A reprodução automática foi bloqueada pelo navegador:', error);
          showPlaybackFallback();
        });
      } else {
        started = true;
      }
    };

    if (video.readyState >= HTMLMediaElement.HAVE_METADATA) {
      begin();
    } else {
      const onReady = () => {
        video.removeEventListener('loadedmetadata', onReady);
        begin();
      };
      video.addEventListener('loadedmetadata', onReady, { once: true });
      video.load();
    }
  }

  function start() {
    completed = false;
    started = false;
    completion.hidden = true;
    playFallback.hidden = true;
    video.muted = false;
    video.playsInline = true;
    startPlayback();
  }

  function stop() {
    video.pause();
    started = false;
  }

  function save() {
    onSave();
    return true;
  }

  function goBack() {
    stop();
    onBack({ completed });
  }

  function replay() {
    completed = false;
    start();
  }

  function handleEnded() {
    if (completed) return;
    completed = true;
    started = false;
    completion.hidden = false;
    playFallback.hidden = true;
    onComplete();
    replayButton.focus?.();
  }

  video.addEventListener('ended', handleEnded);
  video.addEventListener('error', () => {
    console.error('Não foi possível carregar o vídeo da Fase 3:', video.currentSrc || video.src);
    showPlaybackFallback();
    playButton.textContent = 'Tentar reproduzir novamente';
  });
  video.addEventListener('playing', () => {
    started = true;
    playFallback.hidden = true;
  });
  video.addEventListener('pause', () => {
    if (started && !completed && !video.ended) showPlaybackFallback();
  });

  playButton.addEventListener('click', () => {
    video.muted = false;
    startPlayback();
  });
  backButton.addEventListener('click', goBack);
  backCompleteButton.addEventListener('click', goBack);
  replayButton.addEventListener('click', replay);

  return {
    start,
    stop,
    save,
    getSaveData,
    reset,
    replay,
    isCompleted: () => completed
  };
}
