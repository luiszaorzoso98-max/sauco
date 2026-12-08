// Mi barrio: el PAU de Los Berrocales alrededor de Sauco, con lo que ya hay y lo que viene.
// Los datos salen del mapa colaborativo de los vecinos, en metros desde Sauco. Se pinta primero la copia guardada
// (datos/barrio.json, la que escribe barrio.py) y enseguida se lee el mapa en directo: si ha cambiado, se repinta.
// El mapa es Google Maps embebido: el mapa de los vecinos tal cual se ve en Google y, al elegir un sitio, la ruta andando
// desde Sauco. La información sale en una hoja inferior, con la distancia y el botón de «Cómo llegar».
const $ = (s, r = document) => r.querySelector(s);
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MID = '1I-djYVup-I39zN1wPsYvIu7nv2yUX6c';
const KML = `https://www.google.com/maps/d/kml?mid=${MID}&forcekml=1`;
// Un solo filtro a la vez y se ve en el mapa nada más tocarlo. Las categorías del día a día salen de OpenStreetMap
// (datos/servicios.json, a 2,6 km de Sauco): la lista va por distancia y el mapa enseña el camino andando hasta el más cercano.
// Vecinos, Viviendas y Trabajo enseñan el mapa de los vecinos.
// [clave, nombre, búsqueda en Google para «Abrir en Google Maps» (o nada: mapa de los vecinos), qué del mapa de los vecinos entra en la lista, título]
const FILTROS = [
  ['todo', 'Vecinos', null, 'todo', 'Cerca de casa'],
  ['super', 'Súper', 'supermercado', /Ahorram|Mercadona/, 'Supermercados'],
  ['farma', 'Farmacias', 'farmacia', null, 'Farmacias'],
  ['salud', 'Salud', 'centro de salud', null, 'Centros de salud'],
  ['cole', 'Colegios', 'colegio', 'equ', 'Colegios y dotaciones'],
  ['trans', 'Metro y bus', 'estación de metro', /Metro/, 'Metro y bus'],
  ['ver', 'Parques', 'parque', 'ver', 'Parques y zonas verdes'],
  ['comer', 'Restaurantes', 'restaurante', null, 'Restaurantes'],
  ['cafe', 'Cafeterías', 'cafetería', null, 'Cafeterías'],
  ['gym', 'Gimnasios', 'gimnasio', null, 'Gimnasios'],
  ['gaso', 'Gasolineras', 'gasolinera', /Gasolinera/, 'Gasolineras'],
  ['viv', 'Viviendas', null, 'viv', 'Promociones más cercanas'],
  ['ind', 'Trabajo', null, 'ind', 'Oficinas e industria'],
];
const F = Object.fromEntries(FILTROS.map(f => [f[0], { n: f[1], q: f[2], de: f[3], t: f[4] }]));
const CORTA = 6;
const TIPO = { viv: 'Promoción de viviendas', equ: 'Equipamiento público', com: 'Comercio y servicios', ver: 'Zona verde', ind: 'Oficinas e industria' };
const CERCA = [/Ahorram/, /Mercadona/, /CEIPSO/, /IES/, /Metro L9B/, /Metro L1 Valdecarros/, /Centro Comercial/, /Gasolinera/, /Emera/];

let D, E, SRV = [], montado = false, enRuta = false, elegido = null, listo = null, filtro = 'todo', entera = false, vivo = false, hoja = null;

