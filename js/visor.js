// Visor 3D: maqueta de la promoción que se colorea con el avance de cada capítulo.
// Usa THREE, OrbitControls, BufferGeometryUtils y RoomEnvironment (vendor/, cargados como scripts clásicos).
import { C, PARCELA, NIVELES, CAPS, ENTORNO } from './modelo.js';

const T = window.THREE;
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DORADO = new T.Color('#FF7A1A');
const NEGRO = new T.Color(0);
const BLANCO = new T.Color(1, 1, 1);
const P = (x, y, z) => new T.Vector3(x - C, y, z - C);

// Estilos de maqueta. Realista usa los colores reales y muestra la calle; los demás usan un color por capítulo.
export const ESTILOS = {
  realista:   { nombre: 'Realista', cielo: 0.4, sol: 1.45, exposicion: 0.78, entorno: 0.55, terreno: 0xBDB8AC, tierra: [0x9C7F57, 0xAA8B60],
                arista: '#8E968F', opArista: 0.16, opAristaHecho: 0, fantasma: [0xF4F6F8, 0.14], fov: 34, calle: true, plano: false },
  maqueta:    { nombre: 'Maqueta', cielo: 0.6, sol: 1.2, exposicion: 1, entorno: 0.6, terreno: 0xC9C3B1, tierra: [0xA88F68, 0xB49B74],
                arista: '#6F786C', opArista: 0.42, opAristaHecho: 0.42, fantasma: [0xffffff, 0.06], fov: 36, colorMaqueta: true, plano: true },
  plano:      { nombre: 'Plano', cielo: 0.9, sol: 0.5, exposicion: 1, entorno: 0.3, terreno: 0x0E2747, tierra: [0x163A63, 0x123156],
                arista: '#CFE2FF', opArista: 0.5, opAristaHecho: 0.7, fantasma: [0x6EA8FF, 0.05], fov: 36, colorMaqueta: true, sinSombras: true, plano: true },
  isometrico: { nombre: 'Isométrico', cielo: 0.7, sol: 1.1, exposicion: 1, entorno: 0.6, terreno: 0xF3D9B8, tierra: [0xE0A872, 0xE9B47E],
                arista: '#B08A6A', opArista: 0.35, opAristaHecho: 0.2, fantasma: [0xffffff, 0.12], fov: 11, colorMaqueta: true, calle: true },
};

const VISTAS = {
  // En alto desde el suroeste: el conjunto entero, el patio y las cubiertas
  aerea:   { pos: [-82, 88, 104], obj: [2, -2, 6] },
  // A la altura de los ojos junto a la piscina, mirando al ala norte
  patio:   { pos: [9, 1.7, 22],   obj: [5, 4.5, -18] },
  // A pie de calle desde la esquina sureste, encuadre del render del folleto
  folleto: { pos: [50, 1.7, 58],  obj: [-4, 6.5, 24] },
  // Cenital
  planta:  { pos: [0, 150, 0.01], obj: [0, 0, 0] },
};

