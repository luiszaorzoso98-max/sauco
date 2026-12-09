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
// Los 25 pisos de cada planta, calcados del plano de situación del dosier comercial (julio de 2024, «plantas 2 y 4»).
// El plano no trae las letras: cada vecino toca el suyo. Donde sí la sabemos, se elige solo.
const R = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const PISOS = [
  { id: 'p1-1', portal: 1, pts: R(3.3, 45.2, 10.47, 59.05) }, { id: 'p1-2', portal: 1, pts: R(10.47, 45.2, 18.3, 59.05) },
  { id: 'p1-3', portal: 1, pts: [[3.3, 59.05], [10.47, 59.05], [10.47, 77.5], [7.57, 77.5], [3.3, 73.25]] },
  { id: 'p1-4', portal: 1, pts: R(13.95, 63.2, 25.3, 70.6) }, { id: 'p1-5', portal: 1, pts: R(10.47, 70.6, 25.3, 77.5) },
  { id: 'p2-1', portal: 2, pts: R(3.3, 21.2, 18.3, 28.45) }, { id: 'p2-2', portal: 2, pts: R(3.3, 31, 10.47, 45.2) }, { id: 'p2-3', portal: 2, pts: R(10.47, 31, 18.3, 45.2) },
  { id: 'p3-1', portal: 3, pts: [[16.25, 4], [21.1, 4], [21.1, 18.5], [22.1, 18.5], [18.3, 22.3], [18.3, 21.2], [3.3, 21.2], [3.3, 16.7]] },
  { id: 'p3-2', portal: 3, pts: R(21.1, 4, 27.85, 18.5) }, { id: 'p3-3', portal: 3, pts: R(30.75, 4, 44.8, 11.1) }, { id: 'p3-4', portal: 3, pts: R(30.75, 11.1, 44.8, 18.5) },
  { id: 'p4-1', portal: 4, pts: R(44.8, 4, 58.9, 11.1) }, { id: 'p4-2', portal: 4, pts: R(44.8, 11.1, 58.9, 18.5) },
  { id: 'p4-3', portal: 4, pts: [[58.9, 4], [74.5, 4], [77.5, 7], [77.5, 11.1], [58.9, 11.1]] },
  { id: 'p4-4', portal: 4, pts: R(70.5, 11.1, 77.5, 25.7) }, { id: 'p4-5', portal: 4, pts: R(63, 14.7, 70.5, 25.7) },
  { id: 'p5-1', portal: 5, pts: R(63, 25.7, 70.5, 36.7) }, { id: 'p5-2', portal: 5, pts: R(70.5, 25.7, 77.5, 36.7) },
  { id: 'p5-3', portal: 5, pts: R(63, 39.3, 70.5, 50.7) }, { id: 'p5-4', portal: 5, pts: R(70.5, 39.3, 77.5, 50.7) },
  { id: 'p6-1', portal: 6, pts: R(63, 50.7, 70.5, 61.7) },
  { id: 'p6-2', portal: 6, pts: [[70.5, 50.7], [77.5, 50.7], [77.5, 65.2], [73.8, 68.9], [71.45, 68.9], [71.45, 61.7], [70.5, 61.7]] },
  { id: 'p6-3', portal: 6, pts: [[56, 63.2], [61.3, 63.2], [63, 61.7], [68.2, 61.7], [68.2, 68.9], [56, 68.9]] },
  // El A del portal 6: su plano no abre huecos en la pared que da al paso del garaje (oeste)
  { id: 'p6-4', portal: 6, letra: 'A', ciegas: [270], pts: [[56, 68.9], [73.8, 68.9], [65.3, 77.5], [56, 77.5]] },
];
// Escaleras, ascensores y rellanos: no son vivienda, pero hacen de pared
const MACIZOS = [R(27.85, 4, 30.75, 18.5), R(58.9, 11.1, 63, 18.5), R(63, 11.1, 70.5, 14.7), R(63, 36.7, 77.5, 39.3), R(68.2, 61.7, 71.45, 68.9),
  R(3.3, 28.45, 18.3, 31), R(10.47, 59.05, 18.3, 63.2), R(10.47, 63.2, 13.95, 70.6)];
