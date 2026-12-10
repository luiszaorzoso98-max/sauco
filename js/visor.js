// Visor 3D: maqueta de la promoción que se colorea con el avance de cada capítulo.
// Usa THREE, OrbitControls, BufferGeometryUtils y RoomEnvironment (vendor/, cargados como scripts clásicos).
import { C, PARCELA, NIVELES, CAPS, ENTORNO, PLANTAS, fachada, desplazar, POR_CLAVE, PISCINA, SITIO, NUCLEOS, YCUB } from './modelo.js';
import { crearMundos, animarMundos, obreroMago } from './mundos.js?v=0.9.58';

const T = window.THREE;
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DORADO = new T.Color('#FF7A1A');
const NEGRO = new T.Color(0);
const BLANCO = new T.Color(1, 1, 1);
const P = (x, y, z) => new T.Vector3(x - C, y, z - C);

// Estilos de maqueta. Hiperrealista usa los colores reales; Simpson y Lego, un color por capítulo; Magia, los reales al anochecer.
export const ESTILOS = {
  // Hiperrealista: solo lo que ya está construido, sol duro, reflejos y sombras marcadas
  hiper:    { nombre: 'Estándar', cielo: 0.12, sol: 0.62, exposicion: 1.05, entorno: 0.18, terreno: 0x8F9684, tierra: [0x8A6C47, 0x987950],
              arista: '#8E968F', opArista: 0, opAristaHecho: 0, fantasma: [0xF4F6F8, 0], opInst: 0, fov: 30, calle: true, plano: false },
  // Simpson: dibujo animado, cielo azul con nubes, colores planos y contorno marcado; los obreros, amarillos; alrededor, un barrio de casitas (mundos.js)
  simpson:  { nombre: 'Simpson', cielo: 0.3, sol: 0.95, exposicion: 1, entorno: 0.04, terreno: 0x6CC24A, tierra: [0xC98A4B, 0xD69A58],
              arista: '#2A1E12', opArista: 0.14, opAristaHecho: 0.9, fantasma: [0xffffff, 0.08], opInst: 0.2, fov: 26, calle: true, bruma: 0x9ED8FF,
              paleta: ['#FED90F', '#F4A46B', '#3B8EDE', '#7FC244', '#E94B3C', '#F3E2B6', '#A066C9', '#F09BB4'], brillo: 1, obrero: 2.6, amarillo: true, nubes: true, vivo: true, mundo: 'simpson',
              suelos: { asfalto: 0x6B6B78, acera: 0xF2B98F, cesped: 0x7FD14A },
              colorCielo: [0xffffff, 0xF6E7A6] },
  // Lego: piezas de plástico brillante sobre una base verde con tetones; los obreros, de muñeco amarillo; la obra crece por hiladas y
  // alrededor hay casas de bloques, árboles y piezas sueltas (mundos.js)
  lego:     { nombre: 'Lego', cielo: 0.22, sol: 0.7, exposicion: 1, entorno: 0.3, terreno: 0x4B9F4A, tierra: [0x958A73, 0xA0A5A9],
              arista: '#05131D', opArista: 0.25, opAristaHecho: 0.12, fantasma: [0xffffff, 0.1], opInst: 0.16, fov: 18, bruma: 0xBFE6FF,
              paleta: ['#C91A09', '#0055BF', '#F2CD37', '#237841', '#F4F4F4', '#FE8A18', '#1B2A34', '#A0A5A9'], brillo: 0.2, obrero: 3, amarillo: true, tetones: true, nubes: true, vivo: true, mundo: 'lego',
              suelos: { asfalto: 0x6C6E68, acera: 0xA0A5A9, cesped: 0x58AB41 } },
  // Magia: anochecer violeta entre colinas, un castillo a lo lejos, gente volando en escoba y chispas doradas; sin ciudad:
  // bosque, lago, camino de faroles y velas flotando sobre la obra (mundos.js); los obreros, magos
  magia:    { nombre: 'Harry Potter', cielo: 0.55, sol: 0.55, exposicion: 0.72, entorno: 0.08, terreno: 0x2C4630, tierra: [0x5A4632, 0x66503A],
              arista: '#E8D9A8', opArista: 0.3, opAristaHecho: 0, fantasma: [0xFFE7A8, 0.1], opInst: 0.2, fov: 30, bruma: 0x3B2F5C, mundo: 'magia', mago: true,
              colorSol: 0xFFA25C, colorCielo: [0x8C78D8, 0x241B33], lucesSiempre: true, escobas: true, colinas: true,
              suelos: { asfalto: 0x34303F, acera: 0x5E5668, cesped: 0x355E37 } },
  // Juego de Tronos: invierno en el Norte, el Muro de hielo al fondo con el Castillo Negro, dragones, nieve, un arciano,
  // el Trono de Hierro, estandartes de las casas y braseros (mundos.js)
  tronos:   { nombre: 'Juego de Tronos', cielo: 0.5, sol: 0.72, exposicion: 0.84, entorno: 0.14, terreno: 0xCBD5DE, tierra: [0x6B5B4A, 0x7A6955],
              arista: '#2C3238', opArista: 0.2, opAristaHecho: 0, fantasma: [0xEAF2F8, 0.1], opInst: 0.2, fov: 30, bruma: 0x8C9FB2, mundo: 'tronos',
              colorSol: 0xE6EEF7, colorCielo: [0xDCE6F0, 0x5E6A76],
              suelos: { asfalto: 0x5E5A55, acera: 0xAEB8C0, cesped: 0xD4DDE4 } },
};
Object.values(ESTILOS).forEach(e => { if (e.paleta) e.paleta = e.paleta.map(c => new T.Color(c)); });
const AGUA_DIBUJO = new T.Color('#19B5F0');

// Momento del día: dirección y color del sol, luz de cielo, exposición y bruma
const MOMENTOS = {
  dia:       { sol: [-60, 95, 70],  colorSol: 0xfff1dc, factorSol: 1,    cielo: [0xf2f7ff, 0xb8ad94], factorCielo: 1,    exp: 1,    bruma: 0xDCE7EE, entorno: 1 },
  atardecer: { sol: [-120, 32, 55], colorSol: 0xffa35c, factorSol: 1.15, cielo: [0xffd2a8, 0x6e5a48], factorCielo: 0.85, exp: 0.92, bruma: 0xF0C6A0, entorno: 0.7 },
  noche:     { sol: [70, 85, -50],  colorSol: 0x9fb2ff, factorSol: 0.16, cielo: [0x34486e, 0x0c0f16], factorCielo: 0.55, exp: 0.8,  bruma: 0x0F1B2D, entorno: 0.12 },
};

