// Uso anónimo de Sauco, para mejorarla: qué pantallas se abren, cuánto tiempo, qué se toca y dónde.
// Cada móvil es un identificador al azar (sin nombre, sin piso, sin nada de «Mi casa»); nunca se guarda lo que se
// escribe en un campo. Los eventos se juntan y se mandan en tandas a Supabase (función sauco-uso del proyecto de
// TrikiTown); se descargan para analizarlos con descargar-uso.sh (en el Mac, fuera del repo). Se puede apagar desde el menú.

const DESTINO = 'https://eyirpckaxfkzmxlgarvt.supabase.co/functions/v1/sauco-uso';
const VERSION = new URL(import.meta.url).searchParams.get('v') || '';
const NO = 'sauco.uso', ID = 'sauco.uso.id';
const azar = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);

let cola = [], dispositivo = null, nuevo = false, enPantalla = null, desde = 0;
const sesion = azar();

/** ¿Está activado? Se respeta la señal de privacidad del navegador y el interruptor del menú. */
export function activo() {
  try { if (localStorage.getItem(NO) === 'no') return false; } catch { return false; }
  return !(navigator.globalPrivacyControl === true);
}
export function apaga(si) {
  try { if (si) { localStorage.setItem(NO, 'no'); localStorage.removeItem(ID); } else localStorage.removeItem(NO); } catch {}
  if (si) cola = [];
}

function anota(t, q = null, extra = null, ms = null) {
  if (!activo() || !dispositivo) return;
  cola.push({ t, q: q ? String(q).slice(0, 80) : null, p: enPantalla, ms, x: extra, c: Date.now() });
  if (cola.length >= 40) envia();
}

function envia() {
  if (!cola.length || !activo()) return;
  const ahora = Date.now(), ev = cola.splice(0, 60).map(({ c, ...e }) => ({ ...e, a: ahora - c }));
  try {
    fetch(DESTINO, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ d: dispositivo, s: sesion, v: VERSION, ev }) }).catch(() => {});
  } catch {}
}

/** Nombre corto y estable de lo que se ha tocado. Nunca el valor de un campo ni el piso elegido en el plano. */
function nombre(el) {
  const d = el.dataset;
  if (d.acc === 'piso') return 'plano:piso';
  for (const k of ['ir', 'panel', 'menu', 'accion', 'acc', 'estilo', 'cap', 'bloque', 'avisos', 'guia', 'momento']) if (d[k] !== undefined) return `${k}:${d[k] || ''}`;
  if (el.id) return `#${el.id}`;
  if (el.matches('input, select, textarea')) return `campo:${el.name || el.type}`;
  const txt = (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().replace(/\d+/g, '#');
  return `${el.tagName.toLowerCase()}:${txt.slice(0, 40)}`;
}

/** Se llama una vez al arrancar la app. */
export function empieza({ pantalla, estilo }) {
  if (!activo()) return;
  try { dispositivo = localStorage.getItem(ID); if (!dispositivo) { dispositivo = azar(); nuevo = true; localStorage.setItem(ID, dispositivo); } } catch { return; }
  enPantalla = pantalla; desde = performance.now();
  if (empieza.hecho) return;   // al reactivar el uso desde el menú no se duplican los escuchadores
  empieza.hecho = true;
  const ua = navigator.userAgent, plataforma = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'ios' : /android/i.test(ua) ? 'android' : 'ordenador';
  const instalada = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  anota('inicio', nuevo ? 'primera vez' : 'vuelve', { plataforma, instalada, ancho: innerWidth, alto: innerHeight, oscuro: matchMedia('(prefers-color-scheme: dark)').matches, estilo, idioma: navigator.language });

  // Toques: qué y dónde (en proporción de la pantalla, para poder pintar un mapa de calor)
  document.addEventListener('click', e => {
    const el = e.target.closest('button, a, [role="button"], [data-acc], [data-ir], label, input, select, summary');
    if (!el) return;
    anota('toque', nombre(el), { x: +(e.clientX / innerWidth).toFixed(3), y: +(e.clientY / innerHeight).toFixed(3) });
  }, true);
  // La maqueta 3D: si se toca o se arrastra para girarla
  const lienzo = document.getElementById('lienzo');
  if (lienzo) {
    let ini = null;
    lienzo.addEventListener('pointerdown', e => { ini = [e.clientX, e.clientY, performance.now()]; }, { passive: true });
    lienzo.addEventListener('pointerup', e => {
      if (!ini) return;
      const mov = Math.hypot(e.clientX - ini[0], e.clientY - ini[1]);
      anota('toque', mov > 12 ? 'maqueta:arrastre' : 'maqueta:toque', { x: +(e.clientX / innerWidth).toFixed(3), y: +(e.clientY / innerHeight).toFixed(3) }, Math.round(performance.now() - ini[2]));
      ini = null;
    }, { passive: true });
  }
  addEventListener('error', e => anota('error', `${e.message || 'error'}`.slice(0, 80), { f: (e.filename || '').split('/').pop(), l: e.lineno }));
  // Al salir o pasar a segundo plano se apunta el tiempo y se manda lo pendiente
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cierraPantalla(); envia(); } else { desde = performance.now(); anota('pantalla', enPantalla, { vuelve: true }); }
  });
  addEventListener('pagehide', () => { cierraPantalla(); envia(); });
  setInterval(envia, 15000);
}

function cierraPantalla() {
  if (enPantalla && desde) anota('tiempo', enPantalla, null, Math.round(performance.now() - desde));
  desde = 0;
}

/** Cambio de pantalla (Obra, Avance, Fotos, Mi casa, Barrio). */
export function pantalla(p) {
  if (p === enPantalla) return;
  cierraPantalla();
  enPantalla = p; desde = performance.now();
  anota('pantalla', p);
}

/** Panel de la hoja de la maqueta (Este mes, Por bloques, Dónde está). */
export function panel(nombre) { anota('panel', nombre); }
