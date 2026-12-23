// 產品示範影片播放器：滑到看得見才播、播完停在最後一格，右下角一顆鈕切換暫停／播放／重播。
// 沒有 JS 時保留瀏覽器內建控制列。用法：<div data-player><video muted playsinline …></video></div>
(() => {
  const ICON = {
    pause: '<path d="M8 6h3v12H8zM13 6h3v12h-3z"/>',
    play: '<path d="M8.5 5.8v12.4a.8.8 0 001.2.7l9.6-6.2a.8.8 0 000-1.4L9.7 5.1a.8.8 0 00-1.2.7z"/>',
    replay: '<path d="M12 5V2.4a.5.5 0 00-.8-.4L7.4 5.2a.7.7 0 000 1.1l3.8 3.2a.5.5 0 00.8-.4V7a5 5 0 11-5 5 1 1 0 10-2 0 7 7 0 107-7z"/>',
  };
  const LABEL = { pause: '暫停影片', play: '播放影片', replay: '重新播放影片' };
  const css = document.createElement('style');
  css.textContent = `[data-player]{position:relative;width:320px;max-width:100%}
[data-player] video{display:block;width:100%;height:auto;border-radius:32px;background:#dfd2cb}
.player-btn{position:absolute;right:14px;bottom:14px;width:44px;height:44px;padding:0;border:0;border-radius:50%;cursor:pointer;display:grid;place-items:center;
background:rgba(66,66,69,.72);color:#fff;-webkit-backdrop-filter:saturate(180%) blur(20px);backdrop-filter:saturate(180%) blur(20px);transition:background .2s,transform .15s}
.player-btn:hover{background:rgba(66,66,69,.88)} .player-btn:active{transform:scale(.94)}
.player-btn:focus-visible{outline:3px solid #0071e3;outline-offset:2px}
.player-btn svg{width:22px;height:22px;fill:currentColor}`;
  document.head.append(css);
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  document.querySelectorAll('[data-player]').forEach(box => {
    const v = box.querySelector('video');
    if (!v) return;
    v.controls = false;
    v.muted = true;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'player-btn';
    box.append(btn);
    let stopped = calm.matches, visible = false;   // stopped：使用者按了暫停（或系統要求減少動態）
    const show = () => {
      const k = v.ended ? 'replay' : v.paused ? 'play' : 'pause';
      btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
      btn.setAttribute('aria-label', LABEL[k]);
    };
    const play = () => v.play().catch(show);   // 省電模式會擋自動播放，留著播放鈕
    btn.addEventListener('click', () => {
      if (v.ended || v.paused) { stopped = false; if (v.ended) v.currentTime = 0; play(); }
      else { stopped = true; v.pause(); }
    });
    ['play', 'pause', 'ended'].forEach(e => v.addEventListener(e, show));
    show();
    new IntersectionObserver(([e]) => {
      visible = e.intersectionRatio >= 0.5;
      if (visible && !stopped && !v.ended) play();
      else if (!visible && !v.paused) v.pause();
    }, { threshold: [0, 0.5] }).observe(box);
  });
})();
