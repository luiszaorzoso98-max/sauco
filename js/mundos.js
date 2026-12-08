// Mundos de los temas de color: lo que rodea la obra en Simpson, Lego y Magia (Hiperrealista no los usa).
// Cada mundo es un grupo con geometría unida (color por vértice) y unas pocas piezas animadas que mueve animarMundos(t).
// Lo crea y lo enseña visor.js según el tema elegido. Coordenadas de escena: el centro de la parcela es el origen.
import { C, ENTORNO, PARCELA } from './modelo.js';

const T = window.THREE;
const U = 1.6;   // paso de tetón Lego en metros (el mismo de la base verde)

// ---------- Ayudas de geometría ----------
function teñir(geo, hex) {
  geo = geo.index ? geo.toNonIndexed() : geo;
  if (geo.attributes.uv) geo.deleteAttribute('uv');
  const c = new T.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new T.BufferAttribute(a, 3));
  return geo;
}
const unir = partes => T.BufferGeometryUtils.mergeBufferGeometries(partes);
const caja = (w, h, d, x, y, z, hex) => teñir(new T.BoxGeometry(w, h, d).translate(x, y, z), hex);
const mover = (geo, x, y, z, ry = 0, rx = 0) => { if (rx) geo.rotateX(rx); if (ry) geo.rotateY(ry); return geo.translate(x, y, z); };
// Aleatorio con semilla: el mundo sale igual cada vez
const azar = (s = 7) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const matColor = (extra = {}) => new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.8, ...extra });
// Manzanas vecinas y árboles de la calle en coordenadas de escena
const manzanas = () => ENTORNO.manzanas.map(([x0, x1, z0, z1]) => [x0 - C, x1 - C, z0 - C, z1 - C]);
const arbolesCalle = () => ENTORNO.arboles.map(([x, z]) => [x - C, z - C]);
const malla = (geo, mat, sombra = true) => { const m = new T.Mesh(geo, mat); m.castShadow = sombra; m.receiveShadow = true; return m; };

// ---------- Lego ----------
// Ladrillo de nx × nz tetones y alto h, con su esquina mínima en (0, 0, 0)
function ladrillo(nx, nz, hex, h = 1.92, tetones = true) {
  const partes = [caja(nx * U - 0.04, h, nz * U - 0.04, nx * U / 2, h / 2, nz * U / 2, hex)];
  if (tetones) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++)
    partes.push(teñir(new T.CylinderGeometry(0.48, 0.48, 0.34, 8).translate((i + 0.5) * U, h + 0.17, (j + 0.5) * U), hex));
  return unir(partes);
}
// Ladrillo colocado: centrado en (x, z), apoyado en y, girado ry (y tumbado rx)
const pieza = (nx, nz, hex, x, y, z, ry = 0, h, tet, rx = 0) => mover(ladrillo(nx, nz, hex, h, tet).translate(-nx * U / 2, 0, -nz * U / 2), x, y, z, ry, rx);

const LEGO = ['#C91A09', '#0055BF', '#F2CD37', '#237841', '#F4F4F4', '#FE8A18', '#A0A5A9', '#6C2E8C', '#E4ADC8'];
function mundoLego() {
  const r = azar(11), partes = [], col = () => LEGO[Math.floor(r() * LEGO.length)];
  const [l0, l1] = ENTORNO.limite.map(v => v - C), largo = l1 - l0, medio = (l0 + l1) / 2;
  // Calles: placas lisas gris oscuro con rayas de piezas blancas (centro y ancho en coordenadas de modelo)
  [[-8.8, 9.6, 'v'], [-8.8, 9.6, 'h'], [93.4, 12, 'v'], [93.3, 16, 'h']].forEach(([c, w, o]) => {
    const m = c - C;
    partes.push(o === 'v' ? caja(w, 0.24, largo, m, 0.12, medio, '#6C6E68') : caja(largo, 0.24, w, medio, 0.12, m, '#6C6E68'));
    for (let s = l0 + 4; s < l1; s += 9) partes.push(o === 'v' ? caja(0.8, 0.3, 3.2, m, 0.15, s, '#F4F4F4') : caja(3.2, 0.3, 0.8, s, 0.15, m, '#F4F4F4'));
  });
  // Casas de bloques en las manzanas: muros por hiladas de dos tonos, ventanas, puerta y tejado escalonado con tetones
  manzanas().forEach(([x0, x1, z0, z1]) => {
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
      const cx = x0 + (x1 - x0) * (0.27 + a * 0.46) + (r() - 0.5) * 6, cz = z0 + (z1 - z0) * (0.27 + b * 0.46) + (r() - 0.5) * 6;
      const nx = 8 + Math.floor(r() * 4), nz = 6 + Math.floor(r() * 3), w = nx * U, d = nz * U, pisos = 3 + Math.floor(r() * 3);
      const muro = col(), muro2 = new T.Color(muro).offsetHSL(0, 0, -0.07).getStyle();
      for (let p = 0; p < pisos; p++) partes.push(caja(w, 1.92, d, cx, 0.96 + p * 1.92, cz, p % 2 ? muro2 : muro));
      partes.push(caja(U * 1.5, 3.84, 0.3, cx, 1.92, cz + d / 2 + 0.1, '#1B2A34'));   // puerta
      for (let k = 0; k < Math.floor(nx / 3); k++) partes.push(caja(U * 1.2, 1.6, 0.3, cx - w / 2 + U * 1.5 + k * U * 3, 1.92 * (pisos - 1) + 0.2, cz + d / 2 + 0.1, '#9FD4F2'));
      let techo = col(); if (techo === muro) techo = '#C91A09';
      const y = pisos * 1.92;
      for (let e = 0; e < 3; e++) partes.push(pieza(nx - e * 2, nz - e * 2, techo, cx, y + e * 0.64, cz, 0, 0.64));
    }
  });
  // Árboles de bloques: tronco marrón y copa de placas verdes
  const arbol = (x, z) => {
    partes.push(pieza(2, 2, '#7C4A2B', x, 0, z, 0, 5.8, false));
    [[6, 5.8], [4, 6.44], [2, 7.08]].forEach(([n, y], i) => partes.push(pieza(n, n, i % 2 ? '#4B9F4A' : '#237841', x, y, z, 0, 0.64)));
  };
  // Solo lejos: ni pegados a la obra ni dentro de las manzanas con casas
  const libre = (x, z) => !manzanas().some(([x0, x1, z0, z1]) => x > x0 - 6 && x < x1 + 6 && z > z0 - 6 && z < z1 + 6);
  for (let i = 0, n = 0; n < 22 && i < 400; i++) { const a = r() * Math.PI * 2, d = 160 + r() * 120, x = Math.cos(a) * d, z = Math.sin(a) * d; if (libre(x, z)) { arbol(x, z); n++; } }
  // Piezas sueltas por el suelo, algunas tumbadas, y montones a medio recoger
  const medidas = [[2, 4], [2, 2], [1, 4], [1, 2], [2, 6], [1, 1]];
  for (let i = 0; i < 90; i++) {
    const a = r() * Math.PI * 2, d = 50 + r() * 80, [nx, nz] = medidas[Math.floor(r() * medidas.length)], tumbada = r() < 0.25;
    partes.push(pieza(nx, nz, col(), Math.cos(a) * d, tumbada ? nz * U / 2 : 0, Math.sin(a) * d, r() * Math.PI, 1.92, true, tumbada ? Math.PI / 2 : 0));
  }
  [[-62, -56], [60, -60], [-60, 62], [66, 58]].forEach(([x, z]) => {
    for (let k = 0; k < 9; k++) partes.push(pieza(2, 4, col(), x + (r() - 0.5) * 4, Math.floor(k / 3) * 1.92, z + (r() - 0.5) * 4, r() * Math.PI));
  });
  // Un muro a medio montar y una torre de bloques de colores junto a la obra
  for (let h = 0; h < 4; h++) for (let k = 0; k < 6 - h; k++) partes.push(pieza(4, 2, h % 2 ? '#0055BF' : '#F2CD37', -60, h * 1.92, -18 + k * 6.6 + h * 3.3));
  for (let h = 0; h < 9; h++) partes.push(pieza(2, 2, LEGO[h % LEGO.length], 62, h * 1.92, -4, h * 0.3));
  const g = new T.Group(); g.add(malla(unir(partes), matColor({ roughness: 0.25, envMapIntensity: 0.3 })));
  return { g };
}

