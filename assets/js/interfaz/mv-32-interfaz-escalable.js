/* ============================================================
 * Mundo Vivo 3D · mv-32 · Interfaz escalable y despejada
 * ------------------------------------------------------------
 * Divulgación progresiva: en pantalla vive solo lo principal
 * (planeta, fe, objetivo, poderes) y todo lo secundario duerme
 * plegado a un toque, en vez de cargar la vista.
 *
 * Cómo escalar sin tocar este archivo:
 *  - En el HTML, marca cualquier bloque con
 *    data-fold="Título" (y data-fold-open si debe nacer abierto,
 *    data-fold-hint="…" para la pista junto al título y
 *    data-fold-group="nombre" para acordeón). Este módulo lo
 *    envuelve en un <details> accesible, también si el bloque
 *    se crea después (MutationObserver).
 *  - Desde otro módulo: MVFold.wrap(el, "Título", {open, hint,
 *    group}) y MVFold.reveal(el) para abrir sus pliegues y
 *    llevar la vista hasta él.
 *  - Los bloques que ya existen se pliegan desde el REGISTRO
 *    de abajo: una línea por bloque, sin lógica repartida.
 *
 * Envolver mueve el nodo, no lo recrea: ids, listeners y
 * renderizados por innerHTML del contenedor siguen intactos.
 * Estilos: sección 11 de assets/css/game-ux.css.
 * Mapa del código: docs/07-interfaz-y-ux.md (raíz, no servido)
 * ============================================================ */
