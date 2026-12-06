// Prototipo de la pantalla inicial: tres direcciones con un selector para compararlas.
// Aislado de la app: solo reutiliza la maqueta 3D (visor.js) y los datos del informe.
import { POR_CLAVE } from './modelo.js';
import { Visor } from './visor.js';

const INICIO = new Date(2026, 9, 27), ENTREGA = new Date(2028, 9, 27);
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const num = (v, d = 2) => v.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d });
const ent = v => Math.round(v).toLocaleString('es-ES');

const estado = { informes: [], mes: 0, mostrado: 0, resaltar: true, vista: 'aerea' };
const inf = (i = estado.mes) => estado.informes[i];
const val = (k, i = estado.mes) => inf(i)?.capitulos[k] ?? 0;

function datos() {
  const i = inf(), prev = inf(estado.mes - 1);
  const hoy = Date.now(), total = ENTREGA - INICIO;
  const faltan = Math.max(0, Math.ceil((ENTREGA - hoy) / 864e5));
  const movs = Object.keys(i.capitulos).map(k => ({ k, n: POR_CLAVE[k]?.n ?? k, v: val(k), d: val(k) - (prev ? val(k, estado.mes - 1) : 0) }))
    .filter(m => m.v > 0).sort((a, b) => b.d - a.d);
  return {
    general: i.general, delta: prev ? i.general - prev.general : null, n: i.n, etiqueta: i.etiqueta,
    faltan, dias: Math.max(0, Math.round((hoy - INICIO) / 864e5)), plazo: Math.min(1, Math.max(0, (hoy - INICIO) / total)),
    activos: movs.length, movs,
  };
}

// ---------- Piezas comunes ----------
const ICO = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a.8.8 0 0 0 1.2.7l10.3-6.5a.8.8 0 0 0 0-1.4L9.2 4.8A.8.8 0 0 0 8 5.5z" fill="currentColor"/></svg>',
  vista: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 3 8l9 5 9-5zM3 13l9 5 9-5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  luz: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
  color: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5s6 6.4 6 10.4a6 6 0 0 1-12 0c0-4 6-10.4 6-10.4z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>',
  casa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V9l8-5 8 5v11M9 20v-6h6v6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  barras: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19V11M12 19V5M19 19v-5" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/></svg>',
  foto: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5.5" width="17" height="13" rx="3" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="9" cy="10.5" r="1.6" fill="currentColor"/><path d="m4.5 17 5-4.5 3.5 3 2.5-2 4 3.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>',
  hitos: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="7" cy="6" r="2.2" fill="currentColor"/><circle cx="7" cy="12" r="2.2" fill="currentColor"/><circle cx="7" cy="18" r="2.2" fill="currentColor"/><path d="M12 6h7M12 12h5M12 18h7" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
  llave: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="15" r="4" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="m11 12 8.5-8.5M16 7l2.5 2.5M13.5 9.5l2 2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
  pala: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18h16M6 18l2-7h8l2 7M10 11V6h4v5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"/></svg>',
};

const meses = () => `<div class="meses" role="group" aria-label="Informe">${estado.informes.map((m, i) =>
  `<button type="button" data-mes="${i}" aria-pressed="${i === estado.mes}">${m.etiqueta.slice(0, 3)}</button>`).join('')}</div>`;

const barra = () => `<nav class="tabs" aria-label="Secciones">${[['Obra', ICO.casa], ['Avance', ICO.barras], ['Fotos', ICO.foto], ['Hitos', ICO.hitos]].map(([t, i], n) =>
  `<button type="button" data-tab ${n === 0 ? 'aria-current="page"' : ''}>${i}<span>${t}</span></button>`).join('')}</nav>`;

const filas = d => d.movs.map((m, i) => `
  <li class="mov" style="--i:${i}">
    <span class="mov-ico">${m.d > 1 ? ICO.pala : ICO.barras}</span>
    <span class="mov-txt"><strong>${m.n}</strong><small>${num(m.v)} % hecho</small></span>
    <span class="mov-delta">${m.d > 0.004 ? '+' + num(m.d) : '='}<small> pts</small></span>
  </li>`).join('');

