// 3D 手機跟著每張投影片的 .stage 走，換頁時轉一圈換上下一張截圖。機身是 phone.js 的高仿 iPhone 18 Pro，和官網捲字頁同一支。
import * as T from '../vendor/three.module.min.js';
import { phoneGeometry, phoneMaterials, phoneScreen, RATIO } from './phone.js?v=230702bf';
import { studio } from './studio.js?v=6e0bdf01';
const JG = window.JG, root = document.documentElement, cv = document.getElementById('gl');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * t * (t * (t * 6 - 15) + 10);
if (JG && !JG.calm) try { start(); } catch (e) { root.classList.remove('gl'); console.warn('無法使用 3D，改用靜態圖片', e); }

function start() {
  const R = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }), sc = new T.Scene(), FOV = 26, cam = new T.PerspectiveCamera(FOV, 1, 500, 6000);
  R.setPixelRatio(innerWidth <= 760 ? Math.min(devicePixelRatio, 2) : 2); studio(T, R, sc);
  const url = n => `img/${n === 'theme' ? JG.shot() : n === 'theme2' ? JG.shot(1) : n}.webp`;
  const cache = new Map(), small = innerWidth <= 760;
  const tex = n => { const u = url(n); if (!cache.has(u)) { cache.set(u, null); const im = new Image(); im.src = u; im.decode().then(() => { if (!cache.has(u)) return; const t = phoneScreen(im, small ? 720 : 900); R.initTexture(t); cache.set(u, t); }).catch(() => {}); } return cache.get(u); };
  const { g, ids } = phoneGeometry();
  const shTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), q = x.createRadialGradient(256, 256, 0, 256, 256, 256); for (let i = 0; i <= 12; i++) q.addColorStop(i / 12, `rgba(25,20,28,${(.36 * (1 - i / 12) ** 2).toFixed(4)})`); x.fillStyle = q; x.fillRect(0, 0, 512, 512); return new T.CanvasTexture(c); })();
  const make = () => { const m = phoneMaterials(ids), o = new T.Mesh(g, m.list), sh = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, toneMapped: false })); sh.renderOrder = -1; sc.add(o, sh); o.visible = sh.visible = false; return { o, sh, scr: m.screen }; };
  const P = [make(), make()];
  let vw = 0, vh = 0, mx = 0, my = 0, sx = 0, sy = 0, blank = false;
  const size = () => { vw = cv.clientWidth || innerWidth; vh = cv.clientHeight || innerHeight; R.setSize(vw, vh, false); cam.aspect = vw / vh; cam.position.z = vh / 2 / Math.tan(FOV * Math.PI / 360); cam.near = cam.position.z * .3; cam.far = cam.position.z * 2.5; cam.updateProjectionMatrix(); };
  addEventListener('resize', size); addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } }, { passive: true });
  const pose = el => { const r = el.getBoundingClientRect(), d = el.dataset; return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: Math.min(r.height / RATIO, r.width * .92), ry: +d.ry, rx: +d.rx, rz: +d.rz, scr: d.scr }; };
  const st = JG.secs.map(o => [1, 2].map(k => o.el.querySelector(`.stage[data-p="${k}"]`)));
  const need = st.map(a => a.filter(Boolean).map(e => e.dataset.scr));      // 換主題色那頁會輪播，圖在輪到時才載入
  function place(ph, k, i, t, time) {
    const a = st[i][k], b = st[i + 1] && st[i + 1][k]; let A = a && pose(a), B = b && pose(b);
    if (!A && !(B && t > 0)) return ph.o.visible = ph.sh.visible = false;
    if (!A) A = { ...B, x: vw + B.w * 1.5, y: vh * .55, ry: B.ry + 1 };
    if (!B) B = { ...A, x: t > 0 ? vw + A.w * 1.5 : A.x, ry: A.ry + (t > 0 ? 1 : 0) };
    const e = ease(t), n = e > .5 ? B.scr : A.scr, w = mix(A.w, B.w, e) * (1 - Math.sin(e * Math.PI) * .1), x = mix(A.x, B.x, e), y = mix(A.y, B.y, e) + Math.sin(time * .9 + k * 2) * w * .012;
    if (y + w * 1.3 < 0 || y - w * 1.3 > vh) return ph.o.visible = ph.sh.visible = false;
    const m = tex(n); if (m && ph.scr.map !== m) { ph.scr.map = m; ph.scr.color.set('#fff'); ph.scr.needsUpdate = true; }
    ph.o.visible = ph.sh.visible = !!ph.scr.map;
    ph.o.position.set(x - vw / 2, vh / 2 - y, k ? -w * .6 : 0); ph.o.scale.setScalar(w);
    ph.o.rotation.set(mix(A.rx, B.rx, e) + sy * .14 + clamp(JG.velocity * .003, -.16, .16), mix(A.ry, B.ry, e) + (a && b ? e * Math.PI * 2 : 0) + sx * .24, mix(A.rz, B.rz, e) + Math.sin(e * Math.PI) * .1);
    ph.sh.position.set(x - vw / 2 + w * .12, vh / 2 - y - w * .16, -w * 1.1); ph.sh.scale.set(w * 1.9 * (.55 + .45 * Math.abs(Math.cos(ph.o.rotation.y))), w * 3, 1);
    return true;
  }
  let had = '';
  const draw = ms => {
    requestAnimationFrame(draw); if (document.hidden) return;
    const S = JG.secs; let i = 0; S.forEach((o, k) => { if (o.top <= .5) i = k; });
    const t = S[i].cover || 0; sx += (mx - sx) * .06; sy += (my - sy) * .06;
    // 顯示卡只留前後幾張截圖
    const near = new Set([...need.slice(Math.max(0, i - 1), i + 3).flat()].map(url)), key = [...near].join(); if (key !== had) { had = key; need.slice(Math.max(0, i - 1), i + 3).flat().forEach(tex); for (const [u, m] of cache) if (!near.has(u) && !P.some(p => p.scr.map === m && m)) { m?.dispose(); cache.delete(u); } }
    const any = P.map((p, k) => place(p, k, i, t, ms / 1000)).some(Boolean);
    if (P[0].scr.map && !root.classList.contains('gl')) { root.classList.add('gl'); size(); }
    if (any || !blank) R.render(sc, cam); blank = !any;
  };
  size(); requestAnimationFrame(draw);
}
