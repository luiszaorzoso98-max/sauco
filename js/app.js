// Sauco · app de seguimiento de obra. Pantallas, navegación y datos.
import { CAPS, BLOQUES, POR_CLAVE, NIVELES, NOMBRE_NIVEL } from './modelo.js';
import { Visor } from './visor.js';

const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];
const INICIO_OBRA = new Date('2026-10-27');   // acta de replanteo e inicio de las obras
// Entrega: estimada en 24 meses desde el inicio hasta tener la fecha oficial de la cooperativa.
const ENTREGA = { fecha: new Date('2028-10-27'), estimada: true };

// Comunicados e hitos de la cooperativa (canal Documentos de Telegram). Desde el 16/11/2026, en el Área de Clientes.
const HITOS = [
  { f:'2026-11-10', t:'Nueva área privada para socios', d:'Desde el 16 de noviembre, las comunicaciones con la cooperativa pasan al Área de Clientes.' },
  { f:'2026-11-06', t:'Informe de obra nº 1 · octubre', d:'Primer informe mensual de CIMA Proyectos.', clave:true },
  { f:'2026-10-27', t:'Acta de replanteo e inicio de las obras', d:'Arranca oficialmente la construcción.', clave:true },
  { f:'2026-10-16', t:'Comunicado de avances', d:'Estado de la promoción a mediados de octubre.' },
  { f:'2026-10-15', t:'Pólizas individuales del seguro de afianzamiento', d:'Garantía de las cantidades aportadas por cada socio.' },
  { f:'2026-09-17', t:'Comunicado de avances', d:'Estado de la promoción en septiembre.' },
  { f:'2026-08-06', t:'Actualización del estado de la promoción', d:'' },
  { f:'2026-07-22', t:'Actualización del estado de la promoción', d:'' },
  { f:'2026-06-22', t:'Planta baja actualizada (junio 2026)', d:'Plano de la planta baja con los cambios de junio.' },
  { f:'2026-06-18', t:'Normas de la promoción', d:'Versión de diciembre de 2024.' },
  { f:'2026-06-15', t:'Licencia de obras', d:'Expediente 350/2026/19324.', clave:true },
  { f:'2026-05-26', t:'Actualización del estado de la promoción', d:'' },
  { f:'2026-04-17', t:'Acta y presentación de la asamblea general', d:'Asamblea general ordinaria del 23 de marzo de 2026.' },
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

const estado = { informes: [], reales: [], mes: 0, sel: null, pantalla: 'obra', fotos: [], foto: 0, sim: false, simPct: 50, play: false, genMostrado: 0 };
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

function aviso(texto) {
  const a = $('#aviso'); a.textContent = texto; a.classList.add('ver');
  clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove('ver'), 2200);
}

