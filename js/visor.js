// Visor 3D: maqueta de la promoción que se colorea con el avance de cada capítulo.
// Usa THREE y THREE.OrbitControls (vendor/, cargados como scripts clásicos antes de la app).
import { C, PARCELA, NIVELES, CAPS } from './modelo.js';

const T = window.THREE;
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DORADO = new T.Color('#FF7A1A');
const ARISTA = new T.Color('#6F786C');
const P = (x, y, z) => new T.Vector3(x - C, y, z - C);

// Estilos de maqueta para elegir (prueba). Cada uno cambia luz, suelo, trazos, fantasma y algunos colores.
export const ESTILOS = {
  maqueta:    { nombre: 'Maqueta', luzCielo: 0.62, luzSol: 0.85, terreno: 0xC9C3B1, tierra: [0xA88F68, 0xB49B74], arista: '#6F786C', opArista: 0.42, opAristaHecho: 0.42, fantasma: [0xffffff, 0.06], fov: 36 },
  realista:   { nombre: 'Realista', luzCielo: 0.55, luzSol: 1.15, terreno: 0x9DB87A, tierra: [0x9C7F57, 0xAA8B60], arista: '#9AA39C', opArista: 0.3, opAristaHecho: 0, fantasma: [0xE9EEF2, 0.16], fov: 32,
    colores: { 'ALBAÑILERIA': '#FBFBF8', 'ESTRUCTURAS': '#D3D0C9', 'CARPINTERIA EXTERIOR': '#2E3134', 'VIDRIERIA Y TRANSLUCIDOS': '#7FB7D6', 'CUBIERTAS': '#8E969A', 'PREFABRICADOS': '#F1EFEA', 'URBANIZACION': '#D9D2C2', 'CERRAJERIA': '#2E3134' } },
  plano:      { nombre: 'Plano', luzCielo: 0.9, luzSol: 0.35, terreno: 0x0E2747, tierra: [0x163A63, 0x123156], arista: '#CFE2FF', opArista: 0.5, opAristaHecho: 0.7, fantasma: [0x6EA8FF, 0.05], fov: 36, sinSombras: true },
  isometrico: { nombre: 'Isométrico', luzCielo: 0.75, luzSol: 0.8, terreno: 0xF3D9B8, tierra: [0xE0A872, 0xE9B47E], arista: '#B08A6A', opArista: 0.35, opAristaHecho: 0.2, fantasma: [0xffffff, 0.12], fov: 11 },
};

const VISTAS = {
  aerea:  { pos: [78, 92, 112], obj: [0, -2, 4] },
  patio:  { pos: [2, 10, 34],   obj: [-2, 4, -12] },
  calle:  { pos: [70, 5, 86],   obj: [4, 7, 8] },
  planta: { pos: [0, 150, 0.01], obj: [0, 0, 0] },
};