(function(){
"use strict";

var CHEV='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" '+
  'stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" '+
  'aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

function wrapFold(el,title,opts){
  opts=opts||{};
  if(!el||el.dataset.mvFolded) return null;
  var details=document.createElement("details");
  details.className="mv-fold"+(opts.className?" "+opts.className:"");
  if(opts.group) details.dataset.mvGroup=opts.group;
  if(opts.open) details.open=true;
  var summary=document.createElement("summary");
  summary.className="mv-fold-head";
  var titleEl=document.createElement("span");
  titleEl.className="mv-fold-title";
  titleEl.textContent=title||"Más";
  summary.appendChild(titleEl);
  if(opts.hint){
    var hint=document.createElement("span");
    hint.className="mv-fold-hint";
    hint.textContent=opts.hint;
    summary.appendChild(hint);
  }
  var chev=document.createElement("span");
  chev.className="mv-fold-chev";
  chev.innerHTML=CHEV;
  summary.appendChild(chev);
  var body=document.createElement("div");
  body.className="mv-fold-body";
  el.parentNode.insertBefore(details,el);
  details.appendChild(summary);
  details.appendChild(body);
  body.appendChild(el);
  el.dataset.mvFolded="1";
  if(opts.group){
    details.addEventListener("toggle",function(){
      if(!details.open) return;
      var siblings=document.querySelectorAll(
        'details.mv-fold[data-mv-group="'+opts.group+'"]');
      siblings.forEach(function(other){
        if(other!==details&&other.open) other.open=false;
      });
    });
  }
  return details;
}

/* Abrir los pliegues que esconden un elemento y mostrarlo.
   Para enlaces internos futuros («ver en Evolución → …»). */
function reveal(el){
  if(!el) return;
  var node=el;
  while(node){
    if(node.tagName==="DETAILS"&&node.classList.contains("mv-fold"))
      node.open=true;
    node=node.parentElement;
  }
  if(el.scrollIntoView)
    el.scrollIntoView({block:"nearest",behavior:"smooth"});
}

function titleFromHeading(el){
  var h=el.querySelector(":scope > h3, :scope > h2");
  return h?h.textContent.trim():"Más";
}

/* ---------- Registro de pliegues del juego ----------
   Una línea por bloque secundario. Lo principal (poderes,
   objetivo, fe, controles del planeta, naciones, crónica)
   no aparece aquí: sigue visible sin tocar nada. */
var FOLD_REGISTRY=[
  /* Opciones: 6 secciones -> acordeón, solo la primera abierta */
  {selector:"#settingsDialog .set-section",group:"opciones",
   titleFromHeading:true,openFirst:true},
  /* Ayuda: cada capítulo plegado; el lore nace abierto */
  {selector:"#helpDialog .help-card",group:"ayuda",
   titleFromHeading:true,openFirst:true,className:"mv-fold-help"},
  {selector:"#helpDialog .set-section",group:"ayuda",
   titleFromHeading:true},
  /* Mundo: el clima y los ríos, a un toque */
  {selector:'[data-pane="mundo"] .climate-box',group:"mundo",
   titleFromHeading:true},
  /* Naciones: la leyenda de zonas no manda sobre la lista */
  {selector:'[data-pane="naciones"] .zone-legend',
   title:"Colores de zona",hint:"Territorio urbano por uso"},
  /* Evolución: la pestaña más cargada queda como menú sereno.
     Solo las edades nacen abiertas; el resto, a un toque. */
  {id:"edadesCiv",group:"evolucion",open:true,
   title:"Edades de la civilización",hint:"Piedra → Tipo IV"},
  {id:"sendaVida",group:"evolucion",
   title:"Senda de la Vida",hint:"Ecosistema, memoria y doctrina"},
  {id:"moralPanel",group:"evolucion",
   title:"Tu balanza moral",hint:"Bueno o malo, pero con esfuerzo"},
  {id:"invasionPanel",group:"evolucion",
   title:"Invasiones y el Destructor",hint:"Riesgo, colonia y defensa"},
  {id:"faithEconomy",group:"evolucion",
   title:"Economía de fe",hint:"Inversiones divinas"},
  {id:"divineProgram",group:"evolucion",
   title:"Programa de tu mundo",hint:"Observar, copiar, minar, defender"},
  {id:"biomasFauna",group:"evolucion",
   title:"Biomas y fauna",hint:"Especies y hábitats"},
  {id:"personasPixel",group:"evolucion",
   title:"Personas por oficio",hint:"Quién vive en tus ciudades"},
  {id:"evolution",group:"evolucion",
   title:"Especies en evolución",hint:"El árbol vivo de tu planeta"},
  {id:"featured",group:"evolucion",
   title:"Personaje destacado",hint:"Sigue al más evolucionado"}
];

function applyRegistry(){
  FOLD_REGISTRY.forEach(function(entry){
    var opts={group:entry.group,hint:entry.hint,
      className:entry.className,open:!!entry.open};
    if(entry.id){
      wrapFold(document.getElementById(entry.id),entry.title,opts);
      return;
    }
    document.querySelectorAll(entry.selector).forEach(function(el,i){
      var o={group:opts.group,hint:opts.hint,
        className:opts.className,
        open:opts.open||(entry.openFirst&&i===0)};
      wrapFold(el,entry.titleFromHeading?titleFromHeading(el):entry.title,o);
    });
  });
}

/* Bloques futuros marcados en el HTML con data-fold */
function applyDataFolds(root){
  (root||document).querySelectorAll("[data-fold]").forEach(function(el){
    if(el.dataset.mvFolded) return;
    wrapFold(el,el.getAttribute("data-fold"),{
      open:el.hasAttribute("data-fold-open"),
      hint:el.getAttribute("data-fold-hint")||"",
      group:el.getAttribute("data-fold-group")||"",
      className:el.getAttribute("data-fold-class")||""
    });
  });
}
function watchDataFolds(){
  if(!window.MutationObserver) return;
  var observer=new MutationObserver(function(mutations){
    mutations.forEach(function(m){
      m.addedNodes.forEach(function(node){
        if(node.nodeType!==1) return;
        if(node.hasAttribute&&node.hasAttribute("data-fold")&&
           !node.dataset.mvFolded) applyDataFolds(node.parentNode||document);
        else if(node.querySelector&&node.querySelector("[data-fold]"))
          applyDataFolds(node);
      });
    });
  });
  observer.observe(document.body,{childList:true,subtree:true});
}

/* ---------- Barra superior: estado a un toque ----------
   Arriba solo fe y Esencia; hora, población, ciudades,
   animales y tierra viven tras el botón Estado. */
function buildStatsToggle(){
  var stats=document.querySelector(".top-stats");
  var faith=document.getElementById("faithChip");
  if(!stats||!faith||document.getElementById("statsToggle")) return;
  var btn=document.createElement("button");
  btn.type="button";
  btn.id="statsToggle";
  btn.className="stats-toggle";
  btn.setAttribute("aria-expanded","false");
  btn.title="Hora, población, ciudades, animales y tierra";
  btn.innerHTML='<span>Estado</span><span class="mv-fold-chev">'+CHEV+"</span>";
  btn.addEventListener("click",function(){
    var open=document.body.classList.toggle("stats-open");
    btn.setAttribute("aria-expanded",open?"true":"false");
  });
  faith.parentNode.insertBefore(btn,faith.nextSibling);
}

/* ---------- Sobre el planeta: insignias y minimapa ----------
   Escala/LOD/FPS y el minimapa se pliegan a una píldora;
   el planeta se ve entero y nada tapa las esquinas. */
function buildBadgesToggle(){
  var wrap=document.querySelector(".stage-badges");
  if(!wrap||document.getElementById("badgesToggle")) return;
  wrap.classList.add("collapsed");
  var btn=document.createElement("button");
  btn.type="button";
  btn.id="badgesToggle";
  btn.className="badge badges-toggle";
  btn.setAttribute("aria-expanded","false");
  btn.title="Escala, detalle y rendimiento";
  btn.innerHTML='<span>Vista</span><span class="mv-fold-chev">'+CHEV+"</span>";
  btn.addEventListener("click",function(){
    var collapsed=wrap.classList.toggle("collapsed");
    btn.setAttribute("aria-expanded",collapsed?"false":"true");
  });
  wrap.insertBefore(btn,wrap.firstChild);
}
function buildMinimapToggle(){
  var wrap=document.getElementById("minimapWrap");
  if(!wrap||document.getElementById("minimapToggle")) return;
  var btn=document.createElement("button");
  btn.type="button";
  btn.id="minimapToggle";
  btn.className="minimap-toggle";
  btn.setAttribute("aria-expanded","true");
  btn.title="Mostrar u ocultar el minimapa";
  btn.innerHTML='<span>Mapa</span><span class="mv-fold-chev">'+CHEV+"</span>";
  btn.addEventListener("click",function(){
    var collapsed=wrap.classList.toggle("minimap-collapsed");
    btn.setAttribute("aria-expanded",collapsed?"false":"true");
  });
  wrap.insertBefore(btn,wrap.firstChild);
}

/* ---------- Textos largos: dos líneas y «Ver más» ----------
   Las introducciones de pestaña y diálogo ya no empujan el
   contenido: se leen enteras solo si el jugador las abre. */
function clampLongIntros(){
  var targets=document.querySelectorAll(
    ".pane-intro, .dialog-head > div > p");
  targets.forEach(function(p){
    if(p.dataset.mvClamped||p.textContent.trim().length<180) return;
    p.dataset.mvClamped="1";
    p.classList.add("mv-clamp");
    var btn=document.createElement("button");
    btn.type="button";
    btn.className="mv-more";
    btn.textContent="Ver más";
    btn.setAttribute("aria-expanded","false");
    btn.addEventListener("click",function(){
      var expanded=p.classList.toggle("mv-expanded");
      btn.textContent=expanded?"Ver menos":"Ver más";
      btn.setAttribute("aria-expanded",expanded?"true":"false");
    });
    p.parentNode.insertBefore(btn,p.nextSibling);
  });
}

/* Descripción del poder: dos líneas; tocarla la despliega */
function clampToolDesc(){
  var desc=document.getElementById("toolDesc");
  if(!desc||desc.dataset.mvClamped) return;
  desc.dataset.mvClamped="1";
  desc.classList.add("mv-clamp");
  desc.title="Toca para leer la descripción completa";
  desc.addEventListener("click",function(){
    desc.classList.toggle("mv-expanded");
  });
}

/* El informe del benchmark vive en un pliegue de Opciones:
   al terminar la medición se abre solo para que se vea. */
function watchBenchmarkReport(){
  var report=document.getElementById("benchmarkReport");
  if(!report||!window.MutationObserver) return;
  new MutationObserver(function(){
    if(!report.hidden) reveal(report);
  }).observe(report,{attributes:true,attributeFilter:["hidden"]});
}

function init(){
  applyRegistry();
  watchBenchmarkReport();
  applyDataFolds(document);
  watchDataFolds();
  buildStatsToggle();
  buildBadgesToggle();
  buildMinimapToggle();
  clampLongIntros();
  clampToolDesc();
}
if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded",init);
else init();

/* API para módulos futuros: plegar y revelar sin duplicar UI */
window.MVFold={wrap:wrapFold,reveal:reveal,refresh:applyDataFolds};
})();
