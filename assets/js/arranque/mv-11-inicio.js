/* ============================================================
 * Mundo Vivo 3D · 11 · Inicio
 * ------------------------------------------------------------
 * Arranque: genera el mundo provisional, prepara poderes y guia,
 * enciende el render 3D y retira la pantalla de carga.
 * Debe cargarse el ultimo de los modulos del juego.
 * Ambito compartido: los archivos mv-*.js son scripts clasicos que se
 * cargan en orden numerico y comparten el ambito global (antes todo
 * vivia en un solo IIFE). No usar let/const de nivel superior ni
 * renombrar globales sin buscar sus usos en los demas archivos.
 * Mapa completo: README-arquitectura.md (raiz, no servido)
 * ============================================================ */
"use strict";

/* ================= Inicio ================= */
if(window.MVBoot) window.MVBoot.progress(34,"Levantando continentes y océanos…");
document.body.dataset.mode=gameMode;
refreshStartCard();
/* Historia abre sellada: este mundo provisional no es tu destino.
   El destino se sortea al materializarte; solo tu apariencia
   la eliges tú antes de caer. */
generateWorld(Object.keys(WORLD_CFG)[Math.floor(Math.random()*Object.keys(WORLD_CFG).length)]);
refreshStartCard();
if(window.MVBoot) window.MVBoot.progress(56,"Preparando poderes y guía…");
renderCategories();
selectTool("explore");
initUI();
updateScaleBadge();
if(window.MVBoot) window.MVBoot.progress(74,"Encendiendo el sol…");
requestAnimationFrame(frame);
/* El planeta 3D (textura 4K, bosques, ciudades) se construye justo
   después de pintar la interfaz, para que la página responda al instante. */
setTimeout(function(){
  var has3D=initThree();
  if(!has3D){
    paintTexture();
    setInspector("<strong>Tu navegador no soporta WebGL 3D.</strong> Mundo Vivo ahora es todo en 3D; prueba con un navegador actualizado para ver el planeta.");
    var lodBadgeEl=$("lodBadge");
    if(lodBadgeEl) lodBadgeEl.textContent="WebGL 3D no disponible";
  }
  drawMinimap();
  resizeStage();
  if(window.MVBoot){
    window.MVBoot.progress(100,"Tu mundo está listo");
    window.MVBoot.hide();
  }
},30);