const VISTAS = {
  // En alto desde el suroeste: el conjunto entero, el patio y las cubiertas
  aerea:   { pos: [-82, 88, 104], obj: [2, -2, 6] },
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
  const obrero = (piel = '#D9A982') => unir([
    caja(0.16, 0.85, 0.2, -0.1, 0.425, 0, '#2B3A55'), caja(0.16, 0.85, 0.2, 0.1, 0.425, 0, '#2B3A55'),
    caja(0.46, 0.62, 0.27, 0, 1.15, 0, '#FF7A1A'), caja(0.12, 0.56, 0.14, -0.3, 1.1, 0, '#FF7A1A'), caja(0.12, 0.56, 0.14, 0.3, 1.1, 0, '#FF7A1A'),
    caja(0.47, 0.06, 0.28, 0, 1.2, 0, '#E9F06A'),
    teñir(new T.SphereGeometry(0.13, 10, 8).translate(0, 1.6, 0), piel),
    teñir(new T.SphereGeometry(0.16, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 1.64, 0), '#F5D20A'),
  ]);
  const cipres = unir([
    teñir(new T.CylinderGeometry(0.12, 0.18, 1.4, 6).translate(0, 0.7, 0), '#5A3F2A'),
    teñir(new T.IcosahedronGeometry(1, 1).scale(0.9, 3.2, 0.9).translate(0, 4, 0), '#2E5A26'),
  ]);
  const unidad = () => new T.BoxGeometry(1, 1, 1);
  return {
    caja: unidad(), marco: unidad(), baranda: unidad(), placa: unidad(), seto: unidad(),
    cil: new T.CylinderGeometry(0.5, 0.5, 1, 10), ico: new T.IcosahedronGeometry(0.5, 1),
    arbol, sombrilla, tumbona, juego, coche, farola, cipres, obrero: obrero(), obreroAmarillo: obrero('#FED90F'),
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

// Recorrido de los coches: vuelta a la manzana por el carril pegado a la parcela (se circula por la derecha) y,
// en la esquina sureste, un cuarto de rotonda en sentido antihorario
function recorridoTrafico([cx, cz, rExt, rIsla]) {
  const n = -5.8, e = 90.9, s = 89.8, giro = 4, r = (rExt + rIsla) / 2, pts = [];
  const arco = (ox, oz, radio, a, b, pasos) => {
    const a0 = Math.atan2(a[1] - oz, a[0] - ox); let da = Math.atan2(b[1] - oz, b[0] - ox) - a0;
    if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
    for (let i = 1; i <= pasos; i++) { const ang = a0 + da * i / pasos; pts.push([ox + Math.cos(ang) * radio, oz + Math.sin(ang) * radio]); }
  };
  pts.push([n + giro, n], [e - giro, n]);                                        // calle del norte, hacia el este
  arco(e - giro, n + giro, giro, [e - giro, n], [e, n + giro], 6);                // baja por la avenida del este
  const entra = [e, cz - Math.sqrt(r * r - (e - cx) ** 2)], sale = [cx - Math.sqrt(r * r - (s - cz) ** 2), s];
  pts.push(entra); arco(cx, cz, r, entra, sale, 14);                              // rotonda: primera salida
  pts.push([n + giro, s]); arco(n + giro, s - giro, giro, [n + giro, s], [n, s - giro], 6);   // avenida del sur, hacia el oeste
  pts.push([n, n + giro]); arco(n + giro, n + giro, giro, [n, n + giro], [n + giro, n], 6);   // sube por la calle del oeste
  const acum = [0];
  for (let i = 1; i < pts.length; i++) acum.push(acum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, acum, total: acum[acum.length - 1] };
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
    this.est = ESTILOS.hiper;

    const movil = Math.min(screen.width, screen.height) < 600;
    const r = this.render = new T.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio, movil ? 2 : 1.75));
    r.outputEncoding = T.sRGBEncoding;
    r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = this.est.exposicion;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;

    const e = this.escena = new T.Scene();
    // Reflejos suaves de un entorno de estudio: dan volumen a vidrios, agua y fachadas
    e.environment = new T.PMREMGenerator(r).fromScene(new T.RoomEnvironment(), 0.04).texture;

    this.camara = new T.PerspectiveCamera(this.est.fov, 1, 2, 3000);
    this.ctrl = new T.OrbitControls(this.camara, lienzo);
    Object.assign(this.ctrl, { enableDamping: true, dampingFactor: 0.09, maxPolarAngle: Math.PI * 0.54, minDistance: 8, maxDistance: 650, rotateSpeed: 0.7, zoomSpeed: 0.9, panSpeed: 0.8 });
    this.ctrl.addEventListener('change', () => { this._bruma(); this._rotulos(); this.sucio = true; });
    this.ctrl.addEventListener('start', () => this._parado(false));
    this.ctrl.addEventListener('end', () => this._parado(true));

    this.cielo = new T.HemisphereLight(0xf2f7ff, 0xb8ad94, this.est.cielo); e.add(this.cielo);
    e.fog = new T.Fog(0xDCE7EE, 260, 1100);   // bruma: las manzanas lejanas se desvanecen
    this.mom = 'dia'; this.resaltar = true;
    const sol = this.sol = new T.DirectionalLight(0xfff1dc, this.est.sol);
    sol.position.set(-60, 95, 70); sol.castShadow = true;
    sol.shadow.mapSize.set(movil ? 2048 : 4096, movil ? 2048 : 4096);
    Object.assign(sol.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 10, far: 300 });
    sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.05;
    e.add(sol);

    // Terreno con hueco en la parcela; dentro, el foso de la excavación
    const forma = new T.Shape(); forma.absarc(0, 0, 1400, 0, Math.PI * 2, false);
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
    // Suelo de rejilla luminosa (estilo Neón)
    this.rejilla = new T.GridHelper(900, 90, 0x35F2FF, 0x2440A8);
    this.rejilla.material.transparent = true; this.rejilla.material.opacity = 0.42; this.rejilla.position.y = 0.04; this.rejilla.visible = false; e.add(this.rejilla);
    new T.TextureLoader().load('plano_pb.jpg', t => { t.encoding = T.sRGBEncoding; t.anisotropy = 4; this.plano.material.map = t; this.plano.material.needsUpdate = true; this.pintar(); });

    this.GEO = geometrias();
    this._construir();
    this._entorno(); this._rotulos();
    this._animados();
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
          real: new T.Color(s.agua ? '#0A93C2' : s.color || cap.c), ci: CAPS.indexOf(cap), maqueta: new T.Color(s.agua ? '#12A9E0' : cap.cm || cap.c) };
        acum += w;
        const opBase = s.agua ? 0.86 : cap.op ?? 1;
        const mat = new T.MeshStandardMaterial({ color: pz.real, transparent: opBase < 1, opacity: opBase, ...acabado(s, cap), envMapIntensity: 0.9,
          vertexColors: s.t === 'inst' && CON_COLOR.has(s.geo) });
        // El vidrio va pegado a su marco: se adelanta en profundidad para que no se pisen (salían rayas en los cristales)
        if (cap.vidrio) Object.assign(mat, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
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
          if (s.t === 'prisma' && (cap.k === 'ESTRUCTURAS' || cap.k === 'CUBIERTAS')) pz.tetones = this._tetonesDe(s, mat);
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

  // Tetones Lego sobre un forjado o una cubierta: uno cada 1,6 m dentro de su contorno (y fuera de sus patios)
  _tetonesDe(s, mat) {
    const dentro = (x, z, poly) => { let si = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) si = !si; } return si; };
    const xs = s.poly.map(p => p[0]), zs = s.poly.map(p => p[1]), pts = [];
    for (let x = Math.floor(Math.min(...xs) / 1.6) * 1.6 + 0.8; x < Math.max(...xs); x += 1.6)
      for (let z = Math.floor(Math.min(...zs) / 1.6) * 1.6 + 0.8; z < Math.max(...zs); z += 1.6)
        if (dentro(x, z, s.poly) && !(s.huecos || []).some(h => dentro(x, z, h))) pts.push([x, z]);
    if (!pts.length) return null;
    this._geoTeton ??= new T.CylinderGeometry(0.48, 0.48, 0.34, 8);
    const im = new T.InstancedMesh(this._geoTeton, mat, pts.length), m = new T.Matrix4();
    pts.forEach(([x, z], i) => { m.makeTranslation(x - C, s.y1 + 0.17, z - C); im.setMatrixAt(i, m); });
    im.visible = false; im.castShadow = true; this.escena.add(im);
    (this._nTetones = (this._nTetones || 0) + pts.length);
    return im;
  }

  // ---------- Entorno: calles, aceras, manzanas, farolas, coches, árboles, grúas y valla de obra ----------
  _entorno() {
    const g = this.calle = new T.Group(), e = ENTORNO;
    const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: 0.9, ...extra });
    const losa = (r, y0, y1, material, grupo = g) => {
      const b = new T.Mesh(new T.BoxGeometry(r[1] - r[0], y1 - y0, r[3] - r[2]), material);
      b.position.copy(P((r[0] + r[1]) / 2, (y0 + y1) / 2, (r[2] + r[3]) / 2)); b.receiveShadow = true; grupo.add(b); return b;
    };
    const asfalto = mat(0x5A5E62, { roughness: 0.95 }), acera = mat(0xD4CFC4), cesped = mat(0x5A9A38, { roughness: 1 });
    this.suelos = { asfalto, acera, cesped };   // los temas de color los repintan
    // Placa extruida a partir de un contorno en planta, con huecos: para el asfalto, las aceras y las manzanas con chaflán
    const placa = (poli, y0, y1, material, huecos = []) => {
      const camino = (pts, Clase) => { const s = new Clase(); pts.forEach(([x, z], i) => s[i ? 'lineTo' : 'moveTo'](x - C, C - z)); s.closePath(); return s; };
      const forma = camino(poli, T.Shape); huecos.forEach(h => forma.holes.push(camino(h, T.Path)));
      const geo = new T.ExtrudeGeometry(forma, { depth: y1 - y0, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
      const pl = new T.Mesh(geo, material); pl.position.y = y0; pl.receiveShadow = true; g.add(pl); return pl;
    };
    const chaf = ([x0, x1, z0, z1], [no, ne, se, so], m = 0) => [[x0 - m + no, z0 - m], [x1 + m - ne, z0 - m], [x1 + m, z0 - m + ne], [x1 + m, z1 + m - se],
      [x1 + m - se, z1 + m], [x0 - m + so, z1 + m], [x0 - m, z1 + m - so], [x0 - m, z0 - m + no]];
    const [l0, l1] = e.limite, [rx, rz, rExt, rIsla] = e.rotonda;
    placa([[l0, l0], [l1, l0], [l1, l1], [l0, l1]], -0.02, 0.01, asfalto, [PARCELA]);
    e.aceras.forEach((a, i) => placa(chaf(a, a[4]), -0.02, 0.14, acera, i === 4 ? [PARCELA] : []));
    // Mediana de la avenida del sur, cortada en los cruces y en la rotonda
    [[l0, -15.6], [-2, rx - rExt - 2], [rx + rExt + 2, l1]].forEach(([a, b]) => losa([a, b, 92.3, 94.3], -0.02, 0.2, cesped));
    // Marcas viales: eje de cada calle, carriles de la avenida y pasos de cebra frente a los accesos
    const marcas = [];
    const raya = (x, z, w, d) => marcas.push([x, 0.02, z, w, 0.02, d, 0]);
    const cruce = c => (c > -16 && c < -2) || (c > 84 && c < 103);
    for (let c = l0 + 3; c < l1; c += 6) {
      if (cruce(c)) continue;
      raya(c, -7.6, 3, 0.15); raya(-7.6, c, 0.15, 3);
      if (Math.abs(c - rx) > rExt + 3) raya(c, 97.8, 3, 0.15);
      if (Math.abs(c - rz) > rExt + 3) raya(93.4, c, 0.15, 3);
    }
    for (let i = 0; i < 7; i++) { const c = 36 + i * 1.1; raya(c, -8.8, 0.55, 9); raya(-8.8, c, 9, 0.55); raya(93.4, c, 11.4, 0.55); raya(c, 88.8, 0.55, 6.4); raya(c, 97.8, 0.55, 6.4); }
    this._instancias(g, new T.BoxGeometry(1, 1, 1), mat(0xF4F4F0), marcas).castShadow = false;
    // Manzanas vecinas con sus chaflanes: cuerpo con bandas de ventanas y ático retranqueado
    const tonos = [0xCFCBC2, 0xC6C2B8, 0xD4D0C8, 0xBFBBB2], vidrio = mat(0x8F99A3, { roughness: 0.6, transparent: true, opacity: 0.3, depthWrite: false });
    const antes = g.children.length;
    e.manzanas.forEach((r, i) => {
      // Translúcidas y sin sombra: sitúan la parcela sin quitarle protagonismo a la obra
      const cuerpo = mat(tonos[i % tonos.length], { roughness: 0.9, transparent: true, opacity: 0.2, depthWrite: false }), alto = r[4] - 3;
      placa(chaf(r, r[5]), 0, alto, cuerpo).renderOrder = 3;
      placa(chaf(r, r[5], -3), alto, r[4], cuerpo).renderOrder = 3;
      for (let y = 2.2; y < alto - 0.5; y += 3) placa(chaf(r, r[5], 0.05), y, y + 0.12, vidrio).renderOrder = 3;
    });
    // Los edificios vecinos van en su grupo: los temas con mundo propio (Simpson) los cambian por el suyo
    this.vecinos = new T.Group(); this.vecinos.add(...g.children.slice(antes)); g.add(this.vecinos);
    this._instancias(g, this.GEO.farola, mat(0xffffff, { vertexColors: true, roughness: 0.6 }),
      e.farolas.map(([x, z]) => [x, 0, z, 1, 1, 1, x < 0 ? 0 : x > 77 ? Math.PI : z > 77 ? Math.PI / 2 : -Math.PI / 2]));
    const coches = this._instancias(g, this.GEO.coche, mat(0xffffff, { vertexColors: true, roughness: 0.35, metalness: 0.3 }),
      e.coches.map(([x, z, r]) => [x, 0, z, 1, 1, 1, r ? 0 : Math.PI / 2]));
    e.coches.forEach(([, , , c], i) => coches.setColorAt(i, new T.Color(c)));
    this.arbolesCalle = [];
    this.arbolesCalle.push(this._instancias(g, this.GEO.arbol, mat(0xffffff, { vertexColors: true, roughness: 1 }),
      e.arboles.filter((_, i) => i % 2 === 0).map(([x, z], i) => [x, 0.14, z, 0.9, 0.95 + (i % 3) * 0.08, 0.9, i])),
    this._instancias(g, this.GEO.cipres, mat(0xffffff, { vertexColors: true, roughness: 1 }),
      e.arboles.filter((_, i) => i % 2 === 1).map(([x, z], i) => [x, 0.14, z, 1, 0.9 + (i % 3) * 0.12, 1, i])));
    // Nombres reales de las calles, pintados en el asfalto, y rosa con el norte verdadero en el cruce noreste
    const pintura = (ancho, alto, dibujar) => {
      const cv = document.createElement('canvas'); cv.width = ancho; cv.height = alto; dibujar(cv.getContext('2d'));
      const tx = new T.CanvasTexture(cv); tx.encoding = T.sRGBEncoding; tx.anisotropy = 8;
      return new T.MeshBasicMaterial({ map: tx, transparent: true, opacity: 0.82, depthWrite: false });
    };
    const rotulo = (txt, x, z, giro) => {
      const pl = new T.Mesh(new T.PlaneGeometry(34, 2.4), pintura(1024, 72, c => {
        c.font = '600 44px -apple-system, "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff';
        c.fillText(txt.toUpperCase(), 512, 38, 1000);
      }));
      pl.position.copy(P(x, 0.05, z)); pl.rotation.set(-Math.PI / 2, 0, giro); pl.renderOrder = 2; g.add(pl);
      (this.rotulos ??= []).push({ pl, giro });
    };
    rotulo(SITIO.calles.n, 62, -9.6, 0); rotulo(SITIO.calles.s, 17, 99.6, 0);
    rotulo(SITIO.calles.o, -9.6, 62, -Math.PI / 2); rotulo(SITIO.calles.e, 95.6, 17, -Math.PI / 2);
    const rosa = new T.Mesh(new T.PlaneGeometry(9, 9), pintura(256, 256, c => {
      c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 7; c.beginPath(); c.arc(128, 140, 92, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.moveTo(128, 62); c.lineTo(160, 196); c.lineTo(128, 172); c.lineTo(96, 196); c.closePath(); c.fill();
      c.font = '700 50px -apple-system, "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center'; c.fillText('N', 128, 44);
    }));
    rosa.position.copy(P(93.4, 0.05, -8.8)); rosa.rotation.set(-Math.PI / 2, 0, SITIO.giroNorte * Math.PI / 180); rosa.renderOrder = 2; g.add(rosa);
    // Rotonda del cruce de las dos avenidas: bordillo de ladrillo, isleta de césped con árboles y escultura
    {
      const disco = (r, alto, y, material) => { const d = new T.Mesh(new T.CylinderGeometry(r, r, alto, 72), material); d.position.copy(P(rx, y, rz)); d.receiveShadow = true; g.add(d); return d; };
      disco(rIsla + 0.5, 0.26, 0.13, mat(0xB5563E));
      disco(rIsla, 0.32, 0.16, cesped);
      const anillo = [], rc = (rExt + rIsla) / 2 + 2.2;
      for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2; anillo.push([rx + Math.cos(a) * rc, 0.02, rz + Math.sin(a) * rc, 1.3, 0.02, 0.14, -a + Math.PI / 2]); }
      this._instancias(g, new T.BoxGeometry(1, 1, 1), mat(0xF4F4F0), anillo).castShadow = false;
      this._instancias(g, this.GEO.arbol, mat(0xffffff, { vertexColors: true, roughness: 1 }),
        [[5.5, 2.4], [-5.2, 4.8], [1.2, -7], [-7, -3.6], [7.5, -5.5], [-1, 9], [9.5, 6], [-10, 3]].map(([dx, dz], i) => [rx + dx, 0.32, rz + dz, 0.9, 0.9 + (i % 4) * 0.07, 0.9, i]));
      const escultura = new T.Mesh(new T.TorusKnotGeometry(1.5, 0.36, 64, 10), mat(0xD9D4C7, { roughness: 0.35, metalness: 0.5 }));
      escultura.position.copy(P(rx, 3.2, rz)); escultura.castShadow = true; g.add(escultura);
    }
    this.escena.add(g);
    // Grúas torre: se ven mientras se levanta la estructura
    this.gruas = e.gruas.map(([x, z, giro]) => {
      const gr = new T.Group(), amarillo = mat(0xF2B705, { roughness: 0.55, metalness: 0.2 }), hormigon = mat(0xB9B5AC);
      const pieza = (w, h, d, px, py, pz, mt) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), mt); b.position.set(px, py, pz); b.castShadow = true; gr.add(b); return b; };
      pieza(5, 1.4, 5, 0, -3.9, 0, hormigon);
      pieza(1.7, 48, 1.7, 0, 20, 0, amarillo); pieza(1, 6, 1, 0, 47, 0, amarillo);
      pieza(56, 1.1, 1.3, 20, 44.5, 0, amarillo); pieza(14, 1, 1.6, -8, 44.5, 0, amarillo);
      pieza(4, 2.6, 2.2, -13, 43.4, 0, hormigon); pieza(2.2, 2, 2.2, 1.6, 42.8, 0, mat(0xF4F4F0));
      pieza(0.06, 20, 0.06, 30, 34, 0, mat(0x222222)); pieza(0.9, 0.5, 0.9, 30, 24, 0, mat(0x222222));
      gr.userData = { giro, cable: gr.children[gr.children.length - 2], carga: gr.children[gr.children.length - 1] };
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
    const s = this.est = ESTILOS[nombre] || ESTILOS.hiper;
    this.cielo.intensity = s.cielo; this.sol.intensity = s.sol; this.sol.castShadow = !s.sinSombras;
    this.render.toneMappingExposure = s.exposicion;
    // Los temas de dibujo van sin la curva cinematográfica, que apaga los colores; cambiarla obliga a recompilar los materiales
    const curva = s.vivo ? T.LinearToneMapping : T.ACESFilmicToneMapping, recompilar = this.render.toneMapping !== curva;
    this.render.toneMapping = curva;
    this.escena.traverse(o => { const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; ms.forEach(mt => { if (mt.envMapIntensity !== undefined) mt.envMapIntensity = s.entorno; if (recompilar) mt.needsUpdate = true; }); });
    const sue = s.suelos || { asfalto: 0x5A5E62, acera: 0xD4CFC4, cesped: 0x5A9A38 };
    Object.entries(sue).forEach(([k, c]) => this.suelos[k].color.setHex(c));
    const tm = this.terreno.material; tm.map = s.tetones ? this._tetones() : null; tm.color.setHex(s.tetones ? 0xffffff : s.terreno); tm.needsUpdate = true;
    this.obreros.geometry = s.mago ? this.GEO.obreroMago : s.amarillo ? this.GEO.obreroAmarillo : this.GEO.obrero;
    this.paredes.material[1].color.setHex(s.tierra[0]); this.fondo.material.color.setHex(s.tierra[1]);
    this.matFantasma.color.setHex(s.fantasma[0]);
    this.camara.fov = s.fov; this.camara.updateProjectionMatrix();
    this._obreroTam.setScalar(s.obrero || 1.5);
    this.obreros.material.emissive.setHex(s.brilloObrero || 0); this.obreros.material.emissiveIntensity = s.brilloObrero ? 0.85 : 0;
    this.ctrl.maxDistance = s.fov < 20 ? 2200 : 650;
    this.pintar();
    this.momento(this.mom);
    this.vista('aerea');
  }

  // Base de Lego: un tetón cada 1,6 m pintado en una textura que se repite por todo el suelo
  _tetones() {
    if (this._texTetones) return this._texTetones;
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
    x.fillStyle = '#4B9F4A'; x.fillRect(0, 0, 64, 64);
    x.fillStyle = 'rgba(0, 0, 0, 0.22)'; x.beginPath(); x.arc(35, 35, 19, 0, Math.PI * 2); x.fill();          // sombra
    x.fillStyle = '#58B157'; x.beginPath(); x.arc(32, 32, 19, 0, Math.PI * 2); x.fill();                      // tetón
    x.strokeStyle = 'rgba(255, 255, 255, 0.35)'; x.lineWidth = 2.5; x.beginPath(); x.arc(32, 32, 16, Math.PI * 0.95, Math.PI * 1.6); x.stroke();   // brillo
    const t = this._texTetones = new T.CanvasTexture(cv);
    t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 1.6, 1 / 1.6); t.anisotropy = 8;
    return t;
  }

  // La bruma empieza detrás del edificio, esté la cámara cerca o lejos (en pantallas altas y en Boceto se aleja mucho)
  // Los nombres de las calles están pintados en el suelo: se giran media vuelta para leerse siempre desde donde está la cámara
  _rotulos() {
    const c = this.camara.position;
    (this.rotulos || []).forEach(r => {
      const p = r.pl.position, alReves = (c.x - p.x) * -Math.sin(r.giro) + (c.z - p.z) * -Math.cos(r.giro) > 0;
      r.pl.rotation.z = r.giro + (alReves ? Math.PI : 0);
    });
  }
  _bruma() {
    const d = this.camara.position.distanceTo(this.ctrl.target), f = this.escena.fog;
    if (f) { const n = this.est.niebla; f.near = n ? d - 90 : d + 140; f.far = n ? d + 420 : d + 980; }
  }
  // Día, atardecer o noche
  momento(nombre) {
    const m = MOMENTOS[nombre] || MOMENTOS.dia, s = this.est;
    this.mom = nombre;
    this.sol.position.set(...m.sol); this.sol.color.setHex(s.colorSol ?? m.colorSol); this.sol.intensity = s.sol * m.factorSol;
    this.cielo.color.setHex((s.colorCielo ?? m.cielo)[0]); this.cielo.groundColor.setHex((s.colorCielo ?? m.cielo)[1]); this.cielo.intensity = s.cielo * m.factorCielo;
    this.render.toneMappingExposure = s.exposicion * m.exp;
    this.escena.fog.color.setHex(s.bruma ?? m.bruma);
    this.escena.traverse(o => { const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; ms.forEach(mt => { if (mt.envMapIntensity !== undefined) mt.envMapIntensity = s.entorno * m.entorno; }); });
    if (this.luces) this._obra(this._enObra);
    this.sucio = true;
  }
  // Encender o apagar el naranja de lo que está en obras
  resaltarAvance(si) { this.resaltar = si; this.pintar(); }

  pintar() {
    const sel = this.sel, est = this.est, ARISTA = new T.Color(est.arista), v = this.vals;
    const RELLENO = est.relleno != null ? new T.Color(est.relleno) : null;
    CAPS.forEach(cap => {
      const p = Math.max(0, Math.min(1, (v[cap.k] || 0) / 100));
      const foco = sel === cap.k, apagado = !!sel && !foco;
      this.piezas[cap.k].forEach(pz => {
        const f = pz.w > 0 ? Math.max(0, Math.min(1, (p - pz.ini) / pz.w)) : 0;
        const visible = pz.nivel <= this.corte, curso = f > 0 && f < 0.999;
        const mat = pz.relleno.material, vc = mat.vertexColors;
        const base = RELLENO || (est.paleta ? (pz.s.agua ? AGUA_DIBUJO : est.paleta[pz.ci % est.paleta.length]) : est.colorMaqueta ? pz.maqueta : pz.real);
        const rug = (mat.userData.rug ??= mat.roughness); mat.roughness = est.brillo ?? rug;
        const marca = curso && this.resaltar;
        mat.color.copy(marca ? DORADO : vc ? (RELLENO || BLANCO) : base);
        mat.emissive.copy(marca ? DORADO : pz.s.agua ? mat.emissive : NEGRO);
        mat.emissiveIntensity = marca ? 0.4 : pz.s.agua ? mat.emissiveIntensity : 0;
        const op = apagado ? 0.12 : (pz.s.agua ? 0.86 : cap.op ?? 1);
        mat.transparent = op < 1; mat.opacity = op; mat.depthWrite = op >= 0.5;
        if ((pz.s.t === 'box' || pz.s.t === 'prisma') && cap.inverso) {
          // Tierra que se retira: empieza llena y desaparece al vaciarse
          pz.relleno.visible = visible && f < 0.999;
          const t = pz.tam.clone(); t[pz.s.ax] *= Math.max(0.0001, 1 - f); pz.relleno.scale.copy(t);
          mat.color.copy(est.paleta ? pz.real : base); mat.emissiveIntensity = 0;   // la tierra sigue siendo tierra también en los temas de color mat.transparent = apagado; mat.opacity = apagado ? 0.15 : 1;
          if (pz.aristas) { pz.aristas.visible = visible && (curso || foco); pz.aristas.scale.copy(t); pz.aristas.material.color.copy(DORADO); pz.aristas.material.opacity = 1; }
        } else if (pz.s.t === 'box' || pz.s.t === 'prisma') {
          const ver = visible && (f > 0 || (foco && pz.s.lamina));
          pz.relleno.visible = ver;
          if (ver) {
            // En Lego la pieza crece a saltos de un tetón (1,6 m), como si se encajaran ladrillos
            let fv = f;
            if (est.tetones && f > 0 && f < 0.999) { const n = Math.max(1, Math.round(pz.tam[pz.s.ax] / 1.6)); fv = Math.ceil(f * n - 1e-6) / n; }
            const t = pz.tam.clone(); t[pz.s.ax] *= Math.max(0.0001, fv > 0 ? fv : 1);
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
          if (pz.tetones) pz.tetones.visible = !!est.tetones && ver && f >= 0.999;
        } else {
          const k = f > 0 ? Math.max(1, Math.round(f * pz.n)) : 0;
          pz.relleno.count = k; pz.relleno.visible = visible && k > 0;
          pz.fantasmaInst.visible = visible && k < pz.n && (foco || pz.s.fantasma !== false);
          pz.fantasmaInst.material.color.copy(foco ? DORADO : ARISTA);
          pz.fantasmaInst.material.opacity = foco ? 0.45 : apagado ? 0.04 : est.opInst ?? 0.08;
        }
      });
    });
    this.matFantasma.opacity = sel ? est.fantasma[1] / 2 : est.fantasma[1];
    this.plano.visible = !!this.plano.material.map && (!!est.plano || this.corte <= NIVELES.indexOf('S'));
    // Calle y elementos de obra
    const enObra = (v['MOVIMIENTO DE TIERRAS'] || 0) > 0 || (v['CIMENTACION'] || 0) > 0;
    this.calle.visible = !!est.calle; this.rejilla.visible = !!est.rejilla;
    if (this.mundos) {
      Object.entries(this.mundos).forEach(([k, m]) => { m.g.visible = k === est.mundo; });
      this.vecinos.visible = !est.mundo; this.arbolesCalle.forEach(a => { a.visible = !est.mundo; });
    }
    if (this.fx) { this.fx.nubes.visible = !!est.nubes; this.fx.escobas.visible = this.fx.destellos.visible = !!est.escobas; this.fx.colinas.visible = !!est.colinas; }
    this.gruas.forEach(g => { g.userData.quiere = enObra && (v['ESTRUCTURAS'] || 0) < 99.5 && !est.abstracto; });
    this.valla.userData.quiere = enObra && (v['URBANIZACION'] || 0) < 99.5 && !!est.calle;
    this._enObra = enObra;
    // Durante la reproducción la obra se recoloca unas 8 veces por segundo, no en cada fotograma
    const ahora = performance.now();
    if (!this.rodando || ahora - (this._obraT || 0) > 120) { this._obraT = ahora; this._obra(enObra); }
    this.sucio = true;
  }

  // ---------- Vida en la obra: obreros, excavadora, camión, coches y casetas ----------
  _animados() {
    const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: 0.7, ...extra });
    const grupo = (partes) => { const g = new T.Group(); partes.forEach(([w, h, d, x, y, z, c]) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), mat(c)); b.position.set(x, y, z); b.castShadow = true; g.add(b); }); this.escena.add(g); return g; };
    this.obreros = new T.InstancedMesh(this.GEO.obrero, mat(0xffffff, { vertexColors: true }), 60);
    this.obreros.castShadow = true; this.obreros.count = 0; this.obreros.frustumCulled = false; this.escena.add(this.obreros);
    this.puestos = [];
    // Excavadora: orugas, cuerpo, cabina y brazo articulado
    // Hormigonera con el bombo girando
    this.hormigonera = grupo([[2, 2.2, 2.4, 3.3, 1.5, 0, 0xF4F4F0], [6.8, 0.8, 2.5, 0.6, 0.45, 0, 0x1E1E1E], [1.9, 0.7, 2.3, 3.35, 2.2, 0, 0x2F3B44]]);
    const bombo = new T.Mesh(new T.CylinderGeometry(1.15, 0.7, 3.6, 16), mat(0xE24C3B));
    bombo.rotation.z = Math.PI / 2 - 0.25; bombo.position.set(-0.6, 2.35, 0); bombo.castShadow = true;
    const banda = new T.Mesh(new T.CylinderGeometry(1.17, 1.17, 0.35, 16), mat(0xF4F4F0)); banda.rotation.copy(bombo.rotation); banda.position.copy(bombo.position);
    const ejeBombo = new T.Group(); ejeBombo.add(bombo, banda); this.hormigonera.add(ejeBombo); this.hormigonera.userData.bombo = ejeBombo;
    this.hormigonera.position.copy(P(45, 0, 71.5)); this.hormigonera.rotation.y = Math.PI;
    // Chispas de soldadura
    this.chispas = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(36 * 3), 3)),
      new T.PointsMaterial({ color: 0xFFC35A, size: 0.45, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false }));
    this.chispas.frustumCulled = false; this.escena.add(this.chispas);
    // Andamios en las fachadas en obras
    this.andamios = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat(0x9AA2A8, { metalness: 0.5, roughness: 0.45 }), 3000);
    this.andamios.count = 0; this.andamios.frustumCulled = false; this.andamios.castShadow = true; this.escena.add(this.andamios);
    // Luces de noche: ventanas encendidas al azar y farolas
    const ventanas = [];
    PLANTAS.slice(1).forEach(p => fachada(p).forEach((mo, i) => {
      if (mo.tipo === 'grafito' || mo.tipo === 'ciego' || ((i * 37 + p.y * 13) % 10) > 4) return;
      const alto = mo.tipo === 'terraza' ? 2.1 : 1.6;
      ventanas.push([mo.x + mo.n[0] * 0.24, p.y + (mo.tipo === 'terraza' ? 1.25 : 1.45), mo.z + mo.n[1] * 0.24, mo.tipo === 'terraza' ? mo.ancho * 0.74 : 1.42, alto, 0.02, mo.rot]);
    }));
    this.luces = this._instancias(this.escena, new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: 0xFFCF85, fog: false }), ventanas);
    this.luces.castShadow = false;
    this.farolasLuz = this._instancias(this.escena, new T.SphereGeometry(0.32, 10, 8), new T.MeshBasicMaterial({ color: 0xFFE3A8, fog: false }),
      ENTORNO.farolas.map(([x, z]) => { const r = x < 0 ? 0 : x > 77 ? Math.PI : z > 77 ? Math.PI / 2 : -Math.PI / 2; return [x + Math.cos(r) * 1.1, 5.78, z - Math.sin(r) * 1.1, 1, 0.6, 1, 0]; }));
    this.farolasLuz.castShadow = false;
    // Ondas: lámina de agua que se mueve sobre cada vaso cuando la piscina está llena
    this.ondas = [PISCINA.recreo, PISCINA.infantil].map((r, i) => {
      const w = r[1] - r[0], d = r[3] - r[2], geo = new T.PlaneGeometry(w, d, i ? 14 : 28, i ? 14 : 40);
      geo.rotateX(-Math.PI / 2);
      const malla = new T.Mesh(geo, new T.MeshStandardMaterial({ color: 0x8BE3F5, transparent: true, opacity: 0.42, roughness: 0.04, metalness: 0.35, flatShading: true, depthWrite: false }));
      malla.position.copy(P((r[0] + r[1]) / 2, -0.1, (r[2] + r[3]) / 2)); malla.visible = false;
      malla.userData.base = Float32Array.from(geo.attributes.position.array);
      this.escena.add(malla); return malla;
    });
    // Portales: marquesina grafito, puerta de vidrio y número, en la fachada exterior junto a cada núcleo
    const numero = n => {
      const cv = document.createElement('canvas'); cv.width = cv.height = 128;
      const cx = cv.getContext('2d');
      cx.fillStyle = '#4E7A32'; cx.beginPath(); cx.arc(64, 64, 58, 0, Math.PI * 2); cx.fill();
      cx.strokeStyle = '#ffffff'; cx.lineWidth = 6; cx.stroke();
      cx.fillStyle = '#ffffff'; cx.font = 'bold 72px -apple-system, Helvetica, sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(String(n), 64, 70);
      const tx = new T.CanvasTexture(cv); tx.encoding = T.sRGBEncoding; return tx;
    };
    this.portales = new T.Group();
    [[2, 59, 'w'], [2, 29.4, 'w'], [29.7, 1.5, 'n'], [60.4, 1.5, 'n'], [77, 37.9, 'e'], [77, 64, 'e']].forEach(([x, z, lado], i) => {
      const g = new T.Group(), rot = { n: 0, w: Math.PI / 2, e: -Math.PI / 2 }[lado];
      const pieza = (w, h, d, px, py, pz, color, extra = {}) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), mat(color, extra)); b.position.set(px, py, pz); b.castShadow = true; g.add(b); };
      pieza(4.2, 0.22, 1.8, 0, 3.05, -0.9, 0x2D3034);                               // marquesina
      pieza(2.4, 2.7, 0.1, 0, 1.35, -0.06, 0x4F6577, { roughness: 0.08, metalness: 0.4, transparent: true, opacity: 0.8 });   // puerta de vidrio
      pieza(2.7, 2.9, 0.06, 0, 1.45, -0.02, 0x24272A);                              // marco
      const cartel = new T.Sprite(new T.SpriteMaterial({ map: numero(i + 1), depthWrite: false }));
      cartel.scale.set(1.6, 1.6, 1); cartel.position.set(0, 4.4, -0.9); g.add(cartel);
      g.position.copy(P(x, 0, z)); g.rotation.y = rot; this.portales.add(g);
    });
    this.escena.add(this.portales);
    // Etiquetas flotantes sobre lo que está en obras
    this.capaEtiquetas = document.createElement('div'); this.capaEtiquetas.className = 'etiquetas';
    this.lienzo.parentElement.appendChild(this.capaEtiquetas);
    this.etiquetas = [];
    this.excavadora = grupo([[3.4, 0.8, 2.6, 0, 0.4, 0, 0x2A2A2A], [2.8, 1.2, 2.3, 0, 1.4, 0, 0xF2B705], [1.2, 1.2, 1.1, -0.6, 2.6, 0.55, 0x2F3B44], [1.2, 0.9, 2.2, -1.2, 1.5, 0, 0xD9A000]]);
    const brazo = new T.Group(); brazo.position.set(1.2, 2.0, -0.3);
    [[3.6, 0.38, 0.38, 1.8, 0, 0, 0xF2B705], [0.38, 2.2, 0.34, 3.6, -1.0, 0, 0xF2B705], [0.9, 0.7, 1.0, 3.8, -2.2, 0, 0x3A3A3A]].forEach(([w, h, d, x, y, z, c]) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), mat(c)); b.position.set(x, y, z); b.castShadow = true; brazo.add(b); });
    this.excavadora.add(brazo); this.excavadora.userData.brazo = brazo;
    // Camión de obra
    this.camion = grupo([[2, 2.1, 2.4, 3.2, 1.45, 0, 0xE2412F], [4.8, 1.5, 2.5, -0.6, 1.55, 0, 0x9C9C9C], [6.6, 0.8, 2.5, 0.4, 0.45, 0, 0x1E1E1E], [1.9, 0.7, 2.3, 3.25, 2.1, 0, 0x2F3B44]]);
    // Casetas de obra junto a la entrada
    this.casetas = new T.Group();
    [[0xF4F4F0, 0], [0x2F6FB0, 1], [0xF4F4F0, 2]].forEach(([c, i]) => { const b = new T.Mesh(new T.BoxGeometry(6, 2.6, 2.4), mat(c)); b.position.copy(P(31 + i * 0.1, 1.3 + (i === 2 ? 2.6 : 0), 70.5 - (i === 2 ? 0 : i * 2.6))); b.castShadow = true; this.casetas.add(b); });
    this.escena.add(this.casetas);
    // Coches que circulan alrededor de la manzana
    this.trafico = new T.InstancedMesh(this.GEO.coche, mat(0xffffff, { vertexColors: true, roughness: 0.35, metalness: 0.3 }), 4);
    ['#FFFFFF', '#2F5D8A', '#B23A30', '#8A9095'].forEach((c, i) => this.trafico.setColorAt(i, new T.Color(c)));
    this.trafico.castShadow = true; this.trafico.frustumCulled = false; this.escena.add(this.trafico);
    this.recorrido = recorridoTrafico(ENTORNO.rotonda);
    this._acopio(mat);
    this._efectos();
    this._m = new T.Matrix4(); this._q = new T.Quaternion(); this._eje = new T.Vector3(0, 1, 0); this._uno = new T.Vector3(1, 1, 1); this._obreroTam = new T.Vector3(1.5, 1.5, 1.5);   // un poco más grandes que la realidad para verlos en el móvil
  }

  // Material de obra junto a las casetas: palés de ladrillo, sacos, ferralla, contenedores, aseos, conos y el cartel
  _acopio(mat) {
    const p = [], c = (w, h, d, x, y, z, hex) => p.push(caja(w, h, d, x - C, y, z - C, hex));
    [[38, 68], [40, 68.2], [38.2, 70.2], [42.2, 70], [44.4, 68.4]].forEach(([x, z], i) => {            // palés de ladrillo
      c(1.3, 0.14, 1.1, x, 0.07, z, '#B98A52'); c(1.15, 0.5, 0.95, x, 0.4, z, '#C2573B'); if (i % 2 === 0) c(1.15, 0.5, 0.95, x, 0.92, z, '#B14B32');
    });
    for (let i = 0; i < 6; i++) c(0.7, 0.2, 0.45, 46.5 + (i % 2) * 0.75, 0.1 + Math.floor(i / 2) * 0.2, 70.6, '#D6D2C8');   // sacos de cemento
    for (let i = 0; i < 5; i++) c(7, 0.1, 0.1, 49, 0.08 + (i % 2) * 0.1, 66.2 + i * 0.16, '#7A4A2B');                        // ferralla
    c(6, 2.6, 2.4, 20, 1.3, 70.5, '#2E8B57'); c(6.05, 0.1, 2.45, 20, 2.62, 70.5, '#256F46');                                 // contenedor verde
    c(6, 2.6, 2.4, 13.4, 1.3, 70.5, '#D9822B'); c(6.05, 0.1, 2.45, 13.4, 2.62, 70.5, '#B56A1F');                             // contenedor naranja
    c(3.4, 1.3, 1.9, 54, 0.65, 70.6, '#E0B000'); c(3.1, 0.3, 1.6, 54, 1.25, 70.6, '#8C8475');                                // cuba de escombros
    [[26.2, 66.4], [27.7, 66.4]].forEach(([x, z]) => { c(1.2, 2.2, 1.2, x, 1.1, z, '#2F7FD1'); c(1.3, 0.12, 1.3, x, 2.26, z, '#F4F4F0'); });   // aseos portátiles
    c(0.14, 3.4, 0.14, 33, 1.7, 74.6, '#8C8C8C'); c(0.14, 3.4, 0.14, 37, 1.7, 74.6, '#8C8C8C'); c(4.6, 2.2, 0.12, 35, 2.5, 74.6, '#FFFFFF'); c(4.6, 0.5, 0.14, 35, 3.35, 74.6, '#5F7A3B');   // cartel de obra
    for (let i = 0; i < 9; i++) p.push(teñir(new T.ConeGeometry(0.24, 0.62, 8).translate(30 + i * 1.9 - C, 0.31, 73.4 - C), i % 2 ? '#FF6A13' : '#FF8A3D'));   // conos
    for (let i = 0; i < 4; i++) c(0.5, 0.5, 0.5, 34.5 + i * 0.6, 0.25, 66.3, i % 2 ? '#9AA2A8' : '#C9CED2');                 // bloques de hormigón
    this.acopio = new T.Mesh(unir(p), mat(0xffffff, { vertexColors: true, roughness: 0.75 }));
    this.acopio.castShadow = true; this.acopio.receiveShadow = true; this.acopio.visible = false; this.escena.add(this.acopio);
  }

  // Efectos propios de cada estilo: nubes (Simpson y Lego); colinas con castillo, escobas y chispas (Magia)
  _efectos() {
    const fx = this.fx = {}, mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: 0.8, ...extra });
    // Nubes de algodón alrededor
    fx.nubes = new T.Group();
    const nube = unir([[0, 0, 0, 5], [4.5, 0.6, 1, 3.8], [-4.4, 0.2, -0.6, 3.6], [1.5, 2.4, -0.5, 3.2], [-1.8, 1.8, 1.4, 2.8]].map(([x, y, z, r]) => new T.IcosahedronGeometry(r, 1).translate(x, y, z)));
    const matNube = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true });
    for (let i = 0; i < 9; i++) { const m = new T.Mesh(nube, matNube); const e = 0.8 + (i % 4) * 0.25; m.scale.set(e, e * 0.7, e); m.userData = { r: 95 + (i * 23) % 60, y: 14 + (i * 11) % 34, f: i * 0.7, v: 0.012 + (i % 3) * 0.004 }; fx.nubes.add(m); }
    // Colinas alrededor y, en la más alta, un castillo con torres y tejados de punta; la luna detrás
    fx.colinas = new T.Group();
    const matColina = mat(0x2F4A2E, { roughness: 1, flatShading: true });
    [[-190, -200, 110, 34], [70, -250, 150, 52], [260, -120, 120, 38], [270, 190, 130, 34], [-60, 270, 140, 40], [-270, 90, 120, 36], [-260, -60, 100, 30]].forEach(([x, z, r, h]) => {
      const c = new T.Mesh(new T.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), matColina);
      c.scale.set(r, h, r * 0.8); c.position.set(x, -2, z); c.receiveShadow = true; fx.colinas.add(c);
    });
    const piedra = mat(0x4A4458, { roughness: 0.95 }), tejado = mat(0x2B2440, { roughness: 0.7 }), ventana = new T.MeshBasicMaterial({ color: 0xFFC46B, fog: false });
    const castillo = new T.Group();
    const torre = (x, z, r, h) => {
      const t = new T.Mesh(new T.CylinderGeometry(r, r * 1.08, h, 12), piedra); t.position.set(x, h / 2, z); castillo.add(t);
      const p = new T.Mesh(new T.ConeGeometry(r * 1.35, h * 0.55, 12), tejado); p.position.set(x, h + h * 0.27, z); castillo.add(p);
      for (let k = 0; k < 3; k++) { const v = new T.Mesh(new T.BoxGeometry(r * 0.35, r * 0.6, 0.2), ventana); v.position.set(x, h * (0.45 + k * 0.17), z + r * 1.02); castillo.add(v); }
    };
    const nave = new T.Mesh(new T.BoxGeometry(44, 20, 16), piedra); nave.position.set(0, 10, 0); castillo.add(nave);
    const tejadoNave = new T.Mesh(new T.ConeGeometry(17, 14, 4), tejado); tejadoNave.rotation.y = Math.PI / 4; tejadoNave.scale.set(1.85, 1, 0.68); tejadoNave.position.set(0, 27, 0); castillo.add(tejadoNave);
    [[-26, 0, 6, 46], [26, 0, 6, 40], [-10, -14, 4.5, 56], [12, 12, 5, 34], [0, -2, 3.5, 70]].forEach(a => torre(...a));
    castillo.position.set(70, 46, -250); fx.colinas.add(castillo);
    const luna = new T.Mesh(new T.SphereGeometry(30, 24, 16), new T.MeshBasicMaterial({ color: 0xFFF3C4, fog: false }));
    luna.position.set(-380, 260, -900); fx.colinas.add(luna);
    // Gente volando en escoba: palo, ramas, túnica, cabeza, sombrero de punta y capa; dan vueltas, se inclinan en las curvas y suben y bajan
    fx.escobas = new T.Group();
    const madera = mat(0x7A4E2A), paja = mat(0xD9B25A, { roughness: 1 }), piel = mat(0xE7B994), pelo = [0x3A2414, 0xC9772E, 0x1C1C1C, 0xE8C46A];
    const tunicas = [0x2B2D42, 0x5B2333, 0x1F4E3D, 0x2E3A87, 0x4A2B5E, 0x3A3A3A];
    for (let i = 0; i < 8; i++) {
      const g = new T.Group(), tunica = mat(tunicas[i % tunicas.length]);
      const palo = new T.Mesh(new T.CylinderGeometry(0.07, 0.09, 3.6, 6), madera); palo.rotation.z = Math.PI / 2; g.add(palo);
      const ramas = new T.Mesh(new T.ConeGeometry(0.45, 1.2, 8), paja); ramas.rotation.z = Math.PI / 2; ramas.position.x = -2.2; g.add(ramas);
      const cuerpo = new T.Mesh(new T.ConeGeometry(0.42, 1.25, 8), tunica); cuerpo.position.set(-0.2, 0.62, 0); cuerpo.rotation.z = -0.35; g.add(cuerpo);
      const cabeza = new T.Mesh(new T.SphereGeometry(0.24, 10, 8), piel); cabeza.position.set(0.02, 1.38, 0); g.add(cabeza);
      const melena = new T.Mesh(new T.SphereGeometry(0.26, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(pelo[i % pelo.length])); melena.position.copy(cabeza.position); melena.position.x -= 0.03; g.add(melena);
      if (i % 3 !== 2) { const gorro = new T.Mesh(new T.ConeGeometry(0.3, 0.8, 10), tunica); gorro.position.set(-0.05, 1.82, 0); gorro.rotation.z = 0.35; g.add(gorro); }
      const capa = new T.Mesh(new T.PlaneGeometry(1.3, 0.9), mat(tunicas[(i + 2) % tunicas.length], { side: T.DoubleSide })); capa.position.set(-0.85, 0.75, 0); capa.rotation.z = -1.15; g.add(capa);
      g.traverse(o => { o.castShadow = true; });
      g.scale.setScalar(2.6);
      g.userData = { r: 34 + (i * 13) % 52, y: 20 + (i * 7) % 26, f: i * 0.8, v: (i % 2 ? -1 : 1) * (0.2 + (i % 3) * 0.05), capa };
      fx.escobas.add(g);
    }
    // Chispas doradas que flotan y suben despacio
    const N = 500, pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 220; pos[i * 3 + 1] = Math.random() * 70; pos[i * 3 + 2] = (Math.random() - 0.5) * 220; }
    fx.destellos = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(pos, 3)),
      new T.PointsMaterial({ color: 0xFFD27A, size: 0.9, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    fx.destellos.frustumCulled = false;
    Object.values(fx).forEach(o => { o.visible = false; this.escena.add(o); });
    // Mundos propios de Simpson, Lego y Magia
    this.mundos = crearMundos();
    Object.values(this.mundos).forEach(m => { m.g.visible = false; this.escena.add(m.g); });
    this.GEO.obreroMago = obreroMago();
    this._fx(0);
  }
  _fx(t) {
    const fx = this.fx;
    if (this.mundos && this.est.mundo) animarMundos(this.mundos, this.est.mundo, t, this.puestos);
    const orbita = (o, bamboleo) => { const u = o.userData, a = u.f + t * u.v; o.position.set(Math.cos(a) * u.r, u.y + Math.sin(t * 0.5 + u.f) * bamboleo, Math.sin(a) * u.r); return a; };
    if (fx.nubes.visible) fx.nubes.children.forEach(o => orbita(o, 0.8));
    if (fx.escobas.visible) fx.escobas.children.forEach(o => {
      const a = orbita(o, 3.5), u = o.userData, s = Math.sign(u.v);
      // Mira hacia donde va (tangente a la vuelta), se inclina hacia dentro y la capa ondea
      o.rotation.set(0, -a - s * Math.PI / 2, 0);
      o.rotateX(0.32 * s); o.rotateZ(Math.cos(t * 0.5 + u.f) * 0.12);
      u.capa.rotation.y = Math.sin(t * 7 + u.f) * 0.35;
    });
    if (fx.destellos.visible) {
      const p = fx.destellos.geometry.attributes.position, a = p.array, dt = Math.min(0.05, Math.max(0, t - (this._tChispa ?? t))); this._tChispa = t;
      for (let i = 0; i < a.length; i += 3) { a[i + 1] += (1.2 + (i % 5) * 0.4) * dt; a[i] += Math.sin(t * 0.7 + i) * dt * 0.8; if (a[i + 1] > 72) a[i + 1] = 0; }
      p.needsUpdate = true;
      fx.destellos.material.opacity = 0.6 + 0.25 * Math.sin(t * 2.3);
    }
  }

  // Coloca obreros y maquinaria donde se está trabajando ahora (piezas a medio hacer)
  _obra(enObra) {
    if (!this.obreros) return;
    let capActual = null;
    const puestos = [], v = this.vals, add = (x, y, z, rango, n = 3) => { for (let i = 0; i < n && puestos.length < 60; i++) puestos.push({ x: x + (i - 1) * 1.6, y, z: z + ((i * 7) % 5 - 2) * 0.6, rango, fase: puestos.length * 1.7, cap: capActual }); };
    let frente = null;
    CAPS.forEach(cap => {
      const p = (v[cap.k] || 0) / 100;
      if (p <= 0 || p >= 1 || cap.g === 'trans') return;
      capActual = cap.k;
      this.piezas[cap.k].forEach(pz => {
        const f = pz.w > 0 ? (p - pz.ini) / pz.w : 0;
        if (f <= 0 || f >= 1 || pz.s.lamina || pz.nivel > this.corte) return;
        if (pz.s.t === 'inst') {
          const it = pz.s.items[Math.max(0, Math.round(f * pz.n) - 1)];
          add(it[0] - C, pz.s.geo === 'cil' ? 0 : it[1] - it[4] / 2, it[2] - C, 1.5, 2);
        } else {
          const pos = pz.relleno.position, t = pz.relleno.scale;
          if (cap.inverso) { frente = [pos.x + t.x + 3, pos.z + t.z / 2]; add(frente[0] + 3, -4.9, frente[1], 2.5, 3); }
          else add(pos.x + t.x * 0.5, pos.y + t.y, pos.z + t.z * 0.5, Math.min(4, Math.max(t.x, t.z) * 0.3), cap.g === 'ext' ? 2 : 3);
        }
      });
    });
    if (enObra && puestos.length < 4) add(40 - C, 0, 36 - C, 2, 3);
    // Cuadrilla junto al acopio y las casetas mientras dura el arranque de la obra
    const arranque = enObra && (v['ESTRUCTURAS'] || 0) < 30;
    if (arranque) { capActual = null; add(41 - C, 0, 66.5 - C, 2.2, 3); add(24 - C, 0, 67 - C, 1.6, 2); add(52 - C, 0, 69 - C, 1.2, 2); }
    this.acopio.userData.quiere = arranque && !this.est.abstracto;   // si no hay frente claro, un corrillo en el patio
    this.puestos = this.est.abstracto ? [] : puestos;
    if (reducido) this.obreros.count = this.puestos.length;
    this.excavadora.userData.quiere = !!frente && !this.est.abstracto;
    if (frente) this._frente = frente;
    const tierras = (v['MOVIMIENTO DE TIERRAS'] || 0) < 100 || (v['CIMENTACION'] || 0) < 100;
    this.camion.userData.quiere = enObra && tierras && !!this.est.calle;
    this.casetas.userData.quiere = enObra && (v['URBANIZACION'] || 0) < 99.5 && !!this.est.calle;
    this.trafico.visible = !!this.est.calle;
    const hormigon = ['CIMENTACION', 'ESTRUCTURAS'].some(k => (v[k] || 0) > 0 && (v[k] || 0) < 100);
    this.hormigonera.userData.quiere = hormigon && !!this.est.calle;
    // Andamios: rodean las alas cuya fachada (albañilería o paneles) está a medias, hasta la planta en curso
    const andamios = [], m = new T.Matrix4(), q = new T.Quaternion(), eje = new T.Vector3(0, 1, 0);
    const conAndamio = new Map();
    ['ALBAÑILERIA', 'PREFABRICADOS'].forEach(k => {
      const p = (v[k] || 0) / 100; if (p <= 0 || p >= 1) return;
      this.piezas[k].forEach(pz => {
        const f = pz.w > 0 ? (p - pz.ini) / pz.w : 0;
        if (f <= 0 || f >= 1) return;
        const planta = PLANTAS.find(pl => pl.id === pz.s.nivel); if (!planta) return;
        const polys = pz.s.poly ? [pz.s.poly] : Object.values(planta.alas);
        polys.forEach(poly => { const clave = poly.join(); conAndamio.set(clave, { poly, alto: Math.max(conAndamio.get(clave)?.alto || 0, planta.y + planta.h + 1) }); });
      });
    });
    if (!this.est.abstracto) conAndamio.forEach(({ poly, alto }) => {
      const contorno = desplazar(poly, 1.3);
      contorno.forEach((a, i) => {
        const b = contorno[(i + 1) % contorno.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), rot = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
        const n = Math.max(1, Math.round(L / 2.4));
        for (let j = 0; j <= n; j++) { const u = j / n; andamios.push([a[0] + (b[0] - a[0]) * u, alto / 2, a[1] + (b[1] - a[1]) * u, 0.07, alto, 0.07, 0]); }
        for (let y = 1; y < alto; y += 2) andamios.push([(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, L, 0.06, 0.06, rot], [(a[0] + b[0]) / 2, y - 0.05, (a[1] + b[1]) / 2, L, 0.04, 0.5, rot]);
      });
    });
    andamios.slice(0, 3000).forEach((it, i) => { q.setFromAxisAngle(eje, it[6]); m.compose(P(it[0], it[1], it[2]), q, new T.Vector3(it[3], it[4], it[5])); this.andamios.setMatrixAt(i, m); });
    this._andQ = Math.min(3000, andamios.length); this.andamios.count = reducido ? this._andQ : Math.min(this._andQ, Math.floor(this._andN || 0)); this.andamios.instanceMatrix.needsUpdate = true;
    // Chispas: junto a los obreros que trabajan en altura (estructura, cerrajería)
    this.soldadores = ['ESTRUCTURAS', 'CERRAJERIA'].some(k => (v[k] || 0) > 0 && (v[k] || 0) < 100) ? this.puestos.filter(o => o.y > 0.3).slice(0, 12) : [];
    this.chispas.visible = this.soldadores.length > 0;
    // Noche: ventanas encendidas cuando la fachada tiene vidrios; farolas siempre
    // Ondas: cuando el agua de la piscina está llena
    const aguas = this.piezas['PISCINA'].filter(pz => pz.s.agua);
    const llena = aguas.length && aguas.every(pz => pz.relleno.visible && pz.relleno.scale.y >= pz.tam.y * 0.99);
    this.ondas.forEach(o => { o.visible = !!llena && !this.est.abstracto; });
    // Portales: cuando la planta baja tiene cerramiento y carpintería
    this.portales.visible = (v['ALBAÑILERIA'] || 0) >= 20 && (v['CARPINTERIA EXTERIOR'] || 0) >= 10 && this.corte >= NIVELES.indexOf('PB');
    const noche = this.mom === 'noche';
    this.luces.visible = (noche || !!this.est.lucesSiempre) && (v['VIDRIERIA Y TRANSLUCIDOS'] || 0) >= 99 && !this.est.abstracto;
    this.farolasLuz.visible = (noche || !!this.est.lucesSiempre) && !!this.est.calle;
    // Etiquetas: hasta 4 capítulos en obras, encima de su tajo
    const vistos = new Set(), nuevas = [];
    this.puestos.forEach(o => { if (o.cap && !vistos.has(o.cap) && nuevas.length < 3) { vistos.add(o.cap); nuevas.push({ k: o.cap, pos: new T.Vector3(o.x, o.y + 3, o.z) }); } });
    this.etiquetas.forEach(e => e.el.remove());
    this.etiquetas = nuevas.map(e => {
      const el = document.createElement('button'); el.type = 'button'; el.className = 'etiqueta';
      const pc = (v[e.k] || 0).toLocaleString('es-ES', { maximumFractionDigits: 0 });
      el.innerHTML = `<i></i><b>${pc}%</b>`; el.setAttribute('aria-label', `${POR_CLAVE[e.k].n}: ${pc} %. Ver la ficha`); el.title = POR_CLAVE[e.k].n;
      el.addEventListener('click', () => this.alSeleccionar(e.k));
      this.capaEtiquetas.appendChild(el); return { ...e, el };
    });
  }

  _mover(t) {
    const m = this._m, q = this._q, eje = this._eje;
    this._fx(t);
    if (this.hormigonera.visible) this.hormigonera.userData.bombo.rotation.x = t * 1.6;
    this.ondas.forEach((o, k) => {
      if (!o.visible) return;
      const pos = o.geometry.attributes.position, base = o.userData.base;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3], z = base[i * 3 + 2];
        pos.array[i * 3 + 1] = Math.sin(x * 1.1 + t * 1.8 + k) * 0.035 + Math.sin(z * 1.6 - t * 1.4) * 0.03 + Math.sin((x + z) * 2.3 + t * 2.6) * 0.012;
      }
      pos.needsUpdate = true; o.geometry.computeVertexNormals();
    });
    if (this.chispas.visible) {
      const pos = this.chispas.geometry.attributes.position;
      for (let i = 0; i < 36; i++) {
        const o = this.soldadores[i % this.soldadores.length], on = Math.sin(t * 23 + i * 7.3) > 0.2;
        pos.setXYZ(i, o.x + Math.sin(t * 0.45 + o.fase) * o.rango + 0.4 + Math.sin(i * 12.9 + t * 9) * 0.3, on ? o.y + 0.9 + Math.abs(Math.sin(i * 3.1 + t * 11)) * 0.6 : -99, o.z + Math.cos(i * 5.3 + t * 8) * 0.3);
      }
      pos.needsUpdate = true;
    }
    if (this.etiquetas.length) {
      const caja = this.lienzo.getBoundingClientRect(), v3 = new T.Vector3();
      this.etiquetas.forEach(e => {
        v3.copy(e.pos).project(this.camara);
        const px = (v3.x + 1) / 2 * caja.width, py = (1 - v3.y) / 2 * caja.height;
        // Fuera de cuadro o detrás de los botones de la maqueta (franja superior e inferior): se oculta
        const [mArr, mAba] = this.margen || [58, 56];
        const fuera = v3.z > 1 || px < 24 || px > caja.width - 56 || py < mArr || py > caja.height - mAba;
        e.el.style.display = fuera ? 'none' : '';
        if (!fuera) e.el.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -100%)`;
      });
    }
    // Obreros: van y vienen por su tajo, con un leve balanceo al andar
    const dt = Math.min(0.1, Math.max(0, t - (this._tMover ?? t))); this._tMover = t;
    const nOb = this.puestos.length, antesOb = Math.floor(this._obN || 0);
    this._obN = nOb > (this._obN || 0) ? Math.min(nOb, (this._obN || 0) + dt * 9) : nOb;   // llegan de uno en uno
    const vivos = Math.floor(this._obN), acerca = 1 - Math.exp(-dt * 2.6), pos = this._obPos || (this._obPos = []), meta = this._v3 || (this._v3 = new T.Vector3());
    this.obreros.count = vivos;
    for (let i = 0; i < vivos; i++) {
      const o = this.puestos[i], s = Math.sin(t * 0.45 + o.fase), dir = Math.cos(t * 0.45 + o.fase);
      const c = pos[i] || (pos[i] = new T.Vector3());
      if (i >= antesOb) c.copy(P(39 + (i % 5) * 0.9, 0, 72.5 + (i % 3) * 0.8));   // salen de las casetas
      meta.set(o.x + s * o.rango, o.y, o.z);
      const dx = meta.x - c.x, dz = meta.z - c.z, lejos = dx * dx + dz * dz > 6;
      c.lerp(meta, acerca);
      q.setFromAxisAngle(eje, lejos ? Math.atan2(dx, dz) : dir > 0 ? Math.PI / 2 : -Math.PI / 2);
      meta.copy(c); meta.y += Math.abs(Math.sin(t * (lejos ? 9 : 5) + o.fase)) * 0.09;
      m.compose(meta, q, this._obreroTam);
      this.obreros.setMatrixAt(i, m);
    }
    if (this.puestos.length) this.obreros.instanceMatrix.needsUpdate = true;
    // Grúas: la pluma gira despacio y la carga sube y baja
    this.gruas.forEach((g, i) => {
      if (!g.visible) return;
      g.rotation.y = g.userData.giro + Math.sin(t * 0.12 + i * 2) * 0.9 * (g.userData.pres ?? 1);
      const y = 26 + Math.sin(t * 0.35 + i) * 9, alto = 44 - y;
      g.userData.carga.position.y = y; g.userData.cable.position.y = y + alto / 2; g.userData.cable.scale.y = alto / 20;
    });
    // Excavadora: gira el cuerpo y cava con el brazo
    if (this.excavadora.visible) {
      this.excavadora.rotation.y = Math.sin(t * 0.4) * 0.9;
      this.excavadora.userData.brazo.rotation.z = -0.25 + Math.sin(t * 1.3) * 0.35;
    }
    // Camión: recorre la calle sur y entra por la rampa
    {
      // Entra por el extremo de la calle cuando hace falta y se va al terminar su pasada
      const cam = this.camion, ud = cam.userData;
      if (ud.quiere && !cam.visible) { cam.visible = true; ud.t0 = t; }
      const u = ((t - (ud.t0 || 0)) * (this.rodando ? 0.11 : 0.04)) % 1;
      if (!ud.quiere && cam.visible && u < (ud.u ?? 0)) cam.visible = false;
      ud.u = u;
    }
    if (this.camion.visible) {
      const u = this.camion.userData.u, x = -60 + u * 120;      // calzada sur de la avenida, hacia el este
      this.camion.position.copy(P(x, 0, 97.8)); this.camion.rotation.y = 0;
    }
    // Tráfico: cuatro coches dando la vuelta a la manzana y pasando por la rotonda
    if (this.trafico.visible) {
      const { pts, acum, total } = this.recorrido;
      for (let i = 0; i < 4; i++) {
        const d = ((t * 7 + i * total / 4) % total + total) % total;
        let k = 1; while (k < acum.length - 1 && acum[k] < d) k++;
        const [x0, z0] = pts[k - 1], [x1, z1] = pts[k], u = (d - acum[k - 1]) / Math.max(0.001, acum[k] - acum[k - 1]);
        q.setFromAxisAngle(eje, Math.atan2(-(z1 - z0), x1 - x0));
        m.compose(P(x0 + (x1 - x0) * u, 0, z0 + (z1 - z0) * u), q, this._uno); this.trafico.setMatrixAt(i, m);
      }
      this.trafico.instanceMatrix.needsUpdate = true;
    }
  }

  // ---------- Cámara ----------
  vista(nombre, animar = true) {
    const v = VISTAS[nombre]; if (!v) return;
    const iso = (this.est?.fov ?? 34) < 20 ? 0.32 / Math.tan((this.est.fov) * Math.PI / 360) : 1;   // teleobjetivo: casi isométrico
    const dist = iso * (nombre === 'aerea' || nombre === 'planta' ? Math.max(1, Math.min(2.7, 1.15 / this.camara.aspect)) : 1);
    const pos = new T.Vector3(...v.pos).multiplyScalar(dist), obj = new T.Vector3(...v.obj);
    const p0 = this.camara.position.clone(), o0 = this.ctrl.target.clone();
    this.ctrl.autoRotate = false;
    this.vistaActual = nombre;
    this._anima(t => {
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      this.camara.position.lerpVectors(p0, pos, e); this.ctrl.target.lerpVectors(o0, obj, e);
      this.sucio = true;
    }, animar && !reducido ? 1100 : 0, performance.now(), 'camara');
  }

  // Vuelta completa alrededor del edificio en dur ms; termina en la vista aérea
  orbitar(dur, vueltas = 1) {
    if (reducido || !dur) { this.vista('aerea'); return; }
    const v = VISTAS.aerea, dist = Math.max(1, Math.min(2.7, 1.15 / this.camara.aspect)) * ((this.est?.fov ?? 34) < 20 ? 0.32 / Math.tan((this.est.fov) * Math.PI / 360) : 1);
    const fin = new T.Vector3(...v.pos).multiplyScalar(dist), obj = new T.Vector3(...v.obj);
    const radio = Math.hypot(fin.x - obj.x, fin.z - obj.z) * 0.92, alto = fin.y * 0.8, a0 = Math.atan2(fin.z - obj.z, fin.x - obj.x);
    const p0 = this.camara.position.clone(), o0 = this.ctrl.target.clone();
    this.ctrl.autoRotate = false; this.vistaActual = 'aerea';
    this._anima(t => {
      const e = t < 0.08 ? t / 0.08 : 1, a = a0 - Math.PI * 2 * vueltas * Math.pow(1 - t, 1.6);   // acaba siempre en la vista aérea, venga de donde venga
      const altura = alto + Math.sin(t * Math.PI) * 18;
      const deseo = new T.Vector3(obj.x + Math.cos(a) * radio, altura, obj.z + Math.sin(a) * radio);
      this.camara.position.lerpVectors(p0, deseo, e); this.ctrl.target.lerpVectors(o0, obj, e);
      if (t >= 1) this.camara.position.copy(fin);
      this.sucio = true;
    }, dur, performance.now(), 'camara');
  }
  // Lleva la cámara a las piezas de un capítulo
  // Mi casa: un volumen naranja en tu portal y tu planta, con una chincheta encima. Con «ver», la cámara va hasta él.
  marcarCasa(portal, planta = 1, ver = false, pts = null) {
    if (this._casa) { this.escena.remove(this._casa); this._casa.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); this._casa = null; }
    this.sucio = true;
    if (!portal || !NUCLEOS[portal - 1]) return;
    const pl = PLANTAS[planta] || PLANTAS[1], g = new T.Group(), naranja = 0xFF7A1A;
    // Con el contorno del piso se marca ese piso exacto; sin él, la zona del portal
    const [x, z] = pts?.length ? [pts.reduce((t, p) => t + p[0], 0) / pts.length, pts.reduce((t, p) => t + p[1], 0) / pts.length] : NUCLEOS[portal - 1];
    let geo;
    if (pts?.length) {
      geo = new T.ExtrudeGeometry(new T.Shape(pts.map(([px, pz]) => new T.Vector2(px - x, -(pz - z)))), { depth: pl.h - 0.12, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2); geo.translate(0, -(pl.h - 0.12) / 2, 0);
    } else geo = new T.BoxGeometry(13.4, pl.h - 0.12, 13.4);
    const caja = new T.Mesh(geo, new T.MeshBasicMaterial({ color: naranja, transparent: true, opacity: 0.5, depthWrite: false }));
    caja.position.copy(P(x, pl.y + pl.h / 2, z)); caja.renderOrder = 6; g.add(caja);
    const borde = new T.LineSegments(new T.EdgesGeometry(geo), new T.LineBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.9 }));
    borde.position.copy(caja.position); borde.renderOrder = 7; g.add(borde);
    const asta = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, YCUB + 6 - (pl.y + pl.h), 6), new T.MeshBasicMaterial({ color: naranja }));
    asta.position.copy(P(x, (YCUB + 6 + pl.y + pl.h) / 2, z)); g.add(asta);
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const cx = cv.getContext('2d');
    cx.fillStyle = '#FF7A1A'; cx.beginPath(); cx.arc(64, 64, 56, 0, Math.PI * 2); cx.fill();
    cx.strokeStyle = '#fff'; cx.lineWidth = 7; cx.stroke();
    cx.lineWidth = 8; cx.lineJoin = 'round'; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(36, 66); cx.lineTo(64, 40); cx.lineTo(92, 66); cx.moveTo(44, 62); cx.lineTo(44, 90); cx.lineTo(84, 90); cx.lineTo(84, 62); cx.stroke();
    const tx = new T.CanvasTexture(cv); tx.encoding = T.sRGBEncoding;
    const chincheta = new T.Sprite(new T.SpriteMaterial({ map: tx, depthTest: false })); chincheta.scale.set(5.4, 5.4, 1); chincheta.position.copy(P(x, YCUB + 8, z)); chincheta.renderOrder = 8; g.add(chincheta);
    g.userData.caja = caja; this._casa = g; this.escena.add(g);
    if (!ver) return;
    const centro = caja.position.clone(), fuera = new T.Vector3(centro.x, 0, centro.z).normalize();
    // Distancia según el objetivo: que quepan unos 70 m alrededor del piso, sea cual sea el estilo de cámara
    const lejos = 35 / Math.tan((this.camara.fov * Math.PI) / 360) / Math.min(1, this.camara.aspect * 1.6);
    const dir = fuera.clone().add(new T.Vector3(fuera.z * 0.35, 0.85, -fuera.x * 0.35)).normalize();
    const pos = centro.clone().addScaledVector(dir, lejos);
    const p0 = this.camara.position.clone(), o0 = this.ctrl.target.clone();
    this.ctrl.autoRotate = false; this.vistaActual = 'foco';
    this._anima(t => { const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; this.camara.position.lerpVectors(p0, pos, e); this.ctrl.target.lerpVectors(o0, centro, e); this.sucio = true; },
      reducido ? 0 : 1300, performance.now(), 'camara');
  }
  enfocar(k) {
    const caja = new T.Box3(), pt = new T.Vector3();
    (this.piezas[k] || []).forEach(pz => {
      const s = pz.s;
      if (s.t === 'box') { caja.expandByPoint(P(...s.a)); caja.expandByPoint(P(...s.b)); }
      else if (s.t === 'prisma') s.poly.forEach(([x, z]) => { caja.expandByPoint(P(x, s.y0, z)); caja.expandByPoint(P(x, s.y1, z)); });
      else s.items.forEach(it => caja.expandByPoint(pt.copy(P(it[0], it[1], it[2]))));
    });
    if (caja.isEmpty()) return;
    const centro = caja.getCenter(new T.Vector3()), tam = caja.getSize(new T.Vector3()).length();
    const dir = new T.Vector3(-0.55, 0.62, 0.56).normalize(), dist = Math.max(28, Math.min(180, tam * 0.9));
    const pos = centro.clone().addScaledVector(dir, dist); pos.y = Math.max(pos.y, 6);
    const p0 = this.camara.position.clone(), o0 = this.ctrl.target.clone();
    this.ctrl.autoRotate = false; this.vistaActual = 'foco';
    this._anima(t => { const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; this.camara.position.lerpVectors(p0, pos, e); this.ctrl.target.lerpVectors(o0, centro, e); this.sucio = true; },
      reducido ? 0 : 1200, performance.now(), 'camara');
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
    // Doble toque: acercarse al punto tocado
    this.lienzo.addEventListener('dblclick', ev => {
      const r = this.lienzo.getBoundingClientRect();
      ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ptr, this.camara);
      const hit = ray.intersectObjects(this.escena.children, true).find(h => h.object.visible && h.object.type !== 'LineSegments');
      if (!hit) return;
      const p0 = this.camara.position.clone(), o0 = this.ctrl.target.clone(), obj = hit.point.clone();
      const pos = obj.clone().add(p0.clone().sub(obj).multiplyScalar(0.45)); pos.y = Math.max(pos.y, 2);
      this.ctrl.autoRotate = false; this.vistaActual = 'foco';
      this._anima(t => { const e = 1 - Math.pow(1 - t, 3); this.camara.position.lerpVectors(p0, pos, e); this.ctrl.target.lerpVectors(o0, obj, e); this.sucio = true; }, reducido ? 0 : 700, performance.now(), 'camara');
    });
  }
  _parado(si) {
    clearTimeout(this._espera);
    if (!si || reducido) { this.ctrl.autoRotate = false; return; }
    // Solo gira sola desde la vista aérea
    this._espera = setTimeout(() => { if (this.vistaActual === 'aerea') { this.ctrl.autoRotate = true; this.ctrl.autoRotateSpeed = 0.3; } }, 8000);
  }
  // Entrada orgánica de lo de obra: la valla se levanta, las casetas se montan, las grúas se izan una tras otra,
  // la excavadora y la hormigonera llegan rodando y el andamio se arma tramo a tramo.
  _presencia(dt) {
    const paso = (o, seg, puede = true) => {
      const u = o.userData, q = !!u.quiere;
      let p = u.pres ?? 0;
      if (reducido) p = q ? 1 : 0;
      else if (q) { if (puede) p = Math.min(1, p + dt / seg); }
      else p = Math.max(0, p - dt / (seg * 0.45));
      u.pres = p; o.visible = p > 0.001;
      return 1 - Math.pow(1 - p, 3);
    };
    this.valla.scale.y = Math.max(0.001, paso(this.valla, 0.7));
    const montada = (this.valla.userData.pres || 0) > 0.5 || !this.valla.userData.quiere;
    this.casetas.scale.y = Math.max(0.001, paso(this.casetas, 0.8, montada));
    this.acopio.scale.y = Math.max(0.001, paso(this.acopio, 0.8, montada));
    this.gruas.forEach((g, i) => {
      const e = paso(g, 1.5, montada && (i === 0 || (this.gruas[i - 1].userData.pres || 0) > 0.75));
      g.scale.set(1, Math.max(0.001, e), 1);
    });
    const h = this.hormigonera, hb = h.userData.base || (h.userData.base = h.position.clone());
    const eh = paso(h, 1.1, montada); h.position.set(hb.x, hb.y, hb.z + (1 - eh) * 24);
    const x = this.excavadora, antes = x.visible, ex = paso(x, 0.9, montada);
    if (x.visible && this._frente) {
      if (!antes) x.position.copy(P(41, 0, 76));   // entra por la puerta de obra y baja al tajo
      const k = reducido ? 1 : 1 - Math.exp(-dt * 2.2);
      x.position.x += (this._frente[0] - x.position.x) * k; x.position.y += (-4.9 - x.position.y) * k; x.position.z += (this._frente[1] - x.position.z) * k;
      x.scale.setScalar(0.55 + 0.45 * ex);
    }
    if (reducido) this.camion.visible = !!this.camion.userData.quiere;
    const q = this._andQ || 0;
    this._andN = q > (this._andN || 0) ? Math.min(q, (this._andN || 0) + dt * Math.max(260, q / 1.1)) : q;
    if (!reducido) this.andamios.count = Math.floor(this._andN);
  }
  // Deja lo de obra en su sitio sin transición (para empezar el play con la parcela limpia)
  asentar() {
    [this.valla, this.casetas, this.acopio, this.hormigonera, this.excavadora, ...this.gruas].forEach(o => { o.userData.pres = o.userData.quiere ? 1 : 0; });
    this.camion.visible = false; this._obN = 0; this._andN = this._andQ || 0;
    this._presencia(0); this.sucio = true;
  }
  rodaje(si) { this.rodando = si; if (!si) this.pintar(); }
  // Deja la maqueta quieta un momento para que las animaciones de la interfaz tengan todo el fotograma
  pausa(ms) { this._hasta = Math.max(this._hasta || 0, performance.now() + ms); }
  _anima(fn, dur, t0, id) {
    this.animaciones.forEach(a => { if (a.id === id) this.animaciones.delete(a); });
    if (!dur) { fn(1); return; }
    this.animaciones.add({ fn, dur, t0, id });
  }
  _bucle(ahora) {
    requestAnimationFrame(this._bucle);
    if (document.hidden) return;
    if (ahora < (this._hasta || 0)) { this._tPres = ahora; return; }
    this.animaciones.forEach(a => {
      const t = Math.min(1, (ahora - a.t0) / a.dur); a.fn(t);
      if (t >= 1) this.animaciones.delete(a);
    });
    if (this._casa && !reducido) { this._casa.userData.caja.material.opacity = 0.58 + 0.16 * Math.sin(ahora / 520); this.sucio = true; }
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
    this._presencia(Math.min(0.1, Math.max(0, (ahora - (this._tPres ?? ahora)) / 1000))); this._tPres = ahora;
    if (!reducido) this._mover(ahora / 1000);
    const cambio = this.ctrl.update();
    if (this.camara.position.y < 1.2) this.camara.position.y = 1.2;
    if (this.sucio || cambio || this.ctrl.autoRotate || this.animaciones.size || !reducido) {
      this.render.render(this.escena, this.camara);
      this.sucio = false;
    }
  }
}
