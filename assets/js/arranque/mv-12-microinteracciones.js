/* ============================================================
 * Mundo Vivo 3D · 12 · Micro-interacciones de interfaz
 * ------------------------------------------------------------
 * Onda al tocar botones principales y deslizadores que se rellenan
 * segun su valor. No toca la logica del juego; se carga al final.
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */

/* Micro-interacciones UX 2.0: onda al tocar los botones principales
   y deslizadores que se rellenan según su valor, para que cada
   control responda y se lea de un vistazo. No toca la lógica del juego. */
(function(){
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  var RIPPLE = ".play-btn,.ghost-btn,.cat-btn,.tool-btn,.panel-tab," +
    ".seg button,.speed-group button,.sys-btn,.btn-primary,.btn-ghost," +
    ".btn-danger,.guide-btn-action,.overlay-modes button,.world-grid button," +
    ".fate-actions button,.hint-chip .hint-action,.ch-nav button,.lore-open-btn";
  document.addEventListener("pointerdown", function(ev){
    if(reduced.matches || document.body.classList.contains("reduce-motion")) return;
    var btn = ev.target && ev.target.closest ? ev.target.closest(RIPPLE) : null;
    if(!btn || btn.disabled) return;
    var rect = btn.getBoundingClientRect();
    if(!rect.width || !rect.height) return;
    btn.classList.add("ux-ripple-host");
    var size = Math.max(rect.width, rect.height) * 2.1;
    var wave = document.createElement("span");
    wave.className = "ux-ripple";
    wave.style.width = wave.style.height = size + "px";
    wave.style.left = (ev.clientX - rect.left) + "px";
    wave.style.top = (ev.clientY - rect.top) + "px";
    btn.appendChild(wave);
    setTimeout(function(){ if(wave.parentNode) wave.parentNode.removeChild(wave); }, 600);
  }, {passive:true});

  function paintRange(input){
    var min = parseFloat(input.min || "0"), max = parseFloat(input.max || "100");
    var val = parseFloat(input.value);
    if(!isFinite(min) || !isFinite(max) || !isFinite(val) || max <= min) return;
    var pct = Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
    input.style.setProperty("--fill", pct.toFixed(1) + "%");
  }
  function paintAllRanges(){
    var ranges = document.querySelectorAll('input[type="range"]');
    for(var i = 0; i < ranges.length; i++) paintRange(ranges[i]);
  }
  document.addEventListener("input", function(ev){
    if(ev.target && ev.target.type === "range") paintRange(ev.target);
  }, {passive:true});
  paintAllRanges();
  /* Algunos valores cambian desde el juego (leyes del planeta, pincel):
     se repintan de vez en cuando para que el relleno nunca mienta. */
  setInterval(paintAllRanges, 700);
})();
