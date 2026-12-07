// Catálogo de la obra: los 32 capítulos del informe de CIMA y las piezas 3D que pinta cada uno.
// Medidas en metros sobre los planos comerciales de julio 2024 y el render de la promoción (orientativas).
// Ejes de plano: x hacia el este, z hacia el sur; origen en la esquina noroeste de la parcela.

export const C = 38.75;   // centro de la parcela
export const PARCELA = [[0,14.4],[15.4,0],[74.5,0],[77.5,3],[77.5,74.5],[74.5,77.5],[3,77.5],[0,74.5]];

// Contorno de cada ala, con los chaflanes y esquinas cortadas de los planos (plantas 1 a 4).
const ALAS = {
  N:  [[21,4],[63,4],[63,18.5],[19,18.5],[19,8]],
  E:  [[63,4],[74.5,4],[77.5,7],[77.5,63],[63,63]],
  SE: [[55.5,63],[77.5,63],[77.5,68.5],[68.5,77.5],[55.5,77.5]],
  W:  [[6,19.5],[18.3,19.5],[18.3,63],[3.3,63],[3.3,22.2]],
  SW: [[3.3,63],[25,63],[25,77.5],[8,77.5],[3.3,72.8]],
};
// Planta baja: locales, portales, gimnasio y zonas comunes ocupan más superficie.
const ALAS_PB = {
  N:  [[15.4,1.5],[63,1.5],[63,19],[2,19],[2,14.6]],
  E:  [[63,1.5],[74.5,1.5],[77,4],[77,74],[74,76.5],[63,76.5]],
  W:  [[2,19],[18.3,19],[18.3,63],[2,63]],
  SW: [[2,63],[25,63],[25,76.5],[5,76.5],[2,73.5]],
};
export const PLANTAS = [
  { id:'PB', y:0,    h:3.6, alas:ALAS_PB },
  { id:'P1', y:3.6,  h:3,   alas:ALAS },
  { id:'P2', y:6.6,  h:3,   alas:ALAS },
  { id:'P3', y:9.6,  h:3,   alas:ALAS },
  { id:'P4', y:12.6, h:3,   alas:ALAS },
];
export const YCUB = 15.6, YSOT = -3.6, YEXC = -4.2;
export const NUCLEOS = [[11,59],[11,29.4],[29.7,11],[60.4,13],[70.9,37.9],[70.9,64]];   // en el orden de los portales del proyecto: P1 a P6
export const NIVELES = ['CIM','S','PB','P1','P2','P3','P4','CUB'];
export const NOMBRE_NIVEL = { CIM:'Cimentación', S:'Sótano', PB:'Planta baja', P1:'Planta 1', P2:'Planta 2', P3:'Planta 3', P4:'Planta 4', CUB:'Todo' };
const VUELO = 0.18;           // canto de forjado que asoma en fachada (los balcones son piezas aparte)
const BALCON = 1.7;           // lo que vuelan los balcones
export const PISCINA = { recreo: [42, 53.5, 29.5, 46.5], infantil: [46.5, 53.5, 22.2, 28.6] };

// ---------- Geometría de plano ----------
const B = (x0,x1,y0,y1,z0,z1,ax,extra={}) => ({ t:'box', a:[x0,y0,z0], b:[x1,y1,z1], ax:ax||'y', ...extra });
const P = (poly,y0,y1,ax,extra={}) => ({ t:'prisma', poly, y0, y1, ax:ax||'y', ...extra });
const bbox = poly => { const xs = poly.map(p => p[0]), zs = poly.map(p => p[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; };
const largo = poly => { const b = bbox(poly); return (b[1]-b[0]) >= (b[3]-b[2]) ? 'x' : 'z'; };
export function dentro([x, z], poly) {
  let d = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) d = !d;
  }
  return d;
}
const area = poly => poly.reduce((s, [x, z], i) => { const [x2, z2] = poly[(i+1) % poly.length]; return s + x*z2 - x2*z; }, 0) / 2;
function norm([x, z]) { const l = Math.hypot(x, z) || 1; return [x/l, z/l]; }
// Desplaza el contorno hacia fuera (d > 0) o hacia dentro (d < 0)
export function desplazar(poly, d) {
  const s = area(poly) > 0 ? 1 : -1, n = poly.length;
  return poly.map((p, i) => {
    const a = poly[(i - 1 + n) % n], b = poly[(i + 1) % n];
    const n1 = norm([(p[1]-a[1]) * s, -(p[0]-a[0]) * s]), n2 = norm([(b[1]-p[1]) * s, -(b[0]-p[0]) * s]);
    const m = norm([n1[0]+n2[0], n1[1]+n2[1]]), k = d / Math.max(0.35, m[0]*n1[0] + m[1]*n1[1]);
    return [p[0] + m[0]*k, p[1] + m[1]*k];
  });
}

