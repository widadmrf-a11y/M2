if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js');
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        nw?.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            showUpdateBanner(() => {
              nw.postMessage('SKIP_WAITING');
              window.location.reload();
            });
          }
        });
      });
    } catch (e) { console.warn('[SW] register failed', e); }
  });
}

function showUpdateBanner(onClick) {
  const b = document.createElement('div');
  b.className = 'update-banner';
  b.innerHTML = `✦ نسخة جديدة متاحة <button>تحديث</button>`;
  b.querySelector('button').onclick = onClick;
  document.body.appendChild(b);
  setTimeout(() => b.remove(), 15000);
}

let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredPrompt = e;
  const btn = document.getElementById('installBtn');
  if (btn) btn.hidden = false;
});
document.getElementById('installBtn')?.addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  console.log('[PWA] install:', outcome);
  deferredPrompt = null;
  document.getElementById('installBtn').hidden = true;
});

(async () => {
  try {
    const { renderHeatmap, renderStats } = await import('./dashboard.js');
    const { stats } = await import('./srs.js');

    window.refreshDashboard = () => {
      const store = JSON.parse(localStorage.getItem('hifdh_v3') || '{}');
      const cards = store.m || {};
      const s = stats(cards, 365);
      const statsEl = document.getElementById('statsDash');
      const hmEl = document.getElementById('heatmapWrap');
      if (statsEl) renderStats(statsEl, cards);
      if (hmEl) renderHeatmap(hmEl, s.byDay);
    };

    window.refreshDashboard();
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && window.refreshDashboard) window.refreshDashboard();
    });
  } catch (e) { console.warn('[Dashboard] load failed', e); }
})();

(async () => {
  const srs = await import('./srs.js');
  window.SRS = srs;
  window.dispatchEvent(new Event('srs-ready'));
  const box = document.getElementById('srsButtons');
  if (!box) return;
  box.addEventListener('click', e => {
    const btn = e.target.closest('[data-q]');
    const S = window.S;
    if (!btn || !S?.ayahs?.[S.i]) return;
    const q = +btn.dataset.q;
    const card = window.applyReview(`${S.n}:${S.ayahs[S.i].num}`, q);
    if (!card) return;
    btn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
    const days = card.due - srs.today();
    const el = document.getElementById('score');
    if (el) { el.textContent = days <= 1 ? '✦ المراجعة القادمة غدًا' : `✦ المراجعة القادمة بعد ${days} أيام`; setTimeout(() => { el.textContent = ''; }, 3000); }
    if (q >= 3) setTimeout(() => document.getElementById('next').click(), 700);
  });
})();
