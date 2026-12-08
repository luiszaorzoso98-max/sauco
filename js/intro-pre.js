// Antes de pintar nada: decide si la animación de inicio va entera (primera vez del día) o corta.
// Va en la cabecera y sin módulo para que la portada ya salga con la versión buena desde el primer fotograma.
(function () {
  var hoy = new Date().toISOString().slice(0, 10);
  try { if (localStorage.getItem('sauco.intro') === hoy) document.documentElement.classList.add('intro-corta'); localStorage.setItem('sauco.intro', hoy); } catch (e) {}
})();
