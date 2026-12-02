// Catálogo de la obra: los 32 capítulos del informe de CIMA y las piezas 3D que pinta cada uno.
// Medidas en metros sobre los planos comerciales de julio 2024 (orientativas).
// Ejes de plano: x hacia el este, z hacia el sur; origen en la esquina noroeste de la parcela.

export const C = 38.75;   // centro de la parcela
export const PARCELA = [[0,14.4],[15.4,0],[74.5,0],[77.5,3],[77.5,74.5],[74.5,77.5],[3,77.5],[0,74.5]];
const ALAS = { N:[19,63,4,18.5], E:[63,77.5,4,63], SE:[55.5,77.5,63,77.5], W:[3.3,18.3,19.5,63], SW:[3.3,25,63,77.5] };
const ALAS_PB = { N:[12,63,2,19], E:[63,77.5,1.5,76.5], W:[2,18.3,12,63], SW:[3.3,25,63,76.5] };
const SIN_FACHADA = { N:'e', E:'s', SE:'n', W:'s', SW:'n' };
const SIN_FACHADA_PB = { N:'e', E:'', W:'s', SW:'n' };
const AL_PATIO = { N:'s', E:'w', SE:'w', W:'e', SW:'e' };
export const PLANTAS = [
  { id:'PB', y:0,    h:3.6, alas:ALAS_PB },
  { id:'P1', y:3.6,  h:3,   alas:ALAS },
  { id:'P2', y:6.6,  h:3,   alas:ALAS },
  { id:'P3', y:9.6,  h:3,   alas:ALAS },
  { id:'P4', y:12.6, h:3,   alas:ALAS },
];
export const YCUB = 15.6, YSOT = -3.6, YEXC = -4.2;
const NUCLEOS = [[29.7,11],[60.4,13],[11,29.4],[11,59],[70.9,37.9],[70.9,64]];
export const NIVELES = ['CIM','S','PB','P1','P2','P3','P4','CUB'];
export const NOMBRE_NIVEL = { CIM:'Cimentación', S:'Sótano', PB:'Planta baja', P1:'Planta 1', P2:'Planta 2', P3:'Planta 3', P4:'Planta 4', CUB:'Todo' };

const largo = r => (r[1]-r[0]) >= (r[3]-r[2]) ? 'x' : 'z';
const B = (x0,x1,y0,y1,z0,z1,ax,extra={}) => ({ t:'box', a:[x0,y0,z0], b:[x1,y1,z1], ax:ax||'y', ...extra });
const inset = (r,d) => [r[0]+d, r[1]-d, r[2]+d, r[3]-d];
function lados(r, sin) {
  const [x0,x1,z0,z1] = r, out = [];
  if (sin !== 'n') out.push({ k:'n', ax:'x', a0:x0, a1:x1, fijo:z0, s:-1 });
  if (sin !== 's') out.push({ k:'s', ax:'x', a0:x0, a1:x1, fijo:z1, s:1 });
  if (sin !== 'w') out.push({ k:'w', ax:'z', a0:z0, a1:z1, fijo:x0, s:-1 });
  if (sin !== 'e') out.push({ k:'e', ax:'z', a0:z0, a1:z1, fijo:x1, s:1 });
  return out;
}
const aLoLargo = (l, paso, margen, fn) => { for (let a = l.a0 + margen; a <= l.a1 - margen + 0.01; a += paso) fn(a); };
const item = (l, a, off, y, ancho, alto, grosor) => l.ax === 'x'
  ? [a, y, l.fijo + l.s*off, ancho, alto, grosor]
  : [l.fijo + l.s*off, y, a, grosor, alto, ancho];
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
const franjas = (n, y0, y1, extra={}) => Array.from({ length:n }, (_, i) => {
  const z0 = 0.6 + i*76.3/n, z1 = z0 + 76.3/n, zm = (z0+z1)/2;
  return B(Math.max(0.6, 16 - zm*15.4/14.4), 76.9, y0, y1, z0, z1, 'x', { nivel:'CIM', ...extra });
});
function cuadricula(r, paso, y, h, tam=0.4) {
  const out = [];
  const nx = Math.max(2, Math.round((r[1]-r[0])/paso)+1), nz = Math.max(2, Math.round((r[3]-r[2])/paso)+1);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = r[0] + (r[1]-r[0])*i/(nx-1), z = r[2] + (r[3]-r[2])*j/(nz-1);
    if (x + z*1.07 < 19) continue;
    out.push([x, y + h/2, z, tam, h, tam]);
  }
  return out;
}
const porPlanta = fn => PLANTAS.flatMap(p => Object.entries(p.alas).map(([k, r]) => fn(p, k, r)));
function huecos(p, off, anchoPB, altoPB, ancho, alto, grosor) {
  const pb = p.id === 'PB', out = [];
  Object.entries(p.alas).forEach(([k, r]) =>
    lados(r, (pb ? SIN_FACHADA_PB : SIN_FACHADA)[k]).forEach(l =>
      aLoLargo(l, pb ? 6 : 4.8, 2.2, a => out.push(item(l, a, off, p.y + (pb ? 1.55 : 1.45), pb ? anchoPB : ancho, pb ? altoPB : alto, grosor)))));
  return out;
}

