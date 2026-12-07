// Mi barrio: el PAU de Los Berrocales alrededor de Sauco, con lo que ya hay y lo que viene.
// Los datos salen del mapa colaborativo de los vecinos, en metros desde Sauco. Se pinta primero la copia guardada
// (datos/barrio.json, la que escribe barrio.py) y enseguida se lee el mapa en directo: si ha cambiado, se repinta.
// El mapa es 3D (barrio3d.js): ortofoto real de suelo y las parcelas levantadas encima. La información sale en una hoja inferior.
import { Mapa3D } from './barrio3d.js';
const $ = (s, r = document) => r.querySelector(s);
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MID = '1I-djYVup-I39zN1wPsYvIu7nv2yUX6c';
const KML = `https://www.google.com/maps/d/kml?mid=${MID}&forcekml=1`;
// Un solo filtro a la vez: lo elegido se queda encendido en el mapa y la lista de abajo enseña lo más cercano de eso
const FILTROS = [['todo', 'Todo', 'sitios'], ['viv', 'Viviendas', 'promociones'], ['equ', 'Colegios', 'dotaciones'], ['com', 'Compras', 'con metro'], ['ver', 'Parques', 'zonas verdes'], ['ind', 'Trabajo', 'parcelas']];
const TITULO = { todo: 'Cerca de casa', viv: 'Promociones más cercanas', equ: 'Colegios y dotaciones', com: 'Compras, metro y servicios', ver: 'Parques y zonas verdes', ind: 'Oficinas e industria' };
const CORTA = 6;
const TIPO = { viv: 'Promoción de viviendas', equ: 'Equipamiento público', com: 'Comercio y servicios', ver: 'Zona verde', ind: 'Oficinas e industria' };
const CERCA = [/Ahorram/, /Mercadona/, /CEIPSO/, /IES/, /Metro L9B/, /Metro L1 Valdecarros/, /Centro Comercial/, /Gasolinera/, /Emera/];

let D, E, mapa = null, elegido = null, listo = null, filtro = 'todo', entera = false, vivo = false, hoja = null;