// ---------- Obra ----------
function pintarResumen() {
  const inf = informe(), prev = informe(estado.mes - 1);
  const d = prev ? inf.general - prev.general : null;
  const dias = Math.max(0, Math.round((Date.now() - INICIO_OBRA) / 864e5));
  const activos = CAPS.filter(c => val(c.k) > 0).length;
  const faltan = Math.max(0, Math.ceil((ENTREGA.fecha - Date.now()) / 864e5));
  // Lo que asoma de la hoja: la cifra, el plazo y 20 tramos (cada uno, un 5 % de la obra)
  const plazo = Math.min(1, Math.max(0, (Date.now() - INICIO_OBRA) / (ENTREGA.fecha - INICIO_OBRA))), L = 2 * Math.PI * 18;
  const sub = inf.simulacion ? faseDe(inf.general).replace(/^./, c => c.toUpperCase()) : d == null ? 'Primer informe' : `${delta(d)} pts este mes`;
  $('#cab-informe').textContent = inf.simulacion ? 'Simulación de ejemplo' : `Informe nº ${inf.n} · ${inf.etiqueta.toLowerCase()}`;
  $('#hero').innerHTML = `
    <div class="h-fila">
      <p class="h-cifra"><span id="gen-num">${pct(estado.genMostrado, 2)}</span><small>%</small></p>
      <div class="h-txt"><strong>de la obra hecha</strong><small>${sub}</small></div>
      <div class="h-anillo" title="Plazo transcurrido"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18"/><circle class="arco" cx="22" cy="22" r="18" stroke-dasharray="${L}" stroke-dashoffset="${L * (1 - Math.max(0.02, plazo))}"/></svg>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="15" r="4" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="m11 12 8.5-8.5M16 7l2.5 2.5M13.5 9.5l2 2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg></div>
    </div>
    <div class="tramos" role="progressbar" aria-valuenow="${inf.general}" aria-valuemin="0" aria-valuemax="100" aria-label="Avance general">${Array.from({ length: 20 }, (_, i) => `<i><b style="transform:scaleX(${Math.max(0, Math.min(1, inf.general / 5 - i))})"></b></i>`).join('')}</div>
    <p class="h-pie"><span><b>${faltan.toLocaleString('es-ES')}</b> días para las llaves</span><span><b>${activos}</b> ${activos === 1 ? 'capítulo' : 'capítulos'} en marcha</span></p>`;
  $('#resumen').innerHTML = `
    <div class="datos">
      <div class="dato"><strong>${dias}</strong><span>días de obra</span></div>
      <div class="dato"><strong>${activos}/32</strong><span>capítulos en marcha</span></div>
      <div class="dato"><strong>${estado.reales.length}</strong><span>informes</span></div>
    </div>
    ${cuentaAtras()}`;
  contar(estado.genMostrado, inf.general, estado.durMes ?? 1400);
}