// ---------- 1 · Noche: inmersiva, la cifra manda y debajo una lista de movimientos ----------
const noche = () => { const d = datos(); return `
<div class="v v-noche" data-momento="noche">
  <div class="escena" data-slot="maqueta"></div>
  <header class="n-cab entra" style="--i:0">
    <div><p class="n-ante">Residencial Sauco</p>
      <p class="n-cifra"><span data-d="general">0,00</span><small>%</small></p>
      <p class="n-sub"><span class="n-delta" data-d="delta"></span></p></div>
    ${meses()}
  </header>
  <section class="n-hoja">
    <div class="n-acciones entra" style="--i:1">
      <button type="button" data-accion="play"><i>${ICO.play}</i><span>Reproducir</span></button>
      <button type="button" data-accion="vista"><i>${ICO.vista}</i><span data-d="vista">Planta</span></button>
      <button type="button" data-accion="luz"><i>${ICO.luz}</i><span>Luz</span></button>
      <button type="button" data-accion="color" aria-pressed="true"><i>${ICO.color}</i><span>Resaltar</span></button>
    </div>
    <div class="n-tarjeta entra" style="--i:2">
      <div class="n-llaves"><span class="n-llave">${ICO.llave}</span>
        <div><strong><span data-d="faltan"></span> días</strong><small>para la entrega de llaves</small></div></div>
      <span class="n-plazo"><b data-d="plazo"></b></span>
    </div>
    <div class="n-tarjeta entra" style="--i:3">
      <h2>Este mes <span data-d="activos-txt"></span></h2>
      <ul class="movs" data-d="movs">${filas(d)}</ul>
    </div>
  </section>
  ${barra()}
</div>`; };

// ---------- 2 · Cristal: la maqueta ocupa toda la pantalla y la interfaz flota encima ----------
const cristal = () => { const d = datos(); return `
<div class="v v-cristal" data-momento="dia" data-lejos="1.4">
  <div class="escena" data-slot="maqueta"></div>
  <header class="c-cab vidrio entra" style="--i:0">
    <div><strong>Residencial Sauco</strong><small data-d="informe"></small></div>
    ${meses()}
  </header>
  <div class="c-lado entra" style="--i:1">
    <button type="button" class="vidrio" data-accion="play" aria-label="Reproducir la obra">${ICO.play}</button>
    <button type="button" class="vidrio" data-accion="vista" aria-label="Cambiar de vista">${ICO.vista}</button>
    <button type="button" class="vidrio" data-accion="luz" aria-label="Cambiar la luz">${ICO.luz}</button>
  </div>
  <section class="c-hoja vidrio" data-hoja="baja" aria-label="Avance de la obra">
    <button type="button" class="c-tirador" aria-label="Abrir o cerrar el detalle"><i></i></button>
    <div class="c-resumen">
      <p class="c-cifra"><span data-d="general">0,00</span><small>%</small></p>
      <div class="c-txt"><strong>de la obra hecha</strong><small data-d="delta"></small></div>
      <div class="c-anillo" aria-hidden="true"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18"/><circle class="arco" cx="22" cy="22" r="18" data-d="arco"/></svg>${ICO.llave}</div>
    </div>
    <div class="c-tramos" aria-hidden="true" data-d="tramos"></div>
    <p class="c-pie"><span><b data-d="faltan"></b> días para las llaves</span><span><b data-d="activos"></b> capítulos en marcha</span></p>
    <div class="c-detalle">
      <h2>Este mes</h2>
      <ul class="movs" data-d="movs">${filas(d)}</ul>
    </div>
  </section>
  ${barra()}
</div>`; };