const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const centro = e => e.xy || [e.p.reduce((a, p) => a + p[0], 0) / e.p.length, e.p.reduce((a, p) => a + p[1], 0) / e.p.length];
const lejos = e => Math.hypot(...centro(e));
const dist = m => m < 950 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`;
const corto = e => /CEIPSO/.test(e.n) ? 'Colegio (CEIPSO)' : /IES/.test(e.n) ? 'Instituto y FP' : /Emera/.test(e.n) ? 'Residencia de mayores' : e.n;
const rotulado = e => !e.yo && ((e.c === 'com' && !/^Inmobiliaria/.test(e.n)) || /^Futuro|Emera/.test(e.n));
const coords = e => { const [x, y] = centro(e), o = D.origen; return [(o.lat - y / 110950).toFixed(6), (o.lon + x / (111320 * Math.cos(o.lat * Math.PI / 180))).toFixed(6)]; };
const punto = e => e.k ? `f-${e.k}` : `c-${e.c}${e.s === 'Finalizada' ? ' s-fin' : e.s ? ' s-obra' : ''}`;

// ---------- Hoja inferior: lo esencial asomado y, al tirar hacia arriba, el detalle ----------
function ficha(e) {
  const tipo = [e.yo ? 'Tu casa' : TIPO[e.c] || F[e.k]?.n, e.t, e.e ? `Etapa ${e.e}` : ''].filter(Boolean).join(' · ');
  const m = lejos(e), min = Math.max(1, Math.round(m * 1.3 / 80));
  const estado = e.yo ? ['s-obra', 'En construcción'] : e.c !== 'viv' ? null : e.s === 'Finalizada' ? ['s-fin', 'Terminada'] : e.s ? ['s-obra', 'En construcción'] : ['', 'Sin empezar o sin datos'];
  const lineas = e.yo ? ['Parcelas RC-6.10.1 y 6.10.2', '100 viviendas VPPL de 2 y 3 dormitorios', 'Obra iniciada el 27 de octubre de 2026'] : (e.d || '').split(' · ').filter(Boolean);
  const o = D.origen, [lat, lon] = coords(e);
  const enlace = /^https:\/\//.test(e.u || '') ? `<a class="ba-bt" href="${esc(e.u)}" target="_blank" rel="noopener noreferrer">Más información</a>` : '';
  return `<div class="ba-h-cab"><i class="ba-h-ico ${e.yo ? 'yo' : punto(e)}"></i><div><h3>${esc(e.yo ? 'Residencial Sauco' : corto(e))}</h3><p class="ba-h-tipo">${esc(tipo)}</p></div><button type="button" class="ba-x" aria-label="Cerrar">✕</button></div>
    <p class="ba-h-datos">${e.yo ? '<span class="ba-chip yo">Aquí vas a vivir</span>' : `<span class="ba-chip"><b>${dist(m)}</b> de Sauco</span><span class="ba-chip">≈ <b>${min} min</b> andando</span>`}${estado ? `<span class="ba-chip est"><i class="${estado[0]}"></i>${estado[1]}</span>` : ''}</p>
    <div class="ba-h-mas">${lineas.length ? `<ul class="ba-h-lista">${lineas.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : `<p class="ba-h-nada">${e.k ? 'Sitio sacado de OpenStreetMap: horarios y teléfono, en Google Maps.' : 'El mapa de los vecinos no trae más datos de este sitio.'}</p>`}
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

const sitio = i => typeof i === 'string' ? SRV[+i.slice(1)] : E[i];   // «s3» es el cuarto servicio de OpenStreetMap
function elegir(i) {
  elegido = i;
  if (i == null) { hoja.cerrar(); return mapaFiltro(); }
  hoja.abrir(ficha(sitio(i)));
  ruta(sitio(i));
}

// ---------- Google Maps embebido ----------
// Sin elegir nada, el mapa de los vecinos centrado en Sauco; con un sitio elegido, la ruta andando desde casa.
const gm = (src, que, abrir) => {
  const f = $('#ba-gm');
  if (f.dataset.src !== src) { f.dataset.src = src; f.classList.add('carga'); f.src = src; }
  $('#ba-gm-que').textContent = que; $('#ba-gm-abrir').href = abrir;
  $('#ba-gm-abrir').textContent = /\/dir\//.test(abrir) ? 'Cómo llegar' : 'Abrir en Google Maps';
};
function vecinos() {
  if (!D) return;
  enRuta = false; $('#ba-vuelve').hidden = true;
  const o = D.origen;
  gm(`https://www.google.com/maps/d/embed?mid=${MID}&ll=${o.lat},${o.lon}&z=15&hl=es`, 'Mapa de los vecinos', /^https:\/\/www\.google\.com\/maps\//.test(D.mapa) ? D.mapa : '#');
}
// El mapa de lo que está elegido arriba: búsqueda de Google alrededor de Sauco o el mapa de los vecinos
function mapaFiltro() {
  const f = F[filtro]; if (!D) return;
  if (!f.q) return vecinos();
  const o = D.origen, q = encodeURIComponent(f.q), primero = filas_()[0];
  if (primero) {
    // Lo más cercano de la categoría: el camino andando desde casa, que es lo que cambia a la vista al tocar el filtro
    const e = primero[0], [lat, lon] = coords(e);
    enRuta = false; $('#ba-vuelve').hidden = true;
    gm(`https://maps.google.com/maps?saddr=${o.lat},${o.lon}&daddr=${lat},${lon}&dirflg=w&z=15&hl=es&output=embed`, `Más cerca: ${corto(e)}`,
      `https://www.google.com/maps/search/${q}/@${o.lat},${o.lon},15z?hl=es`);
    $('#ba-gm-abrir').textContent = 'Ver más';
  } else gm(`https://maps.google.com/maps?q=${q}&sll=${o.lat},${o.lon}&ll=${o.lat},${o.lon}&z=14&hl=es&output=embed`, `${f.n} cerca de Sauco`,
    `https://www.google.com/maps/search/${q}/@${o.lat},${o.lon},15z?hl=es`);
}
function ruta(e) {
  const o = D.origen;
  if (e.yo) {
    enRuta = true; $('#ba-vuelve').hidden = false;
    return gm(`https://maps.google.com/maps?q=${o.lat},${o.lon}&z=17&t=k&hl=es&output=embed`, 'Residencial Sauco', `https://www.google.com/maps/search/?api=1&query=${o.lat},${o.lon}`);
  }
  const [lat, lon] = coords(e);
  enRuta = true; $('#ba-vuelve').hidden = false;
  gm(`https://maps.google.com/maps?saddr=${o.lat},${o.lon}&daddr=${lat},${lon}&dirflg=w&z=15&hl=es&output=embed`, `A pie hasta ${corto(e)}`,
    `https://www.google.com/maps/dir/?api=1&origin=${o.lat},${o.lon}&destination=${lat},${lon}&travelmode=walking`);
}