const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const centro = e => e.xy || [e.p.reduce((a, p) => a + p[0], 0) / e.p.length, e.p.reduce((a, p) => a + p[1], 0) / e.p.length];
const lejos = e => Math.hypot(...centro(e));
const dist = m => m < 950 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`;
const corto = e => /CEIPSO/.test(e.n) ? 'Colegio (CEIPSO)' : /IES/.test(e.n) ? 'Instituto y FP' : /Emera/.test(e.n) ? 'Residencia de mayores' : e.n;
const rotulado = e => !e.yo && ((e.c === 'com' && !/^Inmobiliaria/.test(e.n)) || /^Futuro|Emera/.test(e.n));
const punto = e => `c-${e.c}${e.s === 'Finalizada' ? ' s-fin' : e.s ? ' s-obra' : ''}`;

// ---------- Hoja inferior: lo esencial asomado y, al tirar hacia arriba, el detalle ----------
function ficha(e) {
  const tipo = [e.yo ? 'Tu casa' : TIPO[e.c], e.t, e.e ? `Etapa ${e.e}` : ''].filter(Boolean).join(' · ');
  const m = lejos(e), min = Math.max(1, Math.round(m * 1.3 / 80));
  const estado = e.yo ? ['s-obra', 'En construcción'] : e.c !== 'viv' ? null : e.s === 'Finalizada' ? ['s-fin', 'Terminada'] : e.s ? ['s-obra', 'En construcción'] : ['', 'Sin empezar o sin datos'];
  const lineas = e.yo ? ['Parcelas RC-6.10.1 y 6.10.2', '100 viviendas VPPL de 2 y 3 dormitorios', 'Obra iniciada el 27 de octubre de 2026'] : (e.d || '').split(' · ').filter(Boolean);
  const [x, y] = centro(e), o = D.origen, lat = (o.lat - y / 110950).toFixed(6), lon = (o.lon + x / (111320 * Math.cos(o.lat * Math.PI / 180))).toFixed(6);
  const enlace = /^https:\/\//.test(e.u || '') ? `<a class="ba-bt" href="${esc(e.u)}" target="_blank" rel="noopener noreferrer">Más información</a>` : '';
  return `<div class="ba-h-cab"><i class="ba-h-ico ${e.yo ? 'yo' : punto(e)}"></i><div><h3>${esc(e.yo ? 'Residencial Sauco' : corto(e))}</h3><p class="ba-h-tipo">${esc(tipo)}</p></div><button type="button" class="ba-x" aria-label="Cerrar">✕</button></div>
    <p class="ba-h-datos">${e.yo ? '<span class="ba-chip yo">Aquí vas a vivir</span>' : `<span class="ba-chip"><b>${dist(m)}</b> de Sauco</span><span class="ba-chip">≈ <b>${min} min</b> andando</span>`}${estado ? `<span class="ba-chip est"><i class="${estado[0]}"></i>${estado[1]}</span>` : ''}</p>
    <div class="ba-h-mas">${lineas.length ? `<ul class="ba-h-lista">${lineas.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : '<p class="ba-h-nada">El mapa de los vecinos no trae más datos de este sitio.</p>'}
    <p class="ba-h-bts">${e.yo ? '' : `<a class="ba-bt pri" href="https://www.google.com/maps/dir/?api=1&amp;origin=${o.lat},${o.lon}&amp;destination=${lat},${lon}&amp;travelmode=walking" target="_blank" rel="noopener noreferrer">Cómo llegar</a>`}${enlace}</p></div>`;
}
// La hoja tiene tres posiciones: cerrada, asomada (cabecera y datos clave) y abierta entera. Sigue al dedo y cae en la más cercana a donde iba.
function montarHoja() {
  const el = $('#ba-hoja'), cuerpo = $('#ba-hoja-c');
  let y = 0, topes = [0, 0], a = null;
  const poner = (v, animar = true) => { y = v; el.classList.toggle('suelta', !animar); el.classList.toggle('entera', v <= 0 && topes[1] > 8); el.style.transform = `translateY(${v}px)`; };
  const medir = () => { const alto = el.offsetHeight, pico = Math.min(alto, ($('.ba-h-mas', el)?.offsetTop ?? alto) - 2); topes = [0, alto - pico]; return alto; };
  hoja = {
    abrir(html) { cuerpo.innerHTML = html; el.hidden = false; cuerpo.scrollTop = 0; const alto = medir(); if (!el.classList.contains('abierta')) { poner(alto + 40, false); el.offsetHeight; } el.classList.add('abierta'); poner(topes[1]); },
    cerrar() { if (el.hidden) return; el.classList.remove('abierta'); poner(el.offsetHeight + 60, !reducido); setTimeout(() => { if (!el.classList.contains('abierta')) el.hidden = true; }, 320); },
  };
  el.addEventListener('pointerdown', e => {
    if (e.button || e.target.closest('a, .ba-x') || (y === 0 && cuerpo.scrollTop > 0 && e.target.closest('.ba-h-mas'))) return;
    a = { id: e.pointerId, y0: e.clientY, de: y, uy: e.clientY, ut: e.timeStamp, v: 0, movido: false };
  });
  el.addEventListener('pointermove', e => {
    if (!a || e.pointerId !== a.id) return;
    const d = e.clientY - a.y0;
    if (!a.movido) { if (Math.abs(d) < 6) return; a.movido = true; try { el.setPointerCapture(e.pointerId); } catch {} }
    a.v = (e.clientY - a.uy) / Math.max(1, e.timeStamp - a.ut); a.uy = e.clientY; a.ut = e.timeStamp;
    const v = a.de + d; poner(v < 0 ? v * 0.25 : v, false);   // por arriba ofrece resistencia
  });
  const fin = e => {
    if (!a || e.pointerId !== a.id) return;
    const g = a; a = null;
    if (!g.movido) { if (e.type === 'pointerup' && e.target.closest('.ba-asa, .ba-h-cab') && topes[1] > 8) poner(y === 0 ? topes[1] : 0); return; }
    const destino = y + g.v * 180, cierre = el.offsetHeight;   // a dónde iba el gesto
    const paradas = [...topes, cierre], cerca = paradas.reduce((p, q) => Math.abs(q - destino) < Math.abs(p - destino) ? q : p);
    if (cerca === cierre) elegir(null); else poner(cerca);
  };
  el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin);
  // En iOS el dedo sobre la hoja no debe mover la página; solo el detalle, y solo cuando está abierta entera
  el.addEventListener('touchmove', e => { if (!(y === 0 && cuerpo.scrollHeight > cuerpo.clientHeight && e.target.closest('.ba-h-mas'))) e.preventDefault(); }, { passive: false });
  el.addEventListener('click', e => { if (e.target.closest('.ba-x')) elegir(null); });
  const sitio = () => { const b = $('.barra'); if (b) el.parentElement.style.setProperty('--ba-abajo', `${Math.max(0, innerHeight - b.getBoundingClientRect().top + 8)}px`); };
  sitio(); addEventListener('resize', sitio);
}

