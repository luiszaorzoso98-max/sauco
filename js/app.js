// Sauco · app de seguimiento de obra. Pantallas, navegación y datos.
import { CAPS, BLOQUES, POR_CLAVE, NIVELES, NOMBRE_NIVEL } from './modelo.js';
import { Visor } from './visor.js?v=0.9.69';
import { barrio, salirBarrio } from './barrio.js?v=0.9.69';
import { cerrarArranque } from './intro.js?v=0.9.69';
import * as Nov from './novedades.js?v=0.9.69';
import * as Uso from './uso.js?v=0.9.69';

const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];
const INICIO_OBRA = new Date('2026-10-27');   // acta de replanteo e inicio de las obras
// Entrega: estimada en 24 meses desde el inicio hasta tener la fecha oficial de la cooperativa.
const ENTREGA = { fecha: new Date('2028-10-27'), estimada: true };

// Comunicados e hitos de la cooperativa (canal Documentos de Telegram). Desde el 16/11/2026, en el Área de Clientes.
const HITOS = [
  { f:'2026-12-15', t:'Visita de la comisión de obras', d:'La excavación ha llegado a la profundidad necesaria y se están haciendo los pilotes. Han aparecido rocas en el terreno y, en algunos pilotes, huecos que se han rellenado con mortero. Ya funcionan algunos centros de transformación del barrio y se va a solicitar a Unión Fenosa la luz de la obra y la definitiva.' },
  { f:'2026-11-10', t:'Nueva área privada para socios', d:'Desde el 16 de noviembre, las comunicaciones con la cooperativa pasan al Área de Clientes.' },
  { f:'2026-11-06', t:'Informe de obra nº 1 · octubre', d:'Primer informe mensual de CIMA Proyectos.', clave:true },
  { f:'2026-10-27', t:'Acta de replanteo e inicio de las obras', d:'Arranca oficialmente la construcción.', clave:true },
  { f:'2026-10-16', t:'Comunicado de avances', d:'Estado de la promoción a mediados de octubre.' },
  { f:'2026-10-15', t:'Pólizas individuales del seguro de afianzamiento', d:'Garantía de las cantidades aportadas por cada socio.' },
  { f:'2026-09-17', t:'Comunicado de avances', d:'Estado de la promoción en septiembre.' },
  { f:'2026-08-06', t:'Actualización del estado de la promoción', d:'' },
  { f:'2026-07-23', t:'Recibida la Etapa 1 de Los Berrocales', d:'El Ayuntamiento recibe la urbanización de la primera etapa del barrio. Fuente: losberrocales.es.' },
  { f:'2026-07-22', t:'Actualización del estado de la promoción', d:'' },
  { f:'2026-06-22', t:'Planta baja actualizada (junio 2026)', d:'Plano de la planta baja con los cambios de junio.' },
  { f:'2026-06-18', t:'Normas de la promoción', d:'Versión de diciembre de 2024.' },
  { f:'2026-06-15', t:'Licencia de obras', d:'Expediente 350/2026/19324.', clave:true },
  { f:'2026-05-26', t:'Actualización del estado de la promoción', d:'' },
  { f:'2026-04-17', t:'Acta y presentación de la asamblea general', d:'Asamblea general ordinaria del 23 de marzo de 2026.' },
  { f:'2026-04-09', t:'Autorizado edificar a la vez que se urbaniza la Etapa 3', d:'Permite construir Sauco mientras se terminan las calles de su etapa. Fuente: losberrocales.es.' },
  { f:'2026-03-06', t:'Convocatoria de la asamblea general', d:'Con el escrito de delegación de voto.' },
];

// Simulación: la obra al porcentaje que se elija. No son datos reales.
// Cada capítulo avanza entre un inicio y un fin (en % de la obra total), según el orden típico de una obra residencial.
const CALENDARIO = {
  'MOVIMIENTO DE TIERRAS': [0, 8], 'SANEAMIENTO': [5, 12], 'CIMENTACION': [6, 18], 'ESTRUCTURAS': [15, 45],
  'ALBAÑILERIA': [32, 70], 'PREFABRICADOS': [45, 75], 'AISLAMIENTO TERMICO Y ACUSTICO': [42, 75], 'IMPERMEABILIZACIONES': [28, 80],
  'CUBIERTAS': [44, 72], 'CARPINTERIA EXTERIOR': [52, 82], 'CERRAJERIA': [62, 92], 'VIDRIERIA Y TRANSLUCIDOS': [64, 88],
  'INSTALACIONES DE ELECTRICIDAD': [40, 90], 'INSTALACIONES DE TELECOMUNICACIONES': [52, 90], 'INSTALACIONES DE FONTANERIA': [40, 88],
  'INSTALACIONES DE CLIMATIZACION': [52, 88], 'INSTALACIONES DE CALIDAD DEL AIRE': [52, 88], 'INSTALACIONES DE EXTRACCION': [40, 85],
  'INSTALACIONES DE PCI': [40, 92], 'INSTALACIONES DE ELEVACION': [68, 95], 'INSTALACION FOTOVOLTAICA': [80, 95],
  'SOLADOS Y ALICATADOS': [58, 90], 'APARATOS SANITARIOS': [80, 96], 'CARPINTERIA INTERIOR': [74, 96], 'PINTURAS': [78, 99],
  'PISCINA': [66, 95], 'URBANIZACION': [78, 100], 'JARDINERIA': [86, 100], 'VARIOS': [0, 100],
  'CONTROL DE CALIDAD': [0, 100], 'SEGURIDAD Y SALUD': [0, 100], 'GESTION DE RESIDUOS': [0, 100],
};
function simulacion(general) {
  const capitulos = Object.fromEntries(Object.entries(CALENDARIO).map(([k, [a, b]]) =>
    [k, Math.round(Math.max(0, Math.min(1, (general - a) / (b - a))) * 1000) / 10]));
  return { n: '—', mes: 'simulacion', etiqueta: 'Simulación', general, simulacion: true, notas: {}, capitulos };
}

const estado = { medida: 'meses', informes: [], reales: [], mes: 0, sel: null, pantalla: 'obra', fotos: [], foto: 0, sim: false, simPct: 50, play: false, genMostrado: 0, avVista: 'caps', album: null };
let visor = null;

// ---------- Formato ----------
const faseDe = v => v < 15 ? 'cimientos' : v < 45 ? 'estructura' : v < 75 ? 'fachadas' : v < 96 ? 'acabados' : 'entrega';
const pct = (v, dec = 1) => (v ?? 0).toLocaleString('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec });
const delta = v => (v > 0 ? '+' : '') + pct(v, 1);
const fecha = iso => new Date(iso + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const informe = (i = estado.mes) => estado.informes[i];
const val = (k, i = estado.mes) => informe(i)?.capitulos?.[k] ?? 0;
const dif = (k, i = estado.mes) => i > 0 ? val(k, i) - val(k, i - 1) : val(k, i);
const capsDe = g => CAPS.filter(c => c.g === g);
const mediaBloque = (g, i) => { const cs = capsDe(g); return cs.reduce((s, c) => s + val(c.k, i), 0) / cs.length; };

function anillo(v, tam = 52) {
  const r = 22, L = 2 * Math.PI * r, off = L * (1 - Math.min(100, v) / 100);
  return `<div class="anillo" style="width:${tam}px;height:${tam}px"><svg viewBox="0 0 52 52" aria-hidden="true">
    <circle class="fondo-anillo" cx="26" cy="26" r="${r}" fill="none" stroke-width="5"/>
    <circle class="arco ${v > 0 && v < 100 ? 'curso' : v >= 100 ? 'hecho' : ''}" cx="26" cy="26" r="${r}" fill="none" stroke-width="5" stroke-dasharray="${L}" stroke-dashoffset="${v > 0 ? Math.min(off, L - 2) : L}"/>
  </svg><span>${v >= 10 || v === 0 ? Math.round(v) : pct(v)}%</span></div>`;
}
const chev = '<svg class="chev" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 7.5 10 12.5 15 7.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function aviso(texto, ms = 2200) {
  const a = $('#aviso'); a.textContent = texto; a.classList.add('ver');
  clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove('ver'), ms);
}

