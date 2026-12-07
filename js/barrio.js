// Mi barrio: el PAU de Los Berrocales alrededor de Sauco, con lo que ya hay y lo que viene.
// Los datos salen del mapa colaborativo de los vecinos, en metros desde Sauco. Se pinta primero la copia guardada
// (datos/barrio.json, la que escribe barrio.py) y enseguida se lee el mapa en directo: si ha cambiado, se repinta.
const $ = (s, r = document) => r.querySelector(s);
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MID = '1I-djYVup-I39zN1wPsYvIu7nv2yUX6c';
const KML = `https://www.google.com/maps/d/kml?mid=${MID}&forcekml=1`;
// Un solo filtro a la vez: lo elegido se queda encendido en el mapa y la lista de abajo enseña lo más cercano de eso
const FILTROS = [['todo', 'Todo', 'sitios'], ['viv', 'Viviendas', 'promociones'], ['equ', 'Colegios', 'dotaciones'], ['com', 'Compras', 'con metro'], ['ver', 'Parques', 'zonas verdes'], ['ind', 'Trabajo', 'parcelas']];
const TITULO = { todo: 'Cerca de casa', viv: 'Promociones más cercanas', equ: 'Colegios y dotaciones', com: 'Compras, metro y servicios', ver: 'Parques y zonas verdes', ind: 'Oficinas e industria' };
const CORTA = 6;
const TIPO = { viv: 'Promoción de viviendas', equ: 'Equipamiento público', com: 'Comercio y servicios', ver: 'Zona verde', ind: 'Oficinas e industria' };
const ORDEN = ['eta', 'ver', 'via', 'ind', 'equ', 'viv', 'com'];
const CERCA = [/Ahorram/, /Mercadona/, /CEIPSO/, /IES/, /Metro L9B/, /Metro L1 Valdecarros/, /Centro Comercial/, /Gasolinera/, /Emera/];
const LIM = { min: 260, max: 9500 };

let D, E, svg, escalables = [], v = { x: 0, y: 0, w: 1500 }, caja = { w: 1, h: 1 }, borde, elegido = null, vuelo = 0, listo = null, filtro = 'todo', entera = false, vivo = false;