// El solar vacío del sur, entre el portal 1 y la rampa del garaje: ahí se levantará otro bloque de nuestra altura.
// Para el sol cuenta como edificio (tapa y quita las fachadas que pegan con él)
const HUECO = R(25.3, 63.2, 56, 77.5);
const PATIO = [[18.3, 22.3], [22.1, 18.5], [63, 18.5], [63, 59.4], [61.3, 63.2], [56, 63.2], [56, 77.5], [25.3, 77.5], [25.3, 63.2], [18.3, 63.2]];
const miPiso = () => PISOS.find(p => p.id === yo.piso) || PISOS.find(p => p.portal === yo.portal && p.letra && p.letra === yo.letra) || null;
// Las fachadas de un piso salen de su contorno: cada lado que no pega con otro piso ni con la escalera da a la calle o al patio
function fachadasDe(piso) {
  const libre = q => !PISOS.some(o => o !== piso && dentro(q, o.pts)) && !MACIZOS.some(m => dentro(q, m)) && !dentro(q, HUECO);
  const grupos = new Map(), n = piso.pts.length;
  piso.pts.forEach((a, i) => {
    const b = piso.pts[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 1.5) return;
    let nx = dy / L, ny = -dx / L; const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (dentro([mid[0] + nx * 0.3, mid[1] + ny * 0.3], piso.pts)) { nx = -nx; ny = -ny; }
    if ([0.25, 0.5, 0.75].filter(t => libre([a[0] + dx * t + nx * 0.7, a[1] + dy * t + ny * 0.7])).length < 2) return;
    const ang = (Math.round(Math.atan2(nx, -ny) * 180 / Math.PI) + 360) % 360;
    if (piso.ciegas?.includes(ang)) return;
    const alPatio = dentro([mid[0] + nx * 0.7, mid[1] + ny * 0.7], PATIO);
    const nombre = alPatio ? 'Patio' : ang % 90 ? 'Chaflán' : [c.n, c.e, c.s, c.o][ang / 90], k = `${nombre}|${ang}`;
    if (!grupos.has(k)) grupos.set(k, { k, n: nombre, r: N + ang, patio: alPatio, lados: [] });
    grupos.get(k).lados.push([a, b]);
  });
  return [...grupos.values()];
}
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
      <label class="ancho">Portal${sel('portal', NUCLEOS.map((_, i) => [i + 1, `Portal ${i + 1} · ${ALA_PORTAL[i].toLowerCase()}`]), yo.portal)}</label>
      <label>Planta${sel('planta', PLANTA.map((t, i) => [i, t]), yo.planta)}</label>
      <label>Letra${sel('letra', [...'ABCDEFGH'].map(l => [l, l]), yo.letra, 'Sin letra')}</label>
      <label>Plaza de garaje<input name="plaza" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="n.º" value="${esc(numeros(yo.plaza)[0] ?? '')}"></label>
      <label>Otra plaza <small>(si tienes dos)</small><input name="plaza2" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="n.º" value="${esc(numeros(yo.plaza)[1] ?? '')}"></label>
      <label>Trastero<input name="trastero" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="n.º" value="${esc(yo.trastero)}"></label>
    </div>
    <div class="mc-elige" id="mc-elige">${elige(yo.portal, miPiso()?.id)}</div>
    <div class="mc-fila"><button type="submit" class="mc-boton">Guardar</button>${yo.portal ? '<button type="button" class="mc-boton suave" data-acc="cancelar">Cancelar</button><button type="button" class="mc-enlace peligro" data-acc="borrar">Borrar mis datos</button>' : ''}</div>
    <p class="mc-priv">🔒 Se guarda solo en este móvil. No se envía ni se publica.</p>
  </form>`;
}
// En el formulario: los pisos del portal elegido, para tocar el tuyo. Se guarda en un campo oculto
function elige(portal, id) {
  if (!portal) return '<input type="hidden" name="piso" value="">';
  const suyos = PISOS.filter(p => p.portal === +portal), marcado = suyos.find(p => p.id === id)?.id || '';
  const caja = suyos.flatMap(p => p.pts), x0 = Math.min(...caja.map(p => p[0])) - 6, y0 = Math.min(...caja.map(p => p[1])) - 6;
  const w = Math.max(...caja.map(p => p[0])) - x0 + 6, h = Math.max(...caja.map(p => p[1])) - y0 + 6, lado = Math.max(w, h, 34);
  const vx = x0 - (lado - w) / 2, vy = y0 - (lado - h) / 2;
  return `<input type="hidden" name="piso" value="${marcado}">
    <p class="mc-elige-t">¿Cuál es tu piso?</p>
    <p class="mc-txt">Toca el tuyo en el plano del portal ${portal}. Así lo marcamos exacto en la maqueta y calculamos su sol.</p>
    <svg class="mc-plano mc-elige-svg" viewBox="${vx.toFixed(1)} ${vy.toFixed(1)} ${lado.toFixed(1)} ${lado.toFixed(1)}" role="group" aria-label="Pisos del portal ${portal}">
      <polygon class="p-parcela" points="${poli(PARCELA)}"/>
      ${MACIZOS.map(m => `<polygon class="s-macizo" points="${poli(m)}"/>`).join('')}
      <polygon class="s-futuro" points="${poli(HUECO)}"/><text class="s-futuro-t" x="40.65" y="71.4">Bloque futuro</text>
      ${PISOS.filter(p => p.portal !== +portal).map(p => `<polygon class="e-otro" points="${poli(p.pts)}"/>`).join('')}
      ${suyos.map((p, i) => { const cx = p.pts.reduce((t, q) => t + q[0], 0) / p.pts.length, cy = p.pts.reduce((t, q) => t + q[1], 0) / p.pts.length;
        return `<g class="e-piso ${p.id === marcado ? 'mio' : ''}" data-acc="elegir" data-id="${p.id}" role="button" tabindex="0" aria-pressed="${p.id === marcado}" aria-label="Piso ${i + 1} del portal ${portal}"><polygon points="${poli(p.pts)}"/><text x="${cx.toFixed(1)}" y="${(cy + 1.4).toFixed(1)}">${i + 1}</text></g>`; }).join('')}
    </svg>
    <p class="mc-elige-pie" id="mc-elige-pie">${marcado ? 'Marcado. Si no es este, toca otro.' : 'Aún sin elegir: puedes guardar y elegirlo después.'}</p>`;
}
function ficha() {
  const chips = [yo.plaza && `🚗 Plaza ${esc(yo.plaza)}`, yo.trastero && `📦 Trastero ${esc(yo.trastero)}`].filter(Boolean);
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
        ${miPiso() ? `<polygon class="p-mio" points="${poli(miPiso().pts)}"/>` : `<rect class="p-mio" x="${x - 7}" y="${z - 7}" width="14" height="14" rx="3"/>`}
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
    <div class="mc-fila mc-maqueta">
      <button type="button" class="mc-boton" data-acc="maqueta">${yo.enMaqueta === false ? 'Ponerlo en la maqueta' : 'Verlo en la maqueta'}</button>
      ${yo.enMaqueta === false ? '' : '<button type="button" class="mc-boton suave" data-acc="sinmaqueta">Quitarlo</button>'}
    </div>
    ${miPiso() ? '' : '<p class="nota">Sin tu piso elegido se marca la zona del portal. Elígelo en Editar para verlo exacto.</p>'}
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
  const rad = Math.PI / 180, piso = miPiso(), todas = piso ? fachadasDe(piso) : [], fs = todas;   // todas las fachadas libres del piso: el contorno ya dice si dan a la calle o al patio
  // Sombras: desde cada ventana se traza una línea hacia el sol en la planta. Si choca con nuestro edificio o con el
  // bloque del hueco (misma altura, ALTURA[4] + 3,3 m de cubierta), el sol tiene que estar más alto que su borde.
  const salto = ALTURA[4] + 3.3 - (ALTURA[yo.planta] + 1.5);
  const BLOQUES = [...PISOS.map(p => p.pts), ...MACIZOS, HUECO].map(pts => ({ pts, x0: Math.min(...pts.map(p => p[0])), x1: Math.max(...pts.map(p => p[0])), y0: Math.min(...pts.map(p => p[1])), y1: Math.max(...pts.map(p => p[1])) }));
  const choca = q => BLOQUES.some(b => q[0] >= b.x0 && q[0] <= b.x1 && q[1] >= b.y0 && q[1] <= b.y1 && dentro(q, b.pts));
  const muestras = f => f.lados.flatMap(([a, b]) => [0.2, 0.5, 0.8].map(t => [a[0] + (b[0] - a[0]) * t + 0.4 * Math.sin((f.r - N) * rad), a[1] + (b[1] - a[1]) * t - 0.4 * Math.cos((f.r - N) * rad)]));
  const cache = new Map();
  const tapa = (p, az) => {   // altura mínima del sol (grados) para que llegue a ese punto
    const k = `${p[0].toFixed(2)},${p[1].toFixed(2)},${Math.round(az)}`;
    if (cache.has(k)) return cache.get(k);
    const dx = Math.sin((Math.round(az) - N) * rad), dy = -Math.cos((Math.round(az) - N) * rad);
    let v = 3;   // a la calle basta con que asome por encima del horizonte
    for (let d = 0.5; d < 120; d += 0.5) {
      const q = [p[0] + dx * d, p[1] + dy * d];
      if (q[0] < -2 || q[0] > 80 || q[1] < -2 || q[1] > 80) break;   // fuera de la manzana: ya no hay nada que tape
      if (choca(q)) { v = Math.max(3, Math.atan(salto / d) / rad); break; }
    }
    cache.set(k, v); return v;
  };
  fs.forEach(f => { f.puntos = muestras(f); });
  const año = new Date().getFullYear(), H0 = 5, H1 = 22;
  const hora = m => `${Math.floor(m / 60)}:${String(Math.round(m % 60)).padStart(2, '0')}`;
  const dura = t => (t ? `${Math.floor(t / 60)} h${t % 60 ? ` ${t % 60} min` : ''}` : 'Sin sol');
  const dias = ESTACIONES.map(([n, d, mes, dia, utc]) => {
    const tramos = [], cielo = []; let abierto = null, total = 0;
    for (let m = H0 * 60; m <= H1 * 60; m += 5) {
      const [az, alt] = solEn(Date.UTC(año, mes, dia, 0, m - utc * 60));
      const da = alt > 3 && fs.some(f => Math.cos((az - f.r) * rad) > 0.12 && f.puntos.some(p => alt > tapa(p, az)));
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
  // El dibujo: la planta con todos los pisos, el tuyo marcado, y el camino del sol alrededor (más cerca cuanto más alto está)
  const C = 38.75, hacia = (r, d) => [C + d * Math.sin((r - N) * rad), C - d * Math.cos((r - N) * rad)], enCielo = p => hacia(p.az, 66 - p.alt * 0.18);
  const F = piso ? [piso.pts.reduce((t, p) => t + p[0], 0) / piso.pts.length, piso.pts.reduce((t, p) => t + p[1], 0) / piso.pts.length] : [C, C];
  const enteras = x.cielo.filter(p => p.m % 60 === 0), sale = x.cielo[0], pone = x.cielo[x.cielo.length - 1];
  const luz = x.tramos.map(([a, b]) => x.cielo.filter(p => p.m >= a && p.m <= b));
  const rumbos = fs.map(f => `${viento(f.r)} (${f.patio ? 'patio' : 'calle'})`).filter((v, i, l) => l.indexOf(v) === i);
  return `<section class="tarjeta mc-sol rv">
    <h3>El sol en tu casa</h3>
    ${piso ? `<p class="mc-titular">${rumbos.length ? `Tu piso da al ${rumbos.join(' y al ')}` : 'Sin fachadas al exterior'}</p>`
    : `<p class="mc-aviso">Toca tu piso en el dibujo: los del portal ${yo.portal} están resaltados. Con su contorno sabemos a qué calles da.</p>`}
    <svg class="mc-plano mc-cielo" viewBox="${piso ? '-36 -36 149.5 149.5' : '-4 -4 85.5 85.5'}" role="img" aria-label="${piso ? `La planta del edificio con tu piso marcado y el recorrido del sol en ${x.n.toLowerCase()}: ${x.total ? `${dura(x.total)} de sol directo` : 'sin sol directo'}` : 'La planta del edificio con los pisos de tu portal resaltados'}">
      ${piso ? `<polyline class="s-arco" points="${poli(x.cielo.map(enCielo))}"/>
      ${enteras.filter(p => p.da).map(p => `<line class="s-rayo" x1="${enCielo(p)[0].toFixed(1)}" y1="${enCielo(p)[1].toFixed(1)}" x2="${F[0].toFixed(1)}" y2="${F[1].toFixed(1)}"/>`).join('')}
      ${luz.map(l => `<polyline class="s-luz" points="${poli(l.map(enCielo))}"/>`).join('')}` : ''}
      <polygon class="p-parcela" points="${poli(PARCELA)}"/>
      <rect class="p-agua" x="42" y="29.5" width="11.5" height="17" rx="1.5"/>
      ${MACIZOS.map(m => `<polygon class="s-macizo" points="${poli(m)}"/>`).join('')}
      <polygon class="s-futuro" points="${poli(HUECO)}"/><text class="s-futuro-t" x="40.65" y="71.4">Bloque futuro</text>
      ${PISOS.map(p => `<polygon class="s-piso ${p.portal === yo.portal ? 'portal' : ''} ${p === piso ? 'mio' : ''}" data-acc="piso" data-id="${p.id}" points="${poli(p.pts)}"/>`).join('')}
      ${fs.flatMap(f => f.lados).map(([a, b]) => `<line class="s-fachada" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`).join('')}
      ${NUCLEOS.map((_, i) => `<text class="s-portal ${i + 1 === yo.portal ? 'mio' : ''}" x="${ASCENSOR[i][0]}" y="${ASCENSOR[i][1] + 1.2}">P${i + 1}</text>`).join('')}
      ${piso ? enteras.map((p, i) => { const [px, py] = enCielo(p), [tx, ty] = hacia(p.az, 73.5 - p.alt * 0.18); return `<g class="s-hora ${p.da ? 'da' : ''}" style="--i:${i}"><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${p.da ? 2.5 : 1.7}"/>${p.m % 120 === 0 ? `<text x="${tx.toFixed(1)}" y="${(ty + 1.3).toFixed(1)}">${p.m / 60} h</text>` : ''}</g>`; }).join('') : ''}
      <g class="p-norte" transform="${piso ? 'translate(-27 -25)' : 'translate(2.5 4.5) scale(0.6)'} rotate(${-N})"><path d="M0 -5 L2.4 3 L0 1.4 L-2.4 3Z"/><text y="-6">N</text></g>
    </svg>
    ${piso ? `<div class="mc-ops chicas mc-est" role="group" aria-label="Estación">${dias.map((d, i) => `<button type="button" data-acc="estacion" data-i="${i}" aria-pressed="${i === estacion}"><strong>${d.n}</strong><small>${dura(d.total)}</small></button>`).join('')}</div>
    <p class="mc-titular">${x.total ? `${dura(x.total)} de sol directo` : 'Sin sol directo'} <small class="mc-cuando">${x.tramos.length ? x.tramos.map(([a, b]) => `de ${hora(a)} a ${hora(b)}`).join(' y ') : `el ${x.d} el sol no llega a tus fachadas`}</small></p>
    <p class="mc-leyenda"><span>☀️ Sale a las ${hora(sale.m)} y se pone a las ${hora(pone.m)}</span><span><i class="l-sol"></i>Horas con sol en tu piso</span><span><i class="l-mia"></i>Tu piso</span><span><i class="l-fachada"></i>Fachadas de tu piso</span></p>
    <p class="mc-txt">${lectura}</p>` : ''}
    <p class="nota">${piso ? `Hora oficial, día ${x.d}. Si el piso marcado no es el tuyo, toca el tuyo en el dibujo. ` : ''}Reparto de pisos según el plano de situación del dosier comercial (julio de 2024, plantas 2 y 4): no trae las letras y puede haber cambiado con el proyecto definitivo. No cuenta balcones ni los edificios de otras parcelas. Sí descuenta la sombra de nuestro propio edificio y la del bloque que se construirá en el solar del sur, contado con nuestra misma altura.</p>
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
// Dónde cae cada plaza y cada trastero según su número. Los planos no vienen numerados: aquí solo están los que
// conocemos por un plano de contrato (el trastero, con el punto del pasillo donde abre su puerta). El resto de
// vecinos toca el suyo una vez y queda guardado en su móvil.
const PLAZAS = { 10: [74.5, 31.4], 11: [74.5, 33.8] };
const TRASTEROS = { 53: { p: [56.6, 5], puerta: [56.6, 6.8] } };
const numeros = t => (String(t || '').match(/\d+/g) || []).map(Number);
const media = ps => (ps.length ? [ps.reduce((t, p) => t + p[0], 0) / ps.length, ps.reduce((t, p) => t + p[1], 0) / ps.length] : null);
const miTrastero = () => TRASTEROS[numeros(yo.trastero)[0]] || null;
const miPunto = marca => (marca === 'pPlaza' ? media(numeros(yo.plaza).map(n => PLAZAS[n]).filter(Boolean)) || yo.pPlaza : miTrastero()?.p || yo.pTrastero) || null;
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
    // Se llega andando hasta la puerta del trastero (si la sabemos) y de ahí al cuarto
    const puerta = miTrastero()?.puerta, hasta = desde => (puerta ? [...camino(RED_PIE, desde, puerta), punto] : camino(RED_PIE, desde, punto || asc));
    const calle = hasta(ENTRADA), d0 = largo(calle);
    lineas.push(['calle', calle]);
    pasos.push(['Entrada principal', `Chaflán de ${c.n} con ${c.o}`]);
    pasos.push([punto ? `Por el patio y el pasillo de trasteros hasta el tuyo${n ? `, el ${n}` : ''}` : `Por el patio hasta el portal ${yo.portal}`, `Unos ${num(d0)} m · ${tiempo(d0 / 1.3)}`]); total += d0 / 1.3;
    if (punto) {
      const casa = hasta(asc), d = largo(casa); lineas.push(['pie', casa]);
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
    ${situando || !punto ? '' : `<div class="mc-fila">${yo[marca] && punto === yo[marca] ? `<button type="button" class="mc-boton suave" data-acc="situar" data-q="${marca}">Mover mi ${que}</button><button type="button" class="mc-enlace" data-acc="quitar" data-q="${marca}">Quitar</button>` : ''}<button type="button" class="mc-enlace" data-acc="foto" data-src="casa/${coche ? 'garaje' : 'baja'}.jpg">Ampliar plano</button></div>`}
    <ol class="mc-ruta">${pasos.map(([t, d]) => `<li><strong>${t}</strong><small>${esc(d)}</small></li>`).join('')}</ol>
    ${coche ? `<p class="mc-total">De la calle a tu puerta: <strong>unos ${tiempo(total)}</strong></p>` : punto ? `<p class="mc-total">De la calle a tu trastero: <strong>unos ${tiempo(total)}</strong></p>` : ''}
    <p class="nota">${coche ? 'Plano del garaje del proyecto (marzo de 2026). La ruta sigue los carriles del plano. Las plazas no vienen numeradas en él: por eso la tuya la señalas tú una vez.' : 'Plano de planta baja del proyecto (marzo de 2026): los trasteros están en planta baja. El camino sigue el patio y los pasillos del plano; los trasteros no vienen numerados en él.'} El proyecto puede tener ajustes.</p>
  </section>`;
}

// ---------- Barrio ----------
const barrio = () => `<section class="tarjeta mc-barrio rv"><div><h3>A pie desde tu portal</h3><p class="mc-txt">Colegios, metro, súper y parques de Los Berrocales, con distancia y minutos andando.</p></div><button type="button" class="mc-boton suave" data-acc="barrio">Ver mi barrio</button></section>`;

// ---------- Pintar y eventos ----------
const SECCIONES = { ficha, donde, sol, rutas, barrio };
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
  if (a === 'elegir') {
    const caja = $('#mc-elige'); caja.querySelector('[name="piso"]').value = b.dataset.id;
    $$('.e-piso', caja).forEach(g => { const si = g === b; g.classList.toggle('mio', si); g.setAttribute('aria-pressed', String(si)); });
    $('#mc-elige-pie').textContent = 'Marcado. Si no es este, toca otro.'; navigator.vibrate?.(8); return;
  }
  if (a === 'editar') { editando = true; pintar(); window.scrollTo({ top: 0, behavior: 'instant' }); }
  else if (a === 'cancelar') { editando = false; pintar(); }
  else if (a === 'borrar') { if (confirm('¿Borrar tu ficha de este móvil?')) { yo = {}; editando = false; try { localStorage.removeItem(CLAVE); } catch {} ctx.marcar?.(0); pintar(); } }
  else if (a === 'maqueta') { yo.enMaqueta = true; guardar(); marcarEnMaqueta(true); repintar('donde'); }
  else if (a === 'sinmaqueta') { yo.enMaqueta = false; guardar(); ctx.marcar?.(0); ctx.aviso?.('Quitado de la maqueta'); repintar('donde'); }
  else if (a === 'piso') { if (b.dataset.id !== miPiso()?.id) { yo.piso = b.dataset.id; yo.ciegas = []; guardar(); navigator.vibrate?.(8); repintar('sol'); repintar('donde'); if (yo.enMaqueta !== false) marcarEnMaqueta(false); } }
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
  const plazas = [limpio('plaza'), limpio('plaza2')].flatMap(numeros).filter((v, i, l) => l.indexOf(v) === i);
  yo = { ...yo, portal, planta: +f.get('planta'), letra: limpio('letra').slice(0, 2), plaza: plazas.join(' y '), trastero: limpio('trastero') };
  const piso = String(f.get('piso') || '');
  if (piso && PISOS.some(p => p.id === piso && p.portal === portal)) { if (piso !== antes.piso) delete yo.ciegas; yo.piso = piso; }
  else if (cambiaPortal) { delete yo.piso; delete yo.ciegas; }   // otro portal sin piso elegido: se elige después
  yo.enMaqueta = true;
  delete yo.tipo; delete yo.mira;
  if (antes.plaza && antes.plaza !== yo.plaza) delete yo.pPlaza;          // otra plaza: hay que volver a señalarla
  if (antes.trastero && antes.trastero !== yo.trastero) delete yo.pTrastero;
  delete yo.mudanza;
  editando = false; guardar(); marcarEnMaqueta(false); pintar(); window.scrollTo({ top: 0, behavior: 'instant' });
}

export function casa(contexto) {
  ctx = contexto;
  const raiz = $('#casa');
  if (!raiz.dataset.listo) {
    raiz.dataset.listo = '1'; raiz.addEventListener('click', alPulsar); raiz.addEventListener('submit', alGuardar);
    raiz.addEventListener('change', e => { if (e.target.name === 'portal') $('#mc-elige').innerHTML = elige(e.target.value, null); });
  }
  situando = null; pintar();
}
// Lo guardado, para que la maqueta pueda marcar tu piso al arrancar
export const miCasa = () => (yo.portal && yo.enMaqueta !== false ? { portal: yo.portal, planta: yo.planta, pts: miPiso()?.pts } : null);
function marcarEnMaqueta(ver) { if (yo.portal) ctx.marcar?.(yo.portal, yo.planta, ver, miPiso()?.pts); }