function cuentaAtras() {
  const total = ENTREGA.fecha - INICIO_OBRA, pasado = Math.min(total, Math.max(0, Date.now() - INICIO_OBRA));
  const faltan = Math.max(0, Math.ceil((ENTREGA.fecha - Date.now()) / 864e5));
  const meses = Math.floor(faltan / 30.44), dias = Math.round(faltan - meses * 30.44);
  const cuando = ENTREGA.fecha.toLocaleDateString('es-ES', { month: 'short', year: 'numeric' }).replace('.', '');
  return `<div class="entrega">
    <div class="entrega-cab"><span class="entrega-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 11 12 4l8 7v9H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 20v-5h4v5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></span>
      <div><strong class="num">${faltan.toLocaleString('es-ES')} días</strong><span>para la entrega de llaves · ${meses} meses y ${dias} días</span></div></div>
    <div class="entrega-linea" aria-hidden="true"><b style="width:${(pasado / total * 100).toFixed(1)}%"></b></div>
    <div class="entrega-pie"><span>Inicio · oct 2026</span><span>${ENTREGA.estimada ? 'Estimada' : 'Entrega'} · ${cuando}</span></div>
  </div>`;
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
  $('#mes-etq').textContent = inf.etiqueta;
  const lista = CAPS.map(c => ({ c, d: dif(c.k), v: val(c.k) })).filter(x => Math.abs(x.d) >= 0.005 || inf.notas?.[x.c.k])
    .sort((a, b) => b.d - a.d);
  $('#cambios').innerHTML = lista.length ? lista.map(({ c, d, v }) => `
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
  $('#bloques').innerHTML = BLOQUES.map(b => {
    const caps = capsDe(b.id), v = mediaBloque(b.id, estado.mes);
    const enMarcha = caps.filter(c => val(c.k) > 0).length;
    return `<details class="bloque" data-bloque="${b.id}" ${abiertos.has(b.id) ? 'open' : ''}>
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
}

// ---------- Fotos ----------
function pintarGaleria() {
  const informes = [...estado.informes].reverse();
  const portada = informes.find(i => i.portada)?.portada;
  estado.fotos = informes.flatMap(i => (i.fotos || []).map((src, n) => ({ src, pie: `${i.etiqueta} · foto ${n + 1} de ${i.fotos.length}` })));
  let n = 0;
  $('#galeria').innerHTML = (portada ? `<figure class="portada" style="margin:0"><img src="${portada}" alt="Render de Residencial Sauco terminado" loading="lazy"><figcaption>Así será Residencial Sauco</figcaption></figure>` : '') +
    informes.map(i => `<section class="galeria-mes"><div class="seccion-titulo" style="margin:0 2px"><h2>${i.etiqueta}</h2><span class="sutil">Informe nº ${i.n}</span></div>
      <div class="rejilla">${(i.fotos || []).map(src => `<button type="button" data-foto="${n++}"><img src="${src}" alt="Foto de obra de ${i.etiqueta.toLowerCase()}" loading="lazy"></button>`).join('')}</div></section>`).join('');
}
function abrirFoto(i) {
  estado.foto = (i + estado.fotos.length) % estado.fotos.length;
  const f = estado.fotos[estado.foto];
  $('#foto-img').src = f.src; $('#foto-pie').textContent = f.pie; $('#visor-foto').hidden = false;
}

// ---------- Documentos ----------
function pintarDocs() {
  const informes = [...estado.reales].reverse();
  const comentarios = i => Object.entries(i.notas || {}).map(([k, t]) => `<li><b>${esc(POR_CLAVE[k]?.n || k)}</b>${esc(t)}</li>`).join('');
  $('#docs').innerHTML = `
    <p class="nota" style="margin:-6px 2px 0">La historia de la promoción, de lo más reciente a lo más antiguo: informes de obra, comunicados y trámites.</p>
    <ol class="linea-tiempo tarjeta">
      ${informes.map(i => `<li class="hito clave"><span class="punto"></span><div class="hito-texto"><time datetime="${i.mes}">${esc(i.etiqueta)}</time>
        <strong>Informe de obra nº ${i.n}</strong><p>Avance general ${pct(i.general, 2)} % · ${(n => `${n} ${n === 1 ? 'capítulo' : 'capítulos'}`)(CAPS.filter(c => (i.capitulos[c.k] || 0) > 0).length)} en marcha</p>
        ${Object.keys(i.notas || {}).length ? `<details class="comentarios"><summary>Lo que dice el informe (${Object.keys(i.notas).length})</summary><ul>${comentarios(i)}</ul></details>` : ''}
      </div></li>`).join('')}
      ${HITOS.filter(h => !/^Informe de obra/.test(h.t)).map(h => `<li class="hito ${h.clave ? 'clave' : ''}"><span class="punto"></span><div class="hito-texto"><time datetime="${h.f}">${fecha(h.f)}</time><strong>${esc(h.t)}</strong>${h.d ? `<p>${esc(h.d)}</p>` : ''}</div></li>`).join('')}
    </ol>`;
}

// ---------- Hoja: sigue al dedo y, al soltarla, un muelle la lleva a una de sus dos alturas ----------
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hoja = { y: 0, tope: 0, alta: false, id: 0, lista: false };
function ponerHoja(y) {
  hoja.y = y;
  const el = $('#hoja');
  el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
  el.style.setProperty('--p', hoja.tope ? Math.max(0, Math.min(1, 1 - y / hoja.tope)).toFixed(3) : 0);
}
// Mide cuánto asoma la hoja y coloca encima los controles de la maqueta
function medirHoja() {
  const el = $('#hoja'), barra = $('.barra').getBoundingClientRect();
  if (!el.offsetHeight) return;
  const hueco = Math.max(84, Math.min(140, innerHeight - barra.top + 8));
  const asoma = $('#detalle').offsetTop + hueco;
  hoja.tope = Math.max(0, el.offsetHeight - asoma);
  $('#maqueta').style.setProperty('--asoma', asoma + 'px');
  cancelAnimationFrame(hoja.id);
  ponerHoja(hoja.alta ? 0 : hoja.tope);
  hoja.lista = true;
  // Las etiquetas de la maqueta no se pintan detrás de la cabecera ni de la hoja
  const lienzo = $('#lienzo').getBoundingClientRect(), cab = $('.cab-obra').getBoundingClientRect();
  if (visor && lienzo.height) visor.margen = [cab.bottom - lienzo.top + 34, lienzo.bottom - (innerHeight - asoma) + 12];
}
function moverHoja(alta, v0 = 0, rebote = false) {
  const el = $('#hoja'), fin = alta ? 0 : hoja.tope;
  hoja.alta = alta; el.dataset.hoja = alta ? 'alta' : 'baja';
  $('#tirador').setAttribute('aria-expanded', String(alta));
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
    if (y < 0) y = goma(y, dim); else if (y > hoja.tope) y = hoja.tope + goma(y - hoja.tope, dim);
    ponerHoja(y);
  });
  const soltar = ev => {
    if (!ini) return;
    const { movido } = ini; ini = null;
    if (Math.abs(movido) < 6) return moverHoja(!hoja.alta);          // toque: abre o cierra
    const [t1, y1] = hist[0], dt = ev.timeStamp - t1;
    const v = dt > 0 && dt < 220 ? (ev.clientY - y1) / dt * 1000 : 0;  // px/s al soltar
    const destino = hoja.y + v * 0.499;                               // adónde llegaría con ese impulso
    moverHoja(destino < hoja.tope / 2, v, Math.abs(v) > 300);
  };
  zona.addEventListener('pointerup', soltar); zona.addEventListener('pointercancel', soltar);
  $('#tirador').addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); moverHoja(!hoja.alta); } });
  window.addEventListener('resize', medirHoja);
}