function elegir(i, ir) {
  elegido = i;
  mapa.elegir(i);
  if (i == null) return hoja.cerrar();
  hoja.abrir(ficha(E[i]));
  if (ir) mapa.ir(i);
}

// Parcelas sin nombre propio (reservas, zonas verdes numeradas, antenas): cuentan, pero van detrás de lo que tiene nombre
const generico = e => /^(Equipamiento|Parque Industrial|Dotacional|Oficinas \d|Zona Verde|Rotonda|Via Pecuaria|Plano|Antena)/.test(e.n);
const cercanos = c => E.map((e, i) => [e, i]).filter(([e]) => e.c === c && !e.yo).sort((a, b) => lejos(a[0]) - lejos(b[0]));
const detras = e => generico(e) || /^(Inmobiliaria|¿)/.test(e.n);   // las oficinas de venta y lo dudoso tampoco van lo primero
const ordenados = c => cercanos(c).sort((a, b) => detras(a[0]) - detras(b[0]) || lejos(a[0]) - lejos(b[0]));

// La lista de abajo sigue al filtro: con «Todo», lo imprescindible del día a día; con una categoría, lo más cercano de ella
function lista() {
  let filas;
  if (filtro === 'todo') {
    filas = CERCA.map(re => E.map((e, i) => [e, i]).filter(([e]) => re.test(e.n)).sort((a, b) => lejos(a[0]) - lejos(b[0]))[0]).filter(Boolean);
    const verde = cercanos('ver')[0];
    if (verde) filas.push([{ ...verde[0], n: 'Zona verde más cercana' }, verde[1]]);
    filas.sort((a, b) => lejos(a[0]) - lejos(b[0]));
  } else filas = filtro === 'ver' ? cercanos(filtro) : ordenados(filtro);
  const total = filas.length, resto = filtro !== 'todo' && !entera && total > CORTA + 1;
  if (resto) filas = filas.slice(0, CORTA);
  const sub = e => filtro === 'todo' ? e.d || '' : e.c === 'viv' ? [e.s || 'Sin empezar o sin datos', e.t, e.e ? `Etapa ${e.e}` : ''].filter(Boolean).join(' · ') : [generico(e) && e.c !== 'ver' ? 'Parcela reservada, sin proyecto conocido' : '', e.d].filter(Boolean).join(' · ');
  $('#ba-cerca-t').textContent = TITULO[filtro];
  $('#ba-cerca-n').textContent = filtro === 'todo' ? '' : `${total}`;
  $('#ba-cerca').innerHTML = filas.map(([e, i]) => `<li><button type="button" data-i="${i}"><i class="${punto(e)}"></i><span><b>${esc(corto(e))}</b>${sub(e) ? `<small>${esc(sub(e))}</small>` : ''}</span><em>${dist(lejos(e))}</em></button></li>`).join('')
    + (resto ? `<li><button type="button" class="ba-mas-l" data-mas>Ver los ${total}</button></li>` : '');
  $('#ba-leyenda').hidden = !['todo', 'viv'].includes(filtro);
  $('#ba-coles').hidden = !['todo', 'equ'].includes(filtro);
}

