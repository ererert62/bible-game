/* ============================================================
   Фоновая музыка проекта (background.mp3, лежит в корне папки игры).
   - Внутри iframe (запуск через index.html) музыкой управляет родитель:
     этот файл только передаёт ему первое касание пользователя.
   - При прямом открытии любой сцены (без index.html) музыка
     запускается здесь, чтобы поведение было одинаковым.
   Громкость регулируется ТОЛЬКО этим треком, остальные звуки не трогаем.
   ============================================================ */
(function () {
  'use strict';

  var SAVE_KEY = 'xuni_bible_game_v1';
  var DUCK_LEVEL = 0.1;
  var DEFAULT_VOLUME = 0.7;
  var isEmbedded = !!(window.parent && window.parent !== window);

  function clampVolume(v) {
    var n = Number(v);
    return isFinite(n) ? Math.max(0, Math.min(1, n)) : DEFAULT_VOLUME;
  }

  function savedVolume() {
    try {
      var p = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
      return clampVolume(p && p.settings ? p.settings.musicVolume : undefined);
    } catch (_) { return DEFAULT_VOLUME; }
  }

  // Корень проекта = папка, в которой лежит background.mp3
  function rootPath() {
    var m = location.pathname.match(/^(.*)\/(?:earth|start|tutorial|noah|play)\//);
    return m ? m[1] + '/' : '';
  }

  // Экран подбора мелодии: музыка приглушена до 10%
  function isMusicScreen() {
    return /music\.html(?:$|\?)/i.test(location.pathname + location.search);
  }

  var audio = null;
  var baseVolume = savedVolume();
  var fadeTimer = null;

  function targetVolume() {
    return baseVolume * (isMusicScreen() ? DUCK_LEVEL : 1);
  }

  function fadeTo(target, duration) {
    if (!audio) return;
    if (fadeTimer) { clearInterval(fadeTimer); fadeTimer = null; }
    var from = audio.volume, t0 = Date.now();
    fadeTimer = setInterval(function () {
      var k = Math.min(1, (Date.now() - t0) / (duration || 500));
      audio.volume = Math.max(0, Math.min(1, from + (target - from) * k));
      if (k >= 1) { clearInterval(fadeTimer); fadeTimer = null; }
    }, 30);
  }

  function applyVolume(v) {
    baseVolume = clampVolume(v);
    fadeTo(targetVolume(), 260);
  }

  function initStandalone() {
    if (audio) return;
    audio = new Audio(rootPath() + 'background.mp3');
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = targetVolume();
    audio.play().catch(function () {});

    window.addEventListener('storage', function (e) {
      if (e.key === SAVE_KEY) applyVolume(savedVolume());
    });
    window.addEventListener('bible:bgmusicvolume', function (e) {
      applyVolume(e.detail && e.detail.volume);
    });
    window.addEventListener('message', function (e) {
      var msg = e.data;
      if (msg && msg.type === 'BG_MUSIC_VOLUME') applyVolume(msg.volume);
      if (msg && msg.type === 'BG_MUSIC_DUCK') fadeTo(baseVolume * (msg.ducked ? DUCK_LEVEL : 1), 900);
    });
  }

  function onUserGesture() {
    if (isEmbedded) {
      try { window.parent.postMessage({ type: 'GAME_BG_MUSIC_UNLOCK' }, '*'); } catch (_) {}
    } else {
      initStandalone();
      if (audio && audio.paused) audio.play().catch(function () {});
    }
  }

  ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(function (ev) {
    window.addEventListener(ev, onUserGesture, { capture: true, passive: true });
  });

  // Пытаемся стартовать сразу (если браузер разрешает автозапуск)
  if (!isEmbedded) initStandalone();
})();
