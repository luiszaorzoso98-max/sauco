// Animación de inicio: la ficha de Sauco aparece, la S se levanta como una obra y el aro naranja del icono se dibuja;
// luego todo se aparta y deja ver la maqueta. La primera vez del día va entera; las demás, corta.
// Un toque la salta. Con «reducir movimiento» se ve la ficha quieta un momento y se funde, sin desplazamientos.
// Las duraciones viven en styles.css (--in-*); aquí solo se leen. La entrada la hace el CSS desde el primer fotograma
// y si es corta lo decide intro-pre.js en la cabecera; este módulo lleva el aro, el salto y la salida.
const el = document.getElementById('arranque');
const t0 = performance.timeOrigin ? 0 : performance.now();   // la entrada empezó al pintar, no al cargar este módulo
const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;

let fuera = false, pedido = false, temporizador = 0;
const ms = n => parseFloat(getComputedStyle(el).getPropertyValue(n)) || 0;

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

// La app la llama cuando ya está lista: se espera a que la S haya subido, se dibuja el aro y se sale
export function cerrarArranque() {
  if (!el || fuera || pedido) return;
  pedido = true;
  const espera = Math.max(0, t0 + ms('--in-entra') - performance.now());
  temporizador = setTimeout(aro, espera);
}

function aro() {
  if (fuera) return;
  el.querySelector('.in-aro-v').style.strokeDashoffset = '22';   // tres cuartos, como el del icono
  temporizador = setTimeout(salir, ms('--in-anillo') + ms('--in-sosten'));
}