const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const centro = e => e.xy || [e.p.reduce((a, p) => a + p[0], 0) / e.p.length, e.p.reduce((a, p) => a + p[1], 0) / e.p.length];
const lejos = e => Math.hypot(...centro(e));
const dist = m => m < 950 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`;
const corto = e => /CEIPSO/.test(e.n) ? 'Colegio (CEIPSO)' : /IES/.test(e.n) ? 'Instituto y FP' : /Emera/.test(e.n) ? 'Residencia de mayores' : e.n;
const rotulado = e => !e.yo && ((e.c === 'com' && !/^Inmobiliaria/.test(e.n)) || /^Futuro|Emera/.test(e.n));

function dibujar() {
  const t = [];
  ORDEN.forEach(c => E.forEach((e, i) => {
    if (e.c !== c || !e.p) return;
    const cls = ['ba-e', `c-${c}`, e.s === 'Finalizada' ? 's-fin' : e.s ? 's-obra' : '', e.yo ? 'yo' : '', /^(Equipamiento|Parque Industrial|Dotacional|Oficinas \d)/.test(e.n) ? 'reserva' : ''].filter(Boolean).join(' ');
    t.push(`<path class="${cls}" ${c === 'eta' || c === 'via' ? '' : `data-i="${i}"`} d="M${e.p.map(p => p.join(' ')).join('L')}Z"/>`);
  }));
  E.forEach(e => { if (e.c === 'eta') { const [x, y] = centro(e); t.push(`<g class="ba-eta-t" data-x="${x}" data-y="${y}"><text text-anchor="middle">${esc(e.n)}</text></g>`); } });
  E.forEach((e, i) => {
    if (!e.xy) return;
    const metro = /^Metro/.test(e.n);
    t.push(`<g class="ba-pt c-${e.c}${metro ? ' metro' : ''}" data-i="${i}" data-x="${e.xy[0]}" data-y="${e.xy[1]}"><circle class="toque" r="18"/><circle class="punto" r="${metro ? 8 : 6}"/>${metro ? '<text text-anchor="middle" y="3.6">M</text>' : ''}</g>`);
  });
  E.forEach(e => { if (rotulado(e)) { const [x, y] = centro(e); t.push(`<g class="ba-rot c-${e.c}" data-x="${x}" data-y="${y}"><text text-anchor="middle" y="${e.xy ? 21 : 4}">${esc(corto(e))}</text></g>`); } });
  t.push('<g class="ba-yo" data-x="0" data-y="0"><circle class="onda" r="13"/><circle class="nucleo" r="5"/><text text-anchor="middle" y="-13">Sauco</text></g>');
  svg.innerHTML = t.join('');
  escalables = [...svg.querySelectorAll('[data-x]')];
}

function aplicar() {
  v.w = Math.max(LIM.min, Math.min(LIM.max, v.w));
  v.x = Math.max(borde[0], Math.min(borde[2], v.x)); v.y = Math.max(borde[1], Math.min(borde[3], v.y));
  const alto = v.w * caja.h / caja.w, k = v.w / caja.w;
  svg.setAttribute('viewBox', `${v.x - v.w / 2} ${v.y - alto / 2} ${v.w} ${alto}`);
  escalables.forEach(g => g.setAttribute('transform', `translate(${g.dataset.x} ${g.dataset.y}) scale(${k})`));
  svg.classList.toggle('lejos', v.w > 3400); svg.classList.toggle('cerca', v.w < 1100);
}

// Lleva la vista a un sitio; la animación se corta en cuanto se toca el mapa
function volar(a, ms = 420) {
  cancelAnimationFrame(vuelo);
  if (reducido || document.hidden) { Object.assign(v, a); return aplicar(); }
  const de = { ...v }, t0 = performance.now();
  const paso = t => {
    const u = Math.min(1, (t - t0) / ms), s = 1 - (1 - u) ** 4;
    v.x = de.x + (a.x - de.x) * s; v.y = de.y + (a.y - de.y) * s; v.w = de.w * (a.w / de.w) ** s;
    aplicar(); if (u < 1) vuelo = requestAnimationFrame(paso);
  };
  vuelo = requestAnimationFrame(paso);
}

function elegir(i, ir) {
  svg.querySelector('.sel')?.classList.remove('sel');
  const f = $('#ba-ficha');
  elegido = i;
  if (i == null) return f.classList.remove('abierta');
  const e = E[i];
  svg.querySelector(`[data-i="${i}"]`)?.classList.add('sel');
  const tipo = [e.yo ? 'Tu casa' : TIPO[e.c], e.t, e.e ? `Etapa ${e.e}` : ''].filter(Boolean).join(' · ');
  const estado = e.c === 'viv' ? (e.s || 'Sin empezar o sin datos') : '';
  const enlace = /^https:\/\//.test(e.u || '') ? `<a href="${esc(e.u)}" target="_blank" rel="noopener noreferrer">Más información</a>` : '';
  f.innerHTML = `<button type="button" class="ba-x" aria-label="Cerrar">✕</button>
    <p class="ba-tipo"><i class="c-${e.c}${e.s === 'Finalizada' ? ' s-fin' : e.s ? ' s-obra' : ''}"></i>${esc(tipo)}</p><h3>${esc(e.n)}</h3>
    ${estado ? `<p class="ba-est">${esc(estado)}</p>` : ''}${e.yo ? '<p class="ba-d">Parcelas RC-6.10.1 y 6.10.2 · 100 viviendas VPPL de 2 y 3 dormitorios · Obra iniciada el 27 de octubre de 2026</p>' : e.d ? `<p class="ba-d">${esc(e.d)}</p>` : ''}
    <p class="ba-pie"><span>${e.yo ? 'Aquí está Residencial Sauco' : `A ${dist(lejos(e))} de Sauco`}</span>${enlace}</p>`;
  f.classList.add('abierta');
  if (ir) { const [x, y] = centro(e); volar({ x: x / 2, y: y / 2 + lejos(e) * 0.12, w: Math.max(900, lejos(e) * 2.7) }); }
}

function gestos() {
  const dedos = new Map(); let toque = null;
  const k = () => v.w / caja.w;
  svg.addEventListener('pointerdown', e => {
    if (e.button) return;
    cancelAnimationFrame(vuelo);
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    toque = dedos.size === 1 ? { x: e.clientX, y: e.clientY, t: e.target, movido: false } : null;
    try { svg.setPointerCapture(e.pointerId); } catch {}
  });
  svg.addEventListener('pointermove', e => {
    const d = dedos.get(e.pointerId); if (!d) return;
    if (dedos.size === 1) {
      v.x -= (e.clientX - d.x) * k(); v.y -= (e.clientY - d.y) * k();
      if (toque && Math.hypot(e.clientX - toque.x, e.clientY - toque.y) > 7) toque.movido = true;
    } else if (dedos.size === 2) {
      const o = [...dedos.entries()].find(([id]) => id !== e.pointerId)[1], r = svg.getBoundingClientRect();
      const antes = Math.hypot(d.x - o.x, d.y - o.y), ahora = Math.hypot(e.clientX - o.x, e.clientY - o.y);
      const ma = [(d.x + o.x) / 2, (d.y + o.y) / 2], mn = [(e.clientX + o.x) / 2, (e.clientY + o.y) / 2];
      zoom(antes / Math.max(1, ahora), ma[0] - r.left, ma[1] - r.top, mn[0] - r.left, mn[1] - r.top);
    }
    d.x = e.clientX; d.y = e.clientY; aplicar();
  });
  const fin = e => {
    if (!dedos.delete(e.pointerId)) return;
    if (e.type === 'pointerup' && toque && !toque.movido) { const g = toque.t.closest?.('[data-i]'); elegir(g ? +g.dataset.i : null); }
    toque = null;
  };
  svg.addEventListener('pointerup', fin); svg.addEventListener('pointercancel', fin);
  svg.addEventListener('wheel', e => { e.preventDefault(); const r = svg.getBoundingClientRect(); zoom(Math.exp(e.deltaY * 0.0022), e.clientX - r.left, e.clientY - r.top); aplicar(); }, { passive: false });
}
// Cambia la escala dejando quieto el punto del mapa que está bajo (px, py); con dos dedos ese punto viaja a (qx, qy)
function zoom(f, px, py, qx = px, qy = py) {
  const k0 = v.w / caja.w, mx = v.x + (px - caja.w / 2) * k0, my = v.y + (py - caja.h / 2) * k0;
  v.w = Math.max(LIM.min, Math.min(LIM.max, v.w * f));
  const k1 = v.w / caja.w; v.x = mx - (qx - caja.w / 2) * k1; v.y = my - (qy - caja.h / 2) * k1;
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
  $('#ba-cerca').innerHTML = filas.map(([e, i]) => `<li><button type="button" data-i="${i}"><i class="c-${e.c}${e.s === 'Finalizada' ? ' s-fin' : e.s ? ' s-obra' : ''}"></i><span><b>${esc(corto(e))}</b>${sub(e) ? `<small>${esc(sub(e))}</small>` : ''}</span><em>${dist(lejos(e))}</em></button></li>`).join('')
    + (resto ? `<li><button type="button" class="ba-mas-l" data-mas>Ver los ${total}</button></li>` : '');
  $('#ba-leyenda').hidden = !['todo', 'viv'].includes(filtro);
  $('#ba-coles').hidden = !['todo', 'equ'].includes(filtro);
}

function filtrar(f, mover = true) {
  filtro = f; entera = false;
  document.querySelectorAll('#ba-filtros [data-f]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === f)));
  if (f === 'todo') delete svg.dataset.solo; else svg.dataset.solo = f;
  if (elegido != null && f !== 'todo' && E[elegido].c !== f && !E[elegido].yo) elegir(null);
  lista();
  // La vista se abre lo justo para que entren Sauco y lo más cercano de lo elegido
  if (mover) { const c = f === 'todo' ? [] : cercanos(f); volar({ x: 0, y: 0, w: c.length ? Math.max(1100, Math.min(4200, lejos(c[Math.min(4, c.length - 1)][0]) * 2.6)) : 1500 }); }
}

// Todo lo que depende de los datos: se repite si el mapa en directo trae cambios
function datos() {
  const xs = [], ys = [];
  E.forEach(e => (e.p || [e.xy]).forEach(p => { xs.push(p[0]); ys.push(p[1]); }));
  borde = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  elegir(null); dibujar(); aplicar();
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
    : `Datos del mapa colaborativo «${D.titulo}» que mantienen los vecinos del barrio, en la copia del ${f} porque ahora no se ha podido leer en directo.`) + ' Distancias en línea recta desde Sauco.';
  $('#ba-abrir').href = /^https:\/\/www\.google\.com\/maps\//.test(D.mapa) ? D.mapa : '#';
}

// Lo que se monta una sola vez: gestos y botones
function montar() {
  const mapa = $('#ba-mapa');
  svg = $('#ba-svg');
  gestos();
  new ResizeObserver(() => { const r = mapa.getBoundingClientRect(); if (r.width) { caja = { w: r.width, h: r.height }; if (borde) aplicar(); } }).observe(mapa);
  $('#ba-filtros').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b && b.dataset.f !== filtro) filtrar(b.dataset.f); });
  $('#ba-mas').addEventListener('click', () => volar({ ...v, w: v.w / 1.8 }, 260));
  $('#ba-menos').addEventListener('click', () => volar({ ...v, w: v.w * 1.8 }, 260));
  $('#ba-casa').addEventListener('click', () => volar({ x: 0, y: 0, w: 1500 }));
  $('#ba-todo').addEventListener('click', () => volar({ x: (borde[0] + borde[2]) / 2, y: (borde[1] + borde[3]) / 2, w: Math.max(borde[2] - borde[0], (borde[3] - borde[1]) * caja.w / caja.h) * 1.06 }));
  $('#ba-ficha').addEventListener('click', e => { if (e.target.closest('.ba-x')) elegir(null); });
  $('#ba-cerca').addEventListener('click', e => {
    if (e.target.closest('[data-mas]')) { entera = true; return lista(); }
    const b = e.target.closest('[data-i]'); if (!b) return;
    elegir(+b.dataset.i, true);
    mapa.scrollIntoView({ behavior: reducido ? 'instant' : 'smooth', block: 'center' });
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
  listo ??= fetch('datos/barrio.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { D = d; E = d.elementos; montar(); datos(); directo(); })
    .catch(e => { listo = null; console.error(e); $('#ba-fuente').textContent = 'No se ha podido cargar el mapa del barrio. Vuelve a intentarlo con conexión.'; });
  return listo;
}