// Lados de fachada de un ala: dirección, normal exterior y si da a otra ala (entonces no lleva fachada).
const PATIO = [[18.3,18.5],[63,18.5],[63,63],[55.5,63],[55.5,77.5],[25,77.5],[25,63],[18.3,63]];
function lados(poly, otras) {
  const out = [];
  poly.forEach((p, i) => {
    const q = poly[(i+1) % poly.length], L = Math.hypot(q[0]-p[0], q[1]-p[1]);
    if (L < 1.5) return;
    const d = [(q[0]-p[0])/L, (q[1]-p[1])/L];
    let n = [d[1], -d[0]];
    const m = [(p[0]+q[0])/2, (p[1]+q[1])/2];
    if (dentro([m[0] + n[0]*0.4, m[1] + n[1]*0.4], poly)) n = [-n[0], -n[1]];
    const toca = otras.some(o => dentro([m[0] + n[0]*0.6, m[1] + n[1]*0.6], o));
    const patio = dentro([m[0] + n[0]*3, m[1] + n[1]*3], PATIO);
    out.push({ p, q, L, d, n, toca, patio, rot: Math.atan2(-d[1], d[0]) });
  });
  return out;
}

// Fachada modulada: cada lado se divide en módulos de ~3,2 m. Cada módulo es ventana, terraza (paño grafito
// hundido con puerta y barandilla) o paño ciego. El reparto escalonado imita el dibujo blanco y grafito del render.
export const hash = (...v) => { let h = 2166136261; v.forEach(x => { h ^= Math.round(x * 7); h = Math.imul(h, 16777619); }); return (h >>> 0) / 4294967295; };
const CACHE = new Map();
export function fachada(p) {
  if (CACHE.has(p.id)) return CACHE.get(p.id);
  const pb = p.id === 'PB', fi = PLANTAS.indexOf(p), polys = Object.values(p.alas), mods = [], balcones = [];
  Object.entries(p.alas).forEach(([k, poly], wi) => {
    lados(poly, polys.filter(o => o !== poly)).forEach((l, li) => {
      if (l.toca) return;
      const n = Math.max(1, Math.round(l.L / 3.2)), paso = l.L / n, corto = n <= 3;
      // Balcones: tramos de 3 módulos cada 7, desplazados en cada planta (el escalonado del render).
      // En lados cortos (chaflanes y testeros) el balcón ocupa todo el lado en plantas alternas.
      const desfase = (fi * 2 + li * 3 + wi) % 7;
      const enBalcon = i => !pb && (corto ? (fi + li + wi) % 2 === 1 : ((i - desfase + 70) % 7) < 3);
      let tramo = null;
      const cerrar = () => {
        if (!tramo) return;
        const mid = (tramo.a0 + tramo.a1) / 2;
        balcones.push({ x: l.p[0] + l.d[0]*mid, z: l.p[1] + l.d[1]*mid, n: l.n, rot: l.rot, largo: tramo.a1 - tramo.a0 + (corto ? 0.6 : 0.2) });
        tramo = null;
      };
      for (let i = 0; i < n; i++) {
        const a = (i + 0.5) * paso, x = l.p[0] + l.d[0]*a, z = l.p[1] + l.d[1]*a;
        let tipo = 'escaparate';
        if (!pb) {
          // Paños grafito de planta entera en diagonal escalonada; el resto, ventanas y algún paño ciego
          tipo = enBalcon(i) ? 'terraza' : (i + fi + wi * 2) % 3 === 0 ? 'grafito' : hash(wi, li, i, fi) < 0.14 ? 'ciego' : 'ventana';
        }
        mods.push({ x, z, ancho: paso, n: l.n, d: l.d, rot: l.rot, tipo, patio: l.patio, ala: k });
        if (tipo === 'terraza') { if (!tramo) tramo = { a0: i * paso }; tramo.a1 = (i + 1) * paso; } else cerrar();
      }
      cerrar();
    });
  });
  mods.balcones = balcones;
  CACHE.set(p.id, mods);
  return mods;
}
// Coloca un elemento en un módulo: off = separación hacia fuera de la fachada
const en = (m, off, y, ancho, alto, grosor) => [m.x + m.n[0]*off, y, m.z + m.n[1]*off, ancho, alto, grosor, m.rot];

const franjas = (n, y0, y1, extra={}) => Array.from({ length:n }, (_, i) => {
  const z0 = 0.6 + i*76.3/n, z1 = z0 + 76.3/n, zm = (z0+z1)/2;
  return B(Math.max(0.6, 16 - zm*15.4/14.4), 76.9, y0, y1, z0, z1, 'x', { nivel:'CIM', ...extra });
});
function pilares(poly, paso, y, h, tam=0.4) {
  const [x0, x1, z0, z1] = bbox(poly), out = [], dentroDe = desplazar(poly, -1.2);
  for (let x = x0 + 1.5; x <= x1 - 1; x += paso) for (let z = z0 + 1.5; z <= z1 - 1; z += paso)
    if (dentro([x, z], dentroDe)) out.push([x, y + h/2, z, tam, h, tam]);
  return out;
}
function perimetro(paso, d) {
  const pts = [];
  for (let i = 0; i < PARCELA.length; i++) {
    const [x0,z0] = PARCELA[i], [x1,z1] = PARCELA[(i+1) % PARCELA.length];
    const n = Math.max(1, Math.round(Math.hypot(x1-x0, z1-z0) / paso));
    for (let k = 0; k < n; k++) {
      let x = x0 + (x1-x0)*k/n, z = z0 + (z1-z0)*k/n;
      const v = Math.hypot(C-x, C-z); x += (C-x)/v*d; z += (C-z)/v*d;
      pts.push([x, z]);
    }
  }
  return pts;
}

