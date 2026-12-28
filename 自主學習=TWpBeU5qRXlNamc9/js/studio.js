// 攝影棚光：柔和，反射壓低
export function studio(T, R, sc) {
  R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.05;
  const st = new T.Scene(); st.background = new T.Color('#8a8586');
  const box = (x, y, z, w, h, c, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); st.add(m); };
  box(-6, 3, 4, 3, 9, '#fff', 3.2); box(7, 1, 2, 2, 10, '#fff', 2.4); box(0, 8, 0, 9, 5, '#fff', 2.6); box(0, -7, 0, 12, 8, '#4a4245', 1); box(-4, 0, -7, 4, 9, '#fff', 2.4); box(6, 2, -6, 3, 8, '#fff', 2.4);
  const pm = new T.PMREMGenerator(R); sc.environment = pm.fromScene(st, .06).texture; pm.dispose();
  const key = new T.DirectionalLight('#fff', 1.1); key.position.set(-.5, .9, 1); sc.add(key);
}