// ---------- Geometrías compuestas (con color por vértice) ----------
function teñir(geo, hex) {
  geo = geo.index ? geo.toNonIndexed() : geo;
  if (geo.attributes.uv) geo.deleteAttribute('uv');
  const c = new T.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i*3] = c.r; a[i*3+1] = c.g; a[i*3+2] = c.b; }
  geo.setAttribute('color', new T.BufferAttribute(a, 3));
  return geo;
}
const caja = (w, h, d, x, y, z, hex, rx = 0) => { const g = new T.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); g.translate(x, y, z); return teñir(g, hex); };
const unir = partes => T.BufferGeometryUtils.mergeBufferGeometries(partes);
function geometrias() {
  const arbol = unir([
    teñir(new T.CylinderGeometry(0.16, 0.26, 2.6, 7).translate(0, 1.3, 0), '#5A3F2A'),
    teñir(new T.IcosahedronGeometry(1.7, 1).translate(0, 3.7, 0), '#3B7426'),
    teñir(new T.IcosahedronGeometry(1.25, 1).translate(0.85, 3.1, 0.45), '#4C8A2E'),
    teñir(new T.IcosahedronGeometry(1.15, 1).translate(-0.75, 3.25, -0.55), '#2F6322'),
  ]);
  const sombrilla = unir([
    teñir(new T.CylinderGeometry(0.04, 0.04, 2.4, 6).translate(0, 1.2, 0), '#D8D8D8'),
    teñir(new T.ConeGeometry(1.5, 0.55, 12).translate(0, 2.45, 0), '#F2ECDD'),
    teñir(new T.CylinderGeometry(0.3, 0.35, 0.12, 10).translate(0, 0.06, 0), '#9A9A9A'),
  ]);
  const tumbona = unir([caja(1, 0.35, 1, 0, 0, 0.05, '#F5F5F2'), caja(1, 1.4, 0.09, 0, 0.55, -0.42, '#F5F5F2', -0.5)]);
  const juego = unir([
    caja(0.12, 2.2, 0.12, -1.4, 1.1, -0.8, '#E24C3B'), caja(0.12, 2.2, 0.12, -1.4, 1.1, 0.8, '#E24C3B'),
    caja(0.12, 2.2, 0.12, 1.4, 1.1, -0.8, '#E24C3B'), caja(0.12, 2.2, 0.12, 1.4, 1.1, 0.8, '#E24C3B'),
    caja(3.0, 0.12, 0.12, 0, 2.2, -0.8, '#F2B705'), caja(3.0, 0.12, 0.12, 0, 2.2, 0.8, '#F2B705'),
    caja(0.9, 0.9, 0.9, 0, 1.0, 0, '#3E8ED0'), caja(0.7, 0.08, 2.6, 0, 0.6, 1.4, '#F2B705', 0.45),
  ]);
  const coche = unir([
    caja(4.3, 0.75, 1.8, 0, 0.62, 0, '#FFFFFF'), caja(2.4, 0.62, 1.62, -0.25, 1.3, 0, '#1E2730'),
    caja(3.6, 0.42, 1.86, 0, 0.3, 0, '#151515'),
  ]);
  const farola = unir([
    teñir(new T.CylinderGeometry(0.07, 0.1, 6, 6).translate(0, 3, 0), '#3A3E42'),
    caja(1.2, 0.08, 0.08, 0.55, 6, 0, '#3A3E42'), caja(0.55, 0.14, 0.28, 1.1, 5.92, 0, '#EDEDED'),
  ]);
  const unidad = () => new T.BoxGeometry(1, 1, 1);
  return {
    caja: unidad(), marco: unidad(), baranda: unidad(), placa: unidad(), seto: unidad(),
    cil: new T.CylinderGeometry(0.5, 0.5, 1, 10), ico: new T.IcosahedronGeometry(0.5, 1),
    arbol, sombrilla, tumbona, juego, coche, farola,
  };
}
const CON_COLOR = new Set(['arbol', 'sombrilla', 'tumbona', 'juego', 'coche', 'farola']);
// Acabado del material según lo que representa
function acabado(spec, cap) {
  if (spec.agua) return { roughness: 0.06, metalness: 0.1 };
  if (cap.vidrio) return { roughness: 0.06, metalness: 0.35 };
  if (spec.geo === 'marco' || spec.geo === 'baranda') return { roughness: 0.45, metalness: 0.35 };
  if (spec.geo === 'placa') return { roughness: 0.25, metalness: 0.45 };
  if (spec.geo === 'arbol' || spec.geo === 'seto') return { roughness: 1, metalness: 0 };
  return { roughness: 0.82, metalness: 0 };
}

