// Novedades: el aviso de informe nuevo al abrir la app y las notificaciones al móvil (Web Push).
// Las suscripciones se guardan en Supabase (función sauco-suscribe del proyecto de TrikiTown). La clave de aquí es la
// pública: la privada, la que firma las notificaciones, solo está en los secretos de Supabase.
// Cuando GitHub publica un informe nuevo (.github/workflows/informe.yml), llama a sauco-avisa y llega a todos los suscritos.

const CLAVE_PUBLICA = 'BI3A62_1dJdlPUvStevtSfLqKCxnZpVT028AFb28FJCtHDZ3Hqlq6YYWI8beWNkEb2EM_Gu0BEQ1TBJ8HKjq7t0';
export const SUSCRIBE = 'https://eyirpckaxfkzmxlgarvt.supabase.co/functions/v1/sauco-suscribe';
const VISTO = 'sauco.visto';

// ---------- Aviso dentro de la app ----------
/**
 * Número del último informe que esta persona ya ha visto. La primera vez que abre la app se da por visto el último,
 * para no recibir a nadie con un «nuevo» que no lo es.
 * @param {{n:number}[]} informes
 * @returns {object|null} el informe nuevo que aún no ha visto, o null
 */
export function informeNuevo(informes) {
  const ultimo = informes[informes.length - 1];
  if (!ultimo) return null;
  let visto = null;
  try { visto = localStorage.getItem(VISTO); } catch { return null; }
  if (visto === null) { marcarVisto(ultimo.n); return null; }
  return ultimo.n > Number(visto) ? ultimo : null;
}
export function marcarVisto(n) { try { localStorage.setItem(VISTO, String(n)); } catch {} }

/**
 * Hito nuevo (acta, comunicado…) que esta persona aún no ha visto; se avisa una sola vez por dispositivo.
 * Quien entra por primera vez no recibe aviso (todo es nuevo para él). Quien ya había entrado antes de existir este
 * aviso (tiene informe visto pero no hito visto) sí lo recibe, para que se entere del último.
 * Llamar ANTES de informeNuevo: esa marca el informe como visto en la primera visita.
 * @param {{f:string,t:string}[]} hitos  ordenados del más reciente al más antiguo
 * @returns {object|null}
 */
const VISTO_HITO = 'sauco.visto.hito';
export function hitoNuevo(hitos) {
  const ultimo = hitos.find(h => !/^Informe de obra/.test(h.t));
  if (!ultimo) return null;
  let visto, veterano;
  try { visto = localStorage.getItem(VISTO_HITO); veterano = localStorage.getItem(VISTO) !== null; } catch { return null; }
  if (visto === null && !veterano) { marcarHito(ultimo.f); return null; }
  return visto === null || ultimo.f > visto ? ultimo : null;
}
export function marcarHito(f) { try { localStorage.setItem(VISTO_HITO, f); } catch {} }

// ---------- Notificaciones al móvil ----------
/** ¿Este navegador puede recibir notificaciones? En iPhone, solo con la app instalada en la pantalla de inicio. */
export const hay = typeof navigator !== 'undefined' && 'serviceWorker' in navigator && typeof PushManager !== 'undefined' && typeof Notification !== 'undefined';
export const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const ios = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
/** 'default' (aún no se ha preguntado), 'granted' o 'denied'. */
export const permiso = () => (hay ? Notification.permission : 'denied');

const bytes = b64 => Uint8Array.from(atob(b64.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const registro = async () => (await navigator.serviceWorker.getRegistration('./')) ?? navigator.serviceWorker.register('sw.js', { scope: './' });
const suscripcion = async () => (await navigator.serviceWorker.getRegistration('./'))?.pushManager.getSubscription() ?? null;

async function llama(metodo, cuerpo) {
  const r = await fetch(SUSCRIBE, { method: metodo, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
  if (!r.ok) throw new Error(`sauco-suscribe ${r.status}`);
}

/** ¿Este dispositivo ya tiene las notificaciones activadas? */
export async function activas() {
  if (!hay || permiso() !== 'granted') return false;
  return !!(await suscripcion().catch(() => null));
}

/**
 * Pide permiso y activa las notificaciones en este dispositivo. Llamar desde un toque: el sistema lo exige.
 * @returns {Promise<'granted'|'denied'|'default'|'error'>}
 */
export async function activa() {
  if (!hay) return 'denied';
  const p = await Notification.requestPermission();
  if (p !== 'granted') return p;
  try {
    const reg = await registro();
    await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(CLAVE_PUBLICA) }));
    const { endpoint, keys } = sub.toJSON();
    await llama('POST', { endpoint, p256dh: keys.p256dh, auth: keys.auth });
    return 'granted';
  } catch {
    return 'error';
  }
}

/** Apaga las notificaciones en este dispositivo. */
export async function desactiva() {
  const sub = await suscripcion().catch(() => null);
  if (!sub) return;
  await llama('DELETE', { endpoint: sub.endpoint }).catch(() => null);
  await sub.unsubscribe().catch(() => null);
}

/** Al abrir la app se quita el globo del icono. */
export function limpiaGlobo() {
  if (typeof navigator !== 'undefined' && navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});
}

/** Tocar una notificación con la app ya abierta: el service worker pide abrir las novedades. */
export function alTocar(fn) {
  if (hay) navigator.serviceWorker.addEventListener('message', ev => ev.data?.novedades && fn());
}
