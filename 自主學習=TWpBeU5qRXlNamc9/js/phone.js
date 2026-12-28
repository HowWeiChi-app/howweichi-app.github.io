// 高仿 iPhone 18 Pro：來源是宣傳片「字城 v2」的 src/phone.js（照 Apple 官方尺寸圖建模，不放 Apple 標誌）。這裡只換成 three.js 的材質與貼圖。
import * as T from '../vendor/three.module.min.js';
const mix = (a, b, k) => a + (b - a) * k;
const V3 = { norm: (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, add: (a, b, k = 1) => a.map((v, i) => v + b[i] * k) };
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const IP = { W: 71.85, H: 150.01, T: 8.75, MM: .0026310, glass: [69.45, 147.61], act: [66.57, 144.73], corner: [[0, 19.43], [.04, 13.90], [.92, 8.46], [3.80, 3.80], [8.46, .92], [13.90, .04], [19.43, 0]],      // Detail A
  front: [[0, 0], [.01, 1.50], [.15, 2.99], [.90, 4.24], [1.20, 4.29], [2.61, 4.38]], back: [[0, 0], [0, -1.44], [.17, -2.86], [.97, -4.01], [2.35, -4.35], [3.79, -4.38]],      // Detail B：（往內幾毫米, 高度）
  left: [[34.28, 3.45, 1.33, .45], [48.43, 5.60, 1.33, .45], [62.63, 5.60, 1.33, .45], [111.97, 9.72, 1.28, 0]], right: [[55.53, 8.85, 1.33, .45], [98.40, 8.55, 1.515, 0]],      // 中心離頂、半長、半寬、凸出：動作鍵、音量＋、音量－、SIM ／ 側鍵、相機控制
  lens: [[14.37, 14.37], [14.37, 33.61], [32.49, 23.99]], bottom: [15.40, 17.65, 19.91, 22.16, 24.42, 47.43, 49.69, 51.94, 54.20, 56.45], screw: [29.00, 42.85] };
const PM = { rail: 5, glass: 6, black: 9, back: 13, lens: 14, flash: 15, plate: 16 };
function phoneMesh() { const out = [], K = IP.MM, X0 = IP.W / 2, Y0 = IP.H / 2, uv = (x, y) => [x / IP.glass[0] + .5, y / IP.glass[1] + .5];
  const put = (p, n, m, u, v, ao = 1) => { out.push(p[0] * K, p[1] * K, p[2] * K, n[0], n[1], n[2], m, ao, u, v); }, cat = (P, n) => { const o = [], N = P.length; for (let i = 0; i < N - 1; i++) for (let k = 0; k < n; k++) { const a = P[Math.max(i - 1, 0)], b = P[i], c = P[i + 1], d = P[Math.min(i + 2, N - 1)], u = k / n, l = (q) => { const m0 = (c[q] - a[q]) / 2, m1 = (d[q] - b[q]) / 2, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * b[q] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[q] + (u3 - u2) * m1; }; o.push([l(0), l(1)]); } o.push(P[N - 1]); return o; };
  // 圓角矩形的一圈：左、上、右、下界（離左、離頂的毫米）、圓角用官方曲線縮放 k；回傳 [x, y, 法線x, 法線y]
  const C = cat(IP.corner, 7), CN = C.map((p, i) => { const a = C[Math.max(i - 1, 0)], b = C[Math.min(i + 1, C.length - 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); return [y / l, -x / l].map((v) => v); });
  const loop = (l, t, r, b, k) => { const o = []; for (const [sx, sy, rv] of [[0, 0, 0], [1, 0, 1], [1, 1, 0], [0, 1, 1]]) { const q = C.map((p, i) => [p[0] * k, p[1] * k, CN[i][0], CN[i][1]]); if (rv) q.reverse(); for (const [x, y, nx, ny] of q) { const gx = sx ? r - x : l + x, gy = sy ? b - y : t + y, mx = sx ? -nx : nx, my = sy ? -ny : ny; o.push([gx - X0, Y0 - gy, mx, -my]); } } return o; };
  // 法線方向統一成「往外」
  const out_ = (L) => { const cx = L.reduce((a, p) => a + p[0], 0) / L.length, cy = L.reduce((a, p) => a + p[1], 0) / L.length; return L.map(([x, y, a, b]) => (a * (x - cx) + b * (y - cy) < 0 ? [x, y, -a, -b] : [x, y, a, b])); };
  const off = (L, d) => L.map(([x, y, a, b]) => [x - a * d, y - b * d, a, b]);
  const BODY = out_(loop(0, 0, IP.W, IP.H, 1)), n = BODY.length;
  // 一圈一圈接起來：rows = [{L 圈, z, dn 法線往外的量, nz}]
  const skin = (rows, mat, flip = 0, data = null) => { const N = rows[0].L.length, g = (r, i) => { i %= N; const p = rows[r].L[i]; return [p[0], p[1], rows[r].z]; }, nr = (r, i) => { i %= N; const a = g(Math.max(r - 1, 0), i), b = g(Math.min(r + 1, rows.length - 1), i), c = g(r, (i + N - 1) % N), d = g(r, (i + 1) % N); let v = cross3(V3.add(b, a, -1), V3.add(d, c, -1)); const l = Math.hypot(...v); if (l < 1e-9) return [0, 0, flip ? -1 : 1]; v = v.map((q) => q / l); const L = rows[r].L[i], s = Math.abs(v[2]) > .9 ? v[2] * (flip ? -1 : 1) : v[0] * L[2] + v[1] * L[3] + v[2] * (flip ? -1e-3 : 1e-3); return s < 0 ? v.map((q) => -q) : v; };
    for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < N; i++) for (const [a, b] of [[r, i], [r + 1, i], [r + 1, i + 1], [r, i], [r + 1, i + 1], [r, i + 1]]) { const p = g(a, b), v = nr(a, b), [u, w] = data ? data(p) : uv(p[0], p[1]); put(p, v, mat, u, w, rows[a].ao ?? 1); } };
  const cap = (L, z, mat, s, data = null) => { const N = L.length, cx = L.reduce((a, p) => a + p[0], 0) / N, cy = L.reduce((a, p) => a + p[1], 0) / N; for (let i = 0; i < N; i++) for (const p of [[cx, cy], L[i], L[(i + 1) % N]]) { const [u, w] = data ? data([p[0], p[1], z]) : uv(p[0], p[1]); put([p[0], p[1], z], [0, 0, s], mat, u, w); } };
  const mm = (p) => [p[0] + X0, Y0 - p[1]];      // 離左、離頂的毫米（金屬件用）
  // 機身
  const fp = cat(IP.front, 4), bp = cat(IP.back, 4), row = ([d, z]) => ({ L: off(BODY, d), z });
  skin(fp.filter((p) => p[0] <= 1.2).map(row), PM.rail, 0, mm); skin(bp.map(row), PM.rail, 1, mm); cap(off(BODY, 3.79), -4.38, PM.rail, -1, mm);
  // 內部填黑：接縫後面不透光
  skin([{ L: off(BODY, 1.15), z: 4.0 }, { L: off(BODY, 2.6), z: 4.0 }], PM.black, 0); cap(off(BODY, 2.6), 4.0, PM.black, 1); skin([{ L: off(BODY, .9), z: 4.12 }, { L: off(BODY, 1.6), z: 4.12 }], PM.black, 0);
  // 前玻璃：邊緣一圈微弧，和金屬之間有一條縫
  skin([[1.17, 4.20], [1.23, 4.20]].map(row), PM.black, 0); skin(fp.filter((p) => p[0] >= 1.2).map(([d, z]) => row([d + .02, z])), PM.glass); cap(off(BODY, 2.63), 4.38, PM.glass, 1);
  // 背板玻璃
  { const G = out_(loop(3.68, 48.85, 68.17, 146.4, .62)); skin([{ L: off(G, -.14), z: -4.39 }, { L: G, z: -4.39 }], PM.black, 1); skin([{ L: G, z: -4.40 }, { L: off(G, .25), z: -4.42 }], PM.back, 1, mm); cap(off(G, .25), -4.42, PM.back, -1, mm); }
  // 鏡頭平台：從背面凹弧往上，邊緣一點點倒角
  { const A = out_(loop(2.35, 2.35, 69.50, 48.10, .86)), B = out_(loop(5.0, 5.0, 66.85, 43.4, .72)), mixL = (s) => A.map((p, i) => [mix(p[0], B[i][0], s), mix(p[1], B[i][1], s), B[i][2], B[i][3]]), P = cat([[0, -4.35], [.33, -4.50], [.67, -4.95], [.88, -5.60], [.97, -6.40], [1, -6.92]], 4); skin(P.map(([s, z]) => ({ L: mixL(s), z })), PM.rail, 1, mm); skin([{ L: B, z: -6.92 }, { L: off(B, .06), z: -7.06 }, { L: off(B, .22), z: -7.16 }], PM.rail, 1, mm); cap(off(B, .22), -7.16, PM.plate, -1, mm); }
  // 圓的零件（從背面看離左 xb）
  const circ = (xb, y, prof, seg = 64, id = 0) => { const cx = X0 - xb, cy = Y0 - y, L = (r) => Array.from({ length: seg }, (_, i) => { const a = i / seg * Math.PI * 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a), Math.sin(a)]; }), d = (p) => [p[0] - cx + 100 * id, p[1] - cy]; for (const [m, pts, cp] of prof) { skin(pts.map(([r, z]) => ({ L: L(r), z: -7.16 - z })), m, 1, m === PM.rail ? mm : d); if (cp) { const [r, z] = pts[pts.length - 1]; for (let i = 0; i < seg; i++) for (const p of [[cx, cy], L(r)[i], L(r)[(i + 1) % seg]]) put([p[0], p[1], -7.16 - z], [0, 0, -1], m, ...d(p)); } } };
  IP.lens.forEach(([x, y], li) => circ(x, y, [[PM.black, [[8.62, .01], [8.29, .01]]], [PM.rail, [[8.29, 0], [8.29, 1.18], [8.26, 1.42], [8.17, 1.65], [8.03, 1.84], [7.85, 1.97], [7.65, 2.03], [7.46, 2.02], [7.32, 1.95], [7.25, 1.82]]], [PM.black, [[7.25, 1.82], [7.22, 1.70], [7.17, 1.70]]], [PM.lens, [[7.17, 1.70], [7.17, 1.95], [7.08, 2.06], [6.9, 2.11]], 1]], 64, li === 1 ? 1 : 2));      // 靠背板那顆是主鏡頭（可變光圈）
  circ(58.03, 13.82, [[PM.black, [[3.56, .01], [3.45, .01]]], [PM.flash, [[3.45, .02], [3.3, .05]], 1]]); circ(58.03, 34.16, [[PM.black, [[3.56, .01], [3.45, .01]]], [PM.lens, [[3.45, .02], [3.3, .05]], 1]], 64, 3); circ(58.03, 23.99, [[PM.black, [[.575, .015], [.5, .015]], 1]], 20);
  // 側邊的按鍵：膠囊形，周圍一圈細縫
  const slot = (side, [yc, hl, hw, h], kind) => { const seg = 16, S = (g) => { const o = [], r = hw + g; for (let q = 0; q < 2; q++) for (let i = 0; i <= seg; i++) { const a = Math.PI * (q + i / seg); o.push([(q ? -1 : 1) * (hl - hw) + r * Math.cos(a) * 0 + (q ? -1 : 1) * r * Math.sin(Math.PI * i / seg), (q ? -1 : 1) * r * Math.cos(Math.PI * i / seg)]); } return o; }, P = (g, d) => S(g).map(([y, z]) => [side * (X0 + d), Y0 - yc + y, z]), strip = (A, B, m, nf) => { const N = A.length; for (let i = 0; i < N; i++) { const j = (i + 1) % N; for (const [p, q] of [[A, i], [B, i], [B, j], [A, i], [B, j], [A, j]]) put(p[q], nf(p[q]), m, ...mm(p[q])); } }, face = (A, m, d) => { for (let i = 0; i < A.length; i++) for (const p of [[side * (X0 + d), Y0 - yc, 0], A[i], A[(i + 1) % A.length]]) put(p, [side, 0, 0], m, ...(m === PM.lens ? [9, 0] : mm(p))); };
    const nx = () => [side, 0, 0], ny = (p) => { const y = p[1] - (Y0 - yc), c = Math.max(Math.abs(y) - (hl - hw), 0) * Math.sign(y); return V3.norm([side * .15, c, p[2]]); }, nm = (p) => V3.norm(V3.add(ny(p), [side, 0, 0]));
    strip(P(.16, .012), P(0, .012), PM.black, nx); if (h) { strip(P(0, 0), P(0, h - .16), PM.rail, ny); strip(P(0, h - .16), P(-.16, h), PM.rail, nm); face(P(-.16, h), PM.rail, h); } else if (kind === 'cam') { strip(P(0, .012), P(-.18, .03), PM.rail, nm); face(P(-.18, .03), PM.lens, .03); } else face(P(0, .013), PM.rail, .013); };
  IP.left.forEach((b, i) => slot(-1, b, i === 3 ? 'sim' : '')); IP.right.forEach((b, i) => slot(1, b, i === 1 ? 'cam' : ''));
  // 底部：USB-C、喇叭孔、螺絲（正面看，離左的毫米）
  const bot = (x, hx, hz, m, d = .02, seg = 14) => { const L = []; for (let i = 0; i < seg * 2; i++) { const a = i / (seg * 2) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); L.push([x - X0 + Math.sign(c) * (hx - hz) * (hx > hz ? 1 : 0) + c * hz, -Y0 - d, s * hz]); } for (let i = 0; i < L.length; i++) for (const p of [[x - X0, -Y0 - d, 0], L[i], L[(i + 1) % L.length]]) put(p, [0, -1, 0], m, ...mm(p)); };
  bot(35.925, 4.72, 1.79, PM.rail, .015); bot(35.925, 4.50, 1.57, PM.black, .03); bot(35.925, 3.1, .34, PM.plate, .04); for (const x of IP.bottom) bot(x, .765, .765, PM.black); for (const x of IP.screw) { bot(x, .75, .75, PM.plate); bot(x, .34, .34, PM.black, .03, 5); }
  // 聽筒：玻璃上緣的細縫
  { const z = 4.33, y = Y0 - 1.42; for (const [a, b] of [[[-13.2, -.16], [13.2, .16]]]) for (const [u, v] of [[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], a[1]], [b[0], b[1]], [a[0], b[1]]]) put([u, y + v, z + .03], [0, .1, 1], PM.black, 0, 0); }
  return new Float32Array(out); }