// Instalaciones y acabados: cada capítulo tiene su propia lámina dentro de cada planta (como estratos).
const LAMINAS = ['AISLAMIENTO TERMICO Y ACUSTICO','SOLADOS Y ALICATADOS','INSTALACIONES DE FONTANERIA','APARATOS SANITARIOS',
  'INSTALACIONES DE ELECTRICIDAD','INSTALACIONES DE TELECOMUNICACIONES','INSTALACIONES DE CLIMATIZACION',
  'INSTALACIONES DE CALIDAD DEL AIRE','INSTALACIONES DE EXTRACCION','INSTALACIONES DE PCI','CARPINTERIA INTERIOR','PINTURAS'];
const EN_SOTANO = new Set(['INSTALACIONES DE ELECTRICIDAD','INSTALACIONES DE CALIDAD DEL AIRE','INSTALACIONES DE EXTRACCION','INSTALACIONES DE PCI']);
function laminas(clave) {
  const off = 0.42 + LAMINAS.indexOf(clave)*0.2, out = [];
  if (EN_SOTANO.has(clave)) out.push(B(2.5, 76, YSOT+off, YSOT+off+0.09, 2.5, 76, 'x', { nivel:'S', lamina:true }));
  PLANTAS.forEach(p => Object.values(p.alas).forEach(r => {
    const q = inset(r, 0.7);
    out.push(B(q[0], q[1], p.y+off, p.y+off+0.09, q[2], q[3], largo(r), { nivel:p.id, lamina:true }));
  }));
  return out;
}

export const BLOQUES = [
  { id:'gruesa', nombre:'Cimientos y estructura', corto:'Estructura', icono:'grua',
    texto:'El esqueleto del edificio: vaciado, pilotes, losa, pilares y forjados.' },
  { id:'envol',  nombre:'Fachadas y cubierta', corto:'Fachadas', icono:'fachada',
    texto:'Lo que cierra el edificio: ladrillo, aislamiento, ventanas, vidrios y cubierta.' },
  { id:'inst',   nombre:'Instalaciones', corto:'Instalaciones', icono:'rayo',
    texto:'Luz, agua, clima, ventilación, ascensores y placas solares.' },
  { id:'acab',   nombre:'Interiores', corto:'Interiores', icono:'llave',
    texto:'Suelos, baños, puertas y pintura de las viviendas.' },
  { id:'ext',    nombre:'Piscina y zonas comunes', corto:'Zonas comunes', icono:'piscina',
    texto:'Piscina, jardín, patio, juegos y accesos.' },
  { id:'trans',  nombre:'Gestión de la obra', corto:'Gestión', icono:'casco',
    texto:'Seguridad, calidad y residuos. Avanzan durante toda la obra y no tienen pieza en la maqueta.' },
];