function filtrar(f, mover = true) {
  filtro = f; entera = false;
  document.querySelectorAll('#ba-filtros [data-f]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === f)));
  if (elegido != null && f !== 'todo' && E[elegido].c !== f && !E[elegido].yo) elegir(null);
  mapa.filtrar(f);
  lista();
  // La vista se abre lo justo para que entren Sauco y lo más cercano de lo elegido
  if (mover) { const c = f === 'todo' ? [] : cercanos(f); mapa.volar({ x: 0, z: 0, dist: c.length ? Math.max(1200, Math.min(5200, lejos(c[Math.min(4, c.length - 1)][0]) * 3.1)) : 1350 }); }
}

// Todo lo que depende de los datos: se repite si el mapa en directo trae cambios
function datos() {
  const xs = [], ys = [];
  E.forEach(e => (e.p || [e.xy]).forEach(p => { xs.push(p[0]); ys.push(p[1]); }));
  elegido = null; hoja.cerrar();
  mapa.datos(E, [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]);
  const cuantos = { todo: E.filter(e => !['eta', 'via'].includes(e.c)).length };
  E.forEach(e => { cuantos[e.c] = (cuantos[e.c] || 0) + 1; });
  $('#ba-filtros').innerHTML = FILTROS.map(([f, n, d]) => `<button type="button" class="ba-f" data-f="${f}" aria-pressed="${f === filtro}"><i class="c-${f}"></i><b>${n}</b><small>${cuantos[f] || 0} ${d}</small></button>`).join('');
  filtrar(filtro, false);
  const n = c => E.filter(e => e.c === 'viv' && (c === 'x' ? !e.s : e.s === c)).length;
  $('#ba-leyenda').innerHTML = `<span><i class="c-viv s-fin"></i>${n('Finalizada')} terminadas</span><span><i class="c-viv s-obra"></i>${n('En construcción')} en obras</span><span><i class="c-viv"></i>${n('x')} sin empezar o sin datos</span>`;
  pie();
}
function pie() {
  const f = new Date(D.leido + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  $('#ba-vivo').textContent = vivo ? 'En directo' : `Copia del ${f.replace(/ \d{4}$/, '')}`; $('#ba-vivo').classList.toggle('si', vivo);
  $('#ba-fuente').textContent = (vivo ? `Datos leídos ahora mismo del mapa colaborativo «${D.titulo}» que mantienen los vecinos del barrio: lo que cambien allí se ve aquí al volver a entrar.`
    : `Datos del mapa colaborativo «${D.titulo}» que mantienen los vecinos del barrio, en la copia del ${f} porque ahora no se ha podido leer en directo.`) + ' Distancias en línea recta desde Sauco. Imagen aérea: PNOA, © Instituto Geográfico Nacional.';
  $('#ba-abrir').href = /^https:\/\/www\.google\.com\/maps\//.test(D.mapa) ? D.mapa : '#';
}

// Lo que se monta una sola vez: mapa, hoja y botones
function montar() {
  const caja = $('#ba-mapa');
  montarHoja();
  mapa = new Mapa3D(caja, { origen: D.origen, alElegir: i => elegir(i), rotulo: e => rotulado(e) ? corto(e) : '' });
  $('#ba-filtros').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b && b.dataset.f !== filtro) filtrar(b.dataset.f); });
  $('#ba-mas').addEventListener('click', () => mapa.acercar(1 / 1.8));
  $('#ba-menos').addEventListener('click', () => mapa.acercar(1.8));
  $('#ba-casa').addEventListener('click', () => mapa.casa());
  $('#ba-3d').addEventListener('click', e => { const en3d = mapa.inclinar(); e.currentTarget.textContent = en3d ? '2D' : '3D'; e.currentTarget.setAttribute('aria-label', en3d ? 'Ver en planta' : 'Ver en 3D'); });
  $('#ba-todo').addEventListener('click', () => mapa.todo());
  $('#ba-cerca').addEventListener('click', e => {
    if (e.target.closest('[data-mas]')) { entera = true; return lista(); }
    const b = e.target.closest('[data-i]'); if (!b) return;
    elegir(+b.dataset.i, true);
    caja.scrollIntoView({ behavior: reducido ? 'instant' : 'smooth', block: 'start' });
  });
}