// ---------- 3 · Color: bloques de color grandes, tipo cartel, en una rejilla ----------
const color = () => `
<div class="v v-color" data-momento="atardecer">
  <header class="k-cab entra" style="--i:0"><h1>Sauco</h1>${meses()}</header>
  <section class="k-heroe entra" style="--i:1">
    <p class="k-etq" data-d="informe"></p>
    <p class="k-cifra"><span data-d="general">0,00</span><small>%</small></p>
    <p class="k-lema">de nuestra casa ya está hecha</p>
    <div class="k-pista" aria-hidden="true" data-d="pista"></div>
    <p class="k-pista-pie"><span>oct 2026</span><span>mes <b data-d="mes-obra"></b> de 24</span><span>oct 2028</span></p>
  </section>
  <section class="k-maqueta entra" style="--i:2">
    <div class="escena" data-slot="maqueta"></div>
    <button type="button" class="k-play" data-accion="play">${ICO.play}<span>Ver cómo crece</span></button>
    <div class="k-ctrl"><button type="button" data-accion="vista" aria-label="Cambiar de vista">${ICO.vista}</button><button type="button" data-accion="luz" aria-label="Cambiar la luz">${ICO.luz}</button></div>
  </section>
  <div class="k-rejilla">
    <section class="k-ficha k-verde entra" style="--i:3"><span class="k-ico">${ICO.llave}</span><strong data-d="faltan"></strong><small>días para las llaves</small></section>
    <section class="k-ficha k-crema entra" style="--i:4"><strong><span data-d="activos"></span><em>/32</em></strong><small>capítulos en marcha</small><div class="k-puntos" data-d="puntos" aria-hidden="true"></div></section>
    <section class="k-ficha k-tinta k-ancha entra" style="--i:5">
      <h2>Lo que más ha crecido</h2>
      <ul class="k-top" data-d="top"></ul>
    </section>
  </div>
  ${barra()}
</div>`;

const variants = [noche, cristal, color];

// ---------- Maqueta 3D: una sola, se recoloca en cada variante ----------
const caja = document.createElement('div'); caja.className = 'maqueta';
const lienzo = document.createElement('canvas'); lienzo.setAttribute('aria-label', 'Maqueta 3D. Arrastra para girar, pellizca para acercar.');
caja.appendChild(lienzo);
let visor = null;
const LUCES = ['dia', 'atardecer', 'noche'];

function luz(nombre) { caja.dataset.momento = nombre; visor?.momento(nombre); }

// ---------- Pintar datos ----------
let cuenta = 0;
function contar(desde, hasta, dur) {
  cancelAnimationFrame(cuenta);
  const t0 = performance.now(), els = $$('[data-d="general"]');
  const paso = ahora => {
    const t = dur && !reducido ? Math.min(1, (ahora - t0) / dur) : 1, e = 1 - Math.pow(1 - t, 4);
    estado.mostrado = desde + (hasta - desde) * e;
    els.forEach(el => { el.textContent = num(estado.mostrado); });
    if (t < 1) cuenta = requestAnimationFrame(paso);
  };
  cuenta = requestAnimationFrame(paso);
}