// ---------- Simpson: barrio de dibujos animados ----------
function prismaTejado(w, h, d, hex) {
  const s = new T.Shape([new T.Vector2(-w / 2, 0), new T.Vector2(w / 2, 0), new T.Vector2(0, h)]);
  return teñir(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), hex);
}
function mundoSimpson() {
  const r = azar(5), casas = [], verde = [], CASA = ['#F7A8C4', '#B9A4E8', '#9FE2C4', '#FFC48A', '#8FD0FF', '#FFE37A', '#F3B07A'];
  const TEJA = ['#8A4B9E', '#C0392B', '#3D6CB9', '#6B4A2B', '#2F8F5B'];
  manzanas().forEach(([x0, x1, z0, z1]) => {
    const n = 3, lw = (x1 - x0) / n, ld = (z1 - z0) / n;
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
      const cx = x0 + lw * (a + 0.5), cz = z0 + ld * (b + 0.5), ry = Math.floor(r() * 4) * Math.PI / 2;
      verde.push(caja(lw - 1.2, 0.3, ld - 1.2, cx, 0.15, cz, '#7FD14A'));
      // Valla blanca de estacas
      const vw = lw - 2.4, vd = ld - 2.4;
      verde.push(caja(vw, 0.18, 0.12, cx, 0.9, cz - vd / 2, '#FFFFFF'), caja(vw, 0.18, 0.12, cx, 0.9, cz + vd / 2, '#FFFFFF'));
      verde.push(caja(0.12, 0.18, vd, cx - vw / 2, 0.9, cz, '#FFFFFF'), caja(0.12, 0.18, vd, cx + vw / 2, 0.9, cz, '#FFFFFF'));
      for (let k = 0; k <= 8; k++) { const u = -vw / 2 + vw * k / 8; verde.push(caja(0.25, 1.4, 0.25, cx + u, 0.7, cz - vd / 2, '#FFFFFF'), caja(0.25, 1.4, 0.25, cx + u, 0.7, cz + vd / 2, '#FFFFFF')); }
      // Casa: planta baja, a veces un piso más, tejado a dos aguas, chimenea, puerta, ventanas y garaje
      const w = 11 + r() * 3, d = 8 + r() * 2, h = 4.2, c = CASA[Math.floor(r() * CASA.length)], t = TEJA[Math.floor(r() * TEJA.length)], alta = r() < 0.5;
      const p = [caja(w, h, d, 0, h / 2, 0, c)];
      if (alta) p.push(caja(w * 0.6, 3.4, d, -w * 0.2, h + 1.7, 0, c));
      const ht = alta ? h + 3.4 : h, wt = alta ? w * 0.6 : w, xt = alta ? -w * 0.2 : 0;
      p.push(mover(prismaTejado(wt + 1.2, 3.2, d + 1.2, t), xt, ht, 0));
      p.push(caja(0.9, 2.6, 0.9, xt + wt * 0.28, ht + 1.9, -d * 0.18, '#B5563E'));
      p.push(caja(1.4, 2.5, 0.2, 0, 1.25, d / 2 + 0.05, '#7A4A2B'));
      [-w * 0.32, w * 0.3].forEach(x => p.push(caja(1.8, 1.4, 0.2, x, 2.4, d / 2 + 0.06, '#FFFFFF'), caja(1.5, 1.1, 0.24, x, 2.4, d / 2 + 0.08, '#6FC3F7')));
      p.push(caja(5, 3, 5.5, w / 2 + 2.4, 1.5, d / 2 - 2.75, new T.Color(c).offsetHSL(0, 0, -0.08).getStyle()), caja(4, 2.4, 0.2, w / 2 + 2.4, 1.2, d / 2 + 0.06, '#F2F2F2'));
      p.push(caja(4, 0.32, 5, w / 2 + 2.4, 0.16, d / 2 + 3.6, '#B9B4AA'));
      casas.push(mover(unir(p), cx, 0.3, cz, ry));
    }
  });
  // Árboles de piruleta y colinas redondas en el horizonte
  const arbol = (x, z, s = 1) => verde.push(teñir(new T.CylinderGeometry(0.35 * s, 0.45 * s, 3.4 * s, 6).translate(x, 1.7 * s, z), '#8A5A2B'), teñir(new T.IcosahedronGeometry(2.4 * s, 1).translate(x, 4.6 * s, z), '#4CB82E'));
  arbolesCalle().forEach(([x, z]) => arbol(x, z));
  [[-330, -260, 160, 42], [120, -360, 190, 50], [380, -60, 150, 40], [360, 300, 170, 44], [-120, 380, 180, 46], [-380, 120, 150, 38]].forEach(([x, z, rr, h]) =>
    verde.push(teñir(new T.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(rr, h, rr * 0.8).translate(x, -2, z), '#8EDB5A')));
  // Central con dos torres de refrigeración que echan humo, sobre la colina del noroeste
  const torre = new T.LatheGeometry([[26, 0], [22, 16], [17, 38], [16.5, 48], [18.5, 62], [19, 64]].map(([x, y]) => new T.Vector2(x, y)), 24);
  const central = [mover(teñir(torre.clone(), '#A9C7A2'), -300, 18, -330), mover(teñir(torre.clone(), '#A9C7A2'), -240, 18, -360), caja(60, 22, 30, -270, 29, -300, '#C9C2A6'), caja(8, 40, 8, -230, 38, -300, '#C9C2A6')];
  // Guiños al fondo: el Badulaque, la tienda de rosquillas con su rosquilla gigante y la taberna de Moe
  const r2 = azar(9), carteles = [];
  central.push(caja(30, 7, 16, -195, 3.5, 60, '#EFE6C9'), caja(31, 1.2, 17, -195, 7.6, 60, '#2E9E5B'), caja(0.4, 4, 14, -179.9, 2.6, 60, '#9FD4F2'));
  carteles.push([['BADULAQUE', '#2E9E5B', '#FFE37A'], 26, 5, -179.6, 11, 60, Math.PI / 2]);
  central.push(caja(16, 6, 13, 185, 3, -150, '#F4E1B5'), caja(16.4, 0.8, 13.4, 185, 6.4, -150, '#F49AC1'));
  const rosquilla = [mover(teñir(new T.TorusGeometry(5.2, 2.3, 12, 28), '#D9A35B'), 0, 0, 0), mover(teñir(new T.TorusGeometry(5.3, 2.0, 12, 28, Math.PI).scale(1, 1, 1.18), '#F49AC1'), 0, 0.25, 0)];
  for (let k = 0; k < 26; k++) { const a = r2() * Math.PI, rr = 3.6 + r2() * 3.4; rosquilla.push(caja(0.8, 0.22, 0.3, Math.cos(a) * rr, Math.sin(a) * rr, 2.45, ['#FFFFFF', '#5DA9E9', '#FFE37A', '#7FD14A', '#E94B3C'][k % 5])); }
  central.push(mover(unir(rosquilla), 185, 15, -150, -Math.PI / 4));
  central.push(caja(12, 6.5, 11, 60, 3.25, 205, '#7A4A3A'), caja(1.6, 3, 0.3, 60, 1.5, 199.4, '#2A1E12'));
  carteles.push([["MOE'S", '#2A1E12', '#FF5A5A'], 10, 2.6, 60, 8.3, 199.3, Math.PI]);
  const g = new T.Group(), matDibujo = matColor({ roughness: 1 }), todo = unir([...casas, ...central]);
  carteles.forEach(([[txt, fondo, tinta], w, h, x, y, z, ry]) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const k = c.getContext('2d');
    k.fillStyle = fondo; k.fillRect(0, 0, c.width, c.height); k.fillStyle = tinta; k.font = `900 ${Math.round(c.height * 0.62)}px -apple-system, "Arial Black", sans-serif`;
    k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(txt, 256, c.height * 0.54, 480);
    const tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding;
    const pl = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tx, side: T.DoubleSide })); pl.position.set(x, y, z); pl.rotation.y = ry; g.add(pl);
  });
  // Dirigible publicitario que da vueltas alto
  const dir = new T.Group();
  const casco = new T.Mesh(new T.SphereGeometry(1, 24, 16).scale(22, 7, 7), new T.MeshStandardMaterial({ color: 0xE23A2E, roughness: 0.6 })); dir.add(casco);
  [[0, 1], [0, -1]].forEach(([, s]) => { const a = new T.Mesh(new T.BoxGeometry(6, 0.4, 5), new T.MeshStandardMaterial({ color: 0xF4F4F4 })); a.position.set(-19, 0, 3 * s); dir.add(a); });
  const timon = new T.Mesh(new T.BoxGeometry(6, 6, 0.4), new T.MeshStandardMaterial({ color: 0xF4F4F4 })); timon.position.set(-19, 3, 0); dir.add(timon);
  const gondola = new T.Mesh(new T.BoxGeometry(6, 2, 3), new T.MeshStandardMaterial({ color: 0xF4F4F4 })); gondola.position.y = -7.5; dir.add(gondola);
  { const c = document.createElement('canvas'); c.width = 512; c.height = 160; const k = c.getContext('2d');
    k.fillStyle = '#ffffff'; k.fillRect(0, 0, 512, 160); k.fillStyle = '#E23A2E'; k.font = '900 120px -apple-system, "Arial Black", sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('DUFF', 256, 86);
    const tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding;
    [1, -1].forEach(s => { const pl = new T.Mesh(new T.PlaneGeometry(20, 6.2), new T.MeshBasicMaterial({ map: tx })); pl.position.set(0, 0, 7.05 * s); if (s < 0) pl.rotation.y = Math.PI; dir.add(pl); }); }
  g.add(dir);
  g.add(malla(todo, matDibujo), malla(unir(verde), matDibujo));
  // Contorno negro de dibujo animado
  g.add(new T.LineSegments(new T.EdgesGeometry(todo, 35), new T.LineBasicMaterial({ color: 0x2A1E12, transparent: true, opacity: 0.75 })));
  // Depósito de agua con el nombre del barrio
  const deposito = new T.Group();
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, pata = new T.Mesh(new T.CylinderGeometry(0.5, 0.6, 30, 6), new T.MeshStandardMaterial({ color: 0x8C8C9A })); pata.position.set(Math.cos(a) * 7, 15, Math.sin(a) * 7); deposito.add(pata); }
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const x = cv.getContext('2d');
  x.fillStyle = '#8FD0FF'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#2A1E12'; x.font = '900 84px -apple-system, "Arial Black", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('SAUCO', 256, 68);
  const tx = new T.CanvasTexture(cv); tx.encoding = T.sRGBEncoding; tx.wrapS = T.RepeatWrapping; tx.repeat.set(2, 1);
  const tanque = new T.Mesh(new T.CylinderGeometry(10, 10, 12, 32, 1, true), new T.MeshStandardMaterial({ map: tx, roughness: 1 })); tanque.position.y = 36; deposito.add(tanque);
  const tapa = new T.Mesh(new T.ConeGeometry(11, 6, 32), new T.MeshStandardMaterial({ color: 0x5DA9E9 })); tapa.position.y = 45; deposito.add(tapa);
  deposito.position.set(230, 0, -250); g.add(deposito);
  // Humo: bolas blancas que salen de las torres, crecen y se desvanecen
  const humo = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), 24);
  humo.frustumCulled = false; humo.userData.bocas = [[-300, 82, -330], [-240, 82, -360]]; g.add(humo);
  return { g, humo, dir };
}