// Instalaciones y acabados: cada capítulo tiene su propia lámina dentro de cada planta (como estratos).
const LAMINAS = ['AISLAMIENTO TERMICO Y ACUSTICO','SOLADOS Y ALICATADOS','INSTALACIONES DE FONTANERIA','APARATOS SANITARIOS',
  'INSTALACIONES DE ELECTRICIDAD','INSTALACIONES DE TELECOMUNICACIONES','INSTALACIONES DE CLIMATIZACION',
  'INSTALACIONES DE CALIDAD DEL AIRE','INSTALACIONES DE EXTRACCION','INSTALACIONES DE PCI','CARPINTERIA INTERIOR','PINTURAS'];
const EN_SOTANO = new Set(['INSTALACIONES DE ELECTRICIDAD','INSTALACIONES DE CALIDAD DEL AIRE','INSTALACIONES DE EXTRACCION','INSTALACIONES DE PCI']);
function laminas(clave) {
  const off = 0.42 + LAMINAS.indexOf(clave)*0.2, out = [];
  if (EN_SOTANO.has(clave)) out.push(B(2.5, 76, YSOT+off, YSOT+off+0.09, 2.5, 76, 'x', { nivel:'S', lamina:true }));
  PLANTAS.forEach(p => Object.values(p.alas).forEach(poly =>
    out.push(P(desplazar(poly, -0.7), p.y+off, p.y+off+0.09, largo(poly), { nivel:p.id, lamina:true }))));
  return out;
}

export const BLOQUES = [
  { id:'gruesa', nombre:'Cimientos y estructura', texto:'El esqueleto del edificio: vaciado, pilotes, losa, pilares y forjados.' },
  { id:'envol',  nombre:'Fachadas y cubierta', texto:'Lo que cierra el edificio: ladrillo, paneles, aislamiento, ventanas, vidrios y cubierta.' },
  { id:'inst',   nombre:'Instalaciones', texto:'Luz, agua, clima, ventilación, ascensores y placas solares.' },
  { id:'acab',   nombre:'Interiores', texto:'Suelos, baños, puertas y pintura de las viviendas.' },
  { id:'ext',    nombre:'Piscina y zonas comunes', texto:'Piscina, jardín, patio, juegos y accesos.' },
  { id:'trans',  nombre:'Gestión de la obra', texto:'Seguridad, calidad y residuos. Avanzan durante toda la obra y no tienen pieza en la maqueta.' },
];

// Colores reales (estilo Realista). El estilo Maqueta usa cm, un color propio por capítulo.
const BLANCO = '#F4F4F1', GRAFITO = '#2D3034', HORMIGON = '#CBC8C1';

