// Mi barrio: el PAU de Los Berrocales alrededor de Sauco, con lo que ya hay y lo que viene.
// Los datos salen del mapa colaborativo de los vecinos (barrio.py los vuelca en datos/barrio.json), en metros desde Sauco.
const $ = (s, r = document) => r.querySelector(s);
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CAPAS = [['viv', 'Viviendas'], ['equ', 'Colegios y dotaciones'], ['com', 'Comercio y metro'], ['ver', 'Zonas verdes'], ['ind', 'Oficinas e industria']];
const TIPO = { viv: 'Promoción de viviendas', equ: 'Equipamiento público', com: 'Comercio y servicios', ver: 'Zona verde', ind: 'Oficinas e industria' };
const ORDEN = ['eta', 'ver', 'via', 'ind', 'equ', 'viv', 'com'];
const CERCA = [/Ahorram/, /Mercadona/, /CEIPSO/, /IES/, /Metro L9B/, /Metro L1 Valdecarros/, /Centro Comercial/, /Gasolinera/, /Emera/];
const LIM = { min: 260, max: 9500 };

let D, E, svg, escalables = [], v = { x: 0, y: 0, w: 1500 }, caja = { w: 1, h: 1 }, borde, elegido = null, vuelo = 0, listo = null;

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

function pintar() {
  const mapa = $('#ba-mapa');
  svg = $('#ba-svg');
  const xs = [], ys = [];
  E.forEach(e => (e.p || [e.xy]).forEach(p => { xs.push(p[0]); ys.push(p[1]); }));
  borde = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  dibujar(); gestos();
  new ResizeObserver(() => { const r = mapa.getBoundingClientRect(); if (r.width) { caja = { w: r.width, h: r.height }; aplicar(); } }).observe(mapa);

  $('#ba-chips').innerHTML = CAPAS.map(([c, n]) => `<button type="button" class="ba-chip" data-capa="${c}" aria-pressed="true"><i class="c-${c}"></i>${n}</button>`).join('');
  $('#ba-chips').addEventListener('click', e => {
    const b = e.target.closest('[data-capa]'); if (!b) return;
    const visible = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(visible)); svg.classList.toggle(`sin-${b.dataset.capa}`, !visible);
    if (!visible && elegido != null && E[elegido].c === b.dataset.capa && !E[elegido].yo) elegir(null);
  });
  $('#ba-mas').addEventListener('click', () => volar({ ...v, w: v.w / 1.8 }, 260));
  $('#ba-menos').addEventListener('click', () => volar({ ...v, w: v.w * 1.8 }, 260));
  $('#ba-casa').addEventListener('click', () => volar({ x: 0, y: 0, w: 1500 }));
  $('#ba-todo').addEventListener('click', () => volar({ x: (borde[0] + borde[2]) / 2, y: (borde[1] + borde[3]) / 2, w: Math.max(borde[2] - borde[0], (borde[3] - borde[1]) * caja.w / caja.h) * 1.06 }));
  $('#ba-ficha').addEventListener('click', e => { if (e.target.closest('.ba-x')) elegir(null); });

  // Cerca de casa: lo más próximo de cada cosa que importa en el día a día
  const filas = CERCA.map(re => E.map((e, i) => [e, i]).filter(([e]) => re.test(e.n)).sort((a, b) => lejos(a[0]) - lejos(b[0]))[0]).filter(Boolean);
  const verde = E.map((e, i) => [e, i]).filter(([e]) => e.c === 'ver').sort((a, b) => lejos(a[0]) - lejos(b[0]))[0];
  if (verde) filas.push([{ ...verde[0], n: 'Zona verde más cercana' }, verde[1]]);
  filas.sort((a, b) => lejos(a[0]) - lejos(b[0]));
  $('#ba-cerca').innerHTML = filas.map(([e, i]) => `<li><button type="button" data-i="${i}"><i class="c-${e.c}"></i><span><b>${esc(corto(e))}</b>${e.d ? `<small>${esc(e.d)}</small>` : ''}</span><em>${dist(lejos(e))}</em></button></li>`).join('');
  $('#ba-cerca').addEventListener('click', e => {
    const b = e.target.closest('[data-i]'); if (!b) return;
    const capa = E[+b.dataset.i].c, chip = $(`.ba-chip[data-capa="${capa}"]`);
    if (chip?.getAttribute('aria-pressed') === 'false') chip.click();
    elegir(+b.dataset.i, true);
    mapa.scrollIntoView({ behavior: reducido ? 'instant' : 'smooth', block: 'center' });
  });
  const n = c => E.filter(e => e.c === 'viv' && (c === 'x' ? !e.s : e.s === c)).length;
  $('#ba-leyenda').innerHTML = `<span><i class="c-viv s-fin"></i>${n('Finalizada')} terminadas</span><span><i class="c-viv s-obra"></i>${n('En construcción')} en obras</span><span><i class="c-viv"></i>${n('x')} sin empezar o sin datos</span>`;
  const f = new Date(D.leido + 'T12:00:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  $('#ba-fuente').textContent = `Datos del mapa colaborativo «${D.titulo}» que mantienen los vecinos del barrio, leído el ${f}. Distancias en línea recta desde Sauco. Puede haber cambios que el mapa aún no recoja.`;
  $('#ba-abrir').href = /^https:\/\/www\.google\.com\/maps\//.test(D.mapa) ? D.mapa : '#';
}

// Se llama cada vez que se entra en la pestaña: la primera carga los datos y dibuja
export function barrio() {
  listo ??= fetch('datos/barrio.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => { D = d; E = d.elementos; pintar(); })
    .catch(e => { listo = null; console.error(e); $('#ba-fuente').textContent = 'No se ha podido cargar el mapa del barrio. Vuelve a intentarlo con conexión.'; });
  return listo;
}