// ---------- Harry Potter (clave «magia»): bosque, lago, camino de faroles, velas flotantes, coche volador y cielo estrellado ----------
function mundoMagia() {
  const r = azar(3), g = new T.Group();
  const lago = [150, 30, 42], castillo = [70, -250];
  // Explanada de piedra alrededor de la parcela
  const forma = new T.Shape([[-58, -58], [58, -58], [58, 58], [-58, 58]].map(([x, z]) => new T.Vector2(x, z)));
  forma.holes.push(new T.Path(PARCELA.map(([x, z]) => new T.Vector2(x - C, -(z - C))).reverse()));
  const plaza = new T.Mesh(new T.ShapeGeometry(forma), new T.MeshStandardMaterial({ color: 0x2E2A36, roughness: 0.95 }));
  plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.03; plaza.receiveShadow = true; g.add(plaza);
  // Lago oscuro que refleja la luna
  const agua = new T.Mesh(new T.CircleGeometry(lago[2], 48), new T.MeshStandardMaterial({ color: 0x1B2448, roughness: 0.08, metalness: 0.7 }));
  agua.rotation.x = -Math.PI / 2; agua.position.set(lago[0], 0.06, lago[1]); g.add(agua);
  // Camino empedrado hasta el castillo con faroles encendidos a los lados
  const partes = [], luces = [], dx = castillo[0], dz = castillo[1], L = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
  for (let s = 60; s < L - 60; s += 3.2) { const u = s / L; partes.push(mover(teñir(new T.BoxGeometry(5, 0.2, 2.9), r() < 0.5 ? '#5E5668' : '#6A6274'), dx * u, 0.1, dz * u, ang)); }
  for (let s = 66; s < L - 60; s += 20) for (const lado of [-1, 1]) {
    const u = s / L, x = dx * u + Math.cos(ang) * 4.2 * lado, z = dz * u - Math.sin(ang) * 4.2 * lado;
    partes.push(teñir(new T.CylinderGeometry(0.15, 0.2, 4.4, 6).translate(x, 2.2, z), '#2B2733'));
    luces.push([x, 4.7, z]);
  }
  // Pinos oscuros en corro, sin tapar el lago, el camino ni la explanada
  const pino = unir([teñir(new T.CylinderGeometry(0.35, 0.5, 3, 6).translate(0, 1.5, 0), '#3B2A22'),
    teñir(new T.ConeGeometry(3.6, 6, 7).translate(0, 5, 0), '#1E3A2E'), teñir(new T.ConeGeometry(2.8, 5, 7).translate(0, 8, 0), '#24453A'), teñir(new T.ConeGeometry(1.8, 4, 7).translate(0, 10.8, 0), '#2B5245')]);
  const pinos = [];
  for (let i = 0; pinos.length < 170 && i < 3000; i++) {
    const a = r() * Math.PI * 2, d = 75 + r() * 230, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.hypot(x - lago[0], z - lago[1]) < lago[2] + 8) continue;
    const t = Math.max(0, Math.min(1, (x * dx + z * dz) / (L * L)));
    if (Math.hypot(x - dx * t, z - dz * t) < 12) continue;
    pinos.push([x, z, 0.8 + r() * 0.9, r() * 6]);
  }
  const bosque = new T.InstancedMesh(pino, matColor({ roughness: 1 }), pinos.length), m = new T.Matrix4(), q = new T.Quaternion(), eje = new T.Vector3(0, 1, 0);
  pinos.forEach(([x, z, s, giro], i) => { q.setFromAxisAngle(eje, giro); m.compose(new T.Vector3(x, 0, z), q, new T.Vector3(s, s * (0.9 + (i % 4) * 0.12), s)); bosque.setMatrixAt(i, m); });
  bosque.castShadow = true; bosque.receiveShadow = true; g.add(bosque);
  g.add(malla(unir(partes), matColor({ roughness: 0.95 }), false));
  const faroles = new T.InstancedMesh(new T.SphereGeometry(0.55, 10, 8), new T.MeshBasicMaterial({ color: 0xFFC46B, fog: false }), luces.length);
  luces.forEach(([x, y, z], i) => { m.makeTranslation(x, y, z); faroles.setMatrixAt(i, m); }); g.add(faroles);
  // Cielo estrellado
  const N = 900, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const a = r() * Math.PI * 2, e = 0.08 + r() * 1.35, R = 1500; pos[i * 3] = Math.cos(a) * Math.cos(e) * R; pos[i * 3 + 1] = Math.sin(e) * R * 0.7 + 60; pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * R; }
  g.add(new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(pos, 3)), new T.PointsMaterial({ color: 0xFFF6DA, size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85 })));
  // Velas que flotan sobre la obra, con su llama y un halo cálido
  const NV = 44, vela = unir([teñir(new T.CylinderGeometry(0.2, 0.2, 1.1, 8).translate(0, 0.55, 0), '#A8987A'), teñir(new T.SphereGeometry(0.17, 8, 6).scale(1, 1.9, 1).translate(0, 1.38, 0), '#FFE2A0')]);
  const velas = new T.InstancedMesh(vela, new T.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, fog: false }), NV);
  velas.userData.sitio = Array.from({ length: NV }, () => [(r() - 0.5) * 110, 40 + r() * 22, (r() - 0.5) * 110, r() * 6]);
  velas.frustumCulled = false; g.add(velas);
  // Halo redondo y suave alrededor de cada llama
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), rg = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, 'rgba(255,230,170,1)'); rg.addColorStop(0.25, 'rgba(255,190,90,0.55)'); rg.addColorStop(1, 'rgba(255,150,50,0)'); x.fillStyle = rg; x.fillRect(0, 0, 64, 64);
  const brillo = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(NV * 3), 3)),
    new T.PointsMaterial({ map: new T.CanvasTexture(cv), color: 0xffffff, size: 6, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
  brillo.frustumCulled = false; g.add(brillo);
  // Un coche azul claro de los de antes que vuela dando vueltas al fondo
  const coche = new T.Group(), azul = '#4E9FE0';
  coche.add(malla(unir([caja(4.4, 0.9, 1.8, 0, 0.75, 0, azul), caja(2.3, 0.8, 1.64, -0.2, 1.6, 0, azul), caja(2.36, 0.56, 1.7, -0.2, 1.62, 0, '#D6EAF5'),
    caja(2.0, 0.1, 1.68, -0.2, 2.04, 0, '#F2F2EE'), caja(0.12, 0.3, 1.9, 2.22, 0.55, 0, '#C9CED2'), caja(0.12, 0.3, 1.9, -2.22, 0.55, 0, '#C9CED2'),
    caja(0.08, 0.22, 0.34, 2.22, 0.95, 0.6, '#FFF2B0'), caja(0.08, 0.22, 0.34, 2.22, 0.95, -0.6, '#FFF2B0'),
    ...[[1.4, 0.92], [1.4, -0.92], [-1.4, 0.92], [-1.4, -0.92]].map(([x, z]) => teñir(new T.CylinderGeometry(0.4, 0.4, 0.28, 12).rotateX(Math.PI / 2).translate(x, 0.4, z), '#1E1E1E'))]),
    matColor({ roughness: 0.4, metalness: 0.2 })));
  const faros = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([2.3, 0.95, 0.6, 2.3, 0.95, -0.6]), 3)), brillo.material);
  coche.add(faros); coche.scale.setScalar(2.8); g.add(coche);
  return { g, velas, brillo, coche };
}