// ---------- Obra ----------
function pintarResumen() {
  const inf = informe(), prev = informe(estado.mes - 1);
  const d = prev ? inf.general - prev.general : null;
  // Días para las llaves. En la simulación bajan en línea recta con el avance: toda la obra al 0 % y cero al 100 %.
  // Es una estimación: reparte por igual los días entre el inicio de obra y la entrega prevista.
  const faltan = inf.simulacion ? Math.round((ENTREGA.fecha - INICIO_OBRA) / 864e5 * (1 - inf.general / 100))
    : Math.max(0, Math.ceil((ENTREGA.fecha - Date.now()) / 864e5));
  // En las esquinas de abajo: la cifra de avance y los días que faltan para las llaves
  const sub = inf.simulacion ? `Simulación · ${faseDe(inf.general)}` : d == null ? 'Primer informe' : `${delta(d)} pts este mes`;
  const [mesNom, mesAno] = inf.etiqueta.split(' ');
  // La vía del tiempo: una marca por cada mes del plazo, desde el inicio de obra hasta la entrega prevista
  const nMes = f => (f.getFullYear() - INICIO_OBRA.getFullYear()) * 12 + f.getMonth() - INICIO_OBRA.getMonth();
  const deInf = i => { const [a, m] = i.mes.split('-').map(Number); return (a - INICIO_OBRA.getFullYear()) * 12 + m - 1 - INICIO_OBRA.getMonth(); };
  const meses = nMes(ENTREGA.fecha) + 1, hay = new Set(estado.reales.map(deInf));
  const aqui = Math.max(0, Math.min(meses - 1, inf.simulacion ? Math.round(inf.general / 100 * (meses - 1)) : deInf(inf)));
  $('#mes-via').innerHTML = Array.from({ length: meses }, (_, k) => `<i class="${k === aqui ? 'hoy' : k < aqui ? 'hecho' : hay.has(k) ? 'hay' : ''}"></i>`).join('');
  const cuando = inf.simulacion ? `Sim. · ≈ mes ${aqui + 1}/${meses}` : `${mesNom.slice(0, 3)} ${mesAno || ''} · mes ${aqui + 1}/${meses}`;
  $('#hero').innerHTML = `<strong class="c-num"><span id="gen-num">${pct(estado.genMostrado, 2)}</span><small>%</small></strong><span class="c-sub">${cuando}</span>`;
  const est = inf.simulacion || ENTREGA.estimada;
  $('#llaves').innerHTML = `<strong>${faltan.toLocaleString('es-ES')}</strong><span>días${est ? ' est.' : ''}<svg class="flechita" viewBox="0 0 10 10" aria-hidden="true"><path d="M2.5 4l2.5 2.5L7.5 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
  $('#llaves').setAttribute('aria-label', `${faltan} días para las llaves${est ? ' (estimado)' : ''}. Ver otras maneras de contarlo`);
  pintarDias(faltan, !!inf.simulacion);
  contar(estado.genMostrado, inf.general, estado.durMes ?? 1400);
}

// Lo que falta para las llaves, contado de otras maneras. El panel nace de la píldora de días y vuelve a ella al
// cerrarse: la píldora se queda donde estaba (arriba a la derecha del panel) y el resto se recorta a su alrededor.
// Dentro, una cifra grande que cambia cifra a cifra, y una tira de puntos con toda la obra: lo que ya pasó y lo que falta.
const MEDIDAS = [
  { k: 'meses', n: 'Meses', que: 'meses', uno: 'un mes', medio: 'medio mes', dias: 30.44, dec: 1, forma: 'cuadro', nota: d => `${fmtN(d / 365.25, 1)} años, dicho rápido` },
  { k: 'findes', n: 'Findes', que: 'fines de semana', uno: 'un fin de semana', medio: 'medio finde', dias: 7, nota: () => 'para acercarse a ver cómo va la grúa' },
  { k: 'lunas', n: 'Lunas', que: 'lunas llenas', uno: 'una luna llena', medio: 'media luna', dias: 29.53, nota: () => 'la última ya la veis desde la terraza' },
  { k: 'cafes', n: 'Cafés', que: 'cafés', uno: 'un café', medio: 'medio café', dias: 0.5, nota: () => 'a dos al día, sin contar los de la mudanza' },
  { k: 'ikea', n: 'Ikea', que: 'visitas a Ikea', uno: 'una visita', medio: 'media visita', dias: 45, forma: 'cuadro', nota: () => '«solo a mirar»' },
];
const EASE_SALE = 'cubic-bezier(0.23, 1, 0.32, 1)';
const fmtN = (v, dec = 0) => v.toLocaleString('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec });
const valorDe = (m, d) => (m.k === 'findes' ? Math.floor(d / 7) : m.dec ? +(d / m.dias).toFixed(m.dec) : Math.round(d / m.dias));
const PUNTOS = 100;
function montarDias(caja) {
  caja.dataset.listo = '1';
  caja.innerHTML = `<div class="dias-sombra" aria-hidden="true"></div>
    <div class="dias-caja">
      <button type="button" class="dias-chip" data-cerrar aria-label="Cerrar"><strong id="dc-dias"></strong><span id="dc-est"></span></button>
      <div class="dias-cab dc" style="--o:0"><span>Para las llaves</span><small id="dc-entrega"></small></div>
      <p class="dias-cifra dc" style="--o:1"><strong class="rueda" id="dias-num"></strong><span id="dias-que"></span></p>
      <p class="dias-nota dc" style="--o:2" id="dias-nota"></p>
      <div class="dias-pts dc" style="--o:3" id="dias-pts" aria-hidden="true">${'<i></i>'.repeat(PUNTOS)}</div>
      <p class="dias-ley dc" style="--o:4"><span><i class="ya"></i>Ya pasado</span><span><i class="falta"></i>Lo que falta</span><em id="dias-esc"></em></p>
      <div class="dias-seg dc" style="--o:5" id="dias-seg" role="group" aria-label="Cómo contarlo"><b aria-hidden="true"></b>${MEDIDAS.map(x => `<button type="button" data-medida="${x.k}" aria-pressed="false">${x.n}</button>`).join('')}</div>
    </div>`;
  caja.addEventListener('click', e => {
    if (e.target.closest('[data-cerrar]')) return menu(null);
    const b = e.target.closest('[data-medida]');
    if (b && b.dataset.medida !== estado.medida) { estado.medida = b.dataset.medida; visor?.pausa?.(760); dibujarDias('cambia'); }
  });
}
function pintarDias(n, sim) {
  const caja = $('#menu-dias');
  pintarDias.n = n; pintarDias.sim = sim;
  if (!caja.dataset.listo) montarDias(caja);
  $('#dc-dias').textContent = fmtN(n); $('#dc-est').textContent = `días${sim || ENTREGA.estimada ? ' est.' : ''}`;
  $('#dc-entrega').textContent = sim ? 'Con el avance simulado' : `${ENTREGA.fecha.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(/^./, c => c.toUpperCase())}${ENTREGA.estimada ? ', estimada' : ''}`;
  if (caja.classList.contains('abierto')) dibujarDias('quieto');
}
// Una cifra que cambia como en iOS: solo las cifras distintas, la nueva entra por abajo si sube (por arriba si baja)
// y la vieja se va por el lado contrario, desenfocándose. Las que sobran se pliegan; las que faltan se abren.
function rodar(el, texto, sube, animar) {
  const vivos = () => [...el.children].filter(x => !x.classList.contains('sale'));
  el.setAttribute('aria-label', texto);
  if (!animar || reducido || !vivos().length) { el.innerHTML = [...texto].map(c => `<span class="dg" data-c="${c}"><i>${c}</i></span>`).join(''); return; }
  const dir = sube ? 1 : -1, viejos = vivos().reverse(), nuevos = [...texto].reverse();
  const entra = (i, d) => i.animate([{ transform: `translateY(${0.45 * dir}em)`, opacity: 0, filter: 'blur(2px)' }, { transform: 'none', opacity: 1, filter: 'blur(0px)' }], { duration: 460, delay: d, easing: EASE_SALE, fill: 'backwards' });
  const sale = (i, d) => { i.classList.add('fuera'); i.animate([{ transform: 'none', opacity: 1, filter: 'blur(0px)' }, { transform: `translateY(${-0.45 * dir}em)`, opacity: 0, filter: 'blur(2px)' }], { duration: 280, delay: d, easing: EASE_SALE, fill: 'forwards' }).onfinish = () => i.remove(); };
  let k = 0;
  for (let p = 0; p < Math.max(viejos.length, nuevos.length); p++) {
    const hueco = viejos[p], c = nuevos[p];
    if (hueco && c !== undefined && hueco.dataset.c === c) continue;
    const d = k++ * 32;
    if (hueco && c !== undefined) {
      hueco.dataset.c = c; const v = hueco.querySelector('i:not(.fuera)'); if (v) sale(v, d);
      const ni = document.createElement('i'); ni.textContent = c; hueco.append(ni); entra(ni, d);
    } else if (hueco) {
      hueco.classList.add('sale'); const w = hueco.offsetWidth;
      hueco.querySelectorAll('i:not(.fuera)').forEach(i => sale(i, d));
      hueco.animate([{ width: `${w}px` }, { width: '0px' }], { duration: 360, delay: d, easing: EASE_SALE, fill: 'forwards' }).onfinish = () => hueco.remove();
    } else {
      const nh = document.createElement('span'), ni = document.createElement('i');
      nh.className = 'dg'; nh.dataset.c = c; ni.textContent = c; nh.append(ni); el.prepend(nh);
      const w = nh.offsetWidth; nh.animate([{ width: '0px' }, { width: `${w}px` }], { duration: 360, delay: d, easing: EASE_SALE, fill: 'backwards' }); entra(ni, d);
    }
  }
}
// Un texto que cambia: el viejo se desenfoca y se va, el nuevo llega enfocándose
function relevo(el, txt, animar) {
  if (el.dataset.t === txt) return;
  el.dataset.t = txt;
  el.getAnimations().forEach(a => a.cancel());
  if (!animar || reducido || !el.textContent) { el.textContent = txt; return; }
  el.animate([{ opacity: 1, filter: 'blur(0px)', transform: 'none' }, { opacity: 0, filter: 'blur(2px)', transform: 'translateY(-3px)' }], { duration: 130, easing: 'ease-out', fill: 'forwards' }).onfinish = () => {
    el.getAnimations().forEach(a => a.cancel()); el.textContent = txt;
    el.animate([{ opacity: 0, filter: 'blur(2px)', transform: 'translateY(3px)' }, { opacity: 1, filter: 'blur(0px)', transform: 'none' }], { duration: 300, easing: EASE_SALE });
  };
}
// La tira de puntos: toda la obra en la unidad elegida. Huecos lo que ya pasó, llenos lo que falta, y en naranja el de ahora.
// Siempre los mismos 100 puntos: al cambiar de medida cambian de estado en una ola de izquierda a derecha.
function ponerPuntos(m, n, base, animar) {
  const g = $('#dias-pts'), tot = Math.max(1, valorDe(m, (ENTREGA.fecha - INICIO_OBRA) / 864e5));
  const cada = [0.5, 1, 2, 5, 10, 20, 50, 100].find(c => tot / c <= PUNTOS) || 100, T = Math.round(tot / cada), F = Math.min(T, Math.round(valorDe(m, n) / cada)), ya = T - F;
  const paso = Math.min(10, 340 / T);
  g.dataset.forma = m.forma || 'punto';
  // Solo las filas que hacen falta: la tira crece o encoge con la medida, sin huecos
  const lado = g.firstElementChild.offsetWidth, filas = Math.ceil(T / 25);
  if (lado) g.style.height = `${filas * lado + (filas - 1) * 4}px`;
  [...g.children].forEach((p, i) => {
    p.style.setProperty('--d', animar ? `${Math.round(base + Math.min(i, T) * paso)}ms` : '0ms');
    p.className = i >= T ? '' : i < ya ? 'ya' : i === ya ? 'hoy' : 'falta';
  });
  return cada;
}
function dibujarDias(modo) {
  const m = MEDIDAS.find(x => x.k === estado.medida) || MEDIDAS[0], n = pintarDias.n ?? 0, valor = valorDe(m, n), cambia = modo === 'cambia';
  const antes = dibujarDias.valor; dibujarDias.valor = valor;
  rodar($('#dias-num'), fmtN(valor, m.dec || 0), antes == null || valor >= antes, cambia);
  relevo($('#dias-que'), m.que, cambia);
  relevo($('#dias-nota'), m.nota(n), cambia);
  const seg = $('#dias-seg'); seg.style.setProperty('--i', MEDIDAS.indexOf(m));
  $$('[data-medida]', seg).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.medida === m.k)));
  const g = $('#dias-pts');
  if (modo === 'abre') { g.classList.add('fijo'); [...g.children].forEach(p => { p.className = ''; }); void g.offsetWidth; g.classList.remove('fijo'); }
  const cada = ponerPuntos(m, n, modo === 'abre' ? 200 : 0, modo !== 'quieto');
  relevo($('#dias-esc'), cada > 1 ? `Cada punto, ${fmtN(cada)} ${m.que}` : `Cada punto, ${cada < 1 ? m.medio : m.uno}`, cambia);
}
// Coloca el panel justo sobre la píldora y calcula el recorte que lo deja del tamaño de la píldora
function medirDias() {
  const p = $('#menu-dias'), pill = $('#llaves'), base = p.offsetParent.getBoundingClientRect(), r = pill.getBoundingClientRect();
  p.style.top = `${r.bottom - base.top + 10}px`; p.style.right = `${base.right - r.right}px`;
}

// El avance general sube contando, al ritmo de la maqueta.
function contar(desde, hasta, dur) {
  cancelAnimationFrame(contar.id);
  const t0 = performance.now();
  const paso = ahora => {
    const t = dur ? Math.min(1, (ahora - t0) / dur) : 1, e = 1 - Math.pow(1 - t, 3);
    estado.genMostrado = desde + (hasta - desde) * e;
    const el = $('#gen-num'); if (el) el.textContent = pct(estado.genMostrado, 2);
    if (t < 1) contar.id = requestAnimationFrame(paso);
  };
  contar.id = requestAnimationFrame(paso);
}

function pintarCambios() {
  const inf = informe();
  const enMarcha = CAPS.filter(c => val(c.k) > 0).length;
  $('#mes-etq').textContent = `${inf.etiqueta} · ${enMarcha} ${enMarcha === 1 ? 'capítulo' : 'capítulos'} en marcha`;
  const lista = CAPS.map(c => ({ c, d: dif(c.k), v: val(c.k) })).filter(x => Math.abs(x.d) >= 0.005 || inf.notas?.[x.c.k])
    .sort((a, b) => b.d - a.d);
  $('#mes-menu-t').textContent = `Novedades de ${inf.simulacion ? 'la simulación' : inf.etiqueta.toLowerCase()}`;
  $('#mes-menu-sub').textContent = `La obra va por el ${pct(inf.general, 2)} % · ${enMarcha} ${enMarcha === 1 ? 'capítulo' : 'capítulos'} en marcha`;
  $('#cambios').innerHTML = $('#mes-cambios').innerHTML = lista.length ? lista.map(({ c, d, v }) => `
    <button type="button" class="cambio" data-cap="${esc(c.k)}">
      <span class="icono" style="background:${c.c}22"><i style="background:${c.c}"></i></span>
      <strong>${esc(c.n)}</strong>
      <span class="num">${pct(v)} %${Math.abs(d) >= 0.005 ? ` <span class="pildora ${v < 100 ? 'dorada' : ''}">${delta(d)}</span>` : ''}</span>
      ${inf.notas?.[c.k] ? `<p>${esc(inf.notas[c.k])}</p>` : ''}
    </button>`).join('') : '<p class="vacio">Este mes no hay cambios en el informe.</p>';
}

function pintarCarrusel() {
  $('#carrusel').innerHTML = BLOQUES.map(b => `
    <button type="button" class="mini-bloque" data-bloque="${b.id}">${anillo(mediaBloque(b.id, estado.mes))}<strong>${b.nombre}</strong></button>`).join('');
}

function pintarFicha() {
  const f = $('#ficha'), k = estado.sel;
  if (!k) { f.hidden = true; return; }
  const c = POR_CLAVE[k], v = val(k), d = dif(k), nota = informe().notas?.[k];
  f.innerHTML = `
    <div class="ficha-cab"><span class="chip" style="background:${c.c}"></span><h3>${esc(c.n)}</h3><span class="num">${pct(v)}%</span>
      <button type="button" class="cerrar-ficha" data-accion="cerrar-ficha" aria-label="Cerrar">✕</button></div>
    <div class="barra-progreso" style="height:6px"><b style="width:${Math.min(100, v)}%;${v < 100 ? 'background:var(--dorado)' : ''}"></b></div>
    <p>${nota ? esc(nota) : esc(c.q)}${estado.mes > 0 && Math.abs(d) >= 0.005 ? ` <strong>${delta(d)} pts este mes.</strong>` : ''}</p>`;
  f.hidden = false;
}

function seleccionar(k) {
  estado.sel = k && estado.sel !== k ? k : null;
  if (k && POR_CLAVE[k]?.g === 'trans') aviso('Este capítulo no tiene pieza en la maqueta');
  visor?.seleccionar(estado.sel);
  pintarFicha();
}

// ---------- Avance ----------
function pintarBloques(abierto) {
  const inf = informe();
  $('#av-ante').textContent = `Informe nº ${inf.n} · ${inf.etiqueta}`;
  const abiertos = new Set($$('.bloque[open]').map(d => d.dataset.bloque));
  if (abierto) abiertos.add(abierto);
  const prev = informe(estado.mes - 1), dGen = prev ? inf.general - prev.general : null, activos = CAPS.filter(c => val(c.k) > 0).length;
  $('#av-hero').innerHTML = `
    <div class="h-fila">
      <p class="h-cifra">${pct(inf.general, 2)}<small>%</small></p>
      <div class="h-txt"><strong>de la obra hecha</strong><small>${inf.simulacion ? 'Simulación' : dGen == null ? 'Primer informe' : `${delta(dGen)} pts este mes`}</small></div>
    </div>
    <div class="tramos" aria-hidden="true">${Array.from({ length: 20 }, (_, i) => `<i><b style="transform:scaleX(${Math.max(0, Math.min(1, inf.general / 5 - i))})"></b></i>`).join('')}</div>
    <p class="h-pie"><span><b>${activos}</b> de 32 capítulos en marcha</span><span><b>${BLOQUES.filter(b => mediaBloque(b.id, estado.mes) > 0).length}</b> de ${BLOQUES.length} bloques</span></p>`;
  $('#bloques').innerHTML = BLOQUES.map((b, n) => {
    const caps = capsDe(b.id), v = mediaBloque(b.id, estado.mes);
    const enMarcha = caps.filter(c => val(c.k) > 0).length;
    return `<details class="bloque rv" style="--rv-d:${n * 45}ms" data-bloque="${b.id}" ${abiertos.has(b.id) ? 'open' : ''}>
      <summary>${anillo(v)}<div><h3>${b.nombre}</h3><p>${enMarcha ? `${enMarcha} de ${caps.length} capítulos en marcha` : `${caps.length} capítulos · sin empezar`}</p></div>${chev}</summary>
      <div class="cuerpo"><p class="desc">${b.texto}</p>
        ${caps.map(c => {
          const x = val(c.k), d = dif(c.k), nota = inf.notas?.[c.k];
          return `<div class="capitulo">
            <button type="button" data-plegar aria-expanded="false">
              <span class="chip" style="background:${c.c}"></span><span class="nombre">${esc(c.n)}</span>
              <span class="valor num">${pct(x)} %${estado.mes > 0 && Math.abs(d) >= 0.005 ? `<em class="sube">${delta(d)}</em>` : ''}</span>
              <span class="pista"><b class="${x < 100 ? 'curso' : ''}" style="width:${Math.min(100, x)}%"></b></span>
            </button>
            <div class="extra" hidden>
              ${nota ? `<p class="cita">${esc(nota)}</p>` : ''}
              <p>${esc(c.q)}</p>
              ${c.g !== 'trans' ? `<button type="button" class="boton-sec" data-ver="${esc(c.k)}">Ver en la maqueta</button>` : ''}
            </div>
          </div>`;
        }).join('')}
      </div>
    </details>`;
  }).join('');
  revelar($('#p-avance')); dibujarAnillos($('#bloques'));
}

// ---------- Fotos ----------
function pintarGaleria() {
  const informes = [...estado.informes].reverse();
  const portada = informes.find(i => i.portada)?.portada;
  estado.fotos = informes.flatMap(i => (i.fotos || []).map((src, n) => ({ src, pie: `${i.etiqueta} · foto ${n + 1} de ${i.fotos.length}` })));
  let n = 0;
  $('#galeria').innerHTML = (portada ? `<figure class="portada rv" style="margin:0"><img src="${portada}" alt="Render de Residencial Sauco terminado" loading="lazy"><figcaption>Así será Residencial Sauco</figcaption></figure>` : '') +
    informes.map(i => { const fotos = i.fotos || []; return `<section class="galeria-mes"><div class="seccion-titulo rv" style="margin:0 2px"><h2>${i.etiqueta}</h2><span class="pildora">${fotos.length} fotos</span></div>
      <div class="rejilla">${fotos.map((src, k) => `<button type="button" class="rv${k === 0 && fotos.length > 2 ? ' grande' : ''}" style="--rv-d:${(k % 2) * 70}ms" data-foto="${n++}"><img src="${src}" alt="Foto de obra de ${i.etiqueta.toLowerCase()}" loading="lazy"></button>`).join('')}</div></section>`; }).join('');
  // Esqueleto mientras llega cada foto; al cargar, se funde sobre él
  $$('#galeria img').forEach(img => {
    img.decoding = 'async';
    const lista = () => img.parentElement.classList.add('cargada');
    if (img.complete && img.naturalWidth) lista(); else { img.addEventListener('load', lista, { once: true }); img.addEventListener('error', () => img.parentElement.classList.add('rota'), { once: true }); }
  });
  revelar($('#galeria'));
}
// La foto se abre creciendo desde su miniatura
function abrirFoto(i, origen) {
  const lista = estado.album || estado.fotos;
  estado.foto = (i + lista.length) % lista.length;
  const f = lista[estado.foto], visorF = $('#visor-foto'), img = $('#foto-img');
  img.src = f.src; $('#foto-pie').textContent = f.pie;
  visorF.classList.remove('saliendo'); visorF.hidden = false;
  if (!origen || reducido || !img.animate) return;
  const desde = origen.getBoundingClientRect();
  const crecer = () => {
    const a = img.getBoundingClientRect(); if (!a.width || !desde.width) return;
    const e = Math.max(desde.width / a.width, desde.height / a.height);
    img.animate([{ transform: `translate(${desde.left + desde.width / 2 - (a.left + a.width / 2)}px, ${desde.top + desde.height / 2 - (a.top + a.height / 2)}px) scale(${e})`, borderRadius: '16px' }, { transform: 'none', borderRadius: '12px' }],
      { duration: 340, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });
  };
  if (img.complete && img.naturalWidth) crecer(); else img.addEventListener('load', crecer, { once: true });
}
function cerrarFoto() {
  const visorF = $('#visor-foto');
  if (visorF.hidden) return;
  estado.album = null;
  if (reducido) { visorF.hidden = true; return; }
  visorF.classList.add('saliendo');
  setTimeout(() => { visorF.hidden = true; visorF.classList.remove('saliendo'); }, 180);
}

// ---------- Hitos: un camino que se va construyendo al bajar ----------
const ICO_PASO = {
  informe: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 19v-7M12 19V6M18 19v-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  clave: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4M6 5h10l-2 3.5 2 3.5H6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  doc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20zM14 3.5v4h4M10 12.5h5M10 16h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
function pintarDocs() {
  const comentarios = i => Object.entries(i.notas || {}).map(([k, t]) => `<li><b>${esc(POR_CLAVE[k]?.n || k)}</b>${esc(t)}</li>`).join('');
  // Fecha de cada informe: la del comunicado que lo envió o, si no consta, los primeros días del mes siguiente
  const fechaInforme = i => HITOS.find(h => new RegExp(`^Informe de obra nº ${i.n}\\b`).test(h.t))?.f
    ?? (([a, m]) => new Date(Date.UTC(a, m, 6)).toISOString().slice(0, 10))(i.mes.split('-').map(Number));
  const pasos = [
    ...estado.reales.map(i => { const en = CAPS.filter(c => (i.capitulos[c.k] || 0) > 0).length; return { f: fechaInforme(i), sinDia: !HITOS.some(h => new RegExp(`^Informe de obra nº ${i.n}\\b`).test(h.t)), tipo: 'informe', t: `Informe de obra nº ${i.n}`,
      d: `${i.etiqueta} · ${en} ${en === 1 ? 'capítulo' : 'capítulos'} en marcha`, valor: `${pct(i.general, 2)} %`, i }; }),
    ...HITOS.filter(h => !/^Informe de obra/.test(h.t)).map(h => ({ f: h.f, tipo: h.clave ? 'clave' : 'doc', t: h.t, d: h.d })),
  ].sort((a, b) => b.f.localeCompare(a.f));
  const dias = Math.max(0, Math.floor((Date.now() - INICIO_OBRA) / 864e5));   // días completos desde el acta de replanteo
  const mesDe = iso => new Date(iso + 'T12:00:00').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(/^./, c => c.toUpperCase());
  const dia = iso => new Date(iso + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', '');
  let mes = '';
  $('#docs').innerHTML = `
    <section class="tarjeta h-resumen rv">
      <div><strong class="num">${dias}</strong><span>días de obra</span></div>
      <div><strong class="num">${estado.reales.length}</strong><span>informes</span></div>
      <div><strong class="num">${pasos.length}</strong><span>hitos</span></div>
    </section>
    <div class="camino" id="camino">
      <span class="camino-via" aria-hidden="true"><b id="camino-relleno"></b></span>
      ${pasos.map(p => `${p.f.slice(0, 7) !== mes ? (mes = p.f.slice(0, 7), `<h2 class="camino-mes rv">${mesDe(p.f)}</h2>`) : ''}
      <article class="paso ${p.tipo} rv">
        <span class="paso-ico" aria-hidden="true">${ICO_PASO[p.tipo]}</span>
        <div class="paso-cuerpo tarjeta">
          <div class="paso-cab"><time datetime="${p.sinDia ? p.f.slice(0, 7) : p.f}">${p.sinDia ? mesDe(p.f).toLowerCase() : dia(p.f)}</time>${p.valor ? `<span class="pildora dorada num">${p.valor}</span>` : p.tipo === 'clave' ? '<span class="pildora">Hito clave</span>' : ''}</div>
          <strong>${esc(p.t)}</strong>${p.d ? `<p>${esc(p.d)}</p>` : ''}
          ${p.i && Object.keys(p.i.notas || {}).length ? `<details class="comentarios"><summary>Lo que dice el informe (${Object.keys(p.i.notas).length})</summary><ul>${comentarios(p.i)}</ul></details>` : ''}
        </div>
      </article>`).join('')}
    </div>`;
  revelar($('#docs'));
}
// La vía del camino se rellena hasta donde se ha bajado
function avanzarCamino() {
  const c = $('#camino'), r = c?.getBoundingClientRect();
  if (!r || !r.height) return;
  const fin = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  const p = reducido || fin ? 1 : Math.max(0, Math.min(1, (innerHeight * 0.7 - r.top) / r.height));
  $('#camino-relleno').style.transform = `scaleY(${p.toFixed(4)})`;
}

// ---------- Hoja: sigue al dedo y, al soltarla, un muelle la lleva a una de sus dos alturas ----------
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Lo marcado con .rv aparece al entrar en pantalla y se retira al salir, todas las veces
const ojo = 'IntersectionObserver' in window && !reducido ? new IntersectionObserver(entradas => entradas.forEach(e => {
  const el = e.target;
  if (!el.isConnected) return ojo.unobserve(el);
  if (e.isIntersecting) el.classList.add('rv-in');
  else { el.classList.toggle('rv-arriba', e.boundingClientRect.top < 0); el.classList.remove('rv-in'); }   // se va por donde sale: hacia arriba o hacia abajo
}), { rootMargin: '-5% 0px -7% 0px', threshold: 0 }) : null;
function revelar(raiz) { raiz.querySelectorAll('.rv').forEach(el => ojo ? ojo.observe(el) : el.classList.add('rv-in')); }
// Los anillos se dibujan desde cero
function dibujarAnillos(raiz) {
  if (reducido) return;
  const arcos = [...raiz.querySelectorAll('.anillo .arco')], fin = arcos.map(a => a.getAttribute('stroke-dashoffset'));
  arcos.forEach(a => { a.style.transition = 'none'; a.setAttribute('stroke-dashoffset', a.getAttribute('stroke-dasharray')); });
  requestAnimationFrame(() => requestAnimationFrame(() => arcos.forEach((a, i) => { a.style.transition = ''; a.setAttribute('stroke-dashoffset', fin[i]); })));
}
const hoja = { y: 0, tope: 0, arriba: 0, alta: false, id: 0, lista: false, panel: 'mes' };
function ponerHoja(y) {
  hoja.y = y;
  const el = $('#hoja');
  el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
  el.style.setProperty('--p', hoja.tope > hoja.arriba ? Math.max(0, Math.min(1, 1 - (y - hoja.arriba) / (hoja.tope - hoja.arriba))).toFixed(3) : 0);
}
// Mide cuánto asoma la hoja y coloca encima los controles de la maqueta
function medirHoja() {
  const el = $('#hoja'), barra = $('.barra').getBoundingClientRect();
  if (!el.offsetHeight) return;
  const hueco = Math.max(84, Math.min(140, innerHeight - barra.top + 8));
  hoja.tope = el.offsetHeight + 48;               // en reposo, escondida del todo bajo la pantalla
  // Altura abierta: la justa para el contenido del panel
  const panel = $(`.panel[data-panel="${hoja.panel}"]`);
  const alto = $('#detalle').offsetTop + 16 + (panel ? panel.offsetHeight : 0) + 18 + hueco;
  hoja.arriba = Math.max(0, el.offsetHeight - alto);
  cancelAnimationFrame(hoja.id);
  ponerHoja(hoja.alta ? hoja.arriba : hoja.tope);
  hoja.lista = true;
  // Las etiquetas de la maqueta no se pintan detrás de la cabecera ni de los datos de abajo
  const lienzo = $('#lienzo').getBoundingClientRect(), pie = $('.base-obra').getBoundingClientRect();
  if (visor && lienzo.height && pie.height) visor.margen = [74, lienzo.bottom - pie.top + 12];
}
function moverHoja(alta, v0 = 0, rebote = false) {
  const el = $('#hoja'), fin = alta ? hoja.arriba : hoja.tope;
  hoja.alta = alta; el.dataset.hoja = alta ? 'alta' : 'baja';
  $('#tirador').setAttribute('aria-expanded', String(alta));
  $$('.menu [data-panel]').forEach(b => b.setAttribute('aria-pressed', String(alta && b.dataset.panel === hoja.panel)));
  if (!alta) $('#detalle').scrollTop = 0;
  cancelAnimationFrame(hoja.id);
  if (reducido || !hoja.lista) return ponerHoja(fin);
  // Muelle: respuesta 0,38 s; sin rebote salvo que venga de un gesto con impulso
  const w = 2 * Math.PI / 0.38, z = rebote ? 0.82 : 1;
  let v = v0, y = hoja.y, t0 = performance.now();
  const paso = t => {
    const dt = Math.min(0.032, (t - t0) / 1000) / 2; t0 = t;
    for (let i = 0; i < 2; i++) { v += (-w * w * (y - fin) - 2 * z * w * v) * dt; y += v * dt; }
    if (Math.abs(y - fin) < 0.4 && Math.abs(v) < 8) return ponerHoja(fin);
    ponerHoja(y); hoja.id = requestAnimationFrame(paso);
  };
  hoja.id = requestAnimationFrame(paso);
}
// Cada opción de la maqueta abre su panel en la hoja; tocarla otra vez la cierra
function abrirPanel(nombre) {
  if (hoja.alta && hoja.panel === nombre) return moverHoja(false);
  hoja.panel = nombre; Uso.panel(nombre);
  $$('.panel').forEach(p => { p.hidden = p.dataset.panel !== nombre; });
  $('#detalle').scrollTop = 0;
  const y = hoja.y, alta = hoja.alta;
  medirHoja();                    // recalcula la altura abierta para este panel
  ponerHoja(y); hoja.alta = alta;
  moverHoja(true);
}
function arrastreHoja() {
  const zona = $('#agarre');
  let ini = null, hist = [];
  const goma = (x, dim) => (x * dim * 0.55) / (dim + 0.55 * Math.abs(x));   // resistencia progresiva en los extremos
  zona.addEventListener('pointerdown', ev => {
    if (ev.button > 0 || ev.target.closest('input')) return;   // la barra de simulación se mueve sola
    cancelAnimationFrame(hoja.id);                 // se puede coger en pleno movimiento
    ini = { y: ev.clientY, y0: hoja.y, movido: 0 }; hist = [[ev.timeStamp, ev.clientY]];
    zona.setPointerCapture(ev.pointerId);
  });
  zona.addEventListener('pointermove', ev => {
    if (!ini) return;
    ini.movido = ev.clientY - ini.y;
    hist.push([ev.timeStamp, ev.clientY]); if (hist.length > 6) hist.shift();
    let y = ini.y0 + ini.movido; const dim = innerHeight;
    if (y < hoja.arriba) y = hoja.arriba + goma(y - hoja.arriba, dim); else if (y > hoja.tope) y = hoja.tope + goma(y - hoja.tope, dim);
    ponerHoja(y);
  });
  const soltar = ev => {
    if (!ini) return;
    const { movido } = ini; ini = null;
    if (Math.abs(movido) < 6) return moverHoja(!hoja.alta);          // toque: abre o cierra
    const [t1, y1] = hist[0], dt = ev.timeStamp - t1;
    const v = dt > 0 && dt < 220 ? (ev.clientY - y1) / dt * 1000 : 0;  // px/s al soltar
    const destino = hoja.y + v * 0.499;                               // adónde llegaría con ese impulso
    moverHoja(destino < (hoja.tope + hoja.arriba) / 2, v, Math.abs(v) > 300);
  };
  zona.addEventListener('pointerup', soltar); zona.addEventListener('pointercancel', soltar);
  $('#tirador').addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); moverHoja(!hoja.alta); } });
  window.addEventListener('resize', medirHoja);
}

// ---------- Navegación ----------
// La gota de vidrio de la barra se coloca bajo la pestaña activa
function gota(p = estado.pantalla) {
  const barra = $('.barra'), bs = $$('.barra button'), g = $('#gota');
  const w = (barra.clientWidth - 10) / bs.length, i = bs.findIndex(b => b.dataset.ir === p);
  g.style.width = `${w}px`;
  // Obra es el botón principal: no lleva gota; la gota se desvanece donde estaba
  if (i < 0 || bs[i].classList.contains('principal')) return g.classList.add('fuera');
  if (g.classList.contains('fuera')) {
    // Vuelve a aparecer ya en su sitio, sin cruzar la barra
    g.classList.add('salta'); g.style.setProperty('--gx', `${i * w}px`); void g.offsetWidth; g.classList.remove('salta', 'fuera');
  } else g.style.setProperty('--gx', `${i * w}px`);
}
// Se puede mantener el dedo y deslizar: la gota lo sigue, se estira con la velocidad y al soltar cae en la pestaña más cercana
function arrastreBarra() {
  const barra = $('.barra'), bs = $$('.barra button'), g = $('#gota');
  let a = null;
  const mover = e => {
    if (!a || e.pointerId !== a.id) return;
    if (Math.abs(e.clientX - a.x0) > 6) a.movido = true;
    const x = Math.max(0, Math.min(a.w * (bs.length - 1), e.clientX - a.izq - a.w / 2));
    const v = (e.clientX - a.ux) / Math.max(1, e.timeStamp - a.ut); a.ux = e.clientX; a.ut = e.timeStamp;
    const estira = reducido ? 0 : Math.min(0.24, Math.abs(v) * 0.13);
    g.style.setProperty('--gx', `${x}px`); g.style.setProperty('--gsx', 1 + estira); g.style.setProperty('--gsy', 1 - estira * 0.45);
    clearTimeout(a.reposo); a.reposo = setTimeout(() => { g.style.setProperty('--gsx', 1); g.style.setProperty('--gsy', 1); }, 70);
    const i = Math.round(x / a.w);
    if (i !== a.i) { a.i = i; bs.forEach((b, k) => b.classList.toggle('sobre', k === i)); if (a.movido) navigator.vibrate?.(6); }
  };
  barra.addEventListener('pointerdown', e => {
    if (e.button) return;
    const r = barra.getBoundingClientRect();
    a = { id: e.pointerId, izq: r.left + 5, w: (r.width - 10) / bs.length, x0: e.clientX, ux: e.clientX, ut: e.timeStamp, movido: false, i: -1 };
    try { barra.setPointerCapture(e.pointerId); } catch {}
    const salta = g.classList.contains('fuera');
    if (salta) g.classList.add('salta');   // desde Obra, la gota nace bajo el dedo
    barra.classList.add('toca');
    a.sigue = setTimeout(() => barra.classList.add('sigue'), 170);   // primero va hasta el dedo; después lo sigue sin retraso
    mover(e);
    if (salta) { void g.offsetWidth; g.classList.remove('salta'); }
  });
  barra.addEventListener('pointermove', mover);
  const fin = e => {
    if (!a || e.pointerId !== a.id) return;
    const i = a.i; clearTimeout(a.sigue); clearTimeout(a.reposo); a = null;
    barra.classList.remove('toca', 'sigue'); bs.forEach(b => b.classList.remove('sobre'));
    g.style.setProperty('--gsx', 1); g.style.setProperty('--gsy', 1);
    estado.barraT = performance.now();
    if (e.type === 'pointercancel' || i < 0) return gota();
    if (bs[i].dataset.ir === estado.pantalla) { gota(); window.scrollTo({ top: 0, behavior: reducido ? 'instant' : 'smooth' }); } else ir(bs[i].dataset.ir);
  };
  barra.addEventListener('pointerup', fin); barra.addEventListener('pointercancel', fin);
  window.addEventListener('resize', () => gota());
}
// Lo que Mi casa necesita de la app: el informe en pantalla, moverse, avisar, ampliar fotos y marcar el piso en la maqueta
const CTX_CASA = {
  informe: () => informe(), ir: p => ir(p), aviso: t => aviso(t), revelar: r => revelar(r),
  foto: (src, pie) => {
    estado.album = $$('#casa [data-acc="foto"]').map(b => ({ src: b.dataset.src, pie: b.querySelector('img')?.alt || '' }));
    abrirFoto(Math.max(0, estado.album.findIndex(f => f.src === src)), $(`#casa [data-src="${src}"] img`));
  },
  marcar: (portal, planta, ver, pts) => { visor?.marcarCasa(portal, planta, ver, pts); if (ver) { ir('obra'); aviso(pts ? 'Tu piso, marcado en naranja' : 'Tu portal y tu planta, marcados en naranja'); } },
};
function ir(p, opciones = {}) {
  // En el simulador solo valen la maqueta y el avance: fotos, hitos y barrio son reales y darían lugar a error
  if (estado.sim && ['fotos', 'barrio'].includes(p)) { gota(); return aviso('Sal del simulador para ver fotos y barrio'); }
  if (p === 'docs' || p === 'casa') p = 'hitos';   // Hitos tiene pantalla propia; Mi casa está archivada
  estado.pantalla = p; Uso.pantalla(p);
  $$('.barra button').forEach(b => { if (b.dataset.ir === p) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  $('.barra').classList.remove('oculta');
  gota(p); visor?.pausa?.(460);
  // La barra responde ya; la pantalla nueva se pinta en el fotograma siguiente para que el trabajo pesado
  // no frene el arranque de la gota
  cancelAnimationFrame(ir.id);
  ir.id = requestAnimationFrame(() => { if (estado.pantalla === p) mostrar(p, opciones); });
}
function mostrar(p, opciones = {}) {
  const antes = $('.pantalla:not([hidden])');
  $$('.pantalla').forEach(s => { s.hidden = s.dataset.pantalla !== p; });
  document.body.classList.toggle('en-obra', p === 'obra');
  const nueva = $(`.pantalla[data-pantalla="${p}"]`);
  if (nueva && nueva !== antes && !reducido) nueva.animate({ opacity: [0, 1] }, { duration: 220, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
  if (p === 'avance') pintarBloques(opciones.bloque);
  if (p === 'hitos') { revelar($('#docs')); requestAnimationFrame(avanzarCamino); }
  if (p === 'obra') { visor?.ajustar(); medirHoja(); }
  if (p === 'barrio') barrio(); else salirBarrio();
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (opciones.bloque) requestAnimationFrame(() => document.querySelector(`.bloque[data-bloque="${opciones.bloque}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
}

function cambiarMes(i, dur = 1400) {
  estado.mes = i; estado.durMes = dur;
  $('#mes').value = i;
  pintarResumen(); pintarCambios(); pintarCarrusel(); pintarFicha();
  if (estado.pantalla === 'avance') pintarBloques();
  visor?.valores(informe().capitulos, dur);
}

// ---------- Play: la obra se levanta desde cero de una pasada y se para en el último informe ----------
const espera = ms => new Promise(r => { estado.esperaId = setTimeout(r, ms); });
async function reproducir() {
  if (estado.play) return parar();
  estado.play = true;
  const btn = $('#play'), rotular = txt => { const el = $('#hero .c-sub'); if (el && el.textContent !== txt) el.textContent = txt; };   // la fase se lee junto al porcentaje
  btn.setAttribute('aria-pressed', 'true'); btn.setAttribute('aria-label', 'Parar');
  btn.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="3" width="3.2" height="10" rx=".8" fill="currentColor"/><rect x="9.3" y="3" width="3.2" height="10" rx=".8" fill="currentColor"/></svg>';
  $('#mes').disabled = true;
  seleccionar(null);
  moverHoja(false);
  // Dura según lo construido: unos 5 s con la obra recién empezada y unos 16 s con el edificio entero.
  // La cámara gira lo justo (de un cuarto de vuelta a tres cuartos).
  const total = estado.informes.length, fin = Math.max(0.01, estado.informes[total - 1].general);
  const intro = 1700, gIntro = Math.min(fin, 0.5), dur = Math.round(3000 + Math.min(100, fin) * 110);
  const turno = estado.playN = (estado.playN || 0) + 1;
  cancelAnimationFrame(contar.id); visor?.orbitar(intro + dur + 500, 0.25 + 0.5 * Math.min(100, fin) / 100);
  // Arranque: la parcela limpia. Primero se monta la obra (valla, casetas, grúas, cuadrillas) y luego avanza por fases.
  visor?.valores({}, false); visor?.asentar(); visor?.rodaje(true); estado.genMostrado = 0;
  rotular('Inicio de obra');
  await espera(350);
  const t0 = performance.now();
  await new Promise(listo => {
    const paso = ahora => {
      if (!estado.play || estado.playN !== turno) return listo();
      const t = ahora - t0, g = t < intro ? gIntro * t / intro : gIntro + (fin - gIntro) * Math.min(1, (t - intro) / dur);
      const [caps, rotulo] = capitulosEn(g);
      visor?.valores(caps, false);
      estado.genMostrado = g; const num = $('#gen-num'); if (num) num.textContent = pct(g, 2);
      rotular(t < intro ? 'Se monta la obra' : rotulo);
      if (t >= intro + dur) return listo();
      requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  });
  if (estado.play && estado.playN === turno) { await espera(900); if (estado.playN === turno) parar(true); }
}
// Estado de cada capítulo cuando la obra iba por el g % general: entre informes reales se interpola,
// y en la simulación se sigue el calendario de obra, de modo que las fases se suceden en su orden.
const FASES = [['MOVIMIENTO DE TIERRAS', 'Movimiento de tierras'], ['CIMENTACION', 'Cimentación'], ['ESTRUCTURAS', 'Estructura'], ['ALBAÑILERIA', 'Fachadas y tabiquería'],
  ['INSTALACIONES DE ELECTRICIDAD', 'Instalaciones'], ['SOLADOS Y ALICATADOS', 'Acabados'], ['URBANIZACION', 'Urbanización y jardines']];
function capitulosEn(g) {
  let antes = { general: 0, capitulos: {} }, caps = {}, rotulo = '';
  const infs = estado.informes;
  for (const inf of infs) {
    if (g > inf.general && inf !== infs[infs.length - 1]) { antes = inf; continue; }
    const w = inf.general > antes.general ? Math.max(0, Math.min(1, (g - antes.general) / (inf.general - antes.general))) : 1;
    if (inf.simulacion) {
      const s = simulacion(g).capitulos, s0 = simulacion(antes.general).capitulos;
      Object.keys(s).forEach(k => { caps[k] = Math.max(0, Math.min(100, s[k] + ((antes.capitulos[k] || 0) - s0[k]) * (1 - w))); });
      rotulo = (FASES.find(([k]) => caps[k] > 0 && caps[k] < 100) || [0, 'Simulación'])[1];   // la fase más temprana que sigue abierta
    } else {
      new Set([...Object.keys(antes.capitulos), ...Object.keys(inf.capitulos)]).forEach(k => { const a = antes.capitulos[k] || 0; caps[k] = a + ((inf.capitulos[k] || 0) - a) * w; });
      rotulo = inf.etiqueta;
    }
    break;
  }
  return [caps, rotulo];
}
function parar(completo = false) {
  clearTimeout(estado.esperaId);
  const seguia = estado.play;
  estado.play = false;
  const btn = $('#play');
  btn.setAttribute('aria-pressed', 'false'); btn.setAttribute('aria-label', 'Reproducir la obra desde el principio');
  btn.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.8v10.4a.6.6 0 0 0 .9.5l8.3-5.2a.6.6 0 0 0 0-1L5.4 2.3a.6.6 0 0 0-.9.5z" fill="currentColor"/></svg>';
  $('#mes').disabled = estado.sim;
  visor?.rodaje(false);
  // Al acabar (o si se para a mitad) queda el último informe, sin dejar la maqueta a medias.
  if (seguia) cambiarMes(estado.informes.length - 1, completo ? 0 : 700);
}

// ---------- Simulación ----------
function simular(activar) {
  if (estado.play) parar();
  estado.sim = activar;
  estado.informes = activar ? [...estado.reales, simulacion(estado.simPct)] : [...estado.reales];
  rellenarMeses();
  document.body.classList.toggle('en-sim', activar);
  $('#franja').hidden = !activar;
  $('#simulador').hidden = !activar;
  const b = $('#simular');
  b.setAttribute('aria-pressed', String(activar));
  b.querySelector('span').textContent = activar ? 'Salir' : 'Simular';
  menu(null);
  $('#mes').disabled = activar;
  pintarSimulador();
  if (activar) moverHoja(false);
  medirHoja();
  cambiarMes(estado.informes.length - 1, 2400);
  aviso(activar ? 'Mueve la barra naranja para simular' : 'De vuelta al último informe');
}
// Menús de las esquinas: se abre uno cada vez; sin nombre, se cierran todos
function menu(id) {
  const dias = $('#menu-dias'), estaba = dias.classList.contains('abierto');
  if (id === 'menu-dias' || estaba) visor?.pausa?.(480);
  if (id === 'menu-dias' && !estaba) {
    // Se prepara cerrado, sin transición, sobre la píldora; en el siguiente cambio de clase crece desde ahí
    dias.classList.add('fijo'); dibujarDias('abre'); medirDias(); void dias.offsetWidth; dias.classList.remove('fijo');
  }
  $$('.menu').forEach(m => { const si = m.id === id; m.classList.toggle('abierto', si); m.inert = !si; });
  $$('[data-menu]').forEach(b => b.setAttribute('aria-expanded', String(b.dataset.menu === id)));
}
function pintarSimulador() {
  $('#sim-pct').value = estado.simPct;
  $('#sim-pct').setAttribute('aria-valuetext', `${estado.simPct} %, ${faseDe(estado.simPct)}`);
  $('#sim-pct').style.setProperty('--lleno', `${estado.simPct}%`);
  $('#sim-fase').textContent = faseDe(estado.simPct).replace(/^./, c => c.toUpperCase());
  $('#sim-num').textContent = `${estado.simPct} %`;
}
// Mover la barra: la maqueta sigue al dedo; se repinta como mucho una vez por fotograma.
function moverSimulador(v) {
  estado.simPct = v; pintarSimulador();
  cancelAnimationFrame(moverSimulador.id);
  moverSimulador.id = requestAnimationFrame(() => {
    estado.informes[estado.informes.length - 1] = simulacion(v);
    cambiarMes(estado.informes.length - 1, 220);
  });
}
// ---------- Estilo de la maqueta (prueba para elegir) ----------
const NOMBRE_ESTILO = { hiper: 'Estándar: la obra tal cual', simpson: 'Simpson: la obra en dibujos animados', lego: 'Lego: la obra con piezas de plástico', magia: 'Harry Potter: escobas, castillo y un coche que vuela', tronos: 'Juego de Tronos: el Muro, dragones y nieve' };
function ponerEstilo(nombre, avisar = true) {
  if (!NOMBRE_ESTILO[nombre]) nombre = 'hiper';
  if (avisar) aviso(NOMBRE_ESTILO[nombre]);
  $$('button[data-estilo]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.estilo === nombre)));
  $('#maqueta').dataset.estilo = nombre;
  $('#vista').setAttribute('aria-pressed', 'false'); $('#vista span').textContent = 'Vista en planta';
  visor?.estilo(nombre);
  try { localStorage.setItem('sauco.estilo', nombre); } catch {}
}

function rellenarMeses() {
  $('#mes').innerHTML = estado.informes.map((i, n) => `<option value="${n}">${i.simulacion ? 'Simulación' : i.etiqueta.replace(/^(\S{3})\S*/, '$1')}</option>`).join('');
}

function eventos() {
  document.addEventListener('click', ev => {
    const t = ev.target.closest('button, [data-ir]');
    if (!ev.target.closest('.menu, [data-menu]')) menu(null);
    if (!t) return;
    if (t.dataset.menu) {
      if (document.body.classList.contains('limpia')) return $('#ampliar').click();   // con solo la maqueta, el botón devuelve los paneles
      return menu(t.getAttribute('aria-expanded') === 'true' ? null : t.dataset.menu);
    }
    if (t.dataset.ir) { if (t.closest('.barra') && performance.now() - (estado.barraT || -1e9) < 600) return; return ir(t.dataset.ir); }   // el dedo ya lo ha resuelto la barra
    if (t.dataset.bloque) return ir('avance', { bloque: t.dataset.bloque });
    if (t.dataset.cerrarMenu !== undefined) return menu(null);
    if (t.dataset.cap) { menu(null); seleccionar(t.dataset.cap); if (estado.sel) { moverHoja(false); const k = estado.sel; setTimeout(() => visor?.enfocar(k), 150); } return; }
    if (t.dataset.ver) { ir('obra'); moverHoja(false); estado.sel = null; seleccionar(t.dataset.ver); const k = t.dataset.ver; setTimeout(() => visor?.enfocar(k), 150); return; }
    if (t.dataset.accion === 'cerrar-ficha') return seleccionar(null);
    if (t.dataset.accion === 'salir-sim') return simular(false);
    if (t.id === 'play') return reproducir();
    if (t.id === 'info-leyenda') {
      const l = $('#leyenda'), ver = l.hidden;
      l.hidden = !ver; t.setAttribute('aria-expanded', String(ver)); menu(null);
      clearTimeout(estado.leyendaT); if (ver) estado.leyendaT = setTimeout(() => { l.hidden = true; t.setAttribute('aria-expanded', 'false'); }, 5000);
      return;
    }
    if (t.id === 'momento') {
      const orden = ['dia', 'atardecer', 'noche'], sig = orden[(orden.indexOf(visor?.mom || 'dia') + 1) % 3];
      visor?.momento(sig); $('#maqueta').dataset.momento = sig;
      t.querySelector('span').textContent = { dia: 'Luz: de día', atardecer: 'Luz: atardecer', noche: 'Luz: de noche' }[sig]; t.dataset.momentoActual = sig;
      aviso({ dia: 'De día', atardecer: 'Al atardecer', noche: 'De noche' }[sig]); return;
    }
    if (t.id === 'resaltar') {
      const on = t.getAttribute('aria-pressed') !== 'true';
      t.setAttribute('aria-pressed', String(on)); visor?.resaltarAvance(on);
      aviso(on ? 'Avance resaltado en naranja' : 'Obra tal cual, sin resaltar'); return;
    }
    if (t.dataset.panel === 'mes') return menu('menu-mes');   // las novedades viven en el desplegable de la píldora del mes
    if (t.dataset.panel) { menu(null); return abrirPanel(t.dataset.panel); }
    if (t.dataset.estilo) return ponerEstilo(t.dataset.estilo);
    if (t.id === 'simular') return simular(!estado.sim);
    if (t.dataset.plegar !== undefined) {
      const extra = t.nextElementSibling, abierto = extra.hidden;
      extra.hidden = !abierto; t.setAttribute('aria-expanded', String(abierto)); return;
    }
    if (t.id === 'vista') {
      const planta = visor?.vistaActual !== 'planta';
      visor?.vista(planta ? 'planta' : 'aerea');
      t.setAttribute('aria-pressed', String(planta)); t.querySelector('span').textContent = planta ? 'Vista aérea' : 'Vista en planta'; menu(null);
      aviso(planta ? 'Vista en planta' : 'Vista aérea'); return;
    }
    if (t.dataset.foto) return abrirFoto(+t.dataset.foto, t);
    if (t.id === 'foto-cerrar') return cerrarFoto();
    if (t.id === 'foto-ant') return abrirFoto(estado.foto - 1);
    if (t.id === 'foto-sig') return abrirFoto(estado.foto + 1);
    if (t.id === 'ampliar') {
      // Solo la maqueta: se retiran la cabecera, la hoja y la barra
      const on = document.body.classList.toggle('limpia');
      t.setAttribute('aria-pressed', String(on)); menu(null); if (on) aviso('Toca el botón de arriba a la derecha para volver');
      if (on) { if (visor) visor.margen = [58, 56]; } else medirHoja();
      return;
    }
  });
  $('#mes').addEventListener('change', e => cambiarMes(+e.target.value));
  // Tocar la maqueta con un menú abierto solo lo cierra: ese toque no elige fase ni gira la cámara
  document.addEventListener('pointerdown', ev => {
    if (!$('.menu.abierto') || !ev.target.closest('#lienzo')) return;
    menu(null); ev.stopPropagation();
  }, true);
  let ultimaY = 0;
  window.addEventListener('scroll', () => {
    const y = window.scrollY, barra = $('.barra');
    if (estado.pantalla === 'hitos') avanzarCamino();
    if (estado.pantalla === 'obra' || Math.abs(y - ultimaY) < 6) return;
    barra.classList.toggle('oculta', y > ultimaY && y > 80);
    ultimaY = y;
  }, { passive: true });
  $('#corte').addEventListener('change', e => visor?.cortar(e.target.value));
  $('#sim-pct').addEventListener('input', e => moverSimulador(+e.target.value));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('.menu.abierto')) return menu(null);
    if (!$('#visor-foto').hidden) {
      if (e.key === 'Escape') cerrarFoto();
      if (e.key === 'ArrowLeft') abrirFoto(estado.foto - 1);
      if (e.key === 'ArrowRight') abrirFoto(estado.foto + 1);
    } else if (e.key === 'Escape' && document.body.classList.contains('limpia')) $('#ampliar').click();
    else if (e.key === 'Escape' && hoja.alta && estado.pantalla === 'obra') moverHoja(false);
  });
  // Deslizar entre fotos
  let x0 = null;
  $('#visor-foto').addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  $('#visor-foto').addEventListener('touchend', e => {
    if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) abrirFoto(estado.foto + (dx < 0 ? 1 : -1));
  });
}

// ---------- Instalación ----------
// La primera vez que se abre el enlace sin estar instalada, una guía a pantalla completa enseña cómo ponerla en el móvil.
// Después queda la tarjeta «Tenla a mano» en la hoja de la obra para volver a verla.
function instalacion() {
  const instalada = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (instalada) return;
  const caja = $('#instalar'), guia = $('#guia');
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const enChrome = /crios|chrome/i.test(navigator.userAgent) && !/edg|opr|samsung/i.test(navigator.userAgent);
  let evento = null;
  // Visor de dentro de otra app (Telegram, WhatsApp, Instagram…): desde ahí no se puede instalar
  const ua = navigator.userAgent;
  const dentro = window.TelegramWebviewProxy || window.TelegramWebview || /telegram/i.test(ua) ? 'Telegram'
    : /whatsapp/i.test(ua) ? 'WhatsApp' : /instagram/i.test(ua) ? 'Instagram' : /fban|fbav|fb_iab/i.test(ua) ? 'Facebook' : /\bline\//i.test(ua) ? 'LINE'
    : (ios && !/safari\//i.test(ua) && !/crios|fxios|edgios/i.test(ua)) || (!ios && /; wv\)/.test(ua)) ? 'otra app' : null;
  const URL_APP = location.origin + location.pathname;
  const vista = () => { try { return localStorage.getItem('sauco-guia') === '1'; } catch { return true; } };
  const cerrar = () => {
    try { localStorage.setItem('sauco-guia', '1'); } catch {}
    guia.classList.remove('abierta'); setTimeout(() => { guia.hidden = true; guia.innerHTML = ''; }, 240);
  };
  const PASOS = [
    ['Abajo, en la barra de Safari, toca el botón de las <b>tres rayas</b>. Si ya ves el botón de compartir, ve al paso 3.', 70, 'La barra de Safari con el botón de las tres rayas marcado'],
    ['Elige <b>Compartir</b>.', 412, 'El menú de Safari con Compartir marcado'],
    ['Desliza la fila de iconos hasta el final y toca <b>Ver más</b>.', 218, 'La hoja de compartir con Ver más marcado'],
    ['Toca <b>Añadir a pantalla de inicio</b>.', 354, 'La lista de acciones con Añadir a pantalla de inicio marcado'],
    ['Pulsa <b>Añadir</b>. El icono de Sauco aparecerá junto a tus otras apps.', 292, 'La pantalla Añadir a pantalla de inicio con el botón Añadir marcado'],
  ];
  // Chrome en el iPhone también instala desde su botón de compartir (iOS 16.4 o posterior); en Android, desde su menú
  const CHROME = ios ? [
    'Arriba, junto a la dirección, toca el botón de <b>compartir</b> (el cuadrado con la flecha). Si no lo ves, está en el menú <b>⋯</b> de abajo.',
    'Desliza hacia abajo y toca <b>Añadir a pantalla de inicio</b>. Si no aparece, toca antes <b>Ver más</b>.',
    'Pulsa <b>Añadir</b>. El icono de Sauco aparecerá junto a tus otras apps.',
  ] : [
    'Arriba a la derecha, toca el menú de los <b>tres puntos</b> ⋮.',
    'Elige <b>Instalar aplicación</b> o <b>Añadir a pantalla de inicio</b>.',
    'Confirma con <b>Instalar</b>. El icono de Sauco aparecerá junto a tus otras apps.',
  ];
  const textoPasos = pasos => `<ol class="guia-pasos solo-texto">${pasos.map((t, n) => `<li><p><i>${n + 1}</i><span>${t}</span></p></li>`).join('')}</ol>`;
  const pestanas = () => {
    const ini = ios && !enChrome ? 'safari' : 'chrome';
    const safari = ios
      ? `<ol class="guia-pasos">${PASOS.map(([t, alto, alt], n) => `<li><p><i>${n + 1}</i><span>${t}</span></p><img src="instalar/paso-${n + 1}.jpg" width="640" height="${alto}" alt="${alt}" loading="${n ? 'lazy' : 'eager'}"></li>`).join('')}</ol>`
      : '<p class="guia-uno">Safari solo existe en el iPhone, el iPad y el Mac. En este móvil, usa la pestaña <b>Chrome</b>.</p>';
    return `<div class="guia-sel" role="tablist" aria-label="Tu navegador">
        <button type="button" role="tab" data-nav-b="chrome" aria-selected="${ini === 'chrome'}">Chrome</button>
        <button type="button" role="tab" data-nav-b="safari" aria-selected="${ini === 'safari'}">Safari</button>
      </div>
      <div class="guia-tab" data-nav="chrome" ${ini === 'chrome' ? '' : 'hidden'}>${textoPasos(CHROME)}</div>
      <div class="guia-tab" data-nav="safari" ${ini === 'safari' ? '' : 'hidden'}>${safari}</div>
      <p class="guia-nota">¿Has llegado desde WhatsApp u otra app? Abre antes el enlace en <b>Chrome</b> o en <b>Safari</b>: desde dentro de WhatsApp no se puede instalar.</p>`;
  };
  const abrirFuera = () => {
    const donde = dentro === 'otra app' ? 'dentro de otra app' : `dentro de ${dentro}`;
    guia.innerHTML = `<div class="guia-c">
      <img class="guia-ico" src="iconos/sauco-s-180.png" width="72" height="72" alt="">
      <h2 id="guia-t">Ábrela en tu navegador</h2>
      <p class="guia-sub">Estás viendo Sauco ${donde}. Para instalarla en el móvil y recibir los avisos de cada informe, ábrela en ${ios ? 'Safari o Chrome' : 'Chrome'}.</p>
      <div class="guia-fuera">
        ${ios ? '<button type="button" class="guia-b" data-guia="safari">Abrir en Safari</button>' : ''}
        <button type="button" class="guia-b${ios ? ' suave' : ''}" data-guia="chrome">Abrir en Chrome</button>
        <button type="button" class="guia-copiar" data-guia="copiar">Copiar el enlace</button>
      </div>
      <p class="guia-nota">¿No se abre? Toca los <b>tres puntos</b> de arriba y elige <b>Abrir en ${ios ? 'Safari' : 'Chrome'}</b> o <b>Abrir en el navegador</b>. También puedes copiar el enlace y pegarlo en ${ios ? 'Safari o Chrome' : 'Chrome'}.</p>
    </div>
    <div class="guia-pie"><button type="button" class="guia-b suave" data-guia="cerrar">Seguir aquí</button></div>`;
    guia.hidden = false; guia.scrollTop = 0;
    requestAnimationFrame(() => guia.classList.add('abierta'));
  };
  const abrir = () => {
    guia.innerHTML = `<div class="guia-c">
      <img class="guia-ico" src="iconos/sauco-s-180.png" width="72" height="72" alt="">
      <h2 id="guia-t">Instala Sauco en tu móvil</h2>
      <p class="guia-sub">Se abre a pantalla completa, con su icono, y sigue funcionando sin conexión. No ocupa casi nada y no pasa por ninguna tienda de apps.</p>
      ${evento ? `<p class="guia-uno">Pulsa <b>Instalar</b> y confirma en el aviso que te saldrá.</p>`
        : pestanas()}
    </div>
    <div class="guia-pie">${evento ? '<button type="button" class="guia-b" data-guia="instalar">Instalar</button><button type="button" class="guia-b suave" data-guia="cerrar">Ahora no</button>' : '<button type="button" class="guia-b" data-guia="cerrar">Entendido</button>'}</div>`;
    guia.hidden = false; guia.scrollTop = 0;
    requestAnimationFrame(() => guia.classList.add('abierta'));
  };
  // Si una captura no llega a la primera (pasa justo mientras la app se actualiza por debajo), se pide otra vez
  guia.addEventListener('error', e => {
    const im = e.target; if (im.tagName !== 'IMG' || im.dataset.otra) return;
    im.dataset.otra = '1'; setTimeout(() => { im.src = `${im.getAttribute('src')}?r=1`; }, 1200);
  }, true);
  guia.addEventListener('click', async e => {
    const p = e.target.closest('[data-nav-b]');
    if (p) {
      guia.querySelectorAll('[data-nav-b]').forEach(x => x.setAttribute('aria-selected', String(x === p)));
      guia.querySelectorAll('[data-nav]').forEach(t => { t.hidden = t.dataset.nav !== p.dataset.navB; });
      return;
    }
    const b = e.target.closest('[data-guia]'); if (!b) return;
    if (b.dataset.guia === 'safari') { location.href = `x-safari-${URL_APP}`; return; }
    if (b.dataset.guia === 'chrome') {
      location.href = ios ? URL_APP.replace(/^http/, 'googlechrome')
        : `intent://${URL_APP.replace(/^https?:\/\//, '')}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(URL_APP)};end`;
      return;
    }
    if (b.dataset.guia === 'copiar') {
      try { await navigator.clipboard.writeText(URL_APP); }
      catch { const t = document.createElement('textarea'); t.value = URL_APP; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
      b.textContent = 'Enlace copiado'; aviso('Enlace copiado: pégalo en tu navegador'); return;
    }
    if (b.dataset.guia === 'instalar' && evento) { evento.prompt(); const r = await evento.userChoice; evento = null; if (r.outcome === 'accepted') caja.hidden = true; }
    cerrar();
  });
  const tarjeta = () => {
    caja.innerHTML = '<h3>Tenla a mano</h3><p>Instálala en tu móvil y ábrela como una app más.</p><button type="button" id="btn-instalar">Ver cómo instalarla</button>';
    caja.hidden = false;
    $('#btn-instalar').addEventListener('click', dentro ? abrirFuera : abrir);
  };
  if (dentro) {
    tarjeta();
    let ya = false; try { ya = sessionStorage.getItem('sauco-fuera') === '1'; sessionStorage.setItem('sauco-fuera', '1'); } catch {}
    if (!ya) abrirFuera();
    return;
  }
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); evento = e; tarjeta(); if (!vista()) abrir(); });
  window.addEventListener('appinstalled', () => { caja.hidden = true; });
  if (ios) { tarjeta(); if (!vista()) abrir(); }
}

// Plano de situación: se carga aparte y se puede acercar a la manzana
async function situacion() {
  const caja = $('#sitio-mapa'), b = $('#sitio-zoom');
  try { caja.insertAdjacentHTML('afterbegin', await (await fetch('datos/situacion.svg')).text()); } catch { caja.hidden = true; }
  b.addEventListener('click', () => {
    const cerca = caja.classList.toggle('cerca');
    b.setAttribute('aria-pressed', String(cerca)); b.textContent = cerca ? 'Ver la etapa' : 'Ver la manzana';
  });
}

// ---------- Novedades: aviso de informe nuevo y notificaciones ----------
function verNovedades() {
  const nuevo = estado.reales[estado.reales.length - 1];
  if (nuevo) Nov.marcarVisto(nuevo.n);
  $('#novedad').hidden = true;
  if (estado.pantalla !== 'obra') ir('obra');
  setTimeout(() => menu('menu-mes'), 260);
}
function novedades() {
  Nov.limpiaGlobo();
  Nov.alTocar(verNovedades);
  // Al tocar la notificación con la app cerrada se abre con ?novedades=1
  if (new URLSearchParams(location.search).has('novedades')) { verNovedades(); history.replaceState(null, '', location.pathname); }
  // Un solo aviso cada vez: primero el informe nuevo; si no hay, el último hito (acta, comunicado) que aún no ha visto.
  const hito = Nov.hitoNuevo(HITOS);   // antes que informeNuevo, que marca el informe en la primera visita
  const nuevo = Nov.informeNuevo(estado.reales);
  if (nuevo) {
    const prev = estado.reales[estado.reales.length - 2], d = prev ? nuevo.general - prev.general : null;
    $('#novedad-ir').innerHTML = `<b>Nuevo: informe de ${esc(nuevo.etiqueta.split(' ')[0].toLowerCase())}</b><span>La obra va por el ${pct(nuevo.general, 2)} %${d !== null ? ` · ${delta(d)} puntos` : ''}. Toca para ver qué ha cambiado.</span>`;
    $('#novedad').hidden = false;
  } else if (hito) {
    $('#novedad-ir').innerHTML = `<b>Nuevo en Hitos: ${esc(hito.t.charAt(0).toLowerCase() + hito.t.slice(1))}</b><span>Toca para leer el resumen.</span>`;
    $('#novedad').hidden = false;
  }
  const verHito = () => { Nov.marcarHito(hito.f); $('#novedad').hidden = true; ir('hitos'); };
  $('#novedad-ir').addEventListener('click', () => (nuevo || !hito ? verNovedades() : verHito()));
  $('#novedad-x').addEventListener('click', () => { $('#novedad').hidden = true; if (nuevo) Nov.marcarVisto(nuevo.n); else if (hito) Nov.marcarHito(hito.f); });
  pintarAvisos();
  if (!new URLSearchParams(location.search).has('novedades')) setTimeout(pedirAvisos, 7500);   // después de la vuelta de bienvenida
}
async function pintarAvisos() {
  const b = $('#avisos-b');
  const pon = (modo, txt) => { b.dataset.avisos = modo; b.className = `avisos-pild ${modo}`; b.innerHTML = `<svg class="avisos-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2a5.6 5.6 0 0 0-5.6 5.6v3.1c0 .9-.3 1.7-.8 2.4l-1 1.4c-.4.6 0 1.4.7 1.4h13.4c.7 0 1.1-.8.7-1.4l-1-1.4c-.5-.7-.8-1.5-.8-2.4V8.8A5.6 5.6 0 0 0 12 3.2Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.6 19.4a2.5 2.5 0 0 0 4.8 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg><span>${txt}</span>`; b.hidden = false; };
  if (!Nov.hay) {
    if (Nov.ios() && !Nov.instalada()) return pon('instalar', 'Avisarme de los cambios');
    b.hidden = true; return;
  }
  if (Nov.permiso() === 'denied') return pon('bloqueados', 'Avisos bloqueados');
  if (await Nov.activas()) return pon('activos', 'Avisos activados');
  pon('si', 'Avisarme de los cambios');
}
async function activarAvisos() {
  const r = await Nov.activa();
  aviso(r === 'granted' ? 'Listo: te avisaremos de cada informe' : r === 'denied' ? 'Sin permiso no podemos avisarte' : r === 'error' ? 'No se ha podido activar. Prueba otra vez' : 'Sin cambios');
  pintarAvisos();
}
$('#avisos-b').addEventListener('click', async e => {
  const b = e.currentTarget, modo = b.dataset.avisos;
  if (modo === 'instalar') return aviso('Para recibir avisos, instala Sauco: Compartir → Añadir a pantalla de inicio', 4500);
  if (modo === 'bloqueados') return aviso('Permite las notificaciones de Sauco en los ajustes del móvil', 4000);
  b.disabled = true;
  if (modo === 'si') await activarAvisos();
  else if (modo === 'activos' && confirm('¿Dejar de recibir un aviso con cada informe?')) { await Nov.desactiva(); aviso('Ya no te avisaremos'); pintarAvisos(); }
  b.disabled = false;
});
// La primera vez que se abre la app instalada, se ofrece activar los avisos (el permiso lo pide el toque en «Activar avisos»)
async function pedirAvisos() {
  const PEDIDO = 'sauco.avisos.pedido';
  try { if (localStorage.getItem(PEDIDO)) return; } catch { return; }
  if (!Nov.hay || !Nov.instalada() || Nov.permiso() !== 'default' || await Nov.activas()) return;
  try { localStorage.setItem(PEDIDO, '1'); } catch {}
  const d = $('#pedir-avisos'); d.hidden = false;
  d.onclick = async e => {
    const b = e.target.closest('[data-pedir]'); if (!b) return;
    d.hidden = true;
    if (b.dataset.pedir === 'si') await activarAvisos();
  };
}

// ---------- Pista de las esquinas: en cada arranque se iluminan los cuatro botones, uno detrás de otro, y se apagan ----------
function pistaEsquinas() {
  const botones = ['[data-menu="menu-izq"]', '#llaves', '#simular', '#btn-vistas'].map(s => $(s)).filter(Boolean);
  const fin = () => botones.forEach(b => b.classList.remove('pista'));
  botones.forEach(b => b.addEventListener('click', fin, { once: true }));
  // Tras la intro (unos 2,5 s), cada botón respira dos veces, 180 ms después del anterior
  setTimeout(() => botones.forEach((b, i) => { b.style.setProperty('--pista-retraso', `${i * 180}ms`); b.classList.add('pista'); }), 2600);
  setTimeout(fin, 2600 + 4 * 180 + 2 * 1400 + 200);
}

// ---------- Uso anónimo: aviso e interruptor al pie del menú ----------
function pintarUso() {
  const p = $('#uso-nota'); if (!p) return;
  const si = Uso.activo();
  p.innerHTML = `${si ? 'Contamos el uso de forma anónima para mejorar Sauco: sin nombres ni datos de tu casa.' : 'No se cuenta tu uso de Sauco.'} <button type="button" data-uso="${si ? 'no' : 'si'}">${si ? 'Desactivar' : 'Activar'}</button>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-uso]'); if (!b) return;
  const apagar = b.dataset.uso === 'no';
  Uso.apaga(apagar);
  if (!apagar) Uso.empieza({ pantalla: estado.pantalla, estilo: null });
  pintarUso();
  aviso(apagar ? 'Listo: ya no contamos tu uso' : 'Gracias: así podemos mejorar Sauco');
});

// ---------- Arranque ----------
async function iniciar() {
  try {
    const r = await fetch('datos/avance.json', { cache: 'no-cache' });
    estado.reales = (await r.json()).informes || [];
  } catch { estado.reales = []; }
  estado.informes = [...estado.reales];
  if (!estado.informes.length) { cerrarArranque(); $('#hero').innerHTML = '<p class="vacio">Todavía no hay informes de obra cargados.</p>'; return; }
  estado.mes = estado.informes.length - 1;

  rellenarMeses();
  $('#mes').value = estado.mes;
  $('#corte').innerHTML = NIVELES.slice().reverse().map(n => `<option value="${n}">${NOMBRE_NIVEL[n]}</option>`).join('');

  pintarResumen(); pintarCambios(); pintarCarrusel(); pintarGaleria(); pintarDocs();
  eventos(); instalacion(); arrastreHoja(); arrastreBarra(); gota(); situacion();
  document.body.classList.add('en-obra');

  try {
    visor = new Visor($('#lienzo'), { alSeleccionar: k => seleccionar(k) });
    // Arranca en el mes anterior y crece hasta el último: se ve de un vistazo lo que ha avanzado.
    if (estado.mes > 0) visor.valores(informe(estado.mes - 1).capitulos, false);
    setTimeout(() => visor.valores(informe().capitulos), 500);
    setTimeout(() => visor.orbitar(6000, 0.5), 600);   // vuelo de bienvenida: media vuelta tranquila alrededor del edificio
    $('#cargando').classList.add('fuera');
    if (location.hostname === 'localhost') window.__visor = visor;   // solo para revisar en el Mac
    let guardado = null; try { guardado = localStorage.getItem('sauco.estilo'); } catch {}
    ponerEstilo(guardado || 'hiper', false);
  } catch (e) {
    $('#cargando').textContent = 'Este dispositivo no puede mostrar la maqueta 3D.';
    console.error(e);
  }

  // La hoja sube desde abajo hasta su altura de reposo
  medirHoja();
  cerrarArranque();
  novedades();
  pistaEsquinas();
  let estilo = null; try { estilo = localStorage.getItem('sauco.estilo'); } catch {}
  Uso.empieza({ pantalla: estado.pantalla, estilo: estilo || 'hiper' });
  pintarUso();

  const p = new URLSearchParams(location.search).get('pantalla');
  if (p && ['avance', 'fotos', 'docs', 'hitos', 'barrio', 'casa'].includes(p)) ir(p);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
iniciar();