// k = nombre exacto en el informe · n = nombre visible · g = bloque · c = color real · cm = color de maqueta
export const CAPS = [
  { k:'MOVIMIENTO DE TIERRAS', n:'Movimiento de tierras', g:'gruesa', c:'#C9A77A', cm:'#DDB57C', inverso:true,
    q:'La parcela empieza llena de tierra y se vacía en 8 franjas de norte a sur, hasta −4,2 m.', p:() => franjas(8, YEXC - 0.6, 0) },
  { k:'SANEAMIENTO', n:'Saneamiento', g:'gruesa', c:'#8A8F86', cm:'#2FB59A',
    q:'Red enterrada bajo la losa: cuatro ramales y el colector hasta la calle.', p:() => [
      ...[12,30,48,66].map(x => B(x-0.3, x+0.3, YEXC-0.5, YEXC-0.15, 3, 74, 'z', { nivel:'CIM' })),
      B(3, 75, YEXC-0.5, YEXC-0.15, 74.1, 74.8, 'x', { nivel:'CIM' }),
      B(39.6, 40.3, YEXC-0.5, YEXC-0.15, 74.5, 80, 'z', { nivel:'CIM' }) ] },
  { k:'CIMENTACION', n:'Cimentación', g:'gruesa', c:'#B9B4A8', cm:'#BCAE92',
    q:'Primero la pantalla de pilotes del perímetro (55 %), después la losa del sótano (45 %).', p:() => [
      { t:'inst', geo:'cil', w:0.55*8/0.45, nivel:'CIM', items: perimetro(1.3, 0.8).map(([x,z]) => [x, -6, z, 0.65, 12, 0.65]) },
      ...franjas(8, YEXC, YSOT) ] },
  { k:'ESTRUCTURAS', n:'Estructura', g:'gruesa', c:HORMIGON, cm:'#E6DFD1', sombra:true,
    q:'Muros y pilares del sótano, forjado de planta baja y, planta a planta, pilares y forjados con sus bandejas hasta la cubierta.', p:() => {
      const o = [
        B(15, 76.9, YSOT, 0, 0.6, 1.0, 'x', { nivel:'S' }), B(76.5, 76.9, YSOT, 0, 0.6, 76.9, 'z', { nivel:'S' }),
        B(0.6, 76.9, YSOT, 0, 76.5, 76.9, 'x', { nivel:'S' }), B(0.6, 1.0, YSOT, 0, 14, 76.9, 'z', { nivel:'S' }),
        { t:'inst', geo:'caja', nivel:'S', items: pilares([[1,1],[76.5,1],[76.5,76.5],[1,76.5]], 7.5, YSOT, 3.25, 0.45)
            .filter(([x, , z]) => ![PISCINA.recreo, PISCINA.infantil].some(r => x > r[0] - 1 && x < r[1] + 1 && z > r[2] - 1 && z < r[3] + 1)) },
        // Forjado de techo del garaje, con el hueco de las piscinas
        ...franjas(4, -0.35, 0, { nivel:'S' }).map(s => {
          const [x0, z0] = [s.a[0], s.a[2]], [x1, z1] = [s.b[0], s.b[2]];
          const huecos = [PISCINA.recreo, PISCINA.infantil].map(r => [r[0] - 0.35, r[1] + 0.35, Math.max(z0 + 0.05, r[2] - 0.35), Math.min(z1 - 0.05, r[3] + 0.35)])
            .filter(h => h[3] > h[2]).map(([a, b, c, d]) => [[a, c], [b, c], [b, d], [a, d]]);
          return P([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], -0.35, 0, 'x', { nivel:'S', huecos });
        }) ];
      PLANTAS.forEach((p, i) => {
        o.push({ t:'inst', geo:'caja', nivel:p.id, items: Object.values(p.alas).flatMap(poly => pilares(poly, 6, p.y, p.h - 0.35)) });
        // Forjado de techo de cada planta: vuela como bandeja blanca; el último es la cubierta
        const sup = PLANTAS[i + 1];
        Object.values(p.alas).forEach(poly => o.push(P(desplazar(poly, sup ? VUELO : 0.15), p.y + p.h - 0.35, p.y + p.h, largo(poly), { nivel:p.id, color: sup ? '#EDECE8' : HORMIGON })));
      });
      // Porche de acceso que une las dos torres del sur (el cuerpo bajo blanco del render)
      o.push(B(25, 55.5, 3.0, 3.6, 73.5, 77.6, 'x', { nivel:'PB', color:'#F1F1EE' }));
      o.push({ t:'inst', geo:'caja', nivel:'PB', items: [29,35,41,47,52].map(x => [x, 1.5, 77, 0.35, 3, 0.35]) });
      return o; } },
  { k:'ALBAÑILERIA', n:'Albañilería', g:'envol', c:BLANCO, cm:'#D98F5F', sombra:true,
    q:'Cerramientos y tabiques: el volumen de cada ala se cierra planta a planta. En planta baja, el zócalo grafito de locales y portales.', p:() =>
      PLANTAS.flatMap(p => Object.values(p.alas).map(poly =>
        P(poly, p.y, p.y + p.h - 0.35, largo(poly), { nivel:p.id, color: p.id === 'PB' ? GRAFITO : undefined, fachada:true }))) },
  { k:'PREFABRICADOS', n:'Paneles y balcones', g:'envol', c:GRAFITO, cm:'#CBBFA8',
    q:'Paños grafito de fachada, fondos de terraza y balcones blancos con su peto, planta a planta, y el remate de cubierta.', p:() => [
      ...PLANTAS.slice(1).flatMap(p => [
        { t:'inst', geo:'caja', nivel:p.id, fantasma:false, items: fachada(p).filter(m => m.tipo === 'grafito' || m.tipo === 'terraza').map(m => m.tipo === 'grafito'
          ? en(m, 0.07, p.y + (p.h - 0.35)/2, m.ancho * 0.98, p.h - 0.35, 0.12)
          : en(m, 0.04, p.y + (p.h - 0.35)/2, m.ancho + 0.02, p.h - 0.35, 0.1)) },
        // Balcón: losa y peto macizo blancos, volando BALCON metros
        { t:'inst', geo:'caja', nivel:p.id, fantasma:false, color:'#F7F7F4',
          items: fachada(p).balcones.map(b => [b.x + b.n[0]*BALCON/2, p.y + 0.22, b.z + b.n[1]*BALCON/2, b.largo, 1.15, BALCON, b.rot]) },
      ]),
      { t:'inst', geo:'caja', nivel:'CUB', fantasma:false,
        items: Object.values(ALAS).flatMap(poly => lados(poly, Object.values(ALAS).filter(o => o !== poly)).filter(l => !l.toca)
          .map(l => [(l.p[0]+l.q[0])/2 + l.n[0]*0.15, YCUB + 0.65, (l.p[1]+l.q[1])/2 + l.n[1]*0.15, l.L + 0.3, 1.3, 0.3, l.rot])) } ] },
  { k:'AISLAMIENTO TERMICO Y ACUSTICO', n:'Aislamiento', g:'envol', c:'#E9D27A', cm:'#F7C948',
    q:'Lámina de aislamiento en cada planta, dentro del edificio.', p:() => laminas('AISLAMIENTO TERMICO Y ACUSTICO') },
  { k:'IMPERMEABILIZACIONES', n:'Impermeabilizaciones', g:'envol', c:'#3E5E7E', cm:'#2F7FD0',
    q:'Muros del sótano por fuera y, después, la membrana de cada cubierta.', p:() => [
      B(15, 76.9, YEXC, 0, 0.45, 0.6, 'x', { nivel:'S' }), B(76.9, 77.05, YEXC, 0, 0.6, 76.9, 'z', { nivel:'S' }),
      B(0.6, 76.9, YEXC, 0, 76.9, 77.05, 'x', { nivel:'S' }), B(0.45, 0.6, YEXC, 0, 14, 76.9, 'z', { nivel:'S' }),
      ...Object.values(ALAS).map(poly => P(poly, YCUB, YCUB + 0.08, largo(poly), { nivel:'CUB' })) ] },
  { k:'CUBIERTAS', n:'Cubiertas', g:'envol', c:'#A8ADA9', cm:'#9DB0B8',
    q:'Acabado de la cubierta de cada ala y casetones de escalera y ascensor.', p:() => [
      ...Object.values(ALAS).map(poly => P(desplazar(poly, -0.3), YCUB + 0.08, YCUB + 0.28, largo(poly), { nivel:'CUB' })),
      ...NUCLEOS.map(([x,z]) => B(x-2.2, x+2.2, YCUB, YCUB+2.9, z-2.6, z+2.6, 'y', { nivel:'CUB', color:GRAFITO })) ] },
  { k:'CARPINTERIA EXTERIOR', n:'Carpintería exterior', g:'envol', c:'#24272A', cm:'#3E4245',
    q:'Marcos de ventanas, puertas de terraza y escaparates, planta a planta.', p:() =>
      PLANTAS.map(p => ({ t:'inst', geo:'marco', nivel:p.id, fantasma:false, items: fachada(p).filter(m => m.tipo !== 'ciego' && m.tipo !== 'grafito').map(m =>
        m.tipo === 'escaparate' ? en(m, 0.04, p.y + 1.55, m.ancho * 0.8, 2.75, 0.12)
        : m.tipo === 'terraza' ? en(m, 0.1, p.y + 1.25, m.ancho * 0.82, 2.4, 0.08)
        : en(m, 0.05, p.y + 1.45, 1.75, 1.95, 0.14)) })) },
  { k:'CERRAJERIA', n:'Cerrajería', g:'envol', c:'#2A2D30', cm:'#4A4F52',
    q:'Valla de la parcela y puerta del garaje; después, las lamas verticales de los paños grafito, planta a planta.', p:() => [
      { t:'inst', geo:'caja', nivel:'PB', items: perimetro(0.9, -0.1).map(([x,z]) => [x, 0.95, z, 0.06, 1.9, 0.06]) },
      B(55.5, 62.5, 0, 2.6, 77.25, 77.5, 'x', { nivel:'PB' }),
      ...PLANTAS.slice(1).map(p => ({ t:'inst', geo:'baranda', nivel:p.id, fantasma:false,
        items: fachada(p).filter(m => m.tipo === 'grafito' && hash(m.x, m.z) < 0.6).flatMap(m => {
          const o = [];
          for (let t = -m.ancho/2 + 0.25; t <= m.ancho/2 - 0.2; t += 0.3)
            o.push([m.x + m.d[0]*t + m.n[0]*0.2, p.y + (p.h - 0.35)/2, m.z + m.d[1]*t + m.n[1]*0.2, 0.06, p.h - 0.6, 0.12, m.rot]);
          return o; }) })) ] },
  { k:'VIDRIERIA Y TRANSLUCIDOS', n:'Vidrios', g:'envol', c:'#4F6577', cm:'#5EC2EE', op:0.85, vidrio:true,
    q:'Vidrios de ventanas, puertas de terraza y escaparates, planta a planta.', p:() =>
      PLANTAS.map(p => ({ t:'inst', geo:'caja', nivel:p.id, fantasma:false, items: fachada(p).filter(m => m.tipo !== 'ciego' && m.tipo !== 'grafito').map(m =>
        m.tipo === 'escaparate' ? en(m, 0.13, p.y + 1.55, m.ancho * 0.76, 2.55, 0.04)
        : m.tipo === 'terraza' ? en(m, 0.18, p.y + 1.25, m.ancho * 0.78, 2.25, 0.04)
        : en(m, 0.16, p.y + 1.45, 1.55, 1.75, 0.04)) })) },

  { k:'INSTALACIONES DE ELECTRICIDAD', n:'Electricidad', g:'inst', c:'#FFC21F', q:'Lámina en el garaje y en cada planta.', p:() => laminas('INSTALACIONES DE ELECTRICIDAD') },
  { k:'INSTALACIONES DE TELECOMUNICACIONES', n:'Telecomunicaciones', g:'inst', c:'#9B5DE5', q:'Lámina en cada planta.', p:() => laminas('INSTALACIONES DE TELECOMUNICACIONES') },
  { k:'INSTALACIONES DE FONTANERIA', n:'Fontanería', g:'inst', c:'#1E88F0', q:'Lámina en cada planta.', p:() => laminas('INSTALACIONES DE FONTANERIA') },
  { k:'INSTALACIONES DE CLIMATIZACION', n:'Climatización', g:'inst', c:'#FF6B4A', q:'Lámina en cada planta.', p:() => laminas('INSTALACIONES DE CLIMATIZACION') },
  { k:'INSTALACIONES DE CALIDAD DEL AIRE', n:'Ventilación', g:'inst', c:'#36C9E3', q:'Lámina en el garaje y en cada planta.', p:() => laminas('INSTALACIONES DE CALIDAD DEL AIRE') },
  { k:'INSTALACIONES DE EXTRACCION', n:'Extracción', g:'inst', c:'#7CC242', q:'Lámina en el garaje y en cada planta.', p:() => laminas('INSTALACIONES DE EXTRACCION') },
  { k:'INSTALACIONES DE PCI', n:'Protección contra incendios', g:'inst', c:'#EF3B36', q:'Lámina en el garaje y en cada planta.', p:() => laminas('INSTALACIONES DE PCI') },
  { k:'INSTALACIONES DE ELEVACION', n:'Ascensores', g:'inst', c:'#6E777E', cm:'#6E7781',
    q:'Los seis huecos de ascensor, del garaje a la cubierta, uno tras otro.', p:() =>
      NUCLEOS.map(([x,z]) => B(x-1, x+1, YSOT, YCUB+2.6, z-1.1, z+1.1, 'y', { nivel:'S' })) },
  { k:'INSTALACION FOTOVOLTAICA', n:'Placas solares', g:'inst', c:'#1F3466', cm:'#24408E',
    q:'Placas solares en la cubierta del ala norte y del ala este.', p:() => {
      const placas = (x0,x1,z0,z1) => { const o = []; for (let x = x0; x <= x1; x += 2.4) for (let z = z0; z <= z1; z += 1.7) o.push([x, YCUB+0.75, z, 2.1, 0.08, 1.25]); return o; };
      return [ { t:'inst', geo:'placa', nivel:'CUB', items: placas(24, 56, 7, 15.5) }, { t:'inst', geo:'placa', nivel:'CUB', items: placas(65.5, 75, 21, 58) } ]; } },

  { k:'SOLADOS Y ALICATADOS', n:'Suelos y alicatados', g:'acab', c:'#F0A35E', q:'Lámina en cada planta.', p:() => laminas('SOLADOS Y ALICATADOS') },
  { k:'APARATOS SANITARIOS', n:'Aparatos sanitarios', g:'acab', c:'#A9D2DE', q:'Lámina en cada planta.', p:() => laminas('APARATOS SANITARIOS') },
  { k:'CARPINTERIA INTERIOR', n:'Carpintería interior', g:'acab', c:'#B5652E', q:'Lámina en cada planta.', p:() => laminas('CARPINTERIA INTERIOR') },
  { k:'PINTURAS', n:'Pintura', g:'acab', c:'#FF7EB0', q:'Lámina en cada planta.', p:() => laminas('PINTURAS') },

  { k:'PISCINA', n:'Piscina', g:'ext', c:'#2BB3D9', cm:'#12A9E0',
    q:'Excavación, vaso, impermeabilización, gresite, playa, llenado y mobiliario; piscina de recreo e infantil.', p:() => {
      const { recreo: R, infantil: I } = PISCINA, o = [];
      const par = (fn, w, extra) => [R, I].forEach((r, i) => o.push({ ...fn(r, i ? 0.7 : 1.8), w, nivel:'PB', ...extra }));
      // 1. Fondo excavado · 2. Vaso hueco (solera y cuatro muros) · 3. Impermeabilización · 4. Gresite
      par((r, h) => B(r[0]-0.4, r[1]+0.4, -h-0.5, -h-0.4, r[2]-0.4, r[3]+0.4, 'x'), 0.12, { color:'#B49B74' });
      [R, I].forEach((r, i) => { const h = i ? 0.7 : 1.8, g = 0.3;
        [[r[0]-g, r[1]+g, -h-0.4, -h-0.1, r[2]-g, r[3]+g], [r[0]-g, r[0], -h-0.1, 0, r[2]-g, r[3]+g], [r[1], r[1]+g, -h-0.1, 0, r[2]-g, r[3]+g],
         [r[0], r[1], -h-0.1, 0, r[2]-g, r[2]], [r[0], r[1], -h-0.1, 0, r[3], r[3]+g]]
          .forEach(([x0, x1, y0, y1, z0, z1]) => o.push({ ...B(x0, x1, y0, y1, z0, z1, 'y'), w:0.05, nivel:'PB', color:HORMIGON })); });
      par((r, h) => B(r[0], r[1], -h-0.1, -h-0.05, r[2], r[3], 'x'), 0.1, { color:'#3E5E7E' });
      par((r, h) => B(r[0], r[1], -h-0.05, -h, r[2], r[3], 'z'), 0.12, { color:'#9FE0F0' });
      // Playa alrededor de los dos vasos (sin taparlos) y borde de coronación blanco
      [[40, 42, 20.4, 48.3], [53.5, 55.5, 20.4, 48.3], [42, 53.5, 20.4, 22.2], [42, 53.5, 46.5, 48.3], [42, 46.5, 22.2, 29.5]]
        .forEach(([x0, x1, z0, z1]) => o.push({ ...B(x0, x1, 0, 0.1, z0, z1, 'x'), w:0.02, nivel:'PB', color:'#E9E2D2' }));
      [R, I].forEach(r => { const e = 0.45;
        [[r[0]-e, r[1]+e, r[2]-e, r[2]], [r[0]-e, r[1]+e, r[3], r[3]+e], [r[0]-e, r[0], r[2], r[3]], [r[1], r[1]+e, r[2], r[3]]]
          .forEach(([x0, x1, z0, z1]) => o.push({ ...B(x0, x1, 0.1, 0.17, z0, z1, 'x'), w:0.005, nivel:'PB', color:'#FAFAF7' })); });
      par((r, h) => B(r[0], r[1], -h, -0.12, r[2], r[3], 'y'), 0.12, { agua:true });   // llenado de abajo arriba
      o.push({ t:'inst', geo:'tumbona', w:0.05, nivel:'PB', items: [31, 34, 37, 40, 43].flatMap(z => [[40.9, 0.32, z, 0.75, 0.3, 1.9, 0], [54.7, 0.32, z, 0.75, 0.3, 1.9, 0]]) });
      o.push({ t:'inst', geo:'sombrilla', w:0.05, nivel:'PB', items: [[38, 0, 26], [38, 0, 32.5], [38, 0, 39], [38, 0, 45]].map(([x,y,z]) => [x, y, z, 1, 1, 1, 0]) });
      return o; } },
  { k:'URBANIZACION', n:'Urbanización', g:'ext', c:'#D9D1C1', cm:'#E2C894',
    q:'Pavimentos del patio, plaza de acceso, zona de juegos, rampa del garaje y aceras.', p:() => [
      B(18.3, 40, 0, 0.1, 18.5, 47, 'z', { nivel:'PB' }), B(25, 55.5, 0, 0.1, 47, 63, 'x', { nivel:'PB' }), B(25, 55.5, 0, 0.1, 63, 77.5, 'x', { nivel:'PB', color:'#CFC6B3' }),
      B(22, 34.5, 0.1, 0.18, 21.6, 44.5, 'z', { nivel:'PB', color:'#E86B4F' }),
      B(28, 33.5, 0.1, 0.19, 34, 44, 'z', { nivel:'PB', color:'#4BA3D9' }),
      B(55.5, 62.5, -3.6, 0, 61.5, 77.5, 'z', { nivel:'PB', color:'#8E9193' }),
      { t:'inst', geo:'juego', nivel:'PB', items: [[25.5, 0, 25, 1, 1, 1, 0.3], [30.5, 0, 28, 1, 1, 1, -0.4], [25, 0, 38, 1, 1, 1, 1.2], [31, 0, 40, 1, 1, 1, 0]] },
      B(0, 77.5, 0, 0.15, -3, 0, 'x', { nivel:'PB' }), B(77.5, 80.5, 0, 0.15, 0, 77.5, 'z', { nivel:'PB' }),
      B(0, 77.5, 0, 0.15, 77.5, 80.5, 'x', { nivel:'PB' }), B(-3, 0, 0, 0.15, 0, 77.5, 'z', { nivel:'PB' }) ] },
  { k:'JARDINERIA', n:'Jardinería', g:'ext', c:'#4A8A2C', cm:'#5DB33A',
    q:'Césped del patio, setos junto a la valla y arbolado.', p:() => [
      B(55.6, 61.5, 0.1, 0.2, 20.5, 47.5, 'z', { nivel:'PB' }), B(19, 39.5, 0.1, 0.2, 18.6, 21.2, 'x', { nivel:'PB' }),
      B(19, 24.5, 0.1, 0.2, 45, 62.5, 'z', { nivel:'PB' }), B(48, 55.4, 0.1, 0.2, 48.5, 62.5, 'z', { nivel:'PB' }),
      { t:'inst', geo:'seto', nivel:'PB', color:'#4C7F35', items:
        perimetro(2.2, 1.1).filter(([x, z]) => z > 70 || z < 3 || x < 3 || x > 75).map(([x, z]) => [x, 0.45, z, 1.9, 0.9, 0.9, Math.atan2(-(z - C), x - C) + Math.PI / 2]) },
      { t:'inst', geo:'arbol', nivel:'PB', items: [[36,26],[36,31],[36,36],[36,41],[58,24],[58.5,33],[58,42],[22,50],[50,51],[29,53],[45,55],[60,46],[27,23],[21.5,58],[52.5,60]]
        .map(([x,z], i) => { const s = 0.85 + hash(x, z) * 0.5; return [x, 0, z, s, s * (0.9 + hash(z, x) * 0.35), s, hash(i) * 6]; }) } ] },
  { k:'VARIOS', n:'Varios', g:'ext', c:'#E8692F', cm:'#FF6A2B',
    q:'Protección de aceras y elementos de la urbanización mientras dura la obra.', p:() => [
      B(0, 77.5, 0, 0.9, -1.7, -1.5, 'x', { nivel:'PB' }), B(79, 79.2, 0, 0.9, 0, 77.5, 'z', { nivel:'PB' }),
      B(0, 77.5, 0, 0.9, 79, 79.2, 'x', { nivel:'PB' }), B(-1.7, -1.5, 0, 0.9, 0, 77.5, 'z', { nivel:'PB' }) ] },

  { k:'CONTROL DE CALIDAD', n:'Control de calidad', g:'trans', c:'#8FA58A', q:'Ensayos y muestreos durante toda la obra.', p:() => [] },
  { k:'SEGURIDAD Y SALUD', n:'Seguridad y salud', g:'trans', c:'#8FA58A', q:'Medios de seguridad durante toda la obra.', p:() => [] },
  { k:'GESTION DE RESIDUOS', n:'Gestión de residuos', g:'trans', c:'#8FA58A', q:'Plan de residuos durante toda la obra.', p:() => [] },
];
export const POR_CLAVE = Object.fromEntries(CAPS.map(c => [c.k, c]));