// ---------- Juego de Tronos: el Muro de hielo con el Castillo Negro, dragones, nieve, un arciano, el Trono de Hierro y estandartes ----------
function halo(color) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), rg = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, 'rgba(255,240,200,1)'); rg.addColorStop(0.3, color); rg.addColorStop(1, 'rgba(255,80,20,0)'); x.fillStyle = rg; x.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(cv);
}
function dragon(cuerpo, ala, fuego) {
  const d = new T.Group(), hueso = '#E8DCC0';
  const partes = [
    teñir(new T.SphereGeometry(1, 14, 10).scale(5, 1.9, 2.1), cuerpo),
    teñir(new T.CylinderGeometry(0.7, 1.2, 5, 8).rotateZ(-1.2).translate(6.2, 1.6, 0), cuerpo),
    teñir(new T.ConeGeometry(0.95, 3.4, 8).rotateZ(-Math.PI / 2).translate(9.8, 2.8, 0), cuerpo),
    teñir(new T.ConeGeometry(1.4, 11, 8).rotateZ(Math.PI / 2).translate(-9.5, -0.3, 0), cuerpo),
    ...[0.45, -0.45].map(z => teñir(new T.ConeGeometry(0.2, 1.3, 5).rotateZ(Math.PI / 2.4).translate(8.6, 3.8, z), hueso)),
    ...[0, 1, 2, 3, 4, 5].map(k => teñir(new T.ConeGeometry(0.35, 1.2, 5).translate(4 - k * 2, 2.1 - k * 0.12, 0), hueso)),
    ...[[2, 1.1], [2, -1.1], [-2.4, 1.1], [-2.4, -1.1]].map(([x, z]) => teñir(new T.CylinderGeometry(0.35, 0.25, 2, 6).translate(x, -2, z), cuerpo)),
  ];
  d.add(malla(unir(partes), matColor({ roughness: 0.6 })));
  // Alas de membrana: cuatro picos con su hueso delante; la izquierda es la misma en espejo
  const geo = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array([
    3, 0, 0, -3, 0, 0, -7, 0, 15,  3, 0, 0, -7, 0, 15, 0, 0, 18,  3, 0, 0, 0, 0, 18, 5, 0, 10]), 3));
  geo.computeVertexNormals();
  const mAla = new T.MeshStandardMaterial({ color: ala, roughness: 0.75, side: T.DoubleSide });
  const brazo = new T.MeshStandardMaterial({ color: cuerpo, roughness: 0.6 });
  const alas = [1, -1].map(lado => {
    const a = new T.Group(); a.position.set(1, 1.1, 1.3 * lado);
    const m = new T.Mesh(geo, mAla); m.castShadow = true; m.scale.z = lado; a.add(m);
    const b = new T.Mesh(new T.CylinderGeometry(0.22, 0.32, 18, 6).rotateX(Math.PI / 2).translate(0, 0, 9), brazo); b.rotation.y = -0.17 * lado; b.scale.z = lado; a.add(b);
    d.add(a); return a;
  });
  d.userData.alas = alas;
  if (fuego) {
    const llama = new T.Mesh(new T.ConeGeometry(2.6, 16, 12, 1, true).rotateZ(Math.PI / 2).translate(19.5, 2.6, 0),
      new T.MeshBasicMaterial({ color: 0xFF7A1A, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
    d.add(llama); d.userData.llama = llama;
  }
  d.scale.setScalar(1.5);
  return d;
}
function mundoTronos() {
  const r = azar(11), g = new T.Group(), partes = [];
  const arciano = [-84, 34], trono = [92, 70], muroZ = -240;
  // Patio de piedra embarrada alrededor de la parcela
  const forma = new T.Shape([[-58, -58], [58, -58], [58, 58], [-58, 58]].map(([x, z]) => new T.Vector2(x, z)));
  forma.holes.push(new T.Path(PARCELA.map(([x, z]) => new T.Vector2(x - C, -(z - C))).reverse()));
  const patio = new T.Mesh(new T.ShapeGeometry(forma), new T.MeshStandardMaterial({ color: 0x7E7A76, roughness: 0.95 }));
  patio.rotation.x = -Math.PI / 2; patio.position.y = 0.03; patio.receiveShadow = true; g.add(patio);
  // El Muro: hielo azulado a trozos, con nieve arriba
  const muro = [];
  for (let x = -1300; x < 1300; x += 64) {
    const h = 118 + r() * 20, z = muroZ + (r() - 0.5) * 6;
    muro.push(caja(66, h * 0.5, 34, x, h * 0.25, z, '#5F87A6'), caja(65, h * 0.5, 32, x, h * 0.75, z + 0.5, '#9CC2DB'), caja(66, 3, 34, x, h + 1.5, z, '#F2F7FA'));
  }
  g.add(malla(unir(muro), matColor({ roughness: 0.3, metalness: 0.05 }), false));
  // El Castillo Negro al pie del Muro, con la escalera de madera en zigzag
  const cx = -40, cz = muroZ + 40, piedra = '#3A393B', teja = '#26262A';
  partes.push(caja(44, 20, 24, cx, 10, cz, piedra), caja(20, 12, 16, cx + 34, 6, cz + 6, piedra), caja(14, 8, 12, cx - 30, 4, cz + 10, '#4A4644'));
  [[-22, -12], [22, -12], [-22, 12], [22, 12]].forEach(([x, z]) => partes.push(teñir(new T.CylinderGeometry(5, 5.4, 32, 10).translate(cx + x, 16, cz + z), piedra), teñir(new T.ConeGeometry(6.6, 9, 10).translate(cx + x, 36.5, cz + z), teja)));
  for (let k = 0; k < 10; k++) {
    const y = k * 12.5, dir = k % 2 ? -1 : 1, x0 = cx - 18, a = Math.atan2(12.5, 32);
    partes.push(mover(teñir(new T.BoxGeometry(34, 0.8, 3.2), '#6B4A2E').rotateZ(dir * a), x0, y + 6.25, muroZ + 18.5));
    partes.push(caja(5, 0.8, 4, x0 + dir * 18, y + 12.5, muroZ + 18.5, '#5A3E26'));
  }
  // Arciano: tronco blanco retorcido y copa roja
  const [ax, az] = arciano;
  partes.push(teñir(new T.CylinderGeometry(1.4, 2.4, 14, 8).translate(ax, 7, az), '#ECE6DA'),
    mover(teñir(new T.CylinderGeometry(0.6, 1, 8, 6).rotateZ(-0.7), '#ECE6DA'), ax + 2.6, 15, az),
    mover(teñir(new T.CylinderGeometry(0.6, 1, 8, 6).rotateZ(0.8), '#ECE6DA'), ax - 2.6, 15, az + 0.5),
    caja(0.9, 0.5, 0.3, ax - 0.5, 8.6, az + 1.95, '#7A1A12'), caja(0.9, 0.5, 0.3, ax + 0.6, 8.6, az + 1.95, '#7A1A12'), caja(1.4, 0.4, 0.3, ax, 7, az + 2.05, '#7A1A12'));
  [[0, 19, 0, 7], [5, 18, 2, 5], [-5, 18, -1, 5.4], [1, 22, -3, 4.6], [-2, 17, 4, 4.4]].forEach(([x, y, z, s], i) =>
    partes.push(teñir(new T.IcosahedronGeometry(s, 0).translate(ax + x, y, az + z), i % 2 ? '#B3261E' : '#C8402C')));
  // El Trono de Hierro sobre su escalinata, de espadas fundidas
  const [tx, tz] = trono, espadas = [caja(16, 1.6, 14, 0, 0.8, 0, '#55595E'), caja(12, 1.6, 10, 0, 2.4, -1, '#5E6267'), caja(7, 3.4, 6, 0, 4.9, -1, '#3A3D42'), caja(7, 13, 1.4, 0, 9, -3.6, '#33363B')];
  for (let k = 0; k < 46; k++) {
    const l = 7 + r() * 9, ang = (r() - 0.5) * 1.9, px = (r() - 0.5) * 7;
    espadas.push(mover(teñir(new T.BoxGeometry(0.32, l, 0.7).translate(0, l / 2, 0).rotateZ(ang), r() < 0.5 ? '#8E949A' : '#6F757B'), px, 6 + r() * 4, -4.4 - r() * 1.6));
  }
  for (let k = 0; k < 8; k++) espadas.push(mover(teñir(new T.BoxGeometry(0.3, 4, 0.6).rotateZ(Math.PI / 2 + (r() - 0.5) * 0.6), '#8E949A'), (k < 4 ? -3.8 : 3.8), 6.8, -1 - (k % 4) * 1.2));
  partes.push(mover(unir(espadas).scale(1.5, 1.5, 1.5), tx, 0, tz, Math.atan2(-tx, -tz)));
  // Estandartes de las grandes casas alrededor del patio
  const casas = [['#8A939B', '#F2F2F2'], ['#9B1B1B', '#E2B43C'], ['#151515', '#C0261E'], ['#1F2A30', '#C9A646'], ['#2E6B34', '#E2B43C'], ['#E2B43C', '#151515'], ['#2B4C8C', '#D9D9D9'], ['#6B1F4A', '#D9D9D9']];
  casas.forEach(([fondo, emblema], i) => {
    const a = i / casas.length * Math.PI * 2 + 0.39, x = Math.cos(a) * 67, z = Math.sin(a) * 67, giro = -a + Math.PI / 2;
    partes.push(teñir(new T.CylinderGeometry(0.22, 0.28, 14, 6).translate(x, 7, z), '#3A2B1E'), mover(teñir(new T.BoxGeometry(4.6, 0.3, 0.3), '#3A2B1E'), x, 13.6, z, giro));
    partes.push(mover(teñir(new T.BoxGeometry(4, 6.4, 0.2).translate(0, 10.2, 0.25), fondo), x, 0, z, giro), mover(teñir(new T.BoxGeometry(1.8, 1.8, 0.24).rotateZ(Math.PI / 4).translate(0, 10.6, 0.3), emblema), x, 0, z, giro));
  });
  // Braseros encendidos
  const fuegos = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2, x = Math.cos(a) * 61, z = Math.sin(a) * 61;
    partes.push(teñir(new T.CylinderGeometry(0.25, 0.5, 3, 6).translate(x, 1.5, z), '#2A2A2A'), teñir(new T.CylinderGeometry(1.6, 0.9, 1.4, 10).translate(x, 3.6, z), '#2A2A2A'));
    fuegos.push(x, 4.8, z);
  }
  // Pinos nevados, sin pisar el Muro, el arciano ni el trono
  const pino = unir([teñir(new T.CylinderGeometry(0.35, 0.5, 3, 6).translate(0, 1.5, 0), '#3B2A22'),
    teñir(new T.ConeGeometry(3.6, 6, 7).translate(0, 5, 0), '#1E3A30'), teñir(new T.ConeGeometry(2.8, 5, 7).translate(0, 8, 0), '#244536'),
    teñir(new T.ConeGeometry(1.8, 4, 7).translate(0, 10.8, 0), '#F2F6F8'), teñir(new T.ConeGeometry(2.9, 1.2, 7).translate(0, 7.3, 0), '#E8EEF2')]);
  const pinos = [];
  for (let i = 0; pinos.length < 160 && i < 3000; i++) {
    const a = r() * Math.PI * 2, d = 78 + r() * 250, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (z < muroZ + 62 || Math.hypot(x - ax, z - az) < 16 || Math.hypot(x - tx, z - tz) < 22) continue;
    pinos.push([x, z, 0.8 + r() * 0.9, r() * 6]);
  }
  const bosque = new T.InstancedMesh(pino, matColor({ roughness: 1 }), pinos.length), m = new T.Matrix4(), q = new T.Quaternion(), eje = new T.Vector3(0, 1, 0);
  pinos.forEach(([x, z, s, giro], i) => { q.setFromAxisAngle(eje, giro); m.compose(new T.Vector3(x, 0, z), q, new T.Vector3(s, s * (0.9 + (i % 4) * 0.12), s)); bosque.setMatrixAt(i, m); });
  bosque.castShadow = true; bosque.receiveShadow = true; g.add(bosque);
  g.add(malla(unir(partes), matColor({ roughness: 0.85 })));
  const brasas = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(fuegos), 3)),
    new T.PointsMaterial({ map: halo('rgba(255,140,40,0.7)'), color: 0xffffff, size: 9, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
  g.add(brasas);
  // Nieve que cae despacio
  const NN = 1400, base = new Float32Array(NN * 3);
  for (let i = 0; i < NN; i++) { base[i * 3] = (r() - 0.5) * 520; base[i * 3 + 1] = r() * 180; base[i * 3 + 2] = (r() - 0.5) * 520; }
  const nieve = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(base.slice(), 3)),
    new T.PointsMaterial({ color: 0xffffff, size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0.85, depthWrite: false }));
  nieve.userData.base = base; nieve.frustumCulled = false; g.add(nieve);
  // Tres dragones: negro y rojo (el que echa fuego), verde y bronce, y crema y oro
  const dragones = [dragon('#1D1A1C', '#7A1E16', true), dragon('#2F4A2A', '#8C6A2A'), dragon('#D8CDB4', '#B08A5A')];
  dragones.forEach(d => g.add(d));
  return { g, dragones, nieve, brasas };
}

