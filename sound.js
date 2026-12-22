(function () {
  const KEY = 'sound_enabled';
  const SOUNDS = {
    'Open Modal': [[520, 0, 0.07], [780, 0.04, 0.09]],
    'Success': [[660, 0, 0.12], [880, 0.1, 0.12], [1175, 0.2, 0.22]],
    'Error': [[220, 0, 0.14], [165, 0.13, 0.24]],
    'Complete': [[523, 0, 0.1], [659, 0.09, 0.1], [784, 0.18, 0.1], [1047, 0.27, 0.25]],
    'Unlock': [[440, 0, 0.06], [880, 0.08, 0.06], [1320, 0.15, 0.14]]
  };

  let ctx = null;
  let enabled = true;
  let lastResult = 0;
  try { enabled = localStorage.getItem(KEY) !== 'off'; } catch (e) {}

  function getContext() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return null;
    if (!ctx) ctx = new Audio();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  window.playSound = function (name) {
    if (!enabled || !SOUNDS[name]) return;
    const audio = getContext();
    if (!audio) return;
    SOUNDS[name].forEach(function (note) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const start = audio.currentTime + note[1];
      osc.type = name === 'Error' ? 'triangle' : 'sine';
      osc.frequency.value = note[0];
     gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.42, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + note[2]);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(start);
      osc.stop(start + note[2]);
    });
  };

  function result(name) {
    if (Date.now() - lastResult < 800) return;
    lastResult = Date.now();
    window.playSound(name);
    if (navigator.vibrate) {
      if (name === 'Error') navigator.vibrate([90, 50, 90, 50, 120]);
      else if (name === 'Success' || name === 'Complete') navigator.vibrate([40, 30, 70]);
      else navigator.vibrate(35);
    }
  }

  function hook(fnName, pick) {
    const original = window[fnName];
    if (typeof original !== 'function') return;
    window[fnName] = function () {
      const name = pick.apply(null, arguments);
      if (name) result(name);
      return original.apply(this, arguments);
    };
  }

  hook('openSuccessPage', function (options) {
    const opts = options || {};
    if (String(opts.datePrefix || '').indexOf('Transaksi') === 0) return null;
    if (opts.badge === 'GAGAL') return 'Error';
    return !opts.badge || opts.badge === 'BERHASIL' ? 'Success' : null;
  });

  ['showBugError', 'showReactionError'].forEach(function (fnName) {
    hook(fnName, function () { return 'Error'; });
  });

  ['accSetStatusUsername', 'accSetStatusEmail', 'accSetStatusPassword', 'accSetStatusPin'].forEach(function (fnName) {
    hook(fnName, function (type) { return type === 'success' ? 'Success' : null; });
  });

  hook('accSetStatus', function (id, type) { return type === 'success' ? 'Success' : null; });

  hook('showToastDeposit', function (msg) {
    return String(msg).indexOf('Terima kasih atas feedback') === 0 ? 'Complete' : null;
  });

  const ICON_BASE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>';
  const ICON_ON = ICON_BASE + '<path d="M15.5 8.5a5 5 0 0 1 0 7"></path><path d="M19 5a10 10 0 0 1 0 14"></path></svg>';
  const ICON_OFF = ICON_BASE + '<line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>';

  const button = document.getElementById('soundBtn');

  function renderButton() {
    if (!button) return;
    button.innerHTML = enabled ? ICON_ON : ICON_OFF;
    button.title = enabled ? 'Matikan suara' : 'Nyalakan suara';
  }

  if (button) {
    button.addEventListener('click', function () {
      enabled = !enabled;
      try { localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch (e) {}
      renderButton();
      window.playSound('Open Modal');
    });
  }

    const CLICKABLE = 'button, .nav-item, .suntik-item, .premium-app-card, .riwayat-item, .bugwa-card, .promo-item-new, .promo-header, .spesial-menu-item, a.sosmed-btn, a.sosmed-btn-channel';

  document.addEventListener('click', function (event) {
    const target = event.target.closest(CLICKABLE);
    if (!target || target.id === 'soundBtn' || target.disabled) return;
    if (target.classList.contains('is-disabled')) return;
    getContext();
    if (target.matches('#btnKeamanan, #btnEditPin')) {
      window.playSound('Unlock');
    } else {
      window.playSound('Open Modal');
    }
  }, true);

  renderButton();
})();