export class Visor {
  constructor(lienzo, { alSeleccionar } = {}) {
    this.lienzo = lienzo;
    this.alSeleccionar = alSeleccionar || (() => {});
    this.vals = {};
    this.sel = null;
    this.corte = NIVELES.length - 1;
    this.sucio = true;
    this.animaciones = new Set();

    const movil = Math.min(screen.width, screen.height) < 600;
    const r = this.render = new T.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio, movil ? 2 : 1.75));
    r.outputEncoding = T.sRGBEncoding;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;

    const e = this.escena = new T.Scene();
    this.camara = new T.PerspectiveCamera(36, 1, 0.5, 1200);
    this.ctrl = new T.OrbitControls(this.camara, lienzo);
    Object.assign(this.ctrl, { enableDamping: true, dampingFactor: 0.09, maxPolarAngle: Math.PI * 0.6, minDistance: 14, maxDistance: 300, rotateSpeed: 0.7, zoomSpeed: 0.9, panSpeed: 0.8 });
    this.ctrl.addEventListener('change', () => { this.sucio = true; });
    this.ctrl.addEventListener('start', () => this._parado(false));
    this.ctrl.addEventListener('end', () => this._parado(true));

    this.est = ESTILOS.maqueta;
    this.cielo = new T.HemisphereLight(0xfff8ec, 0xa89c84, 0.62); e.add(this.cielo);
    const sol = this.sol = new T.DirectionalLight(0xfff0d8, 0.85);
    sol.position.set(-55, 95, 45); sol.castShadow = true;
    sol.shadow.mapSize.set(movil ? 1024 : 2048, movil ? 1024 : 2048);
    Object.assign(sol.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 260 });
    sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.04;
    e.add(sol);

    // Terreno de arena con la planta baja dibujada; se vuelve translúcido para ver lo enterrado.
    // El terreno tiene un hueco con la forma de la parcela: dentro se ve la obra bajo rasante.
    const forma = new T.Shape(); forma.absarc(0, 0, 150, 0, Math.PI * 2, false);
    forma.holes.push(new T.Path(PARCELA.map(([x, z]) => new T.Vector2(x - C, -(z - C))).reverse()));
    this.terreno = new T.Mesh(new T.ShapeGeometry(forma, 48), new T.MeshLambertMaterial({ color: 0xC9C3B1 }));
    this.terreno.rotation.x = -Math.PI / 2; this.terreno.receiveShadow = true; e.add(this.terreno);
    // Foso de la parcela: fondo y paredes de tierra hasta la cota de excavación (se ve al vaciar).
    const paredes = new T.Mesh(new T.ExtrudeGeometry(new T.Shape(PARCELA.map(([x, z]) => new T.Vector2(x - C, z - C))), { depth: 4.9, bevelEnabled: false }),
      [new T.MeshBasicMaterial({ visible: false }), new T.MeshLambertMaterial({ color: 0xA88F68, side: T.DoubleSide })]);
    paredes.rotation.x = Math.PI / 2; paredes.receiveShadow = true; e.add(paredes); this.paredes = paredes;
    const fondo = new T.Mesh(new T.ShapeGeometry(new T.Shape(PARCELA.map(([x, z]) => new T.Vector2(x - C, -(z - C))))), new T.MeshLambertMaterial({ color: 0xB49B74 }));
    fondo.rotation.x = -Math.PI / 2; fondo.position.y = -4.9; fondo.receiveShadow = true; e.add(fondo); this.fondo = fondo;
    // El plano multiplica: deja las líneas de la planta baja sin velar lo que hay debajo.
    this.plano = new T.Mesh(new T.PlaneGeometry(78.55, 78.55), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: T.MultiplyBlending, premultipliedAlpha: true }));
    this.plano.rotation.x = -Math.PI / 2; this.plano.position.set(-0.55 + 78.55 / 2 - C, 0.02, -0.55 + 78.55 / 2 - C);
    this.plano.receiveShadow = true; this.plano.visible = false; e.add(this.plano);
    new T.TextureLoader().load('plano_pb.jpg', t => { t.encoding = T.sRGBEncoding; t.anisotropy = 4; this.plano.material.map = t; this.plano.material.needsUpdate = true; this.plano.visible = true; this.sucio = true; });
    const linde = new T.LineLoop(new T.BufferGeometry().setFromPoints(PARCELA.map(([x, z]) => P(x, 0.06, z))), new T.LineBasicMaterial({ color: 0x6E7B4F }));
    e.add(linde);

    this._construir();
    this._toque();
    this.vista('aerea', false);
    new ResizeObserver(() => this.ajustar()).observe(lienzo.parentElement);
    this.ajustar();
    this._bucle = this._bucle.bind(this);
    requestAnimationFrame(this._bucle);
    this._parado(true);
  }

  _construir() {
    const caja = new T.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5);
    const aristas = new T.EdgesGeometry(caja);
    const GEO = { caja: new T.BoxGeometry(1, 1, 1), cil: new T.CylinderGeometry(0.5, 0.5, 1, 10), ico: new T.IcosahedronGeometry(0.5, 1) };
    this.matFantasma = new T.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, depthWrite: false });
    this.clicables = [];
    this.piezas = {};
    const m = new T.Matrix4(), q = new T.Quaternion();
    CAPS.forEach(cap => {
      const specs = cap.p(), color = new T.Color(cap.c);
      const total = specs.reduce((s, x) => s + (x.w ?? 1), 0);
      let acum = 0;
      this.piezas[cap.k] = specs.map(s => {
        const w = (s.w ?? 1) / (total || 1), pz = { cap, s, ini: acum, w, nivel: NIVELES.indexOf(s.nivel || 'PB'), color: s.color ? new T.Color(s.color) : color };
        acum += w;
        const opBase = cap.op ?? 1;
        const mat = new T.MeshLambertMaterial({ color: pz.color, transparent: opBase < 1, opacity: opBase, emissive: 0x000000 });
        if (s.t === 'box') {
          pz.tam = new T.Vector3(s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]);
          const pos = P(s.a[0], s.a[1], s.a[2]);
          pz.relleno = new T.Mesh(caja, mat); pz.relleno.position.copy(pos);
          pz.relleno.castShadow = !!cap.sombra; pz.relleno.receiveShadow = true;
          pz.relleno.userData.cap = cap.k; this.escena.add(pz.relleno); this.clicables.push(pz.relleno);
          if (!s.lamina) {
            pz.aristas = new T.LineSegments(aristas, new T.LineBasicMaterial({ color: ARISTA, transparent: true, opacity: 0.3 }));
            pz.aristas.position.copy(pos); pz.aristas.scale.copy(pz.tam); this.escena.add(pz.aristas);
          }
          if (cap.k === 'ALBAÑILERIA') {
            pz.fantasma = new T.Mesh(caja, this.matFantasma); pz.fantasma.position.copy(pos); pz.fantasma.scale.copy(pz.tam);
            pz.fantasma.userData.cap = cap.k; this.escena.add(pz.fantasma); this.clicables.push(pz.fantasma);
          }
        } else {
          pz.n = s.items.length;
          pz.relleno = new T.InstancedMesh(GEO[s.geo], mat, pz.n);
          pz.relleno.castShadow = cap.k === 'ESTRUCTURAS' || cap.k === 'JARDINERIA'; pz.relleno.receiveShadow = true;
          pz.fantasmaInst = new T.InstancedMesh(GEO[s.geo], new T.MeshBasicMaterial({ color: ARISTA, transparent: true, opacity: 0.16, depthWrite: false }), pz.n);
          s.items.forEach((it, i) => { m.compose(P(it[0], it[1], it[2]), q, new T.Vector3(it[3], it[4], it[5])); pz.relleno.setMatrixAt(i, m); pz.fantasmaInst.setMatrixAt(i, m); });
          pz.relleno.userData.cap = pz.fantasmaInst.userData.cap = cap.k;
          this.escena.add(pz.relleno, pz.fantasmaInst); this.clicables.push(pz.relleno, pz.fantasmaInst);
        }
        return pz;
      });
    });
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
  estilo(nombre) {
    const s = this.est = ESTILOS[nombre] || ESTILOS.maqueta;
    this.cielo.intensity = s.luzCielo; this.sol.intensity = s.luzSol;
    this.sol.castShadow = !s.sinSombras;
    this.terreno.material.color.setHex(s.terreno);
    this.paredes.material[1].color.setHex(s.tierra[0]); this.fondo.material.color.setHex(s.tierra[1]);
    this.matFantasma.color.setHex(s.fantasma[0]);
    this.camara.fov = s.fov; this.camara.updateProjectionMatrix();
    this.ctrl.maxDistance = s.fov < 20 ? 1200 : 300;
    this.pintar();
    this.vista('aerea');
  }
  cortar(nivel) {
    this.corte = NIVELES.indexOf(nivel);
    this.pintar();
  }

  pintar() {
    const sel = this.sel, est = this.est, ARISTA = new T.Color(est.arista);
    CAPS.forEach(cap => {
      const propio = est.colores?.[cap.k] ? new T.Color(est.colores[cap.k]) : null;
      const p = Math.max(0, Math.min(1, (this.vals[cap.k] || 0) / 100));
      const foco = sel === cap.k, apagado = !!sel && !foco;
      const opBase = cap.op ?? 1;
      this.piezas[cap.k].forEach(pz => {
        const f = pz.w > 0 ? Math.max(0, Math.min(1, (p - pz.ini) / pz.w)) : 0;
        const visible = pz.nivel <= this.corte, curso = f > 0 && f < 0.999;
        const mat = pz.relleno.material;
        const base = pz.s.color || !propio ? pz.color : propio;
        mat.color.copy(curso ? DORADO : base);
        mat.emissive.copy(curso ? DORADO : new T.Color(0));
        mat.emissiveIntensity = curso ? 0.4 : 0;
        const op = apagado ? 0.12 : opBase;
        mat.transparent = op < 1; mat.opacity = op; mat.depthWrite = op >= 0.5;
        if (pz.s.t === 'box' && cap.inverso) {
          // Tierra que se retira: empieza llena y desaparece al vaciarse.
          pz.relleno.visible = visible && f < 0.999;
          const t = pz.tam.clone(); t[pz.s.ax] *= Math.max(0.0001, 1 - f); pz.relleno.scale.copy(t);
          mat.color.copy(base); mat.emissiveIntensity = 0; mat.transparent = apagado; mat.opacity = apagado ? 0.15 : 1;
          if (pz.aristas) { pz.aristas.visible = visible && (curso || foco); pz.aristas.scale.copy(t); pz.aristas.material.color.copy(DORADO); pz.aristas.material.opacity = 1; }
        } else if (pz.s.t === 'box') {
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
          pz.fantasmaInst.material.opacity = foco ? 0.45 : apagado ? 0.04 : 0.16;
        }
      });
    });
    this.matFantasma.opacity = sel ? est.fantasma[1] / 2 : est.fantasma[1];
    this.plano.visible = !!this.plano.material.map && this.corte > NIVELES.indexOf('S');
    this.sucio = true;
  }

  // ---------- Cámara ----------
  vista(nombre, animar = true) {
    const v = VISTAS[nombre]; if (!v) return;
    const iso = (this.est?.fov ?? 36) < 20 ? 3.3 : 1;   // teleobjetivo: casi isométrico
    const dist = iso * (nombre === 'aerea' || nombre === 'planta' ? Math.max(1, Math.min(1.6, 1.15 / this.camara.aspect)) : 1);
    const pos = new T.Vector3(...v.pos).multiplyScalar(dist), obj = new T.Vector3(...v.obj);
    const p0 = this.camara.position.clone(), o0 = this.ctrl.target.clone();
    this.ctrl.autoRotate = false;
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
    this._espera = setTimeout(() => { this.ctrl.autoRotate = true; this.ctrl.autoRotateSpeed = 0.35; }, 7000);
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
    // Latido suave de lo que está en curso
    if (!reducido) {
      const pulso = 0.32 + 0.2 * Math.sin(ahora / 420);
      CAPS.forEach(c => this.piezas[c.k].forEach(pz => { if (pz.relleno.material.emissiveIntensity > 0) pz.relleno.material.emissiveIntensity = pulso; }));
    }
    const cambio = this.ctrl.update();
    if (this.sucio || cambio || this.ctrl.autoRotate || this.animaciones.size || !reducido) {
      this.render.render(this.escena, this.camara);
      this.sucio = false;
    }
  }
}
