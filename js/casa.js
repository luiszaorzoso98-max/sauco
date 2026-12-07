// Mi casa: lo tuyo dentro del edificio. Portal, planta, plaza y trastero se guardan solo en este móvil
// (localStorage); nada de esto viaja a ningún servidor ni forma parte de lo publicado.
import { PLANTAS, NUCLEOS, PARCELA, SITIO, dentro } from './modelo.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const num = (v, dec = 0) => v.toLocaleString('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec });
const CLAVE = 'sauco.casa';
const PLANTA = ['Bajo', '1.º', '2.º', '3.º', '4.º'];
const c = SITIO.calles, N = SITIO.giroNorte;   // la cara «norte» de la maqueta mira en realidad a N + 32,5°
const ALA_PORTAL = ['Ala oeste', 'Ala oeste', 'Ala norte', 'Ala norte', 'Ala este', 'Ala este, esquina sur'];
// Del plano del proyecto (marzo de 2026): ascensor de cada portal, entrada principal a pie y puerta del garaje
const ASCENSOR = [[13.1, 62], [8.6, 28.9], [29, 8.7], [62.3, 13], [73, 37.3], [69.2, 67.5]];
// Altura del suelo de cada planta sobre la acera: el 1.º está a 5,17 m (dato del departamento técnico); 3 m por planta
const ALTURA = [0, 5.17, 8.17, 11.17, 14.17];
// A dónde puede mirar una vivienda de cada portal (rumbo real, en grados desde el norte)
const patio = r => ({ n: 'Patio y piscina', r, patio: true });
const FACHADAS = [
  [{ n: c.o, r: N + 270 }, { n: c.s, r: N + 180 }, patio(N + 90)],
  [{ n: c.o, r: N + 270 }, patio(N + 90)],
  [{ n: c.n, r: N }, patio(N + 180)],
  [{ n: c.n, r: N }, { n: c.e, r: N + 90 }, patio(N + 180)],
  [{ n: c.e, r: N + 90 }, patio(N + 270)],
  [{ n: c.e, r: N + 90 }, { n: 'Esquina (chaflán)', r: N + 135 }, { n: c.s, r: N + 180 }, patio(N + 270)],
];
const VIENTOS = ['norte', 'nornoreste', 'noreste', 'estenoreste', 'este', 'estesureste', 'sureste', 'sursureste', 'sur', 'sursuroeste', 'suroeste', 'oestesuroeste', 'oeste', 'oestenoroeste', 'noroeste', 'nornoroeste'];
const viento = r => VIENTOS[Math.round((((r % 360) + 360) % 360) / 22.5) % 16];

let yo = (() => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { return {}; } })();
let ctx = {}, editando = false, ruta = 'coche', situando = null;
const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(yo)); } catch {} };
const poli = pts => pts.map(p => p.map(v => +v.toFixed(2)).join(',')).join(' ');