// k = nombre exacto en el informe · n = nombre visible · g = bloque · c = color en la maqueta
export const CAPS = [
  { k:'MOVIMIENTO DE TIERRAS', n:'Movimiento de tierras', g:'gruesa', c:'#DDB57C', inverso:true,
    q:'La parcela empieza llena de tierra y se vacía en 8 franjas de norte a sur, hasta −4,2 m.', p:() => franjas(8, YEXC - 0.6, 0) },
  { k:'SANEAMIENTO', n:'Saneamiento', g:'gruesa', c:'#2FB59A',
    q:'Red enterrada bajo la losa: cuatro ramales y el colector hasta la calle.', p:() => [
      ...[12,30,48,66].map(x => B(x-0.3, x+0.3, YEXC-0.5, YEXC-0.15, 3, 74, 'z', { nivel:'CIM' })),
      B(3, 75, YEXC-0.5, YEXC-0.15, 74.1, 74.8, 'x', { nivel:'CIM' }),
      B(39.6, 40.3, YEXC-0.5, YEXC-0.15, 74.5, 80, 'z', { nivel:'CIM' }) ] },
  { k:'CIMENTACION', n:'Cimentación', g:'gruesa', c:'#BCAE92',
    q:'Primero la pantalla de pilotes del perímetro (55 %), después la losa del sótano (45 %).', p:() => [
      { t:'inst', geo:'cil', w:0.55*8/0.45, nivel:'CIM', items: perimetro(1.3, 0.8).map(([x,z]) => [x, -6, z, 0.65, 12, 0.65]) },
      ...franjas(8, YEXC, YSOT) ] },
  { k:'ESTRUCTURAS', n:'Estructura', g:'gruesa', c:'#E6DFD1', sombra:true,
    q:'Muros y pilares del sótano, forjado de planta baja y, planta a planta, pilares y forjados hasta la cubierta.', p:() => {
      const o = [
        B(15, 76.9, YSOT, 0, 0.6, 1.0, 'x', { nivel:'S' }), B(76.5, 76.9, YSOT, 0, 0.6, 76.9, 'z', { nivel:'S' }),
        B(0.6, 76.9, YSOT, 0, 76.5, 76.9, 'x', { nivel:'S' }), B(0.6, 1.0, YSOT, 0, 14, 76.9, 'z', { nivel:'S' }),
        { t:'inst', geo:'caja', nivel:'S', items: cuadricula([3,75,3,75], 7.5, YSOT, 3.25, 0.45) },
        ...franjas(4, -0.35, 0, { nivel:'S' }) ];
      PLANTAS.forEach(p => {
        o.push({ t:'inst', geo:'caja', nivel:p.id, items: Object.values(p.alas).flatMap(r => cuadricula(inset(r,1), 6, p.y, p.h-0.35)) });
        Object.values(p.alas).forEach(r => o.push(B(r[0], r[1], p.y+p.h-0.35, p.y+p.h, r[2], r[3], largo(r), { nivel:p.id })));
      });
      return o; } },
  { k:'ALBAÑILERIA', n:'Albañilería', g:'envol', c:'#F3F1EC', sombra:true,
    q:'Cerramientos y tabiques: el volumen de cada ala se rellena planta a planta.', p:() =>
      porPlanta((p, k, r) => B(r[0], r[1], p.y, p.y+p.h-0.35, r[2], r[3], largo(r), { nivel:p.id })) },
  { k:'PREFABRICADOS', n:'Prefabricados', g:'envol', c:'#E4E0D6',
    q:'Petos y remates prefabricados del borde de cubierta, ala por ala.', p:() =>
      Object.entries(ALAS).flatMap(([k, r]) => lados(r, SIN_FACHADA[k]).map(l => l.ax === 'x'
        ? B(l.a0, l.a1, YCUB, YCUB+1.1, l.fijo-0.18, l.fijo+0.18, 'x', { nivel:'CUB' })
        : B(l.fijo-0.18, l.fijo+0.18, YCUB, YCUB+1.1, l.a0, l.a1, 'z', { nivel:'CUB' }))) },
  { k:'AISLAMIENTO TERMICO Y ACUSTICO', n:'Aislamiento', g:'envol', c:'#F7C948',
    q:'Lámina de aislamiento en cada planta, dentro del edificio.', p:() => laminas('AISLAMIENTO TERMICO Y ACUSTICO') },
  { k:'IMPERMEABILIZACIONES', n:'Impermeabilizaciones', g:'envol', c:'#2F7FD0',
    q:'Muros del sótano por fuera y, después, la membrana de cada cubierta.', p:() => [
      B(15, 76.9, YEXC, 0, 0.45, 0.6, 'x', { nivel:'S' }), B(76.9, 77.05, YEXC, 0, 0.6, 76.9, 'z', { nivel:'S' }),
      B(0.6, 76.9, YEXC, 0, 76.9, 77.05, 'x', { nivel:'S' }), B(0.45, 0.6, YEXC, 0, 14, 76.9, 'z', { nivel:'S' }),
      ...Object.values(ALAS).map(r => B(r[0], r[1], YCUB, YCUB+0.08, r[2], r[3], largo(r), { nivel:'CUB' })) ] },
  { k:'CUBIERTAS', n:'Cubiertas', g:'envol', c:'#9DB0B8',
    q:'Acabado de la cubierta de cada ala y casetones de escalera y ascensor.', p:() => [
      ...Object.values(ALAS).map(r => B(r[0]+0.2, r[1]-0.2, YCUB+0.08, YCUB+0.3, r[2]+0.2, r[3]-0.2, largo(r), { nivel:'CUB' })),
      ...NUCLEOS.map(([x,z]) => B(x-2.2, x+2.2, YCUB, YCUB+2.8, z-2.6, z+2.6, 'y', { nivel:'CUB', color:'#3E4245' })) ] },
  { k:'CARPINTERIA EXTERIOR', n:'Carpintería exterior', g:'envol', c:'#3E4245',
    q:'Ventanas y puertas de fachada, planta a planta; en planta baja, los escaparates de los locales.', p:() =>
      PLANTAS.map(p => ({ t:'inst', geo:'caja', nivel:p.id, fantasma:false, items: huecos(p, 0.06, 3.6, 2.6, 2.2, 2.1, 0.16) })) },
  { k:'CERRAJERIA', n:'Cerrajería', g:'envol', c:'#4A4F52',
    q:'Valla de la parcela y puerta del garaje; después, barandillas de las terrazas al patio.', p:() => [
      { t:'inst', geo:'caja', nivel:'PB', items: perimetro(1.0, -0.1).map(([x,z]) => [x, 0.95, z, 0.07, 1.9, 0.07]) },
      B(55.5, 62.5, 0, 2.6, 77.25, 77.5, 'x', { nivel:'PB' }),
      ...PLANTAS.slice(1).map(p => ({ t:'inst', geo:'caja', nivel:p.id, fantasma:false, items: Object.entries(p.alas).flatMap(([k, r]) => {
        const l = lados(r).find(s => s.k === AL_PATIO[k]), out = [];
        aLoLargo(l, 4.8, 2.2, a => out.push(item(l, a, 1.2, p.y + 0.55, 3.2, 1.1, 0.06)));
        return out; }) })) ] },
  { k:'VIDRIERIA Y TRANSLUCIDOS', n:'Vidrios', g:'envol', c:'#5EC2EE', op:0.75,
    q:'Vidrios de las ventanas, planta a planta.', p:() =>
      PLANTAS.map(p => ({ t:'inst', geo:'caja', nivel:p.id, fantasma:false, items: huecos(p, 0.1, 3.3, 2.3, 1.9, 1.8, 0.05) })) },

  { k:'INSTALACIONES DE ELECTRICIDAD', n:'Electricidad', g:'inst', c:'#FFC21F', q:'Lámina en el garaje y en cada planta.', p:() => laminas('INSTALACIONES DE ELECTRICIDAD') },
  { k:'INSTALACIONES DE TELECOMUNICACIONES', n:'Telecomunicaciones', g:'inst', c:'#9B5DE5', q:'Lámina en cada planta.', p:() => laminas('INSTALACIONES DE TELECOMUNICACIONES') },
  { k:'INSTALACIONES DE FONTANERIA', n:'Fontanería', g:'inst', c:'#1E88F0', q:'Lámina en cada planta.', p:() => laminas('INSTALACIONES DE FONTANERIA') },
  { k:'INSTALACIONES DE CLIMATIZACION', n:'Climatización', g:'inst', c:'#FF6B4A', q:'Lámina en cada planta.', p:() => laminas('INSTALACIONES DE CLIMATIZACION') },
  { k:'INSTALACIONES DE CALIDAD DEL AIRE', n:'Ventilación', g:'inst', c:'#36C9E3', q:'Lámina en el garaje y en cada planta.', p:() => laminas('INSTALACIONES DE CALIDAD DEL AIRE') },
  { k:'INSTALACIONES DE EXTRACCION', n:'Extracción', g:'inst', c:'#7CC242', q:'Lámina en el garaje y en cada planta.', p:() => laminas('INSTALACIONES DE EXTRACCION') },
  { k:'INSTALACIONES DE PCI', n:'Protección contra incendios', g:'inst', c:'#EF3B36', q:'Lámina en el garaje y en cada planta.', p:() => laminas('INSTALACIONES DE PCI') },
  { k:'INSTALACIONES DE ELEVACION', n:'Ascensores', g:'inst', c:'#7D8387',
    q:'Los seis huecos de ascensor, del garaje a la cubierta, uno tras otro.', p:() =>
      NUCLEOS.map(([x,z]) => B(x-1, x+1, YSOT, YCUB+2.6, z-1.1, z+1.1, 'y', { nivel:'S' })) },
  { k:'INSTALACION FOTOVOLTAICA', n:'Placas solares', g:'inst', c:'#24408E',
    q:'Placas solares en la cubierta del ala norte y del ala este.', p:() => {
      const placas = (x0,x1,z0,z1) => { const o = []; for (let x = x0; x <= x1; x += 2.4) for (let z = z0; z <= z1; z += 1.6) o.push([x, YCUB+0.75, z, 2.1, 0.1, 1.2]); return o; };
      return [ { t:'inst', geo:'caja', nivel:'CUB', items: placas(22, 57, 6.5, 16) }, { t:'inst', geo:'caja', nivel:'CUB', items: placas(65.5, 75, 20, 58) } ]; } },

  { k:'SOLADOS Y ALICATADOS', n:'Suelos y alicatados', g:'acab', c:'#F0A35E', q:'Lámina en cada planta.', p:() => laminas('SOLADOS Y ALICATADOS') },
  { k:'APARATOS SANITARIOS', n:'Aparatos sanitarios', g:'acab', c:'#A9D2DE', q:'Lámina en cada planta.', p:() => laminas('APARATOS SANITARIOS') },
  { k:'CARPINTERIA INTERIOR', n:'Carpintería interior', g:'acab', c:'#B5652E', q:'Lámina en cada planta.', p:() => laminas('CARPINTERIA INTERIOR') },
  { k:'PINTURAS', n:'Pintura', g:'acab', c:'#FF7EB0', q:'Lámina en cada planta.', p:() => laminas('PINTURAS') },

  { k:'PISCINA', n:'Piscina', g:'ext', c:'#12A9E0',
    q:'Excavación, vaso, impermeabilización, revestimiento, playa y llenado; piscina de recreo e infantil.', p:() => {
      const R = [42, 53.5, 29.5, 46.5], I = [46.5, 53.5, 22.2, 28.6], o = [];
      const par = (fn, w, color) => [R, I].forEach((r, i) => o.push({ ...fn(r, i ? 0.7 : 1.8), w, nivel:'PB', ...(color ? { color } : {}) }));
      par((r, h) => B(r[0]-0.4, r[1]+0.4, -h-0.4, 0, r[2]-0.4, r[3]+0.4, 'y'), 0.15, '#D9A15E');
      par((r, h) => B(r[0]-0.3, r[1]+0.3, -h-0.3, -0.02, r[2]-0.3, r[3]+0.3, 'x'), 0.3, '#E6DFD1');
      par((r, h) => B(r[0]-0.1, r[1]+0.1, -h-0.1, -h, r[2]-0.1, r[3]+0.1, 'x'), 0.15, '#2F7FD0');
      par((r, h) => B(r[0], r[1], -h, -h+0.06, r[2], r[3], 'z'), 0.15, '#8EE3F7');
      o.push({ ...B(40.5, 55, 0, 0.12, 20.5, 48, 'x'), w:0.1, nivel:'PB', color:'#EADBB8' });
      par((r, h) => B(r[0], r[1], -0.3, -0.12, r[2], r[3], 'z'), 0.15);
      return o; } },
  { k:'URBANIZACION', n:'Urbanización', g:'ext', c:'#E2C894',
    q:'Pavimentos del patio, plaza de acceso, zona de juegos, rampa del garaje y aceras.', p:() => [
      B(18.3, 40, 0, 0.1, 18.5, 47, 'z', { nivel:'PB' }), B(25, 55.5, 0, 0.1, 47, 63, 'x', { nivel:'PB' }),
      B(22, 34.5, 0.1, 0.22, 21.6, 44.5, 'z', { nivel:'PB', color:'#FF8A5B' }),
      B(55.5, 62.5, -3.6, 0, 61.5, 77.5, 'z', { nivel:'PB' }),
      B(0, 77.5, 0, 0.15, -3, 0, 'x', { nivel:'PB' }), B(77.5, 80.5, 0, 0.15, 0, 77.5, 'z', { nivel:'PB' }),
      B(0, 77.5, 0, 0.15, 77.5, 80.5, 'x', { nivel:'PB' }), B(-3, 0, 0, 0.15, 0, 77.5, 'z', { nivel:'PB' }) ] },
  { k:'JARDINERIA', n:'Jardinería', g:'ext', c:'#5DB33A',
    q:'Zonas verdes del patio y arbolado.', p:() => [
      B(55, 61, 0.1, 0.25, 20.5, 47.5, 'z', { nivel:'PB' }), B(19, 39, 0.1, 0.25, 18.6, 21, 'x', { nivel:'PB' }),
      B(25, 34.5, 0.1, 0.25, 44.6, 47, 'x', { nivel:'PB' }),
      { t:'inst', geo:'ico', nivel:'PB', items: [[36,26],[36,31],[36,36],[36,41],[57.5,24],[58,40],[22,48],[50,49.5],[30,49],[45,49.5],[60,45.5],[27,23]]
        .map(([x,z]) => [x, 2.6, z, 2.8, 2.8, 2.8]) } ] },
  { k:'VARIOS', n:'Varios', g:'ext', c:'#FF6A2B',
    q:'Protección de aceras y elementos de la urbanización mientras dura la obra.', p:() => [
      B(0, 77.5, 0, 0.9, -1.7, -1.5, 'x', { nivel:'PB' }), B(79, 79.2, 0, 0.9, 0, 77.5, 'z', { nivel:'PB' }),
      B(0, 77.5, 0, 0.9, 79, 79.2, 'x', { nivel:'PB' }), B(-1.7, -1.5, 0, 0.9, 0, 77.5, 'z', { nivel:'PB' }) ] },

  { k:'CONTROL DE CALIDAD', n:'Control de calidad', g:'trans', c:'#8FA58A', q:'Ensayos y muestreos durante toda la obra.', p:() => [] },
  { k:'SEGURIDAD Y SALUD', n:'Seguridad y salud', g:'trans', c:'#8FA58A', q:'Medios de seguridad durante toda la obra.', p:() => [] },
  { k:'GESTION DE RESIDUOS', n:'Gestión de residuos', g:'trans', c:'#8FA58A', q:'Plan de residuos durante toda la obra.', p:() => [] },
];
export const POR_CLAVE = Object.fromEntries(CAPS.map(c => [c.k, c]));