function refrescar(dur = 1200, desde = estado.mostrado) {
  const d = datos(), pon = (clave, fn) => $$(`[data-d="${clave}"]`).forEach(fn);
  pon('delta', el => { el.textContent = d.delta == null ? 'Primer informe' : `+${num(d.delta)} pts este mes`; });
  pon('informe', el => { el.textContent = `Informe nº ${d.n} · ${d.etiqueta.toLowerCase()}`; });
  pon('faltan', el => { el.textContent = ent(d.faltan); });
  pon('activos', el => { el.textContent = d.activos; });
  pon('activos-txt', el => { el.textContent = `${d.activos} ${d.activos === 1 ? 'capítulo' : 'capítulos'} en marcha`; });
  pon('mes-obra', el => { el.textContent = Math.max(1, Math.ceil(d.plazo * 24)); });
  pon('plazo', el => { el.style.transform = `scaleX(${Math.max(0.03, d.plazo)})`; });
  pon('movs', el => { el.innerHTML = filas(d); });
  pon('vista', el => { el.textContent = estado.vista === 'aerea' ? 'Planta' : 'Aérea'; });
  pon('arco', el => { const L = 2 * Math.PI * 18; el.style.strokeDasharray = L; el.style.strokeDashoffset = L * (1 - Math.max(0.02, d.plazo)); });
  // Cristal: 20 tramos, cada uno un 5 % de la obra
  pon('tramos', el => { el.innerHTML = Array.from({ length: 20 }, (_, i) => `<i><b style="transform:scaleX(${Math.max(0, Math.min(1, d.general / 5 - i))})"></b></i>`).join(''); });
  // Color: 24 meses de obra
  pon('pista', el => { const m = Math.max(1, Math.ceil(d.plazo * 24)); el.innerHTML = Array.from({ length: 24 }, (_, i) => `<i class="${i < m - 1 ? 'hecho' : i === m - 1 ? 'hoy' : ''}"></i>`).join(''); });
  pon('puntos', el => { el.innerHTML = Array.from({ length: 32 }, (_, i) => `<i class="${i < d.activos ? 'on' : ''}"></i>`).join(''); });
  pon('top', el => { const max = Math.max(...d.movs.map(m => m.v), 1); el.innerHTML = d.movs.slice(0, 3).map(m => `<li><span>${m.n}</span><b>${num(m.v, 1)} %</b><i><u style="transform:scaleX(${Math.max(0.04, m.v / max)})"></u></i></li>`).join(''); });
  $$('.meses button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.mes === estado.mes)));
  contar(desde, d.general, dur);
}

function reproducir() {
  const cero = Object.fromEntries(Object.keys(inf().capitulos).map(k => [k, 0]));
  visor?.valores(cero, false);
  setTimeout(() => { visor?.valores(inf().capitulos, 3200); visor?.orbitar(5200); }, 120);
  refrescar(3200, 0);
}

// ---------- Hoja de Cristal: se arrastra entre dos alturas ----------
function hoja(el) {
  const tirador = $('.c-tirador', el); let y0 = null, movido = 0;
  const oculto = () => el.offsetHeight - $('.c-detalle', el).offsetTop - parseFloat(getComputedStyle(el).paddingBottom);
  const abierta = () => el.dataset.hoja === 'alta';
  const fijar = alta => { el.dataset.hoja = alta ? 'alta' : 'baja'; el.style.transform = ''; el.style.transition = ''; };
  el.style.setProperty('--oculto', oculto() + 'px');
  const mover = ev => {
    if (y0 == null) return; movido = ev.clientY - y0;
    const tope = oculto(); let y = (abierta() ? 0 : tope) + movido;
    if (y < 0) y /= 4; if (y > tope) y = tope + (y - tope) / 4;   // resistencia en los extremos
    el.style.transition = 'none'; el.style.transform = `translateY(${y}px)`;
  };
  const soltar = () => {
    if (y0 == null) return; y0 = null;
    if (Math.abs(movido) < 6) fijar(!abierta()); else fijar(abierta() ? movido < 60 : movido < -60);
  };
  [tirador, $('.c-resumen', el)].forEach(z => {
    z.addEventListener('pointerdown', ev => { y0 = ev.clientY; movido = 0; z.setPointerCapture(ev.pointerId); });
    z.addEventListener('pointermove', mover); z.addEventListener('pointerup', soltar); z.addEventListener('pointercancel', soltar);
  });
  tirador.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); fijar(!abierta()); } });
}