// Parcelas sin nombre propio (reservas, zonas verdes numeradas, antenas): cuentan, pero van detrás de lo que tiene nombre
const generico = e => /^(Equipamiento|Parque Industrial|Dotacional|Oficinas \d|Zona Verde|Rotonda|Via Pecuaria|Plano|Antena)/.test(e.n);
const cercanos = c => E.map((e, i) => [e, i]).filter(([e]) => e.c === c && !e.yo).sort((a, b) => lejos(a[0]) - lejos(b[0]));
const detras = e => generico(e) || /^(Inmobiliaria|¿)/.test(e.n);   // las oficinas de venta y lo dudoso tampoco van lo primero
const ordenados = c => cercanos(c).sort((a, b) => detras(a[0]) - detras(b[0]) || lejos(a[0]) - lejos(b[0]));

// La lista de abajo sigue al filtro: con «Todo», lo imprescindible del día a día; con una categoría, lo más cercano de ella
function filas_() {
  let filas;
  if (filtro === 'todo') {
    filas = CERCA.map(re => E.map((e, i) => [e, i]).filter(([e]) => re.test(e.n)).sort((a, b) => lejos(a[0]) - lejos(b[0]))[0]).filter(Boolean);
    const verde = cercanos('ver')[0];
    if (verde) filas.push([{ ...verde[0], n: 'Zona verde más cercana' }, verde[1]]);
    filas.sort((a, b) => lejos(a[0]) - lejos(b[0]));
  } else {
    const de = F[filtro].de;
    filas = de instanceof RegExp ? E.map((e, i) => [e, i]).filter(([e]) => de.test(e.n)).sort((a, b) => lejos(a[0]) - lejos(b[0]))
      : !de ? [] : de === 'ver' ? cercanos(de) : ordenados(de);
    // Lo de OpenStreetMap de esa categoría, sin repetir lo que ya trae el mapa de los vecinos a menos de 150 m
    const osm = SRV.map((e, i) => [e, `s${i}`]).filter(([e]) => e.k === filtro && !filas.some(([v]) => Math.hypot(centro(v)[0] - e.xy[0], centro(v)[1] - e.xy[1]) < 150 && v.n.split(' ')[0].toLowerCase() === e.n.split(' ')[0].toLowerCase()));
    if (osm.length) filas = [...filas, ...osm].sort((a, b) => lejos(a[0]) - lejos(b[0]));
  }
  return filas;
}
function lista() {
  let filas = filas_();
  const total = filas.length, resto = filtro !== 'todo' && !entera && total > CORTA + 1;
  if (resto) filas = filas.slice(0, CORTA);
  const sub = e => e.k ? (e.t || '') : filtro === 'todo' ? e.d || '' : e.c === 'viv' ? [e.s || 'Sin empezar o sin datos', e.t, e.e ? `Etapa ${e.e}` : ''].filter(Boolean).join(' · ') : [generico(e) && e.c !== 'ver' ? 'Parcela reservada, sin proyecto conocido' : '', e.d].filter(Boolean).join(' · ');
  $('#ba-cerca-t').textContent = F[filtro].t;
  $('#ba-cerca-n').textContent = filtro === 'todo' || !total ? '' : `${total}`;
  $('#ba-cerca').innerHTML = filas.map(([e, i]) => `<li><button type="button" data-i="${i}"><i class="${punto(e)}"></i><span><b>${esc(corto(e))}</b>${sub(e) ? `<small>${esc(sub(e))}</small>` : ''}</span><em>${dist(lejos(e))}</em></button></li>`).join('')
    + (resto ? `<li><button type="button" class="ba-mas-l" data-mas>Ver los ${total}</button></li>` : '')
    + (F[filtro].q ? `<li class="ba-nota-g">${total ? 'Toca uno para ver el camino en el mapa. Faltan sitios nuevos: con «Ver más» se abre la búsqueda en Google Maps.' : 'No hay datos guardados de esta categoría cerca: con «Abrir en Google Maps» se busca allí.'}</li>` : '');
  $('#ba-leyenda').hidden = !['todo', 'viv'].includes(filtro);
  $('#ba-coles').hidden = !['todo', 'cole'].includes(filtro);
}