export class Visor {
  constructor(lienzo, { alSeleccionar } = {}) {
    this.lienzo = lienzo;
    this.alSeleccionar = alSeleccionar || (() => {});
    this.vals = {};
    this.sel = null;
    this.corte = NIVELES.length - 1;
    this.sucio = true;
    this.animaciones = new Set();
    this.est = ESTILOS.realista;

    const movil = Math.min(screen.width, screen.height) < 600;
    const r = this.render = new T.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio, movil ? 2 : 1.75));
    r.outputEncoding = T.sRGBEncoding;
    r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = this.est.exposicion;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;

    const e = this.escena = new T.Scene();
    // Reflejos suaves de un entorno de estudio: dan volumen a vidrios, agua y fachadas
    e.environment = new T.PMREMGenerator(r).fromScene(new T.RoomEnvironment(), 0.04).texture;

    this.camara = new T.PerspectiveCamera(this.est.fov, 1, 0.5, 2000);
    this.ctrl = new T.OrbitControls(this.camara, lienzo);
    Object.assign(this.ctrl, { enableDamping: true, dampingFactor: 0.09, maxPolarAngle: Math.PI * 0.54, minDistance: 8, maxDistance: 320, rotateSpeed: 0.7, zoomSpeed: 0.9, panSpeed: 0.8 });
    this.ctrl.addEventListener('change', () => { this.sucio = true; });
    this.ctrl.addEventListener('start', () => this._parado(false));
    this.ctrl.addEventListener('end', () => this._parado(true));

    this.cielo = new T.HemisphereLight(0xf2f7ff, 0xb8ad94, this.est.cielo); e.add(this.cielo);
    const sol = this.sol = new T.DirectionalLight(0xfff1dc, this.est.sol);
    sol.position.set(-60, 95, 70); sol.castShadow = true;
    sol.shadow.mapSize.set(movil ? 2048 : 4096, movil ? 2048 : 4096);
    Object.assign(sol.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 10, far: 300 });
    sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.05;
    e.add(sol);

    // Terreno con hueco en la parcela; dentro, el foso de la excavación
    const forma = new T.Shape(); forma.absarc(0, 0, 400, 0, Math.PI * 2, false);
    forma.holes.push(new T.Path(PARCELA.map(([x, z]) => new T.Vector2(x - C, -(z - C))).reverse()));
    this.terreno = new T.Mesh(new T.ShapeGeometry(forma, 48), new T.MeshStandardMaterial({ color: this.est.terreno, roughness: 1 }));
    this.terreno.rotation.x = -Math.PI / 2; this.terreno.position.y = -0.02; this.terreno.receiveShadow = true; e.add(this.terreno);
    const paredes = new T.Mesh(new T.ExtrudeGeometry(new T.Shape(PARCELA.map(([x, z]) => new T.Vector2(x - C, z - C))), { depth: 4.9, bevelEnabled: false }),
      [new T.MeshBasicMaterial({ visible: false }), new T.MeshStandardMaterial({ color: 0x9C7F57, roughness: 1, side: T.DoubleSide })]);
    paredes.rotation.x = Math.PI / 2; paredes.receiveShadow = true; e.add(paredes); this.paredes = paredes;
    const fondo = new T.Mesh(new T.ShapeGeometry(new T.Shape(PARCELA.map(([x, z]) => new T.Vector2(x - C, -(z - C))))), new T.MeshStandardMaterial({ color: 0xAA8B60, roughness: 1 }));
    fondo.rotation.x = -Math.PI / 2; fondo.position.y = -4.9; fondo.receiveShadow = true; e.add(fondo); this.fondo = fondo;
    // Planta baja dibujada sobre la tierra (estilos Maqueta y Plano)
    this.plano = new T.Mesh(new T.PlaneGeometry(78.55, 78.55), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: T.MultiplyBlending, premultipliedAlpha: true }));
    this.plano.rotation.x = -Math.PI / 2; this.plano.position.set(-0.55 + 78.55 / 2 - C, 0.02, -0.55 + 78.55 / 2 - C);
    this.plano.visible = false; e.add(this.plano);
    new T.TextureLoader().load('plano_pb.jpg', t => { t.encoding = T.sRGBEncoding; t.anisotropy = 4; this.plano.material.map = t; this.plano.material.needsUpdate = true; this.pintar(); });

    this.GEO = geometrias();
    this._construir();
    this._entorno();
    this._toque();
    this.vista('aerea', false);
    new ResizeObserver(() => this.ajustar()).observe(lienzo.parentElement);
    this.ajustar();
    this._bucle = this._bucle.bind(this);
    requestAnimationFrame(this._bucle);
    this._parado(true);
  }

  // ---------- Piezas de la obra ----------
  _construir() {
    const cajaEsq = new T.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5);
    const aristasCaja = new T.EdgesGeometry(cajaEsq);
    this.matFantasma = new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, depthWrite: false, roughness: 0.3 });
    this.clicables = [];
    this.piezas = {};
    this.aguas = [];
    const m = new T.Matrix4(), q = new T.Quaternion(), eje = new T.Vector3(0, 1, 0);
    CAPS.forEach(cap => {
      const specs = cap.p();
      const total = specs.reduce((s, x) => s + (x.w ?? 1), 0);
      let acum = 0;
      this.piezas[cap.k] = specs.map(s => {
        const w = (s.w ?? 1) / (total || 1);
        const pz = { cap, s, ini: acum, w, nivel: NIVELES.indexOf(s.nivel || 'PB'),
          real: new T.Color(s.agua ? '#0A93C2' : s.color || cap.c), maqueta: new T.Color(s.agua ? '#12A9E0' : cap.cm || cap.c) };
        acum += w;
        const opBase = s.agua ? 0.86 : cap.op ?? 1;
        const mat = new T.MeshStandardMaterial({ color: pz.real, transparent: opBase < 1, opacity: opBase, ...acabado(s, cap), envMapIntensity: 0.9,
          vertexColors: s.t === 'inst' && CON_COLOR.has(s.geo) });
        if (s.agua) this.aguas.push(mat);
        if (s.t === 'box' || s.t === 'prisma') {
          let geo, aristas, pos;
          if (s.t === 'box') {
            geo = cajaEsq; aristas = aristasCaja;
            pz.tam = new T.Vector3(s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]);
            pos = P(s.a[0], s.a[1], s.a[2]);
          } else {
            // Prisma: contorno de plano extruido; se normaliza a un cubo unidad con la esquina mínima en el origen
            const forma = new T.Shape(s.poly.map(([x, z]) => new T.Vector2(x - C, -(z - C))));
            (s.huecos || []).forEach(h => forma.holes.push(new T.Path(h.map(([x, z]) => new T.Vector2(x - C, -(z - C))))));
            geo = new T.ExtrudeGeometry(forma, { depth: s.y1 - s.y0, bevelEnabled: false });
            geo.rotateX(-Math.PI / 2); geo.computeBoundingBox();
            const min = geo.boundingBox.min.clone(), max = geo.boundingBox.max.clone();
            pz.tam = new T.Vector3(max.x - min.x, max.y - min.y, max.z - min.z);
            geo.translate(-min.x, -min.y, -min.z);
            geo.scale(1 / pz.tam.x, 1 / pz.tam.y, 1 / pz.tam.z);
            geo.computeVertexNormals();
            aristas = new T.EdgesGeometry(geo, 25);
            pos = new T.Vector3(min.x, s.y0 + min.y, min.z);
          }
          pz.relleno = new T.Mesh(geo, mat); pz.relleno.position.copy(pos);
          pz.relleno.castShadow = !!cap.sombra || s.t === 'prisma'; pz.relleno.receiveShadow = true;
          pz.relleno.userData.cap = cap.k; this.escena.add(pz.relleno); this.clicables.push(pz.relleno);
          if (!s.lamina && !s.agua) {
            pz.aristas = new T.LineSegments(aristas, new T.LineBasicMaterial({ color: 0x8E968F, transparent: true, opacity: 0.3 }));
            pz.aristas.position.copy(pos); pz.aristas.scale.copy(pz.tam); this.escena.add(pz.aristas);
          }
          if (cap.k === 'ALBAÑILERIA') {
            pz.fantasma = new T.Mesh(geo, this.matFantasma); pz.fantasma.position.copy(pos); pz.fantasma.scale.copy(pz.tam);
            pz.fantasma.userData.cap = cap.k; this.escena.add(pz.fantasma); this.clicables.push(pz.fantasma);
          }
        } else {
          pz.n = s.items.length;
          const geo = this.GEO[s.geo] || this.GEO.caja;
          pz.relleno = new T.InstancedMesh(geo, mat, pz.n);
          pz.relleno.castShadow = ['ESTRUCTURAS', 'JARDINERIA', 'PISCINA', 'URBANIZACION', 'PREFABRICADOS'].includes(cap.k); pz.relleno.receiveShadow = true;
          pz.fantasmaInst = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ color: 0x8E968F, transparent: true, opacity: 0.16, depthWrite: false }), pz.n);
          s.items.forEach((it, i) => {
            q.setFromAxisAngle(eje, it[6] || 0);
            m.compose(P(it[0], it[1], it[2]), q, new T.Vector3(it[3], it[4], it[5]));
            pz.relleno.setMatrixAt(i, m); pz.fantasmaInst.setMatrixAt(i, m);
          });
          pz.relleno.userData.cap = pz.fantasmaInst.userData.cap = cap.k;
          this.escena.add(pz.relleno, pz.fantasmaInst); this.clicables.push(pz.relleno, pz.fantasmaInst);
        }
        return pz;
      });
    });
  }

  // ---------- Entorno: calles, aceras, manzanas, farolas, coches, árboles, grúas y valla de obra ----------
  _entorno() {
    const g = this.calle = new T.Group(), e = ENTORNO;
    const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: 0.9, ...extra });
    const losa = (r, y0, y1, material, grupo = g) => {
      const b = new T.Mesh(new T.BoxGeometry(r[1] - r[0], y1 - y0, r[3] - r[2]), material);
      b.position.copy(P((r[0] + r[1]) / 2, (y0 + y1) / 2, (r[2] + r[3]) / 2)); b.receiveShadow = true; grupo.add(b); return b;
    };
    const asfalto = mat(0x5A5E62, { roughness: 0.95 }), acera = mat(0xD4CFC4);
    e.calles.forEach(r => losa(r, -0.02, 0.01, asfalto));
    e.aceras.forEach(r => losa(r, -0.02, 0.14, acera));
    // Marcas viales: línea discontinua central y pasos de cebra frente a los accesos
    const marcas = [];
    const raya = (x, z, w, d) => marcas.push([x, 0.02, z, w, 0.02, d, 0]);
    for (let x = -12; x < 92; x += 6) { raya(x, -9.25, 3, 0.15); raya(x, 87.25, 3, 0.15); }
    for (let z = -12; z < 92; z += 6) { raya(-9.75, z, 0.15, 3); raya(87.25, z, 0.15, 3); }
    for (let i = 0; i < 7; i++) { raya(36 + i * 1.1, 87.25, 0.55, 11); raya(36 + i * 1.1, -9.25, 0.55, 11); raya(-9.75, 36 + i * 1.1, 11, 0.55); raya(87.25, 36 + i * 1.1, 11, 0.55); }
    this._instancias(g, new T.BoxGeometry(1, 1, 1), mat(0xF4F4F0), marcas).castShadow = false;
    // Manzanas vecinas: volúmenes claros con bandas de ventanas
    const tonos = [0xCFCBC2, 0xC6C2B8, 0xD4D0C8, 0xBFBBB2], vidrio = mat(0x9AA4AC, { roughness: 0.4, metalness: 0.2 });
    e.manzanas.forEach((r, i) => {
      losa([r[0], r[1], r[2], r[3]], 0, r[4], mat(tonos[i % tonos.length], { roughness: 0.85 })).castShadow = true;
      for (let y = 2.2; y < r[4] - 0.5; y += 3) losa([r[0] - 0.05, r[1] + 0.05, r[2] - 0.05, r[3] + 0.05], y, y + 1.2, vidrio);
    });
    this._instancias(g, this.GEO.farola, mat(0xffffff, { vertexColors: true, roughness: 0.6 }),
      e.farolas.map(([x, z]) => [x, 0, z, 1, 1, 1, x < 0 ? 0 : x > 77 ? Math.PI : z > 77 ? Math.PI / 2 : -Math.PI / 2]));
    const coches = this._instancias(g, this.GEO.coche, mat(0xffffff, { vertexColors: true, roughness: 0.35, metalness: 0.3 }),
      e.coches.map(([x, z, r]) => [x, 0, z, 1, 1, 1, r ? 0 : Math.PI / 2]));
    e.coches.forEach(([, , , c], i) => coches.setColorAt(i, new T.Color(c)));
    this._instancias(g, this.GEO.arbol, mat(0xffffff, { vertexColors: true, roughness: 1 }),
      e.arboles.map(([x, z], i) => [x, 0.14, z, 0.9, 0.95 + (i % 3) * 0.08, 0.9, i]));
    this.escena.add(g);
    // Grúas torre: se ven mientras se levanta la estructura
    this.gruas = e.gruas.map(([x, z, giro]) => {
      const gr = new T.Group(), amarillo = mat(0xF2B705, { roughness: 0.55, metalness: 0.2 }), hormigon = mat(0xB9B5AC);
      const pieza = (w, h, d, px, py, pz, mt) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), mt); b.position.set(px, py, pz); b.castShadow = true; gr.add(b); };
      pieza(5, 1.4, 5, 0, -3.9, 0, hormigon);
      pieza(1.7, 48, 1.7, 0, 20, 0, amarillo); pieza(1, 6, 1, 0, 47, 0, amarillo);
      pieza(56, 1.1, 1.3, 20, 44.5, 0, amarillo); pieza(14, 1, 1.6, -8, 44.5, 0, amarillo);
      pieza(4, 2.6, 2.2, -13, 43.4, 0, hormigon); pieza(2.2, 2, 2.2, 1.6, 42.8, 0, mat(0xF4F4F0));
      pieza(0.06, 20, 0.06, 30, 34, 0, mat(0x222222)); pieza(0.9, 0.5, 0.9, 30, 24, 0, mat(0x222222));
      gr.position.copy(P(x, 0, z)); gr.rotation.y = giro; this.escena.add(gr); return gr;
    });
    // Valla de obra alrededor de la parcela, con franja verde
    this.valla = new T.Group();
    PARCELA.forEach((p, i) => {
      const q2 = PARCELA[(i + 1) % PARCELA.length], L = Math.hypot(q2[0] - p[0], q2[1] - p[1]), rot = Math.atan2(-(q2[1] - p[1]), q2[0] - p[0]);
      const v = new T.Mesh(new T.BoxGeometry(L, 2.2, 0.08), mat(0xE7E1D3));
      v.position.copy(P((p[0] + q2[0]) / 2, 1.1, (p[1] + q2[1]) / 2)); v.rotation.y = rot; v.castShadow = true; this.valla.add(v);
      const franja = new T.Mesh(new T.BoxGeometry(L, 0.45, 0.1), mat(0x5F7A3B));
      franja.position.copy(v.position); franja.position.y = 1.75; franja.rotation.y = rot; this.valla.add(franja);
    });
    this.escena.add(this.valla);
  }
  _instancias(grupo, geo, mat, items) {
    const im = new T.InstancedMesh(geo, mat, items.length), m = new T.Matrix4(), q = new T.Quaternion(), eje = new T.Vector3(0, 1, 0);
    items.forEach((it, i) => { q.setFromAxisAngle(eje, it[6] || 0); m.compose(P(it[0], it[1], it[2]), q, new T.Vector3(it[3], it[4], it[5])); im.setMatrixAt(i, m); });
    im.castShadow = true; im.receiveShadow = true; grupo.add(im); return im;
  }

  // ---------- Estado ----------
  // animar: true (1,4 s), false (al instante) o una duración en milisegundos.
  valores(vals, animar = true) {
    const dur = reducido || animar === false ? 0 : (typeof animar === 'number' ? animar : 1400);
    const desde = { ...this.vals }, hasta = vals, t0 = performance.now();
    this._anima(t => {
      const e = 1 - Math.pow(1 - t, 3);
      CAPS.forEach(c => { const a = desde[c.k] ?? 0, b = hasta[c.k] ?? 0; this.vals[c.k] = a + (b - a) * e; });
      this.pintar();
    }, dur, t0, 'valores');
  }
  seleccionar(k) { this.sel = k; this.pintar(); }
  cortar(nivel) { this.corte = NIVELES.indexOf(nivel); this.pintar(); }
  estilo(nombre) {
    const s = this.est = ESTILOS[nombre] || ESTILOS.realista;
    this.cielo.intensity = s.cielo; this.sol.intensity = s.sol; this.sol.castShadow = !s.sinSombras;
    this.render.toneMappingExposure = s.exposicion;
    this.escena.traverse(o => { const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; ms.forEach(mt => { if (mt.envMapIntensity !== undefined) mt.envMapIntensity = s.entorno; }); });
    this.terreno.material.color.setHex(s.terreno);
    this.paredes.material[1].color.setHex(s.tierra[0]); this.fondo.material.color.setHex(s.tierra[1]);
    this.matFantasma.color.setHex(s.fantasma[0]);
    this.camara.fov = s.fov; this.camara.updateProjectionMatrix();
    this.ctrl.maxDistance = s.fov < 20 ? 1200 : 320;
    this.pintar();
    this.vista('aerea');
  }

  pintar() {
    const sel = this.sel, est = this.est, ARISTA = new T.Color(est.arista), v = this.vals;
    CAPS.forEach(cap => {
      const p = Math.max(0, Math.min(1, (v[cap.k] || 0) / 100));
      const foco = sel === cap.k, apagado = !!sel && !foco;
      this.piezas[cap.k].forEach(pz => {
        const f = pz.w > 0 ? Math.max(0, Math.min(1, (p - pz.ini) / pz.w)) : 0;
        const visible = pz.nivel <= this.corte, curso = f > 0 && f < 0.999;
        const mat = pz.relleno.material, vc = mat.vertexColors;
        const base = est.colorMaqueta ? pz.maqueta : pz.real;
        mat.color.copy(curso ? DORADO : vc ? BLANCO : base);
        mat.emissive.copy(curso ? DORADO : pz.s.agua ? mat.emissive : NEGRO);
        mat.emissiveIntensity = curso ? 0.4 : pz.s.agua ? mat.emissiveIntensity : 0;
        const op = apagado ? 0.12 : (pz.s.agua ? 0.86 : cap.op ?? 1);
        mat.transparent = op < 1; mat.opacity = op; mat.depthWrite = op >= 0.5;
        if ((pz.s.t === 'box' || pz.s.t === 'prisma') && cap.inverso) {
          // Tierra que se retira: empieza llena y desaparece al vaciarse
          pz.relleno.visible = visible && f < 0.999;
          const t = pz.tam.clone(); t[pz.s.ax] *= Math.max(0.0001, 1 - f); pz.relleno.scale.copy(t);
          mat.color.copy(base); mat.emissiveIntensity = 0; mat.transparent = apagado; mat.opacity = apagado ? 0.15 : 1;
          if (pz.aristas) { pz.aristas.visible = visible && (curso || foco); pz.aristas.scale.copy(t); pz.aristas.material.color.copy(DORADO); pz.aristas.material.opacity = 1; }
        } else if (pz.s.t === 'box' || pz.s.t === 'prisma') {
          const ver = visible && (f > 0 || (foco && pz.s.lamina));
          pz.relleno.visible = ver;
          if (ver) {
            const t = pz.tam.clone(); t[pz.s.ax] *= Math.max(0.0001, f > 0 ? f : 1);
            pz.relleno.scale.copy(t);
            if (f === 0) { mat.transparent = true; mat.opacity = 0.3; mat.color.copy(DORADO); }
          }
          if (pz.aristas) {
            const hecho = f >= 0.999;
            pz.aristas.visible = visible && (foco || (hecho ? est.opAristaHecho > 0 : true));
            pz.aristas.material.color.copy(foco ? DORADO : ARISTA);
            pz.aristas.material.opacity = foco ? 1 : apagado ? 0.08 : (hecho ? est.opAristaHecho : est.opArista);
          }
          if (pz.fantasma) pz.fantasma.visible = visible && f < 0.999;
        } else {
          const k = f > 0 ? Math.max(1, Math.round(f * pz.n)) : 0;
          pz.relleno.count = k; pz.relleno.visible = visible && k > 0;
          pz.fantasmaInst.visible = visible && k < pz.n && (foco || pz.s.fantasma !== false);
          pz.fantasmaInst.material.color.copy(foco ? DORADO : ARISTA);
          pz.fantasmaInst.material.opacity = foco ? 0.45 : apagado ? 0.04 : est.colorMaqueta ? 0.16 : 0.08;
        }
      });
    });
    this.matFantasma.opacity = sel ? est.fantasma[1] / 2 : est.fantasma[1];
    this.plano.visible = !!this.plano.material.map && (!!est.plano || this.corte <= NIVELES.indexOf('S'));
    // Calle y elementos de obra
    const enObra = (v['MOVIMIENTO DE TIERRAS'] || 0) > 0 || (v['CIMENTACION'] || 0) > 0;
    this.calle.visible = !!est.calle;
    this.gruas.forEach(g => { g.visible = enObra && (v['ESTRUCTURAS'] || 0) < 99.5 && est !== ESTILOS.plano; });
    this.valla.visible = enObra && (v['URBANIZACION'] || 0) < 99.5 && !!est.calle;
    this.sucio = true;
  }

  // ---------- Cámara ----------
  vista(nombre, animar = true) {
    const v = VISTAS[nombre]; if (!v) return;
    const iso = (this.est?.fov ?? 34) < 20 ? 3.3 : 1;   // teleobjetivo: casi isométrico
    const dist = iso * (nombre === 'aerea' || nombre === 'planta' ? Math.max(1, Math.min(1.6, 1.15 / this.camara.aspect)) : 1);
    const pos = new T.Vector3(...v.pos).multiplyScalar(dist), obj = new T.Vector3(...v.obj);
    if (nombre === 'folleto' && this.camara.aspect < 1) { pos.x *= 1.12; pos.z *= 1.06; }
    const p0 = this.camara.position.clone(), o0 = this.ctrl.target.clone();
    this.ctrl.autoRotate = false;
    this.vistaActual = nombre;
    this._anima(t => {
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      this.camara.position.lerpVectors(p0, pos, e); this.ctrl.target.lerpVectors(o0, obj, e);
      this.sucio = true;
    }, animar && !reducido ? 1100 : 0, performance.now(), 'camara');
  }

  ajustar() {
    const caja = this.lienzo.parentElement.getBoundingClientRect();
    if (!caja.width || !caja.height) return;
    this.render.setSize(caja.width, caja.height, false);
    this.camara.aspect = caja.width / caja.height; this.camara.updateProjectionMatrix();
    this.sucio = true;
  }

  // ---------- Interacción ----------
  _toque() {
    const ray = new T.Raycaster(), ptr = new T.Vector2();
    let abajo = null;
    this.lienzo.addEventListener('pointerdown', ev => { abajo = [ev.clientX, ev.clientY, performance.now()]; });
    this.lienzo.addEventListener('pointerup', ev => {
      if (!abajo || Math.hypot(ev.clientX - abajo[0], ev.clientY - abajo[1]) > 6 || performance.now() - abajo[2] > 500) return;
      const r = this.lienzo.getBoundingClientRect();
      ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ptr, this.camara);
      const hit = ray.intersectObjects(this.clicables.filter(o => o.visible && o.material.opacity > 0.05), false)[0];
      this.alSeleccionar(hit ? hit.object.userData.cap : null);
    });
  }
  _parado(si) {
    clearTimeout(this._espera);
    if (!si || reducido) { this.ctrl.autoRotate = false; return; }
    // Solo gira sola desde la vista aérea: desde el patio o la calle atravesaría los edificios
    this._espera = setTimeout(() => { if (this.vistaActual === 'aerea') { this.ctrl.autoRotate = true; this.ctrl.autoRotateSpeed = 0.3; } }, 8000);
  }
  _anima(fn, dur, t0, id) {
    this.animaciones.forEach(a => { if (a.id === id) this.animaciones.delete(a); });
    if (!dur) { fn(1); return; }
    this.animaciones.add({ fn, dur, t0, id });
  }
  _bucle(ahora) {
    requestAnimationFrame(this._bucle);
    if (document.hidden) return;
    this.animaciones.forEach(a => {
      const t = Math.min(1, (ahora - a.t0) / a.dur); a.fn(t);
      if (t >= 1) this.animaciones.delete(a);
    });
    if (!reducido) {
      // Latido de lo que está en obras y reflejo del agua de la piscina
      const pulso = 0.32 + 0.2 * Math.sin(ahora / 420);
      CAPS.forEach(c => this.piezas[c.k].forEach(pz => {
        const mt = pz.relleno.material;
        if (mt.emissive.equals(DORADO)) mt.emissiveIntensity = pulso;
      }));
      const brillo = 0.16 + 0.07 * Math.sin(ahora / 900);
      this.aguas.forEach(mt => { if (!mt.emissive.equals(DORADO)) { mt.emissive.setHex(0x0A93C2); mt.emissiveIntensity = brillo; } });
    }
    const cambio = this.ctrl.update();
    if (this.sucio || cambio || this.ctrl.autoRotate || this.animaciones.size || !reducido) {
      this.render.render(this.escena, this.camara);
      this.sucio = false;
    }
  }
}