// ---------- El mapa de los vecinos, leído en directo ----------
// Convierte el KML de Google My Maps en lo mismo que escribe barrio.py: solo capa, nombre, estado, texto corto, enlace y geometría.
// No se queda con fotos, alias ni correos.
const CARPETAS = [['Promociones', 'viv'], ['En construcción', 'obra'], ['Comercio', 'com'], ['Equipamientos', 'equ'], ['Zonas Verdes', 'ver'], ['Oficinas e Industria', 'ind'], ['Etapas', 'eta'], ['Viales', 'via']];
const hijo = (p, n) => ([...p.children].find(c => c.localName === n)?.textContent || '').trim();
function limpiar(html) {
  const lineas = []; let enlace = '';
  html.replace(/<img[^>]*>/g, '').split(/<br\s*\/?>|\n/).forEach(l => {
    l = l.replace(/<[^>]+>/g, ' ').replace(/ /g, ' ');
    (l.match(/https?:\/\/\S+/g) || []).forEach(u => { if (!enlace && !u.includes('usercontent')) enlace = u.replace(/[.,)]+$/, ''); });
    l = l.replace(/https?:\/\/\S+/g, '').replace(/\s+/g, ' ').replace(/^[ .]+|[ .]+$/g, '');
    if (l && !l.includes('@') && !/^(foto|v[ií]deo|fuente|aporte)/i.test(l)) lineas.push(l);
  });
  return [lineas, enlace];
}
function dentro([x, y], pol) {
  let d = false;
  pol.forEach(([x1, y1], k) => { const [x2, y2] = pol[(k + 1) % pol.length]; if ((y1 > y) !== (y2 > y) && x < x1 + (y - y1) * (x2 - x1) / (y2 - y1)) d = !d; });
  return d;
}
export function convertir(kml) {
  const doc = new DOMParser().parseFromString(kml, 'text/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('KML ilegible');
  const crudos = [];
  [...doc.getElementsByTagName('Folder')].forEach(carpeta => {
    const nombre = hijo(carpeta, 'name'), capa = CARPETAS.find(([pre]) => nombre.startsWith(pre))?.[1];
    if (!capa) return;
    const etapa = nombre.match(/Etapa (\d)/)?.[1];
    [...carpeta.children].filter(p => p.localName === 'Placemark').forEach(p => {
      const an = [...p.getElementsByTagName('coordinates')].map(c => c.textContent.trim().split(/\s+/).map(t => t.split(',').slice(0, 2).map(Number)));
      if (!an.length) return;
      const [l, u] = limpiar(hijo(p, 'description'));
      crudos.push({ c: capa, n: hijo(p, 'name').replace(/\s+/g, ' '), l, u, e: etapa, pol: p.getElementsByTagName('Polygon').length > 0, an });
    });
  });
  const sauco = crudos.find(c => c.c === 'viv' && c.n.includes('Sauco') && c.pol);
  if (!sauco) throw new Error('El mapa no trae la parcela de Sauco');
  const aro = sauco.an[0].slice(0, -1);
  const lon0 = aro.reduce((a, p) => a + p[0], 0) / aro.length, lat0 = aro.reduce((a, p) => a + p[1], 0) / aro.length;
  const kx = 111320 * Math.cos(lat0 * Math.PI / 180), ky = 110950;
  const m = pt => [Math.round((pt[0] - lon0) * kx), Math.round((lat0 - pt[1]) * ky)];
  // El estado de cada promoción sale de la capa de puntos «En construcción/Finalizadas»
  const estados = crudos.filter(c => c.c === 'obra').map(c => [c.an[0][0], c.l[0] || 'En construcción']);
  let elementos = [];
  crudos.forEach(c => {
    if (c.c === 'obra') return;
    const e = { c: c.c, n: c.n };
    if (c.c === 'viv') {
      const tipo = c.n.match(/\(([^)]*)\)\s*$/);
      if (tipo) { e.n = c.n.slice(0, tipo.index).replace(/^[ -]+|[ -]+$/g, ''); e.t = { VL: 'Precio libre', 'Precio Libre': 'Precio libre' }[tipo[1]] || tipo[1]; }
      if (c.e) e.e = +c.e;
      const est = c.pol && estados.find(([pt]) => dentro(pt, c.an[0]));
      if (est) e.s = est[1].toLowerCase().startsWith('final') ? 'Finalizada' : 'En construcción';
      if (c.n.includes('Sauco')) e.yo = 1;
    }
    if (c.l.length) e.d = c.l.join(' · ').slice(0, 220);
    if (c.u) e.u = c.u;
    if (c.pol) e.p = c.an[0].slice(0, -1).map(m); else e.xy = m(c.an[0][0]);
    elementos.push(e);
  });
  // Un mismo sitio a veces está como punto y como parcela: se queda la parcela, que hereda la capa, el texto y el enlace del punto
  const pols = elementos.filter(e => e.p), base = e => e.n.split(' - ')[0].toLowerCase();
  const parcela = e => e.xy && pols.find(p => base(p) === base(e) && dentro(e.xy, p.p));
  const repetidos = elementos.filter(parcela);
  repetidos.forEach(e => {
    const p = parcela(e);
    if (e.c !== 'viv') p.c = e.c;
    const extra = (e.d || '').split(' · ').filter(l => l && !(p.d || '').includes(l));
    if (extra.length) p.d = [...(p.d ? [p.d] : []), ...extra].join(' · ').slice(0, 220);
    if (!p.u && e.u) p.u = e.u;
  });
  elementos = elementos.filter(e => !repetidos.includes(e));
  elementos.forEach(e => { e.n = e.n.replace(/^<M>\s*/, 'Metro '); if (e.d) e.d = e.d.replace('Fútura', 'Futura'); });
  const hoy = new Date(), dd = n => String(n).padStart(2, '0');
  return { origen: { lat: +lat0.toFixed(6), lon: +lon0.toFixed(6) }, mapa: `https://www.google.com/maps/d/viewer?mid=${MID}`, titulo: hijo(doc.getElementsByTagName('Document')[0], 'name'),
    leido: `${hoy.getFullYear()}-${dd(hoy.getMonth() + 1)}-${dd(hoy.getDate())}`, elementos };
}
async function directo() {
  const corte = new AbortController(), t = setTimeout(() => corte.abort(), 12000);
  try {
    const r = await fetch(KML, { signal: corte.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!r.ok) throw new Error(r.status);
    const d = convertir(await r.text());
    if (d.elementos.length < 50) throw new Error('El mapa ha llegado incompleto');
    const cambia = JSON.stringify(d.elementos) !== JSON.stringify(E);
    D = d; vivo = true;
    if (cambia) { E = d.elementos; datos(); } else pie();
  } catch (e) { console.warn('Mapa del barrio en directo no disponible:', e); }
  finally { clearTimeout(t); }
}

// Se llama cada vez que se entra en la pestaña: la primera carga los datos y dibuja
export function barrio() {
  listo ??= fetch('datos/barrio.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { D = d; E = d.elementos; montar(); datos(); setTimeout(() => mapa.casa(), 350); directo(); })
    .catch(e => { listo = null; console.error(e); $('#ba-fuente').textContent = 'No se ha podido cargar el mapa del barrio. Vuelve a intentarlo con conexión.'; });
  return listo;
}
// Al salir de la pestaña se recoge la hoja (vive fuera de la pantalla para poder quedarse fija abajo)
export function salirBarrio() { if (mapa && elegido != null) elegir(null); }