// ---------- Navegación ----------
function ir(p, opciones = {}) {
  estado.pantalla = p;
  $$('.pantalla').forEach(s => { s.hidden = s.dataset.pantalla !== p; });
  $$('.barra button').forEach(b => { if (b.dataset.ir === p) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  document.body.classList.toggle('en-obra', p === 'obra');
  $('.barra').classList.remove('oculta');
  if (p === 'avance') pintarBloques(opciones.bloque);
  if (p === 'obra') { visor?.ajustar(); medirHoja(); }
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

// ---------- Play: la obra se colorea desde cero, informe a informe, y se para en el último ----------
const espera = ms => new Promise(r => { estado.esperaId = setTimeout(r, ms); });
async function reproducir() {
  if (estado.play) return parar();
  estado.play = true;
  const btn = $('#play'), cartel = $('#reproduciendo');
  btn.setAttribute('aria-pressed', 'true'); btn.setAttribute('aria-label', 'Parar');
  btn.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="3" width="3.2" height="10" rx=".8" fill="currentColor"/><rect x="9.3" y="3" width="3.2" height="10" rx=".8" fill="currentColor"/></svg>';
  $('#mes').disabled = true;
  seleccionar(null);
  moverHoja(false);
  // La cámara da una vuelta completa al edificio durante toda la reproducción
  visor?.orbitar(900 + estado.informes.length * 2700 + 400);
  // Arranque: la parcela intacta
  visor?.valores({}, false); estado.genMostrado = 0;
  cartel.textContent = 'Inicio de obra'; cartel.hidden = false;
  await espera(900);
  const total = estado.informes.length;
  for (let i = 0; i < total && estado.play; i++) {
    const inf = estado.informes[i];
    cartel.textContent = inf.simulacion ? 'Simulación' : inf.etiqueta;
    cambiarMes(i, 2200);
    await espera(2700);
  }
  parar();
}
function parar() {
  clearTimeout(estado.esperaId);
  const seguia = estado.play;
  estado.play = false;
  const btn = $('#play');
  btn.setAttribute('aria-pressed', 'false'); btn.setAttribute('aria-label', 'Reproducir la obra desde el principio');
  btn.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 2.8v10.4a.6.6 0 0 0 .9.5l8.3-5.2a.6.6 0 0 0 0-1L5.4 2.3a.6.6 0 0 0-.9.5z" fill="currentColor"/></svg>';
  $('#mes').disabled = estado.sim;
  setTimeout(() => { $('#reproduciendo').hidden = true; }, seguia ? 600 : 0);
  // Si se para a mitad, se salta al último informe para no dejar la maqueta a medias.
  if (seguia && estado.mes !== estado.informes.length - 1) cambiarMes(estado.informes.length - 1, 700);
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
  b.innerHTML = activar ? '<i></i>Obra real' : '<i></i>Simular';
  $('#mes').disabled = activar;
  pintarSimulador();
  if (activar) moverHoja(false);
  medirHoja();
  cambiarMes(estado.informes.length - 1, 2400);
  aviso(activar ? 'Mueve la barra naranja para simular' : 'De vuelta al último informe');
}
function pintarSimulador() {
  $('#sim-pct').value = estado.simPct;
  $('#sim-pct').setAttribute('aria-valuetext', `${estado.simPct} %, ${faseDe(estado.simPct)}`);
  $('#sim-pct').style.setProperty('--lleno', `${estado.simPct}%`);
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
function ponerEstilo(nombre) {
  $$('.estilos button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.estilo === nombre)));
  $('#maqueta').dataset.estilo = nombre;
  $$('.vistas button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.vista === 'aerea')));
  visor?.estilo(nombre);
  try { localStorage.setItem('sauco.estilo', nombre); } catch {}
}

function rellenarMeses() {
  $('#mes').innerHTML = estado.informes.map((i, n) => `<option value="${n}">${i.simulacion ? 'Simulación' : i.etiqueta.replace(/^(\S{3})\S*/, '$1')}</option>`).join('');
}

function eventos() {
  document.addEventListener('click', ev => {
    const t = ev.target.closest('button, [data-ir]');
    if (!t) return;
    if (t.dataset.ir) return ir(t.dataset.ir);
    if (t.dataset.bloque) return ir('avance', { bloque: t.dataset.bloque });
    if (t.dataset.cap) { seleccionar(t.dataset.cap); if (estado.sel) { moverHoja(false); const k = estado.sel; setTimeout(() => visor?.enfocar(k), 150); } return; }
    if (t.dataset.ver) { ir('obra'); moverHoja(false); estado.sel = null; seleccionar(t.dataset.ver); const k = t.dataset.ver; setTimeout(() => visor?.enfocar(k), 150); return; }
    if (t.dataset.accion === 'cerrar-ficha') return seleccionar(null);
    if (t.dataset.accion === 'salir-sim') return simular(false);
    if (t.id === 'play') return reproducir();
    if (t.id === 'info-leyenda') {
      const l = $('#leyenda'), ver = l.hidden;
      l.hidden = !ver; t.setAttribute('aria-expanded', String(ver));
      clearTimeout(estado.leyendaT); if (ver) estado.leyendaT = setTimeout(() => { l.hidden = true; t.setAttribute('aria-expanded', 'false'); }, 5000);
      return;
    }
    if (t.id === 'momento') {
      const orden = ['dia', 'atardecer', 'noche'], sig = orden[(orden.indexOf(visor?.mom || 'dia') + 1) % 3];
      visor?.momento(sig); $('#maqueta').dataset.momento = sig;
      t.setAttribute('aria-label', { dia: 'Día', atardecer: 'Atardecer', noche: 'Noche' }[sig]); t.dataset.momentoActual = sig;
      aviso({ dia: 'De día', atardecer: 'Al atardecer', noche: 'De noche' }[sig]); return;
    }
    if (t.id === 'resaltar') {
      const on = t.getAttribute('aria-pressed') !== 'true';
      t.setAttribute('aria-pressed', String(on)); visor?.resaltarAvance(on);
      aviso(on ? 'Avance resaltado en naranja' : 'Obra tal cual, sin resaltar'); return;
    }
    if (t.dataset.estilo) return ponerEstilo(t.dataset.estilo);
    if (t.id === 'simular') return simular(!estado.sim);
    if (t.dataset.plegar !== undefined) {
      const extra = t.nextElementSibling, abierto = extra.hidden;
      extra.hidden = !abierto; t.setAttribute('aria-expanded', String(abierto)); return;
    }
    if (t.dataset.vista) {
      $$('.vistas button').forEach(b => b.setAttribute('aria-pressed', String(b === t)));
      return visor?.vista(t.dataset.vista);
    }
    if (t.dataset.foto) return abrirFoto(+t.dataset.foto);
    if (t.id === 'foto-cerrar') { $('#visor-foto').hidden = true; return; }
    if (t.id === 'foto-ant') return abrirFoto(estado.foto - 1);
    if (t.id === 'foto-sig') return abrirFoto(estado.foto + 1);
    if (t.id === 'ampliar') {
      // Solo la maqueta: se retiran la cabecera, la hoja y la barra
      const on = document.body.classList.toggle('limpia');
      t.setAttribute('aria-label', on ? 'Volver a mostrar los paneles' : 'Pantalla completa'); t.setAttribute('aria-pressed', String(on));
      if (on) { if (visor) visor.margen = [58, 56]; } else medirHoja();
      return;
    }
  });
  $('#mes').addEventListener('change', e => cambiarMes(+e.target.value));
  let ultimaY = 0;
  window.addEventListener('scroll', () => {
    const y = window.scrollY, barra = $('.barra');
    if (estado.pantalla === 'obra' || Math.abs(y - ultimaY) < 6) return;
    barra.classList.toggle('oculta', y > ultimaY && y > 80);
    ultimaY = y;
  }, { passive: true });
  $('#corte').addEventListener('change', e => visor?.cortar(e.target.value));
  $('#sim-pct').addEventListener('input', e => moverSimulador(+e.target.value));
  document.addEventListener('keydown', e => {
    if (!$('#visor-foto').hidden) {
      if (e.key === 'Escape') $('#visor-foto').hidden = true;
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
function instalacion() {
  const instalada = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (instalada) return;
  const caja = $('#instalar');
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  let evento = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); evento = e;
    caja.innerHTML = '<h3>Tenla a mano</h3><p>Instálala en tu móvil y ábrela como una app más.</p><button type="button" id="btn-instalar">Instalar</button>';
    caja.hidden = false;
    $('#btn-instalar').addEventListener('click', async () => { evento.prompt(); await evento.userChoice; caja.hidden = true; });
  });
  if (ios) {
    caja.innerHTML = '<h3>Tenla a mano</h3><p>En Safari, toca Compartir y después «Añadir a pantalla de inicio». Se abrirá como una app más.</p>';
    caja.hidden = false;
  }
}

// ---------- Arranque ----------
async function iniciar() {
  try {
    const r = await fetch('datos/avance.json', { cache: 'no-cache' });
    estado.reales = (await r.json()).informes || [];
  } catch { estado.reales = []; }
  estado.informes = [...estado.reales];
  if (!estado.informes.length) { $('#resumen').innerHTML = '<p class="vacio">Todavía no hay informes de obra cargados.</p>'; return; }
  estado.mes = estado.informes.length - 1;

  rellenarMeses();
  $('#mes').value = estado.mes;
  $('#corte').innerHTML = NIVELES.slice().reverse().map(n => `<option value="${n}">${NOMBRE_NIVEL[n]}</option>`).join('');

  pintarResumen(); pintarCambios(); pintarCarrusel(); pintarGaleria(); pintarDocs();
  eventos(); instalacion(); arrastreHoja();
  document.body.classList.add('en-obra');

  try {
    visor = new Visor($('#lienzo'), { alSeleccionar: k => seleccionar(k) });
    // Arranca en el mes anterior y crece hasta el último: se ve de un vistazo lo que ha avanzado.
    if (estado.mes > 0) visor.valores(informe(estado.mes - 1).capitulos, false);
    setTimeout(() => visor.valores(informe().capitulos), 500);
    setTimeout(() => visor.orbitar(7000), 600);   // vuelo de bienvenida alrededor del edificio
    $('#cargando').classList.add('fuera');
    if (location.hostname === 'localhost') window.__visor = visor;   // solo para revisar en el Mac
    let guardado = null; try { guardado = localStorage.getItem('sauco.estilo'); } catch {}
    if (guardado && guardado !== 'realista') ponerEstilo(guardado);
  } catch (e) {
    $('#cargando').textContent = 'Este dispositivo no puede mostrar la maqueta 3D.';
    console.error(e);
  }

  // La hoja sube desde abajo hasta su altura de reposo
  medirHoja();
  if (!reducido && hoja.tope) { ponerHoja(hoja.tope + 160); moverHoja(false); }

  const p = new URLSearchParams(location.search).get('pantalla');
  if (p && ['avance', 'fotos', 'docs'].includes(p)) ir(p);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
iniciar();
