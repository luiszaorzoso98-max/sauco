// Mapa 3D de Mi barrio: la ortofoto real (PNOA, IGN) como suelo y cada parcela levantada encima como un volumen.
// Se mueve como un mapa: un dedo arrastra, dos dedos acercan, giran e inclinan. Coordenadas en metros desde Sauco (x este, z sur).
const T = window.THREE;
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const oscuro = matchMedia('(prefers-color-scheme: dark)');
const ORTO = (z, x, y) => `https://www.ign.es/wmts/pnoa-ma?layer=OI.OrthoimageCoverage&style=default&tilematrixset=GoogleMapsCompatible&Service=WMTS&Request=GetTile&Version=1.0.0&Format=image/jpeg&TileMatrix=${z}&TileCol=${x}&TileRow=${y}`;
const ALTO = 1.7;   // los edificios se exageran un poco para que se lean desde lejos
const COLOR = { viv: 0xEFE6D2, obra: 0xFFA62B, fin: 0x86BE4C, equ: 0x4F84E0, com: 0xE0457F, ind: 0xA9A2CC, ver: 0x7FC75A, yo: 0xFF6A13, metro: 0xD8342B };
const generico = n => /^(Equipamiento|Parque Industrial|Dotacional|Oficinas \d|Zona Verde|Rotonda|Via Pecuaria|Plano|Antena)/.test(n);
const centro = e => e.xy || [e.p.reduce((a, p) => a + p[0], 0) / e.p.length, e.p.reduce((a, p) => a + p[1], 0) / e.p.length];
const suave = u => 1 - (1 - u) ** 4;

export class Mapa3D {
  constructor(caja, { origen, alElegir, rotulo }) {
    this.caja = caja; this.alElegir = alElegir; this.rotulo = rotulo; this.origen = origen;
    this.kx = 111320 * Math.cos(origen.lat * Math.PI / 180); this.ky = 110950;
    this.lienzo = caja.querySelector('canvas'); this.capa = caja.querySelector('.ba-rotulos');
    this.render = new T.WebGLRenderer({ canvas: this.lienzo, antialias: true, powerPreference: 'high-performance' });
    this.render.outputEncoding = T.sRGBEncoding; this.render.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    this.escena = new T.Scene();
    this.camara = new T.PerspectiveCamera(36, 1, 20, 40000);
    this.escena.add(new T.HemisphereLight(0xffffff, 0x8a8572, 0.95));
    const sol = new T.DirectionalLight(0xfff4e0, 0.75); sol.position.set(-0.5, 1, 0.45); this.escena.add(sol);
    this.suelo = new T.Group(); this.cosas = new T.Group(); this.escena.add(this.suelo, this.cosas);
    this.ctrl = new T.MapControls(this.camara, this.lienzo);
    Object.assign(this.ctrl, { enableDamping: true, dampingFactor: 0.11, minDistance: 150, maxDistance: 9500, maxPolarAngle: 1.36, zoomSpeed: 1.1, rotateSpeed: 0.55 });
    this.rayo = new T.Raycaster(); this.mallas = []; this.rotulos = []; this.sel = null; this.filtro = 'todo'; this.vuelo = null; this.borde = [-4000, -3000, 2500, 1500];
    this._paso = this._paso.bind(this);
    this.tema(); oscuro.addEventListener('change', () => this.tema());
    this.vista({ x: 0, z: 0, dist: 5200, polar: 0.25, giro: 0 });
    this._gestos();
    new ResizeObserver(() => this._medir()).observe(caja);
    new IntersectionObserver(([e]) => { this.visible = e.isIntersecting; if (this.visible) this._tic(); }).observe(caja);
  }
  tema() {
    const c = new T.Color(oscuro.matches ? 0x1B2026 : 0xD5DEE4);
    this.escena.background = c; this.escena.fog = new T.Fog(c, 3000, 12000); this.sucio = true;
  }
  _medir() {
    const r = this.caja.getBoundingClientRect(); if (!r.width) return;
    this.w = r.width; this.h = r.height;
    this.render.setSize(r.width, r.height, false); this.camara.aspect = r.width / r.height; this.camara.updateProjectionMatrix(); this.sucio = true;
  }