// Obrero con túnica, sombrero de punta y varita para Magia (misma altura que el obrero normal)
export function obreroMago() {
  return unir([
    teñir(new T.ConeGeometry(0.42, 1.45, 10).translate(0, 0.72, 0), '#3B2A6B'),
    teñir(new T.BoxGeometry(0.12, 0.5, 0.14).translate(-0.3, 1.05, 0), '#3B2A6B'), teñir(new T.BoxGeometry(0.12, 0.5, 0.14).translate(0.3, 1.05, 0), '#3B2A6B'),
    teñir(new T.SphereGeometry(0.15, 10, 8).translate(0, 1.6, 0), '#E7B994'),
    teñir(new T.CylinderGeometry(0.3, 0.3, 0.04, 12).translate(0, 1.72, 0), '#22183F'),
    teñir(new T.ConeGeometry(0.17, 0.62, 10).translate(0.03, 2.03, 0), '#22183F'),
    teñir(new T.CylinderGeometry(0.03, 0.03, 1.5, 5).translate(0.42, 0.95, 0.1), '#6B4A2B'), teñir(new T.SphereGeometry(0.08, 8, 6).translate(0.42, 1.74, 0.1), '#FFD27A'),
  ]);
}

export function crearMundos() {
  return { simpson: mundoSimpson(), lego: mundoLego(), magia: mundoMagia(), tronos: mundoTronos() };
}