// ---------- Ficha ----------
function formulario() {
  const sel = (nombre, ops, valor, vacio) => `<select name="${nombre}" ${vacio ? '' : 'required'}><option value="">${vacio || 'Elige'}</option>${ops.map(([v, t]) => `<option value="${v}" ${String(valor ?? '') === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  return `<form class="tarjeta mc-form rv" id="mc-form">
    <h2>${yo.portal ? 'Tu casa' : '¿Cuál es tu casa?'}</h2>
    <p class="mc-txt">Con tu portal y tu planta te enseñamos dónde cae, el sol que te da y el camino hasta tu plaza y tu trastero.</p>
    <div class="mc-campos dos">
      <label>Portal${sel('portal', NUCLEOS.map((_, i) => [i + 1, `Portal ${i + 1} · ${ALA_PORTAL[i].toLowerCase()}`]), yo.portal)}</label>
      <label>Planta${sel('planta', PLANTA.map((t, i) => [i, t]), yo.planta)}</label>
      <label>Letra${sel('letra', [...'ABCDEFGH'].map(l => [l, l]), yo.letra, 'Sin letra')}</label>
      <label>Tipo de vivienda${sel('tipo', [['1A', '1A · 3 dormitorios, en esquina']], yo.tipo, 'Otro o no lo sé')}</label>
      <label>Plaza de garaje<input name="plaza" inputmode="numeric" maxlength="7" autocomplete="off" placeholder="n.º (o 10-11)" value="${esc(yo.plaza)}"></label>
      <label>Trastero<input name="trastero" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="n.º" value="${esc(yo.trastero)}"></label>
    </div>
    <div class="mc-fila"><button type="submit" class="mc-boton">Guardar</button>${yo.portal ? '<button type="button" class="mc-boton suave" data-acc="cancelar">Cancelar</button><button type="button" class="mc-enlace peligro" data-acc="borrar">Borrar mis datos</button>' : ''}</div>
    <p class="mc-priv">🔒 Se guarda solo en este móvil. No se envía ni se publica.</p>
  </form>`;
}
function ficha() {
  const chips = [yo.plaza && `🚗 Plaza ${esc(yo.plaza)}`, yo.trastero && `📦 Trastero ${esc(yo.trastero)}`, yo.tipo && `Tipo ${esc(yo.tipo)}`].filter(Boolean);
  return `<section class="tarjeta mc-heroe rv">
    <button type="button" class="mc-enlace mc-editar" data-acc="editar">Editar</button>
    <p class="mc-sobre">Portal ${yo.portal} · ${ALA_PORTAL[yo.portal - 1]}</p>
    <h2 class="mc-piso">${PLANTA[yo.planta]}${yo.letra ? ` ${esc(yo.letra)}` : ''}</h2>
    ${chips.length ? `<div class="mc-chips">${chips.map(t => `<span class="pildora">${t}</span>`).join('')}</div>` : '<p class="mc-txt">Añade tu plaza y tu trastero para ver el camino hasta ellos.</p>'}
  </section>`;
}

// ---------- Dónde cae: planta del edificio y sección ----------
function donde() {
  const alas = Object.values(PLANTAS[1].alas), [x, z] = NUCLEOS[yo.portal - 1];
  return `<section class="tarjeta mc-donde rv">
    <h3>Dónde cae</h3>
    <div class="mc-donde-caja">
      <svg class="mc-plano" viewBox="-11 -11 99.5 99.5" role="img" aria-label="Planta del edificio con tu portal marcado">
        <polygon class="p-parcela" points="${poli(PARCELA)}"/>
        ${alas.map(a => `<polygon class="p-ala" points="${poli(a)}"/>`).join('')}
        <rect class="p-agua" x="42" y="29.5" width="11.5" height="17" rx="1.5"/>
        <rect class="p-mio" x="${x - 7}" y="${z - 7}" width="14" height="14" rx="3"/>
        ${NUCLEOS.map(([nx, nz], i) => `<g class="p-portal ${i + 1 === yo.portal ? 'mio' : ''}"><circle cx="${nx}" cy="${nz}" r="3.6"/><text x="${nx}" y="${nz + 1.5}">${i + 1}</text></g>`).join('')}
        <text class="p-calle" x="38.75" y="-4.5">${esc(c.n)}</text>
        <text class="p-calle" x="38.75" y="85.5">${esc(c.s)}</text>
        <text class="p-calle" transform="translate(-5 38.75) rotate(-90)">${esc(c.o)}</text>
        <text class="p-calle" transform="translate(83.5 38.75) rotate(90)">${esc(c.e)}</text>
        <g class="p-norte" transform="translate(-3.5 -3.5) rotate(${-N})"><path d="M0 -5 L2.4 3 L0 1.4 L-2.4 3Z"/><text y="-6">N</text></g>
      </svg>
      <div class="mc-seccion" aria-label="Tu planta en el edificio">
        ${[4, 3, 2, 1, 0].map(i => `<i class="${i === yo.planta ? 'mia' : ''}"><b>${PLANTA[i]}</b></i>`).join('')}
        <i class="sot"><b>Garaje</b></i>
      </div>
    </div>
    <button type="button" class="mc-boton ancho" data-acc="maqueta">Verlo en la maqueta 3D</button>
  </section>`;
}

// ---------- Sol ----------
// Posición del sol (fórmulas del Almanaque Astronómico, error < 0,5°): acimut desde el norte y altura, en grados
function solEn(fecha) {
  const rad = Math.PI / 180, d = fecha / 864e5 + 2440587.5 - 2451545;
  const g = (357.529 + 0.98560028 * d) * rad, q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad, e = (23.439 - 0.00000036 * d) * rad;
  const ar = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L));
  const h = ((18.697374558 + 24.06570982441908 * d) * 15 + SITIO.lon) * rad - ar, lat = SITIO.lat * rad;
  const alt = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(h));
  const az = Math.atan2(-Math.sin(h), Math.tan(dec) * Math.cos(lat) - Math.sin(lat) * Math.cos(h));
  return [((az / rad) + 360) % 360, alt / rad];
}
const ESTACIONES = [['Invierno', '21 dic', 11, 21, 1], ['Primavera y otoño', '21 mar', 2, 21, 1], ['Verano', '21 jun', 5, 21, 2]];
let estacion = (m => (m === 11 || m < 2 ? 0 : m >= 5 && m <= 7 ? 2 : 1))(new Date().getMonth());
function sol() {
  const ops = FACHADAS[yo.portal - 1], f = ops[Math.min(yo.mira || 0, ops.length - 1)], rad = Math.PI / 180;
  // En el patio, el ala de enfrente (a unos 42 m) tapa el sol bajo; a la calle basta con que asome
  const minimo = f.patio ? Math.max(3, Math.atan((ALTURA[4] + 3.3 - (ALTURA[yo.planta] + 1.5)) / 42) / rad) : 3;
  const año = new Date().getFullYear(), H0 = 5, H1 = 22;
  const hora = m => `${Math.floor(m / 60)}:${String(Math.round(m % 60)).padStart(2, '0')}`;
  const dura = t => (t ? `${Math.floor(t / 60)} h${t % 60 ? ` ${t % 60} min` : ''}` : 'Sin sol');
  const dias = ESTACIONES.map(([n, d, mes, dia, utc]) => {
    const tramos = [], cielo = []; let abierto = null, total = 0;
    for (let m = H0 * 60; m <= H1 * 60; m += 5) {
      const [az, alt] = solEn(Date.UTC(año, mes, dia, 0, m - utc * 60));
      const da = alt > minimo && Math.cos((az - f.r) * rad) > 0.12;
      if (alt > 0) cielo.push({ m, az, alt, da });
      if (da && abierto === null) abierto = m;
      if ((!da || m === H1 * 60) && abierto !== null) { tramos.push([abierto, m]); total += m - abierto; abierto = null; }
    }
    return { n, d, tramos, total, cielo };
  });
  const [inv, , ver] = dias, x = dias[estacion];
  const lectura = inv.total >= 240 ? 'Sol generoso en invierno: casa luminosa y templada cuando más se agradece.'
    : ver.total >= 300 && inv.total < 90 ? 'Poco sol directo en invierno y bastante en verano: toldos o estores para las tardes de julio.'
    : inv.total < 60 ? 'Casi sin sol directo en invierno: luz suave y pareja todo el día, fresca en verano.'
    : 'Sol repartido: un rato cada día todo el año.';
  // El dibujo: el edificio visto desde arriba y el camino del sol a su alrededor (más cerca cuanto más alto está)
  const C = 38.75, hacia = (r, d, o = [C, C]) => [o[0] + d * Math.sin((r - N) * rad), o[1] - d * Math.cos((r - N) * rad)];
  const enCielo = p => hacia(p.az, 66 - p.alt * 0.18);
  const alas = Object.values(PLANTAS[1].alas), nuc = NUCLEOS[yo.portal - 1], F = hacia(f.r, 7.4, nuc), T = hacia(f.r + 90, 7, [0, 0]);   // centro de tu fachada y vector a lo largo de ella
  const enteras = x.cielo.filter(p => p.m % 60 === 0), sale = x.cielo[0], pone = x.cielo[x.cielo.length - 1];
  const luz = x.tramos.map(([a, b]) => x.cielo.filter(p => p.m >= a && p.m <= b));
  return `<section class="tarjeta mc-sol rv">
    <h3>El sol en tu casa</h3>
    <div class="mc-ops chicas" role="group" aria-label="Hacia dónde miras">${ops.map((o, i) => `<button type="button" data-acc="mira" data-i="${i}" aria-pressed="${o === f}">${esc(o.n)}</button>`).join('')}</div>
    <p class="mc-titular">Miras al ${viento(f.r)} <span class="mc-brujula" style="--r:${(f.r % 360).toFixed(1)}deg" aria-hidden="true"><i></i></span></p>
    <svg class="mc-plano mc-cielo" viewBox="-36 -36 149.5 149.5" role="img" aria-label="El edificio desde arriba con el recorrido del sol en ${x.n.toLowerCase()}: ${x.total ? `${dura(x.total)} de sol directo en tu fachada` : 'sin sol directo en tu fachada'}">
      <polyline class="s-arco" points="${poli(x.cielo.map(enCielo))}"/>
      ${enteras.filter(p => p.da).map(p => `<line class="s-rayo" x1="${enCielo(p)[0].toFixed(1)}" y1="${enCielo(p)[1].toFixed(1)}" x2="${F[0].toFixed(1)}" y2="${F[1].toFixed(1)}"/>`).join('')}
      ${luz.map(l => `<polyline class="s-luz" points="${poli(l.map(enCielo))}"/>`).join('')}
      <polygon class="p-parcela" points="${poli(PARCELA)}"/>
      ${alas.map(a => `<polygon class="p-ala" points="${poli(a)}"/>`).join('')}
      <rect class="p-agua" x="42" y="29.5" width="11.5" height="17" rx="1.5"/>
      <line class="s-fachada" x1="${(F[0] - T[0]).toFixed(1)}" y1="${(F[1] - T[1]).toFixed(1)}" x2="${(F[0] + T[0]).toFixed(1)}" y2="${(F[1] + T[1]).toFixed(1)}"/>
      <g class="p-portal mio"><circle cx="${nuc[0]}" cy="${nuc[1]}" r="3.6"/><text x="${nuc[0]}" y="${nuc[1] + 1.5}">${yo.portal}</text></g>
      ${enteras.map((p, i) => { const [px, py] = enCielo(p), [tx, ty] = hacia(p.az, 73.5 - p.alt * 0.18); return `<g class="s-hora ${p.da ? 'da' : ''}" style="--i:${i}"><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${p.da ? 2.5 : 1.7}"/>${p.m % 120 === 0 ? `<text x="${tx.toFixed(1)}" y="${(ty + 1.3).toFixed(1)}">${p.m / 60} h</text>` : ''}</g>`; }).join('')}
      <g class="p-norte" transform="translate(-27 -25) rotate(${-N})"><path d="M0 -5 L2.4 3 L0 1.4 L-2.4 3Z"/><text y="-6">N</text></g>
    </svg>
    <div class="mc-ops chicas mc-est" role="group" aria-label="Estación">${dias.map((d, i) => `<button type="button" data-acc="estacion" data-i="${i}" aria-pressed="${i === estacion}"><strong>${d.n}</strong><small>${dura(d.total)}</small></button>`).join('')}</div>
    <p class="mc-titular">${x.total ? `${dura(x.total)} de sol directo` : 'Sin sol directo'} <small class="mc-cuando">${x.tramos.length ? x.tramos.map(([a, b]) => `de ${hora(a)} a ${hora(b)}`).join(' y ') : `el ${x.d} el sol no llega a esta fachada`}</small></p>
    <p class="mc-leyenda"><span>☀️ Sale a las ${hora(sale.m)} y se pone a las ${hora(pone.m)}</span><span><i class="l-sol"></i>Horas con sol en tu fachada</span><span><i class="l-fachada"></i>Tu fachada</span></p>
    <p class="mc-txt">${lectura}</p>
    <p class="nota">Hora oficial, día ${x.d}, calculado para la fachada entera${f.patio ? ' y descontando la sombra del ala de enfrente' : ''}. El sol se dibuja más cerca del edificio cuanto más alto está. No cuenta balcones, vecinos ni los edificios de otras parcelas.</p>
  </section>`;
}

// ---------- Rutas: garaje (sótano) y trasteros (planta baja), sobre los planos del proyecto ----------
// Ejes de los carriles del garaje, calcados del plano; la plaza y el trastero los sitúa cada vecino con un toque.
const CARRILES = [
  [[13.5, 10.1], [40.6, 10.1], [54.5, 10.1]],
  [[13.5, 10.1], [11.8, 12], [11.8, 43.3], [7.8, 48.5], [7.8, 65.8], [9.8, 67.8], [21.2, 67.8], [22.3, 65.8], [22.3, 49.6], [25.4, 43.8], [25.4, 22.5]],
  [[40.6, 10.1], [40.6, 35.8], [38.5, 39]],
  [[54.5, 2.5], [54.5, 10.1], [54.5, 51.9], [56.5, 55.4], [58.8, 58.5]],
  [[54.5, 2.5], [58, 1.3], [66.7, 1.3], [70.2, 2.5], [70.2, 51.9], [67, 54.2], [62.8, 54.5], [58.8, 58.5]],
  [[58.8, 58.5], [58.8, 73], [58.8, 77.5]],
];
const PUERTA_GARAJE = [58.8, 77.5];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const largo = pts => pts.slice(1).reduce((t, p, i) => t + dist(pts[i], p), 0);
const hazRed = lineas => {
  const nodos = [], vec = [], idx = new Map();
  const nodo = p => { const k = p.map(v => v.toFixed(1)).join(); if (!idx.has(k)) { idx.set(k, nodos.length); nodos.push(p); vec.push([]); } return idx.get(k); };
  lineas.forEach(l => {
    let ant = nodo(l[0]);
    for (let i = 1; i < l.length; i++) {
      const a = l[i - 1], b = l[i], n = Math.max(1, Math.ceil(dist(a, b)));
      for (let j = 1; j <= n; j++) { const p = j === n ? b : [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n], k = nodo(p), d = dist(nodos[ant], p); vec[ant].push([k, d]); vec[k].push([ant, d]); ant = k; }
    }
  });
  return { nodos, vec };
};
const RED_COCHE = hazRed(CARRILES);
// Por dónde se anda en planta baja, calcado del plano (en píxeles de la lámina): acceso principal, borde del patio,
// la entrada a cada portal y los pasillos de los trasteros (ala norte junto al portal 4 y ala oeste junto al portal 1)
const lamina = ([x, y]) => [+(x * 0.0595 - 0.89).toFixed(1), +(y * 0.0595 - 2.08).toFixed(1)];
const PASILLOS = [
  [[150, 150], [200, 215], [250, 300], [285, 350], [340, 360]],
  [[340, 360], [500, 350], [650, 350], [993, 340], [1045, 350]],
  [[1045, 350], [1065, 670], [1065, 1090]],
  [[340, 360], [335, 480], [335, 700], [335, 1012], [335, 1095]],
  [[335, 1095], [700, 1100], [1065, 1090]],
  [[500, 350], [500, 200]], [[335, 480], [215, 490], [190, 515]], [[1065, 670], [1215, 665]], [[1065, 1090], [1100, 1095], [1180, 1150]],
  [[335, 1012], [250, 1012], [237, 1012], [131, 1012], [75, 1012]], [[237, 1012], [237, 1060]],
  [[131, 795], [131, 1012], [131, 1095]], [[250, 860], [250, 1012]],
  [[993, 100], [993, 150], [993, 265], [993, 340]], [[993, 265], [1040, 262]],
  [[775, 150], [993, 150], [1075, 150]], [[850, 265], [993, 265]],
].map(l => l.map(lamina));
const RED_PIE = hazRed(PASILLOS);
const ENTRADA = PASILLOS[0][0];
// El camino más corto por la red (carriles o pasillos) entre dos puntos cualesquiera
function camino(red, A, B) {
  const cerca = p => red.nodos.reduce((m, q, i) => (dist(p, q) < dist(p, red.nodos[m]) ? i : m), 0);
  const a = cerca(A), b = cerca(B), D = red.nodos.map(() => Infinity), prev = [], pend = new Set(red.nodos.keys());
  D[a] = 0;
  while (pend.size) {
    let u = -1; pend.forEach(i => { if (u < 0 || D[i] < D[u]) u = i; });
    pend.delete(u); if (u === b || D[u] === Infinity) break;
    red.vec[u].forEach(([w, d]) => { if (D[u] + d < D[w]) { D[w] = D[u] + d; prev[w] = u; } });
  }
  const pts = [B]; for (let u = b; u !== undefined; u = prev[u]) pts.push(red.nodos[u]);
  return [...pts, A].reverse();
}
// Dónde cae cada plaza y cada trastero según su número. El plano que tenemos no viene numerado, así que la tabla está
// vacía: mientras no haya un plano numerado, cada vecino toca el suyo una vez y queda guardado en su móvil.
const PLAZAS = {}, TRASTEROS = {};
const numeros = t => (String(t || '').match(/\d+/g) || []).map(Number);
const sitio = (tabla, texto, guardado) => {
  const ps = numeros(texto).map(n => tabla[n]).filter(Boolean);
  return ps.length ? [ps.reduce((t, p) => t + p[0], 0) / ps.length, ps.reduce((t, p) => t + p[1], 0) / ps.length] : guardado || null;
};
const miPunto = marca => (marca === 'pPlaza' ? sitio(PLAZAS, yo.plaza, yo.pPlaza) : sitio(TRASTEROS, yo.trastero, yo.pTrastero));
// Hacia dónde corre el carril más cercano: las plazas se dibujan atravesadas a él
function rumboCarril(p) {
  let mejor = Infinity, ang = 0;
  CARRILES.forEach(l => l.slice(1).forEach((b, i) => {
    const a = l[i], dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
    const d = dist(p, [a[0] + dx * k, a[1] + dy * k]);
    if (d < mejor) { mejor = d; ang = Math.atan2(dy, dx) * 180 / Math.PI; }
  }));
  return ang;
}
const tiempo = s => s < 60 ? `${Math.max(5, Math.round(s / 5) * 5)} s` : `${Math.floor(s / 60)} min${Math.round(s % 60 / 10) * 10 ? ` ${Math.round(s % 60 / 10) * 10} s` : ''}`;
function rutas() {
  const asc = ASCENSOR[yo.portal - 1], coche = ruta === 'coche', sube = ALTURA[yo.planta] + 3.2;
  const lineas = [], pasos = []; let total = 0;
  const marca = coche ? 'pPlaza' : 'pTrastero', punto = miPunto(marca), que = coche ? 'plaza' : 'trastero', n = esc(coche ? yo.plaza : yo.trastero);
  const toca = situando || (punto ? null : marca);   // sin situar todavía: el plano espera tu toque
  if (coche) {
    const rodando = camino(RED_COCHE, PUERTA_GARAJE, punto || asc), dR = largo(rodando);
    lineas.push(['coche', rodando]);
    pasos.push(['Entrada del garaje', `En ${c.s}; la puerta queda unos 4,5 m hacia dentro de la fachada`]);
    pasos.push([punto ? `Rampa y carriles hasta tu plaza${n ? ` ${n}` : ''}` : `Rampa y carriles hasta el ascensor del portal ${yo.portal}`, `${num(dR)} m · ${tiempo(dR / 2.8)} en coche`]);
    total += dR / 2.8;
    if (punto) { const pie = dist(punto, asc) < 12 ? [punto, asc] : camino(RED_COCHE, punto, asc), d = largo(pie); lineas.push(['pie', pie]); pasos.push([`A pie hasta el ascensor del portal ${yo.portal}`, `${num(d)} m · ${tiempo(d / 1.3)}`]); total += d / 1.3; }
    pasos.push([`Ascensor hasta el ${PLANTA[yo.planta].toLowerCase()}`, `Unos ${num(sube)} m de subida · ${tiempo(18 + sube)}`]); total += 18 + sube;
  } else {
    const calle = camino(RED_PIE, ENTRADA, punto || asc), d0 = largo(calle);
    lineas.push(['calle', calle]);
    pasos.push(['Entrada principal', `Chaflán de ${c.n} con ${c.o}`]);
    pasos.push([punto ? `Por el patio y el pasillo de trasteros hasta el tuyo${n ? `, el ${n}` : ''}` : `Por el patio hasta el portal ${yo.portal}`, `Unos ${num(d0)} m · ${tiempo(d0 / 1.3)}`]); total += d0 / 1.3;
    if (punto) {
      const casa = camino(RED_PIE, asc, punto), d = largo(casa); lineas.push(['pie', casa]);
      pasos.push(['Desde casa', `${yo.planta > 0 ? `Ascensor del ${PLANTA[yo.planta].toLowerCase()} a la planta baja y unos` : 'Unos'} ${num(d)} m andando (${tiempo(d / 1.3)})`]);
    }
  }
  const fondo = coche ? '<image href="casa/garaje.jpg" x="-1.08" y="-2.36" width="79.83" height="80.83" preserveAspectRatio="none"/>' : '<image href="casa/baja.jpg" x="-0.89" y="-2.08" width="82.8" height="81" preserveAspectRatio="none"/>';
  // Lo tuyo, coloreado sobre el plano: la plaza atravesada al carril (dos si es doble) o el cuarto del trastero
  const dobles = coche ? Math.min(2, Math.max(1, numeros(yo.plaza).length)) : 1;
  const mio = !punto ? '' : coche
    ? `<g class="r-mia" transform="translate(${punto[0]} ${punto[1]}) rotate(${(rumboCarril(punto) + 90).toFixed(1)})">${Array.from({ length: dobles }, (_, i) => `<rect x="-2.35" y="${((i - (dobles - 1) / 2) * 2.4 - 1.15).toFixed(2)}" width="4.7" height="2.3" rx="0.3"/>`).join('')}</g>`
    : `<g class="r-mia"><rect x="${(punto[0] - 1.25).toFixed(2)}" y="${(punto[1] - 1.25).toFixed(2)}" width="2.5" height="2.5" rx="0.3"/></g>`;
  return `<section class="tarjeta mc-rutas rv">
    <h3>El camino a lo tuyo</h3>
    <div class="mc-ops chicas" role="group" aria-label="Qué ruta"><button type="button" data-acc="ruta" data-r="coche" aria-pressed="${coche}">🚗 En coche a tu plaza</button><button type="button" data-acc="ruta" data-r="pie" aria-pressed="${!coche}">📦 A pie a tu trastero</button></div>
    ${toca ? `<p class="mc-aviso">Toca en el plano dónde cae tu ${que}${n ? ` ${n}` : ''}: se colorea y el camino se dibuja solo. Solo hay que hacerlo una vez. ${situando ? '<button type="button" class="mc-enlace" data-acc="situar" data-q="">Cancelar</button>' : ''}</p>` : ''}
    <div class="mc-lamina"><svg class="mc-plano real ${toca ? 'situando' : ''}" id="mc-sotano" viewBox="-1.5 -2.5 80.5 82" role="img" aria-label="${coche ? 'Plano del garaje con la ruta' : 'Plano de planta baja con la ruta'}">
      ${fondo}
      ${mio}
      ${lineas.map(([cls, pts], i) => `<polyline class="r-halo ${cls}" points="${poli(pts)}"/><polyline class="r-via ${cls}" pathLength="1" style="--i:${i}" points="${poli(pts)}"/>`).join('')}
      ${coche ? `<g class="r-puerta"><circle cx="58.8" cy="76" r="2.4"/></g>` : `<g class="r-puerta"><circle cx="${ENTRADA[0]}" cy="${ENTRADA[1]}" r="2.4"/></g>`}
      <g class="p-portal mio"><circle cx="${asc[0]}" cy="${asc[1]}" r="3.4"/><text x="${asc[0]}" y="${asc[1] + 1.5}">${yo.portal}</text></g>
      ${punto ? `<circle class="r-aro" cx="${punto[0]}" cy="${punto[1]}" r="4.6"/>` : ''}
    </svg></div>
    <p class="mc-leyenda"><span><i class="l-portal"></i>Tu ascensor</span><span><i class="l-mia"></i>Tu ${que}${n ? ` ${n}` : ''}</span><span><i class="l-puerta"></i>${coche ? 'Entrada del garaje' : 'Entrada principal'}</span>${coche ? '' : '<span><i class="l-casa"></i>Desde tu ascensor</span>'}</p>
    ${situando || !punto ? '' : `<div class="mc-fila"><button type="button" class="mc-boton suave" data-acc="situar" data-q="${marca}">Mover mi ${que}</button><button type="button" class="mc-enlace" data-acc="quitar" data-q="${marca}">Quitar</button><button type="button" class="mc-enlace" data-acc="foto" data-src="casa/${coche ? 'garaje' : 'baja'}.jpg">Ampliar plano</button></div>`}
    <ol class="mc-ruta">${pasos.map(([t, d]) => `<li><strong>${t}</strong><small>${esc(d)}</small></li>`).join('')}</ol>
    ${coche ? `<p class="mc-total">De la calle a tu puerta: <strong>unos ${tiempo(total)}</strong></p>` : punto ? `<p class="mc-total">De la calle a tu trastero: <strong>unos ${tiempo(total)}</strong></p>` : ''}
    <p class="nota">${coche ? 'Plano del garaje del proyecto (marzo de 2026). La ruta sigue los carriles del plano. Las plazas no vienen numeradas en él: por eso la tuya la señalas tú una vez.' : 'Plano de planta baja del proyecto (marzo de 2026): los trasteros están en planta baja. El camino sigue el patio y los pasillos del plano; los trasteros no vienen numerados en él.'} El proyecto puede tener ajustes.</p>
  </section>`;
}

// ---------- Tu vivienda por dentro (solo hay plano del tipo 1A) ----------
const SUP_1A = [['Salón-comedor', 22.89, 'dia'], ['Dormitorio 1', 14.69, 'noche'], ['Terraza', 13.11, 'fuera'], ['Cocina', 10.72, 'dia'], ['Dormitorio 2', 9.94, 'noche'], ['Dormitorio 3', 8.96, 'noche'],
  ['Tendedero', 3.52, 'fuera'], ['Baño 1', 3.15, 'noche'], ['Baño 2', 3.15, 'noche'], ['Vestíbulo', 2.58, 'dia'], ['Distribuidor', 2.3, 'noche']];
function vivienda() {
  if (yo.tipo !== '1A') return `<section class="tarjeta mc-viv rv"><h3>Tu vivienda por dentro</h3><p class="mc-txt">De momento solo tenemos el plano del tipo 1A. Si es el tuyo, márcalo en tu ficha y verás superficies, plano y un paseo por dentro.</p><button type="button" class="mc-boton suave" data-acc="editar">Abrir mi ficha</button></section>`;
  const suma = z => SUP_1A.filter(s => s[2] === z).reduce((t, s) => t + s[1], 0), dentroM = suma('dia') + suma('noche'), max = SUP_1A[0][1];
  return `<section class="tarjeta mc-viv rv">
    <h3>Tu vivienda por dentro <span class="pildora">Tipo 1A</span></h3>
    <div class="mc-cifras"><div><strong class="num">86,22</strong><span>m² útiles</span></div><div><strong class="num">119,28</strong><span>m² construidos</span></div><div><strong class="num">3 + 2</strong><span>dormitorios y baños</span></div></div>
    <button type="button" class="mc-plano-foto" data-acc="foto" data-src="casa/plano-1a.jpg" aria-label="Ampliar el plano"><img src="casa/plano-1a.jpg" alt="Plano de la vivienda tipo 1A" loading="lazy" width="1207" height="696"></button>
    <ul class="mc-sup">${SUP_1A.map(([n, m, z], i) => `<li class="${z}" style="--i:${i}"><span>${n}</span><i><b style="width:${(m / max * 100).toFixed(1)}%"></b></i><em>${num(m, 2)} m²</em></li>`).join('')}</ul>
    <p class="mc-txt">La zona de día (salón, cocina y vestíbulo) se lleva el ${num(suma('dia') / dentroM * 100)} % de la casa, y la terraza mide casi lo que el dormitorio principal.</p>
    <div class="mc-paseo" aria-label="Paseo por la vivienda">${[['planta', 'Planta amueblada'], ['salon', 'Comedor y salida a la terraza'], ['comedor', 'Zona de estar'], ['cocina', 'Cocina'], ['dormitorio', 'Dormitorio principal']].map(([f, t]) =>
      `<figure><button type="button" data-acc="foto" data-src="casa/${f}.jpg" aria-label="Ampliar: ${t}"><img src="casa/${f}.jpg" alt="${t}" loading="lazy" width="1100" height="733"></button><figcaption>${t}</figcaption></figure>`).join('')}</div>
    <p class="nota">Superficies por estancia del plano de la vivienda; útil y construida totales según la calificación provisional (marzo de 2026). Las imágenes son un modelo 3D propio hecho a partir de ese plano: muebles y acabados son orientativos.</p>
  </section>`;
}

// ---------- Barrio ----------
const barrio = () => `<section class="tarjeta mc-barrio rv"><div><h3>A pie desde tu portal</h3><p class="mc-txt">Colegios, metro, súper y parques de Los Berrocales, con distancia y minutos andando.</p></div><button type="button" class="mc-boton suave" data-acc="barrio">Ver mi barrio</button></section>`;

// ---------- Pintar y eventos ----------
const SECCIONES = { ficha, donde, sol, rutas, vivienda, barrio };
function pintar() {
  const raiz = $('#casa');
  raiz.innerHTML = !yo.portal || editando ? formulario()
    : Object.entries(SECCIONES).map(([k, fn]) => `<div class="mc-sec" data-sec="${k}">${fn()}</div>`).join('');
  ctx.revelar?.(raiz);
}
function repintar(k) {
  const caja = $(`.mc-sec[data-sec="${k}"]`); if (!caja) return pintar();
  caja.innerHTML = SECCIONES[k](); $$('.rv', caja).forEach(e => e.classList.add('rv-in'));
}
function alPulsar(e) {
  const svg = e.target.closest('#mc-sotano'), marcaAhora = ruta === 'coche' ? 'pPlaza' : 'pTrastero';
  if (svg && !situando && !miPunto(marcaAhora)) situando = marcaAhora;
  if (svg && situando) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()), pt = [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10];
    if (!dentro(pt, PARCELA)) { situando = null; return ctx.aviso?.('Toca dentro del plano'); }
    yo[situando] = pt; situando = null; guardar(); navigator.vibrate?.(8); return repintar('rutas');
  }
  const b = e.target.closest('[data-acc]'); if (!b) return;
  const a = b.dataset.acc;
  if (a === 'editar') { editando = true; pintar(); window.scrollTo({ top: 0, behavior: 'instant' }); }
  else if (a === 'cancelar') { editando = false; pintar(); }
  else if (a === 'borrar') { if (confirm('¿Borrar tu ficha de este móvil?')) { yo = {}; editando = false; try { localStorage.removeItem(CLAVE); } catch {} ctx.marcar?.(0); pintar(); } }
  else if (a === 'maqueta') ctx.marcar?.(yo.portal, yo.planta, true);
  else if (a === 'mira') { yo.mira = +b.dataset.i; guardar(); repintar('sol'); }
  else if (a === 'estacion') { estacion = +b.dataset.i; repintar('sol'); }
  else if (a === 'ruta') { ruta = b.dataset.r; situando = null; repintar('rutas'); }
  else if (a === 'situar') { situando = b.dataset.q || null; repintar('rutas'); if (situando) $('#mc-sotano').scrollIntoView({ behavior: reducido ? 'instant' : 'smooth', block: 'center' }); }
  else if (a === 'quitar') { delete yo[b.dataset.q]; guardar(); repintar('rutas'); }
  else if (a === 'barrio') ctx.ir?.('barrio');
  else if (a === 'foto') ctx.foto?.(b.dataset.src, b.querySelector('img')?.alt || '');
}
function alGuardar(e) {
  if (e.target.id !== 'mc-form') return;
  e.preventDefault();
  const f = new FormData(e.target), limpio = k => String(f.get(k) || '').trim().toUpperCase().replace(/[^0-9A-ZÑ \-]/g, '').slice(0, 7);
  const portal = +f.get('portal'), cambiaPortal = portal !== yo.portal;
  const antes = yo;
  yo = { ...yo, portal, planta: +f.get('planta'), letra: limpio('letra').slice(0, 2), plaza: limpio('plaza'), trastero: limpio('trastero'), tipo: f.get('tipo') === '1A' ? '1A' : '' };
  if (cambiaPortal) yo.mira = 0;
  if (antes.plaza && antes.plaza !== yo.plaza) delete yo.pPlaza;          // otra plaza: hay que volver a señalarla
  if (antes.trastero && antes.trastero !== yo.trastero) delete yo.pTrastero;
  delete yo.mudanza;
  editando = false; guardar(); ctx.marcar?.(yo.portal, yo.planta); pintar(); window.scrollTo({ top: 0, behavior: 'instant' });
}

export function casa(contexto) {
  ctx = contexto;
  const raiz = $('#casa');
  if (!raiz.dataset.listo) { raiz.dataset.listo = '1'; raiz.addEventListener('click', alPulsar); raiz.addEventListener('submit', alGuardar); }
  situando = null; pintar();
}
// Lo guardado, para que la maqueta pueda marcar tu piso al arrancar
export const miCasa = () => (yo.portal ? { portal: yo.portal, planta: yo.planta } : null);