function filtrar(f, mover = false) {
  filtro = f; entera = false;
  document.querySelectorAll('#ba-filtros [data-f]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === f)));
  if (elegido != null) { elegido = null; hoja.cerrar(); }
  mapaFiltro();
  lista();
  if (!mover) return;
  // El botón elegido se centra en la fila y, si el mapa no se ve, se sube hasta él: el cambio tiene que verse
  const b = $(`#ba-filtros [data-f="${f}"]`), fila = $('#ba-filtros');
  fila.scrollTo({ left: b.offsetLeft - (fila.clientWidth - b.offsetWidth) / 2, behavior: reducido ? 'instant' : 'smooth' });
  const m = $('#ba-mapa').getBoundingClientRect();
  if (m.top < 0 || m.bottom > innerHeight) $('#ba-filtros').scrollIntoView({ behavior: reducido ? 'instant' : 'smooth', block: 'start' });
}

// Todo lo que depende de los datos: se repite si el mapa en directo trae cambios
function datos() {
  const o = D.origen, k = 111320 * Math.cos(o.lat * Math.PI / 180);
  SRV.forEach(e => { e.xy = [(e.lon - o.lon) * k, (o.lat - e.lat) * 110950]; });
  if (!$('#ba-filtros').children.length)
    $('#ba-filtros').innerHTML = FILTROS.map(([f, n]) => `<button type="button" class="ba-f" data-f="${f}" aria-pressed="${f === filtro}"><i class="f-${f}"></i>${n}</button>`).join('');
  filtrar(filtro);
  const n = c => E.filter(e => e.c === 'viv' && (c === 'x' ? !e.s : e.s === c)).length;
  $('#ba-leyenda').innerHTML = `<span><i class="c-viv s-fin"></i>${n('Finalizada')} terminadas</span><span><i class="c-viv s-obra"></i>${n('En construcción')} en obras</span><span><i class="c-viv"></i>${n('x')} sin empezar o sin datos</span>`;
  pie();
}
function pie() {
  const f = new Date(D.leido + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  $('#ba-vivo').textContent = vivo ? 'En directo' : `Copia del ${f.replace(/ \d{4}$/, '')}`; $('#ba-vivo').classList.toggle('si', vivo);
  $('#ba-fuente').textContent = (vivo ? `Datos leídos ahora mismo del mapa colaborativo «${D.titulo}» que mantienen los vecinos del barrio: lo que cambien allí se ve aquí al volver a entrar.`
    : `Datos del mapa colaborativo «${D.titulo}» que mantienen los vecinos del barrio, en la copia del ${f} porque ahora no se ha podido leer en directo.`) + ` Supermercados, farmacias, salud, colegios, transporte, restaurantes, cafeterías, gimnasios y gasolineras: © colaboradores de OpenStreetMap${SRV.fecha ? `, copia del ${new Date(SRV.fecha + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}. Distancias en línea recta desde Sauco; los minutos andando son aproximados. Mapa: © Google.`;
  $('#ba-abrir').href = /^https:\/\/www\.google\.com\/maps\//.test(D.mapa) ? D.mapa : '#';
}

// Lo que se monta una sola vez: mapa, hoja y botones
function montar() {
  if (montado) return; montado = true;
  montarHoja();
  const f = $('#ba-gm');
  f.addEventListener('load', () => f.classList.remove('carga'));
  $('#ba-vuelve').addEventListener('click', () => elegir(null));
  $('#ba-filtros').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b && b.dataset.f !== filtro) filtrar(b.dataset.f, true); });
  $('#ba-cerca').addEventListener('click', e => {
    if (e.target.closest('[data-mas]')) { entera = true; return lista(); }
    const b = e.target.closest('[data-i]'); if (!b) return;
    elegir(b.dataset.i.startsWith('s') ? b.dataset.i : +b.dataset.i);
    $('#ba-mapa').scrollIntoView({ behavior: reducido ? 'instant' : 'smooth', block: 'start' });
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
  listo ??= fetch('datos/servicios.json').then(r => r.ok ? r.json() : { sitios: [] }).catch(() => ({ sitios: [] })).then(sv => { SRV = sv.sitios || []; SRV.fecha = sv.leido; })
    .then(() => fetch('datos/barrio.json')).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { D = d; E = d.elementos; montar(); datos(); directo(); })
    .catch(e => { listo = null; console.error(e); $('#ba-fuente').textContent = 'No se ha podido cargar el mapa del barrio. Vuelve a intentarlo con conexión.'; });
  return listo;
}
// Al salir de la pestaña se recoge la hoja (vive fuera de la pantalla para poder quedarse fija abajo)
export function salirBarrio() { if (montado && elegido != null) { elegido = null; hoja.cerrar(); } }