// ---------- Acciones ----------
document.addEventListener('click', ev => {
  const mes = ev.target.closest('[data-mes]'), acc = ev.target.closest('[data-accion]'), tab = ev.target.closest('[data-tab]');
  if (mes) { estado.mes = +mes.dataset.mes; visor?.valores(inf().capitulos, 1200); refrescar(); }
  if (tab) $$('[data-tab]').forEach(b => { if (b === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  if (!acc) return;
  const a = acc.dataset.accion;
  if (a === 'play') reproducir();
  if (a === 'vista') { estado.vista = estado.vista === 'aerea' ? 'planta' : 'aerea'; visor?.vista(estado.vista); refrescar(0); }
  if (a === 'luz') luz(LUCES[(LUCES.indexOf(caja.dataset.momento) + 1) % 3]);
  if (a === 'color') { estado.resaltar = !estado.resaltar; acc.setAttribute('aria-pressed', String(estado.resaltar)); visor?.resaltarAvance(estado.resaltar); }
});

// ---------- Selector (cableado de referencia; la maqueta se conserva entre variantes) ----------
const stage = document.getElementById('stage');
const picker = document.querySelector('.proto-picker');
const highlight = picker.querySelector('.proto-picker-highlight');
const items = [...picker.querySelectorAll('.proto-picker-item:not(.proto-picker-replay)')];
const replay = picker.querySelector('.proto-picker-replay');
let current = 0;

function moveHighlight() {
  const el = items[current];
  highlight.style.width = el.offsetWidth + 'px';
  highlight.style.transform = `translateX(${el.offsetLeft}px)`;
}

function mount(i) {
  caja.remove();
  stage.innerHTML = '';
  // Clear first, render next frame, so entrance animations re-run.
  requestAnimationFrame(() => {
    stage.innerHTML = variants[i]();
    window.scrollTo(0, 0);
    const v = stage.firstElementChild;
    document.body.dataset.variante = v.classList[1];
    $('[data-slot="maqueta"]', v).appendChild(caja);
    estado.vista = 'aerea'; estado.resaltar = true; visor?.resaltarAvance(true);
    luz(v.dataset.momento);
    visor?.ajustar(); visor?.vista('aerea', false);
    // En lienzos muy altos la cámara se queda corta: se aleja lo que pida la variante
    const lejos = +v.dataset.lejos || 1; if (visor && lejos !== 1) { visor.camara.position.sub(visor.ctrl.target).multiplyScalar(lejos).add(visor.ctrl.target); visor.ctrl.update(); }
    const h = $('.c-hoja', v); if (h) hoja(h);
    // La obra crece desde el informe anterior hasta el actual, y la cifra sube con ella
    const prev = inf(estado.mes - 1);
    if (visor && prev) { visor.valores(prev.capitulos, false); setTimeout(() => visor.valores(inf().capitulos, 1600), 250); }
    refrescar(1600, prev ? prev.general : 0);
  });
}

function setActive(i) {
  if (i < 0 || i >= variants.length) return;
  current = i;
  items.forEach((el, j) => {
    el.toggleAttribute('data-active', j === i);
    if (j === i) el.setAttribute('aria-current', 'true');
    else el.removeAttribute('aria-current');
  });
  moveHighlight();
  const url = new URL(location);
  url.searchParams.set('v', i + 1);
  history.replaceState(null, '', url);
  mount(i);
}

items.forEach((el, i) => el.addEventListener('click', () => setActive(i)));
replay?.addEventListener('click', () => mount(current));
window.addEventListener('resize', moveHighlight);

document.addEventListener('keydown', (e) => {
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= variants.length) setActive(n - 1);
  else if (e.key === 'ArrowRight') setActive((current + 1) % variants.length);
  else if (e.key === 'ArrowLeft') setActive((current - 1 + variants.length) % variants.length);
  else if (e.key === 'r' || e.key === 'R') mount(current);
});

// ---------- Arranque ----------
const res = await fetch('datos/avance.json', { cache: 'no-cache' });
estado.informes = (await res.json()).informes;
estado.mes = estado.informes.length - 1;
try { visor = new Visor(lienzo, { alSeleccionar: () => {} }); visor.valores(inf().capitulos, false); if (location.hostname === 'localhost') window.__visor = visor; }
catch (err) { console.error('No se pudo crear la maqueta', err); }

setActive((parseInt(new URLSearchParams(location.search).get('v'), 10) || 1) - 1);
// Enable the slide only after first paint, so load doesn't animate.
requestAnimationFrame(() => requestAnimationFrame(() => picker.setAttribute('data-ready', '')));