// ---------- Situación real ----------
// Manzana 6.10 de la Etapa 3 de Los Berrocales: parcelas RC-6.10.1 y RC-6.10.2 (la 6.10.3, en el centro del lado sur, es de otra promoción).
// Posición: centro de la parcela en el mapa de vecinos «PAU Los Berrocales» (Google My Maps), contrastada casando 17 parcelas
// del plano de losberrocales.es con ese mapa (residuo mediano 7 m; diciembre de 2026). Calles: OpenStreetMap.
// El «norte» de los ejes de este fichero es el de ese plano: el norte verdadero queda 32,5° a su izquierda.
export const SITIO = {
  lat: 40.3711, lon: -3.576993, giroNorte: 32.5,
  calles: { n: 'C. de Ciempozuelos', s: 'Av. de José María Carrascal', o: 'C. de Pelayos de la Presa', e: 'C. de Torrejón de Ardoz' },
};

// ---------- Entorno fijo (no son capítulos): calles, manzanas vecinas, farolas, coches, árboles de calle y grúas ----------
// Trama real de la Etapa 3 (plano de parcelas de losberrocales.es, llevado a la escala de esta maqueta): manzanas de 77,5 m,
// calles de 17,7 m al norte y al oeste, y avenidas de 31,5 m al este y al sur, con una rotonda en su cruce.
const TRAMO = [[-95.4, -17.7], [0, 77.5], [109.1, 186.8]];        // las tres manzanas de cada eje; la del centro es la nuestra
const ACERA_X = [[-99.4, -13.6], [-4, 87.4], [99.4, 190.8]];      // hasta dónde llega la acera de cada una
const ACERA_Z = [[-99.4, -13.6], [-4, 85.3], [101.3, 190.8]];     // la avenida del sur lleva dos calzadas y mediana
// Chaflanes NO, NE, SE y SO de la manzana de la columna i y la fila j: el que mira a la rotonda es el grande
const chaflanes = (i, j, grande, chico) => [i === 2 && j === 2, i === 1 && j === 2, i === 1 && j === 1, i === 2 && j === 1].map(r => r ? grande : chico);
const trama = fn => [0, 1, 2].flatMap(j => [0, 1, 2].map(i => fn(i, j)));
export const ENTORNO = {
  limite: [-101.4, 192.8],
  rotonda: [93.4, 93.3, 24.5, 15.7],   // centro, radio exterior de la calzada y radio de la isleta
  // Manzanas vecinas: [x0, x1, z0, z1, altura, chaflanes]. La fila norte es de VI + ático; el resto, de V + ático
  manzanas: trama((i, j) => [...TRAMO[i], ...TRAMO[j], j === 0 ? 21.6 : 18.6, chaflanes(i, j, 13, 3)]).filter((_, k) => k !== 4),
  aceras: trama((i, j) => [...ACERA_X[i], ...ACERA_Z[j], chaflanes(i, j, 20.7, 2)]),   // la quinta es la nuestra
  farolas: [[-1.5,10],[-1.5,30],[-1.5,50],[-1.5,70],[79,10],[79,30],[79,50],[79,66],[10,79],[30,79],[50,79],[66,79],[10,-1.5],[30,-1.5],[50,-1.5],[70,-1.5]],
  // Coches aparcados en la banda del lado contrario a la parcela (en la avenida del sur, junto a la acera)
  coches: [[-12.5,20,0,'#FFFFFF'],[-12.5,26,0,'#8A9095'],[-12.5,48,0,'#B23A30'],[-12.5,58,0,'#1F2A36'],[98.2,15,0,'#E6E6E6'],[98.2,30,0,'#2F5D8A'],
           [98.2,48,0,'#FFFFFF'],[20,86.3,1,'#6B7075'],[30,86.3,1,'#FFFFFF'],[52,86.3,1,'#B23A30'],[28,-12.5,1,'#E6E6E6'],[52,-12.5,1,'#3A3E42']],
  arboles: [[-1.8,4],[-1.8,22],[-1.8,40],[-1.8,60],[79.3,20],[79.3,42],[79.3,58],[20,79.3],[40,79.3],[60,79.3],[20,-1.8],[42,-1.8],[60,-1.8],
            [84.8,8],[10,83],[84.8,26],[28,83],[84.8,50],[50,83],[84.8,62],[62,83]],
  gruas: [[38, 33, 0.35], [62, 56, 2.2]],   // x, z, giro de la pluma
};

