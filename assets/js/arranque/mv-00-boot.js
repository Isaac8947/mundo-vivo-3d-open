/* ============================================================
 * Mundo Vivo 3D · 00 · Pantalla de carga
 * ------------------------------------------------------------
 * Control de la zona de carga (window.MVBoot), disponible antes de
 * que arranque el juego: progreso, consejos y retirada segura.
 * Se carga justo despues del HTML de la pantalla de carga.
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */

/* Control de la zona de carga, disponible antes de que arranque el juego */
window.MVBoot=(function(){
  var screen=document.getElementById("bootScreen");
  var fill=document.getElementById("bootFill");
  var bar=document.getElementById("bootBar");
  var status=document.getElementById("bootStatus");
  var pct=document.getElementById("bootPct");
  var tip=document.getElementById("bootTip");
  var tips=[
    "Consejo: al crear vida, créate a ti primero. El Primero será tu viva imagen en el mundo.",
    "Consejo: la fe es resonancia y la base de la economía. La producen la vida, las ciudades felices y los santuarios.",
    "Lore: eres un exiliado Tipo IV anclado a un planeta desnudo, en un universo ya habitado por civilizaciones previas. La historia completa vive en Guía → Lore central.",
    "Consejo: eres el dios de un solo planeta. Los demás evolucionan solos: obsérvalos y aprende de ellos.",
    "Consejo: en Reportes, Nara te dice qué sector necesita inversión antes de que sea crisis.",
    "Consejo: aleja el zoom hasta el final y verás tu sistema solar entero."
  ];
  var shownAt=Date.now(), tipIndex=0, tipTimer=null, hideTimer=null, initial=true;
  function startTips(){
    stopTips();
    tipTimer=setInterval(function(){
      if(!tip||screen.hidden) return;
      tipIndex=(tipIndex+1)%tips.length;
      tip.textContent=tips[tipIndex];
    },3400);
  }
  function stopTips(){ if(tipTimer){ clearInterval(tipTimer); tipTimer=null; } }
  function progress(value,label){
    var v=Math.max(0,Math.min(100,Math.round(value)));
    if(fill) fill.style.width=v+"%";
    if(bar) bar.setAttribute("aria-valuenow",v);
    if(pct) pct.textContent=v+"%";
    if(label&&status) status.textContent=label;
  }
  function show(label,value){
    if(hideTimer){ clearTimeout(hideTimer); hideTimer=null; }
    initial=false;
    screen.classList.add("boot-again");
    shownAt=Date.now();
    screen.hidden=false;
    screen.classList.remove("done");
    progress(typeof value==="number"?value:18,label||"Cargando…");
    startTips();
  }
  function hide(){
    /* La primera vez se deja ver la secuencia: sello IML GAMES y arte */
    var wait=Math.max(0,(initial?3050:950)-(Date.now()-shownAt));
    if(hideTimer) clearTimeout(hideTimer);
    hideTimer=setTimeout(function(){
      progress(100,"Tu mundo está listo");
      screen.classList.add("done");
      stopTips();
      setTimeout(function(){
        screen.hidden=true;
        screen.dataset.done="1";
        window.dispatchEvent(new CustomEvent("mv:boot-done"));
      },480);
    },wait);
  }
  progress(12,"Despertando el planeta…");
  startTips();
  /* Si algo fallara al arrancar, la carga nunca deja el juego tapado */
  setTimeout(function(){ if(initial&&!screen.hidden) hide(); },9000);
  return {progress:progress,show:show,hide:hide};
})();