// Mueve lo que vive en el mundo visible: el humo y el dirigible de Simpson, las velas y el coche volador de Harry Potter,
// y los dragones, la nieve y los braseros de Juego de Tronos
const _m = new T.Matrix4(), _q = new T.Quaternion(), _v = new T.Vector3(), _s = new T.Vector3(), _eje = new T.Vector3(0, 1, 0);
export function animarMundos(M, nombre, t, puestos = []) {
  if (nombre === 'simpson') {
    const h = M.simpson.humo, bocas = h.userData.bocas;
    for (let i = 0; i < h.count; i++) {
      const b = bocas[i % 2], u = (t * 0.12 + i / h.count * 2) % 1, s = 5 + u * 16;
      _v.set(b[0] + Math.sin(i * 3.7) * 4 + u * 30, b[1] + u * 70, b[2] + Math.cos(i * 2.1) * 4);
      _m.compose(_v, _q.identity(), _s.set(s, s * 0.85, s)); h.setMatrixAt(i, _m);
    }
    h.instanceMatrix.needsUpdate = true;
    const d = M.simpson.dir, a = -t * 0.05, vx = Math.sin(a), vz = -Math.cos(a);
    d.position.set(Math.cos(a) * 230, 105 + Math.sin(t * 0.3) * 4, Math.sin(a) * 230); d.rotation.set(0, Math.atan2(-vz, vx), 0);
  } else if (nombre === 'magia') {
    const { velas, brillo } = M.magia, pos = brillo.geometry.attributes.position;
    velas.userData.sitio.forEach(([x, y, z, f], i) => {
      _v.set(x + Math.sin(t * 0.3 + f) * 1.2, y + Math.sin(t * 0.8 + f) * 1.4, z + Math.cos(t * 0.25 + f) * 1.2);
      _m.compose(_v, _q.setFromAxisAngle(_eje, f), _s.set(1.6, 1.6, 1.6)); velas.setMatrixAt(i, _m);
      pos.setXYZ(i, _v.x, _v.y + 2.25, _v.z);
    });
    velas.instanceMatrix.needsUpdate = true; pos.needsUpdate = true;
    // El coche: vuelta ancha y alta, mirando hacia donde va, con un leve alabeo
    const a = t * 0.11, c = M.magia.coche, vx = -Math.sin(a), vz = Math.cos(a);
    c.position.set(Math.cos(a) * 118, 44 + Math.sin(t * 0.7) * 5, Math.sin(a) * 118 - 20);
    c.rotation.set(0, Math.atan2(-vz, vx), 0); c.rotateX(-0.18); c.rotateZ(Math.sin(t * 0.7) * 0.06);
    brillo.material.opacity = 0.8 + 0.15 * Math.sin(t * 3.1);
  } else if (nombre === 'tronos') {
    const { dragones, nieve, brasas } = M.tronos;
    // Cada dragón da su vuelta a su altura, batiendo las alas y ladeándose hacia dentro
    dragones.forEach((d, i) => {
      const sentido = i === 1 ? -1 : 1, R = 135 + i * 42, a = sentido * t * (0.12 - i * 0.02) + i * 2.1;
      const vx = -Math.sin(a) * sentido, vz = Math.cos(a) * sentido;
      d.position.set(Math.cos(a) * R, 62 + i * 16 + Math.sin(t * 0.6 + i) * 6, Math.sin(a) * R - 30);
      d.rotation.set(0, Math.atan2(-vz, vx), 0); d.rotateX(-0.22 * sentido);
      const w = Math.sin(t * 2.4 + i * 1.7) * 0.6 + 0.1; d.userData.alas[0].rotation.x = -w; d.userData.alas[1].rotation.x = w;
      if (d.userData.llama) { const f = Math.max(0, Math.sin(t * 0.45)); d.userData.llama.material.opacity = Math.pow(f, 6) * 0.85; d.userData.llama.scale.set(1, 0.8 + 0.25 * Math.sin(t * 17), 0.8 + 0.25 * Math.cos(t * 13)); }
    });
    const b = nieve.userData.base, p = nieve.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = ((b[i * 3 + 1] - t * 7) % 180 + 180) % 180;
      p.setXYZ(i, b[i * 3] + Math.sin(t * 0.5 + i) * 3, y, b[i * 3 + 2] + Math.cos(t * 0.4 + i * 1.3) * 3);
    }
    p.needsUpdate = true;
    brasas.material.size = 9 + Math.sin(t * 9) * 0.8 + Math.sin(t * 23) * 0.5;
  }
}
