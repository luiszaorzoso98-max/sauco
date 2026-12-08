// Animación de inicio: la ficha de Sauco aparece, el aro naranja del icono se llena hasta el avance real de la obra
// y el número cuenta a la vez; luego todo se aparta y deja ver la maqueta. La primera vez del día va entera; las demás, corta.
// Un toque la salta. Con «reducir movimiento» se ve la ficha quieta un momento y se funde, sin desplazamientos.
// Las duraciones viven en styles.css (--in-*); aquí solo se leen. La entrada la hace el CSS desde el primer fotograma
// y si es corta lo decide intro-pre.js en la cabecera; este módulo lleva el aro, la cifra, el salto y la salida.
const el = document.getElementById('arranque');
const t0 = performance.timeOrigin ? 0 : performance.now();   // la entrada empezó al pintar, no al cargar este módulo
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;

let fuera = false, pedido = false, temporizador = 0;
const ms = n => parseFloat(getComputedStyle(el).getPropertyValue(n)) || 0;
const pctTxt = v => `${v.toLocaleString('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;

if (el) {
  if (reducido) el.classList.add('in-quieta');
  el.addEventListener('pointerdown', () => salir(), { once: true });
}

function salir() {
  if (!el || fuera) return;
  fuera = true; clearTimeout(temporizador);
  el.classList.add('in-sale');
  const fin = () => { el.hidden = true; };
  el.addEventListener('transitionend', e => { if (e.target === el) fin(); });
  setTimeout(fin, ms('--in-sale') + 120);
}

// La app la llama cuando ya está lista, con el avance general de la obra (o nada si no hay informes)
export function cerrarArranque(pct) {
  if (!el || fuera || pedido) return;
  pedido = true;
  const espera = Math.max(0, t0 + ms('--in-entra') - performance.now());
  temporizador = setTimeout(() => llenar(typeof pct === 'number' ? pct : null), espera);
}

function llenar(pct) {
  if (fuera) return;
  const aro = el.querySelector('.in-aro-v'), cifra = el.querySelector('.in-cifra');
  if (pct == null) { aro.style.strokeDashoffset = '22'; temporizador = setTimeout(salir, ms('--in-anillo') + ms('--in-sosten')); return; }
  const p = Math.max(0, Math.min(100, pct)), dur = ms('--in-anillo');
  // El aro dibuja el del icono (tres cuartos) mientras el número cuenta hasta el avance real: arrancan rápido y se posan
  aro.style.strokeDashoffset = '22';
  el.classList.add('in-llena');
  if (reducido || dur < 1) cifra.textContent = `${pctTxt(p)} construido`;
  else {
    const curva = x => 1 - Math.pow(1 - x, 4), ini = performance.now();
    const paso = ahora => {
      if (fuera) return;
      const x = Math.min(1, (ahora - ini) / dur);
      cifra.textContent = `${pctTxt(Math.round(p * curva(x) * 10) / 10)} construido`;
      if (x < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }
  temporizador = setTimeout(salir, dur + ms('--in-sosten'));
}