  // ---------- Suelo: teselas de la ortofoto, primero todo el barrio y después, más fina, la zona de Sauco ----------
  _teselas(z, [x0, y0, x1, y1], alto) {
    const n = 2 ** z, { lat, lon } = this.origen;
    const tx = l => Math.floor((l + 180) / 360 * n), ty = l => Math.floor((1 - Math.asinh(Math.tan(l * Math.PI / 180)) / Math.PI) / 2 * n);
    const lonDe = x => x / n * 360 - 180, latDe = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) * 180 / Math.PI;
    const a = tx(lon + x0 / this.kx), b = tx(lon + x1 / this.kx), c = ty(lat - y0 / this.ky), d = ty(lat - y1 / this.ky);
    const lista = [];
    for (let x = a; x <= b; x++) for (let y = c; y <= d; y++) {
      const mx0 = (lonDe(x) - lon) * this.kx, mx1 = (lonDe(x + 1) - lon) * this.kx, my0 = (lat - latDe(y)) * this.ky, my1 = (lat - latDe(y + 1)) * this.ky;
      lista.push({ x, y, cx: (mx0 + mx1) / 2, cy: (my0 + my1) / 2, w: mx1 - mx0, h: my1 - my0 });
    }
    lista.sort((p, q) => Math.hypot(p.cx, p.cy) - Math.hypot(q.cx, q.cy));
    const cargador = this.cargador || (this.cargador = new T.TextureLoader().setCrossOrigin('anonymous'));
    lista.forEach(t => {
      const geo = new T.PlaneGeometry(t.w, t.h).rotateX(-Math.PI / 2);
      const mat = new T.MeshBasicMaterial({ color: 0xffffff, polygonOffset: alto > 0, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const m = new T.Mesh(geo, mat); m.position.set(t.cx, alto, t.cy); m.visible = false; this.suelo.add(m);
      cargador.load(ORTO(z, t.x, t.y), tex => { tex.encoding = T.sRGBEncoding; tex.anisotropy = 4; mat.map = tex; mat.needsUpdate = true; m.visible = true; this.sucio = true; }, undefined, () => {});
    });
  }

  // ---------- Parcelas y puntos ----------
  datos(E, borde) {
    this.E = E; this.borde = borde;
    if (!this.conSuelo) {
      this.conSuelo = true;
      const base = new T.Mesh(new T.PlaneGeometry(60000, 60000).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xCFC8B6 })); base.position.y = -2; this.suelo.add(base);
      this._teselas(15, [borde[0] - 900, borde[1] - 900, borde[2] + 900, borde[3] + 900], 0);
      this._teselas(17, [-650, -650, 650, 650], 1.2);
    }
    this.cosas.clear(); this.mallas = []; this.capa.innerHTML = ''; this.rotulos = []; this.sel = null;
    const mats = {}, mat = (k, color, op = 1) => mats[k] || (mats[k] = [
      new T.MeshLambertMaterial({ color, transparent: op < 1, opacity: op }),
      new T.MeshLambertMaterial({ color, transparent: true, opacity: 0.1, depthWrite: false })]);
    const borde3 = new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 });
    E.forEach((e, i) => {
      if (e.c === 'via') return;
      if (e.c === 'eta') {
        const pts = [...e.p, e.p[0]].map(p => new T.Vector3(p[0], 3, p[1]));
        const l = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineDashedMaterial({ color: 0xffffff, dashSize: 26, gapSize: 18, transparent: true, opacity: 0.8 }));
        l.computeLineDistances(); this.cosas.add(l);
        this._rotulo(e, 'eta', 30); return;
      }
      if (e.p) {
        const reserva = generico(e.n), clave = e.yo ? 'yo' : e.c === 'viv' ? (e.s === 'Finalizada' ? 'fin' : e.s ? 'obra' : 'viv') : e.c;
        const alto = (e.c === 'ver' ? 2 : reserva ? 3 : { yo: 26, fin: 24, obra: 13, viv: 3.5, equ: 10, com: 9, ind: 11 }[clave]) * ALTO;
        const forma = new T.Shape(e.p.map(p => new T.Vector2(p[0], -p[1])));
        const geo = new T.ExtrudeGeometry(forma, { depth: alto, bevelEnabled: false }).rotateX(-Math.PI / 2);
        const op = e.c === 'ver' ? 0.5 : reserva ? 0.45 : clave === 'viv' ? 0.72 : 1;
        const par = mat(clave + (reserva ? 'r' : ''), COLOR[clave], op);
        const m = new T.Mesh(geo, par[0]);
        m.userData = { i, c: e.c, yo: !!e.yo, mats: par, alto };
        if (e.c !== 'ver' && !reserva) { const l = new T.LineSegments(new T.EdgesGeometry(geo, 30), borde3); m.add(l); m.userData.borde = l; }
        this.cosas.add(m); this.mallas.push(m);
      } else {
        const metro = /^Metro/.test(e.n), g = new T.Group(), alto = 34;
        const palo = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, alto, 6), new T.MeshBasicMaterial({ color: 0xffffff })); palo.position.y = alto / 2;
        const chapa = new T.Sprite(new T.SpriteMaterial({ map: this._chapa(metro ? COLOR.metro : COLOR[e.c] || COLOR.com, metro ? 'M' : ''), sizeAttenuation: false, depthTest: false }));
        chapa.scale.setScalar(metro ? 0.05 : 0.04); chapa.position.y = alto; chapa.renderOrder = 5;
        g.add(palo, chapa); g.position.set(e.xy[0], 0, e.xy[1]);
        chapa.userData = { i, c: e.c, punto: true }; this.cosas.add(g); this.mallas.push(chapa);
      }
      if (e.yo) this._yo(e);
      else if (this.rotulo(e)) this._rotulo(e, 'sitio', e.p ? 22 : 46);
    });
    this.filtrar(this.filtro); this.sucio = true;
  }
  _chapa(color, letra) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 96; const x = cv.getContext('2d');
    x.beginPath(); x.arc(48, 48, 36, 0, 7); x.fillStyle = '#fff'; x.fill();
    x.beginPath(); x.arc(48, 48, 27, 0, 7); x.fillStyle = '#' + new T.Color(color).getHexString(); x.fill();
    if (letra) { x.fillStyle = '#fff'; x.font = '700 34px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(letra, 48, 50); }
    const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; return t;
  }
  // Sauco: un faro sobre la parcela para encontrarla siempre
  _yo(e) {
    const [x, z] = centro(e);
    this.onda = new T.Mesh(new T.RingGeometry(0.82, 1, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: COLOR.yo, transparent: true, depthWrite: false }));
    this.onda.position.set(x, 2.5, z); this.cosas.add(this.onda);
    this._rotulo({ ...e, corto: 'Sauco' }, 'yo', 26 * ALTO + 14);
  }
  _rotulo(e, clase, alto) {
    const [x, z] = centro(e), el = document.createElement('span');
    el.className = `ba-rot3 ${clase} c-${e.c}`; el.textContent = e.corto || this.rotulo(e) || e.n; this.capa.appendChild(el);
    this.rotulos.push({ el, pos: new T.Vector3(x, alto, z), clase, c: e.c });
  }

  _vivo(u) { return this.filtro === 'todo' || u.c === this.filtro || u.yo; }
  filtrar(f) {
    this.filtro = f;
    this.mallas.forEach(m => {
      const u = m.userData, si = this._vivo(u);
      if (u.punto) { m.parent.visible = si; return; }
      m.material = m === this.sel ? u.elegido : u.mats[si ? 0 : 1];
      if (u.borde) u.borde.visible = si;
    });
    this.sucio = true;
  }
  elegir(i) {
    if (this.sel) { const u = this.sel.userData; if (u.punto) this.sel.scale.setScalar(this.sel.scale.x / 1.45); else this.sel.material = u.mats[this._vivo(u) ? 0 : 1]; }
    this.sel = i == null ? null : this.mallas.find(m => m.userData.i === i) || null;
    if (this.sel) {
      const u = this.sel.userData;
      if (u.punto) this.sel.scale.setScalar(this.sel.scale.x * 1.45);
      else { u.elegido ||= Object.assign(u.mats[0].clone(), { opacity: 1, transparent: false, emissive: new T.Color(0xFF7A1A), emissiveIntensity: 0.55 }); this.sel.material = u.elegido; }
    }
    this.sucio = true;
  }

  // ---------- Cámara ----------
  estado() {
    const d = this.camara.position.clone().sub(this.ctrl.target), s = new T.Spherical().setFromVector3(d);
    return { x: this.ctrl.target.x, z: this.ctrl.target.z, dist: s.radius, polar: s.phi, giro: s.theta };
  }
  vista({ x, z, dist, polar, giro }) {
    this.ctrl.target.set(x, 0, z);
    this.camara.position.setFromSphericalCoords(dist, Math.max(0.02, polar), giro).add(this.ctrl.target);
    this.camara.lookAt(this.ctrl.target); this.sucio = true;
  }
  volar(a, ms = 700) {
    const de = this.estado(), hasta = { ...de, ...a };
    hasta.dist = Math.max(this.ctrl.minDistance, Math.min(this.ctrl.maxDistance, hasta.dist));
    hasta.giro = de.giro + ((hasta.giro - de.giro + Math.PI * 3) % (Math.PI * 2) - Math.PI);   // por el camino corto
    if (reducido || !this.visible) return this.vista(hasta);
    this.vuelo = { de, hasta, t0: performance.now(), ms }; this._tic();
  }
  acercar(f) { this.volar({ dist: this.estado().dist * f }, 280); }
  casa() { this.volar({ x: 0, z: 0, dist: 1350, polar: 1.02, giro: -0.5 }, 900); }
  todo() { const b = this.borde; this.volar({ x: (b[0] + b[2]) / 2, z: (b[1] + b[3]) / 2, dist: Math.max(b[2] - b[0], (b[3] - b[1]) * 1.5) * 1.25, polar: 0.5, giro: 0 }, 900); }
  // Alterna entre vista en planta y vista inclinada; devuelve si queda en 3D
  inclinar() { const e = this.estado(), aPlano = e.polar > 0.35; this.volar({ polar: aPlano ? 0.02 : 1.05, giro: aPlano ? 0 : -0.5 }, 600); return !aPlano; }
  ir(i) {
    const [x, z] = centro(this.E[i]), lejos = Math.hypot(x, z), polar = Math.max(0.85, this.estado().polar);
    // Entra el sitio y, si queda cerca, también Sauco
    this.volar(lejos < 1600 ? { x: x / 2, z: z / 2, dist: Math.max(750, lejos * 2.4), polar } : { x, z, dist: 1100, polar }, 850);
  }

  _gestos() {
    let toque = null;
    this.lienzo.addEventListener('pointerdown', e => { this.vuelo = null; toque = e.isPrimary ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null; this._tic(); });
    this.lienzo.addEventListener('pointerup', e => {
      if (!toque || !e.isPrimary || Math.hypot(e.clientX - toque.x, e.clientY - toque.y) > 7 || e.timeStamp - toque.t > 450) return;
      const r = this.lienzo.getBoundingClientRect();
      this.rayo.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: -(e.clientY - r.top) / r.height * 2 + 1 }, this.camara);
      const dado = this.rayo.intersectObjects(this.mallas.filter(m => this._vivo(m.userData)), false);
      // Los puntos (chapas) ganan a las parcelas: son pequeños y se tocan a propósito
      const mejor = dado.find(d => d.object.userData.punto) || dado[0];
      this.alElegir(mejor ? mejor.object.userData.i : null);
    });
    this.ctrl.addEventListener('change', () => { this.sucio = true; });
    this.ctrl.addEventListener('start', () => this._tic());
  }
  _tic() { if (!this.rodando && this.visible) { this.rodando = true; requestAnimationFrame(this._paso); } }
  _paso(ahora) {
    if (!this.visible || document.hidden) { this.rodando = false; return; }
    requestAnimationFrame(this._paso);
    if (!this.w) this._medir();
    if (this.vuelo) {
      const { de, hasta, t0, ms } = this.vuelo, u = Math.min(1, (ahora - t0) / ms), s = suave(u), v = {};
      ['x', 'z', 'polar', 'giro'].forEach(k => { v[k] = de[k] + (hasta[k] - de[k]) * s; });
      v.dist = de.dist * (hasta.dist / de.dist) ** s;
      this.vista(v); if (u >= 1) this.vuelo = null;
    } else {
      this.ctrl.update();
      const t = this.ctrl.target, b = this.borde;
      t.x = Math.max(b[0], Math.min(b[2], t.x)); t.z = Math.max(b[1], Math.min(b[3], t.z)); t.y = 0;
    }
    if (this.onda && !reducido) { const u = (ahora / 2200) % 1; this.onda.scale.setScalar(30 + u * 120); this.onda.material.opacity = 0.85 * (1 - u); this.sucio = true; }
    else if (this.onda) { this.onda.scale.setScalar(70); this.onda.material.opacity = 0.5; }
    if (!this.sucio) return;
    this.sucio = false;
    const dist = this.camara.position.distanceTo(this.ctrl.target);
    this.escena.fog.near = dist * 2.4; this.escena.fog.far = dist * 7 + 2500;
    this.render.render(this.escena, this.camara);
    // Rótulos: se proyectan a pantalla; los de sitios solo de cerca y los de etapas solo de lejos
    const v3 = this._v3 || (this._v3 = new T.Vector3());
    this.rotulos.forEach(r => {
      v3.copy(r.pos).project(this.camara);
      const px = (v3.x + 1) / 2 * this.w, py = (1 - v3.y) / 2 * this.h;
      const filtrado = r.clase === 'sitio' && this.filtro !== 'todo' && r.c !== this.filtro;
      const fuera = v3.z > 1 || px < 30 || px > this.w - 30 || py < 16 || py > this.h - 8 || filtrado || (r.clase === 'sitio' && dist > 2600) || (r.clase === 'eta' && dist < 3200);
      r.el.style.display = fuera ? 'none' : '';
      if (!fuera) r.el.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -100%)`;
    });
  }
}