// 螢幕貼圖：整片前玻璃（69.45×147.61 mm），顯示區照官方尺寸和圓角擺進去，動態島 15.66×6.07
export function phoneScreen(s, w = 1080) { const k = w / IP.glass[0], h = Math.round(IP.glass[1] * k), c = document.createElement('canvas'), ax = (IP.glass[0] - IP.act[0]) / 2 * k, ay = (IP.glass[1] - IP.act[1]) / 2 * k, aw = IP.act[0] * k, ah = IP.act[1] * k; c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  const q = [[952, 0], [968, 0], [984, 0], [1000.1, .6], [1018.5, 1.3], [1036.6, 2.7], [1054.7, 6.1], [1091.3, 12.9], [1124.6, 27.7], [1151.4, 54.6], [1178.3, 81.4], [1193.1, 114.7], [1199.9, 151.3], [1203.3, 169.4], [1204.7, 187.5], [1205.4, 205.9], [1205.9, 221.8], [1206, 237.6], [1206, 253.5]], seg = (fx, fy, rv) => { const a = q.map(([x, y]) => [fx ? 1206 - x : x, fy ? 2622 - y : y]); if (rv) a.reverse(); g.lineTo(...a[0]); for (let i = 1; i < a.length; i += 3) g.bezierCurveTo(...a[i], ...a[i + 1], ...a[i + 2]); };
  g.save(); g.translate(ax, ay); g.scale(aw / 1206, ah / 2622); g.beginPath(); g.moveTo(603, 0); seg(0, 0, 0); seg(0, 1, 1); seg(1, 1, 0); seg(1, 0, 1); g.closePath(); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, 1206, 2622); g.restore();
  const ix = (35.92 - 1.2) * k, iy = (7.99 - 1.2) * k, iw = 15.66 * k, ih = 6.07 * k; g.fillStyle = '#000'; g.beginPath(); g.roundRect(ix - iw / 2, iy - ih / 2, iw, ih, ih / 2); g.fill(); const lx = ix + iw / 2 - ih * .52, r = ih * .27; const R = g.createRadialGradient(lx, iy, 0, lx, iy, r); R.addColorStop(0, '#1b2140'); R.addColorStop(.45, '#0a0d1c'); R.addColorStop(.8, '#10121a'); R.addColorStop(1, '#000'); g.fillStyle = R; g.beginPath(); g.arc(lx, iy, r, 0, 7); g.fill(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }

export const RATIO = IP.H / IP.W;
// 頂點格式：位置3、法線3、材質、遮蔽、uv2 → 依材質分組；寬度縮放成 1
export function phoneGeometry() {
  const d = phoneMesh(), n = d.length / 10, by = new Map(), k = 1 / (IP.W * IP.MM);
  for (let t = 0; t < n; t += 3) { const m = d[t * 10 + 6]; if (!by.has(m)) by.set(m, []); by.get(m).push(t); }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), g = new T.BufferGeometry(), ids = [];
  let o = 0;
  for (const [m, ts] of by) {
    g.addGroup(o, ts.length * 3, ids.length); ids.push(m);
    for (const t of ts) {
      const p = [0, 1, 2].map((q) => Array.from(d.subarray((t + q) * 10, (t + q) * 10 + 10)));
      const f = cross3(V3.add(p[1], p[0], -1), V3.add(p[2], p[0], -1)), s = [3, 4, 5].reduce((a, c, i) => a + f[i] * (p[0][c] + p[1][c] + p[2][c]), 0);
      for (const v of s < 0 ? [p[0], p[2], p[1]] : p) { pos.set([v[0] * k, v[1] * k, v[2] * k], o * 3); nor.set(m === PM.back ? [0, 0, -1] : [v[3], v[4], v[5]], o * 3); uv.set([v[8], v[9]], o * 2); o++; }
    }
  }
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  return { g, ids };
}
export function phoneMaterials(ids) {
  const S = (o) => new T.MeshStandardMaterial(o), M = {
    [PM.rail]: S({ color: '#8a3044', metalness: .8, roughness: .42, envMapIntensity: .8 }),
    [PM.black]: S({ color: '#060607', roughness: .6 }), [PM.back]: S({ color: '#7d2b3e', roughness: .55, envMapIntensity: .55 }),
    [PM.lens]: S({ color: '#0a0b10', roughness: .12, envMapIntensity: .55 }), [PM.flash]: S({ color: '#e9e2cf', roughness: .5 }), [PM.plate]: S({ color: '#823045', metalness: .5, roughness: .5, envMapIntensity: .7 }) };
  const screen = new T.MeshBasicMaterial({ color: '#000', toneMapped: false });
  return { list: ids.map((i) => (i === PM.glass ? screen : M[i])), screen };
}
